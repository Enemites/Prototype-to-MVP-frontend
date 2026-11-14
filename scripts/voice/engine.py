"""Thin, deterministic CPU wrapper around Chatterbox-TTS-Indonesian.

Shared by bake.py (and the casting/calibration tools). Differences from
`chatterbox.tts.ChatterboxTTS.generate`:

* cfg_weight == 0 runs T3 with batch 1 (upstream always builds a CFG batch of
  2 and crashes / wastes half the compute when cfg is off).
* No `output_attentions` in the decode loop, so the LLaMA backbone keeps its
  SDPA kernels (upstream asks for attentions every step).
* `max_new_tokens` is capped from the text length, so a run-away generation
  (babble / no EOS) costs at most ~4x the expected length instead of 40 s.
* S3Gen flow-matching steps are configurable (`cfm_steps`, upstream 10).
* Deterministic: torch.manual_seed(seed) before T3 and again before S3Gen.
* "Hybrid" voices: the T3 conditioning (speaker embedding + 6 s speech-token
  prompt, which carries accent / prosody) can come from a different reference
  than the S3Gen conditioning (prompt mel + x-vector, which carries timbre).

Licences: Chatterbox code MIT (Resemble AI); the Indonesian T3 fine-tune
`grandhigh/Chatterbox-TTS-Indonesian` Apache-2.0.
"""
from __future__ import annotations

import os
import time
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F

SR = 24000


@dataclass
class VoiceSpec:
    ref: str = "builtin"          # S3Gen (timbre) reference wav, or "builtin" (ckpt conds.pt)
    t3_ref: str | None = None     # T3 (accent/prosody) reference; None -> same as ref
    exaggeration: float = 0.5
    cfg_weight: float = 0.0
    temperature: float = 0.7
    cfm_steps: int = 6
    top_p: float = 1.0
    min_p: float = 0.05
    repetition_penalty: float = 1.2
    extra: dict = field(default_factory=dict)


class FastLlama:
    """Minimal fp32 re-implementation of the HF LlamaModel forward used by T3 (same weights, same maths),
    with fused QKV / gate-up projections and a preallocated KV cache. It removes most of the per-step Python
    and cache bookkeeping overhead of `transformers` in the 1-token decode loop. Verified against HF
    (max |logit diff| ~1e-4) by `python engine.py --selftest CKPT`."""

    def __init__(self, tf, wdtype=torch.float32):
        cfg = tf.config
        self.wdtype = wdtype
        self.nh, self.hd = cfg.num_attention_heads, cfg.head_dim if getattr(cfg, "head_dim", None) else (
            cfg.hidden_size // cfg.num_attention_heads)
        self.nkv = cfg.num_key_value_heads
        self.eps = cfg.rms_norm_eps
        self.layers = []
        for L in tf.layers:
            a, m = L.self_attn, L.mlp
            self.layers.append(dict(
                ln1=L.input_layernorm.weight.detach(), ln2=L.post_attention_layernorm.weight.detach(),
                qkv=torch.cat([a.q_proj.weight, a.k_proj.weight, a.v_proj.weight], 0).detach().to(wdtype).contiguous(),
                o=a.o_proj.weight.detach().to(wdtype).contiguous(),
                gu=torch.cat([m.gate_proj.weight, m.up_proj.weight], 0).detach().to(wdtype).contiguous(),
                down=m.down_proj.weight.detach().to(wdtype).contiguous(),
            ))
        self.norm = tf.norm.weight.detach()
        self.inv_freq = tf.rotary_emb.inv_freq.detach().float()
        self.att_scale = float(getattr(tf.rotary_emb, "attention_scaling", 1.0))
        self.k = self.v = None
        self.pos = 0

    def _lin(self, x, w):
        if self.wdtype == torch.float32:
            return F.linear(x, w)
        return F.linear(x.to(self.wdtype), w).float()

    def _rms(self, x, w):
        var = x.pow(2).mean(-1, keepdim=True)
        return w * (x * torch.rsqrt(var + self.eps))

    def _rope(self, T):
        p = torch.arange(self.pos, self.pos + T, dtype=torch.float32)
        f = torch.outer(p, self.inv_freq)
        emb = torch.cat([f, f], -1)
        return (emb.cos() * self.att_scale)[None, None], (emb.sin() * self.att_scale)[None, None]

    @staticmethod
    def _rot(x):
        h = x.shape[-1] // 2
        return torch.cat([-x[..., h:], x[..., :h]], -1)

    def reset(self, B, maxlen):
        nl = len(self.layers)
        self.k = torch.zeros(nl, B, self.nkv, maxlen, self.hd)
        self.v = torch.zeros(nl, B, self.nkv, maxlen, self.hd)
        self.pos = 0

    @torch.inference_mode()
    def __call__(self, x):
        B, T, D = x.shape
        cos, sin = self._rope(T)
        p0, p1 = self.pos, self.pos + T
        nh, nkv, hd = self.nh, self.nkv, self.hd
        for i, L in enumerate(self.layers):
            h = self._rms(x, L["ln1"])
            qkv = self._lin(h, L["qkv"])
            q = qkv[..., : nh * hd].view(B, T, nh, hd).transpose(1, 2)
            k = qkv[..., nh * hd: (nh + nkv) * hd].view(B, T, nkv, hd).transpose(1, 2)
            v = qkv[..., (nh + nkv) * hd:].view(B, T, nkv, hd).transpose(1, 2)
            q = q * cos + self._rot(q) * sin
            k = k * cos + self._rot(k) * sin
            self.k[i, :, :, p0:p1] = k
            self.v[i, :, :, p0:p1] = v
            a = F.scaled_dot_product_attention(q, self.k[i, :, :, :p1], self.v[i, :, :, :p1], is_causal=(T > 1))
            x = x + self._lin(a.transpose(1, 2).reshape(B, T, nh * hd), L["o"])
            h = self._rms(x, L["ln2"])
            gu = self._lin(h, L["gu"])
            g, u = gu.chunk(2, dim=-1)
            x = x + self._lin(F.silu(g) * u, L["down"])
        self.pos = p1
        return self._rms(x, self.norm)


class Engine:
    def __init__(self, ckpt: str | Path, threads: int = 4, quiet: bool = True, fast: bool = True,
                 t3_weights: str = "fp32"):
        torch.set_num_threads(threads)
        try:
            torch.set_num_interop_threads(1)
        except RuntimeError:
            pass
        if quiet:
            os.environ.setdefault("TQDM_DISABLE", "1")
            import logging
            logging.getLogger("chatterbox").setLevel(logging.ERROR)
            import warnings
            warnings.filterwarnings("ignore")
        from chatterbox.tts import ChatterboxTTS, Conditionals, punc_norm  # noqa: E402
        from chatterbox.models.t3.modules.cond_enc import T3Cond  # noqa: E402
        self._Conditionals, self._T3Cond, self._punc_norm = Conditionals, T3Cond, punc_norm
        t0 = time.time()
        self.tts = ChatterboxTTS.from_local(str(ckpt), device="cpu")
        self.load_s = time.time() - t0
        self.builtin = self.tts.conds
        self._cache: dict = {}
        wd = {"fp32": torch.float32, "bf16": torch.bfloat16}[t3_weights]
        self.fast = FastLlama(self.tts.t3.tfmr, wd) if fast else None

    # ------------------------------------------------------------------ conds
    def _conds_from_wav(self, path: str):
        """(T3Cond-without-emotion pieces, s3gen ref_dict) for one reference wav."""
        key = ("wav", str(Path(path).resolve()))
        if key in self._cache:
            return self._cache[key]
        import librosa
        from chatterbox.models.s3tokenizer import S3_SR
        tts = self.tts
        wav24, _ = librosa.load(path, sr=SR)
        wav16 = librosa.resample(wav24, orig_sr=SR, target_sr=S3_SR)
        gen = tts.s3gen.embed_ref(wav24[: tts.DEC_COND_LEN], SR, device="cpu")
        plen = tts.t3.hp.speech_cond_prompt_len
        toks, _ = tts.s3gen.tokenizer.forward([wav16[: tts.ENC_COND_LEN]], max_len=plen)
        toks = torch.atleast_2d(toks)
        ve = torch.from_numpy(tts.ve.embeds_from_wavs([wav16], sample_rate=S3_SR)).mean(axis=0, keepdim=True)
        out = (dict(speaker_emb=ve, cond_prompt_speech_tokens=toks), gen)
        self._cache[key] = out
        return out

    def _parts(self, ref: str):
        if ref in (None, "", "builtin"):
            b = self.builtin
            return (dict(speaker_emb=b.t3.speaker_emb, cond_prompt_speech_tokens=b.t3.cond_prompt_speech_tokens),
                    b.gen)
        return self._conds_from_wav(ref)

    def conds(self, v: VoiceSpec):
        t3_src = v.t3_ref if v.t3_ref else v.ref
        t3p, _ = self._parts(t3_src)
        _, gen = self._parts(v.ref)
        t3 = self._T3Cond(speaker_emb=t3p["speaker_emb"],
                          cond_prompt_speech_tokens=t3p["cond_prompt_speech_tokens"],
                          emotion_adv=v.exaggeration * torch.ones(1, 1, 1))
        return self._Conditionals(t3, dict(gen))

    # --------------------------------------------------------------- generate
    @torch.inference_mode()
    def _t3(self, conds, text: str, v: VoiceSpec, max_new: int):
        from transformers.generation.logits_process import (MinPLogitsWarper, RepetitionPenaltyLogitsProcessor,
                                                            TopPLogitsWarper)
        t3 = self.tts.t3
        hp = t3.hp
        tok = self.tts.tokenizer.text_to_tokens(text)
        cfg = float(v.cfg_weight)
        if cfg > 0:
            tok = torch.cat([tok, tok], dim=0)
        tok = F.pad(tok, (1, 0), value=hp.start_text_token)
        tok = F.pad(tok, (0, 1), value=hp.stop_text_token).long()
        B = tok.size(0)
        bos = hp.start_speech_token * torch.ones_like(tok[:, :1])
        # fresh T3Cond each call (prepare_conditioning caches the prompt embedding on the object)
        c = self._T3Cond(speaker_emb=conds.t3.speaker_emb,
                         cond_prompt_speech_tokens=conds.t3.cond_prompt_speech_tokens,
                         emotion_adv=conds.t3.emotion_adv)
        embeds, _ = t3.prepare_input_embeds(t3_cond=c, text_tokens=tok, speech_tokens=bos, cfg_weight=cfg)
        # upstream appends one more BOS embedding (position 0) after the prompt+BOS
        bos_tok = torch.tensor([[hp.start_speech_token]], dtype=torch.long)
        bos_emb = t3.speech_emb(bos_tok) + t3.speech_pos_emb.get_fixed_embedding(0)
        inp = torch.cat([embeds, bos_emb.expand(B, -1, -1)], dim=1)
        tf = t3.tfmr
        if self.fast is not None:
            self.fast.reset(B, inp.shape[1] + max_new + 2)
            h = self.fast(inp)[:, -1:, :]
        else:
            out = tf(inputs_embeds=inp, past_key_values=None, use_cache=True)
            past = out.past_key_values
            h = out.last_hidden_state[:, -1:, :]
        rep = RepetitionPenaltyLogitsProcessor(penalty=float(v.repetition_penalty))
        minp = MinPLogitsWarper(min_p=v.min_p)
        topp = TopPLogitsWarper(top_p=v.top_p)
        gen_ids = bos_tok.clone()
        pred = []
        eos = False
        for i in range(max_new):
            logits_all = t3.speech_head(h)[:, -1, :]
            if cfg > 0:
                cnd, unc = logits_all[0:1], logits_all[1:2]
                logits = cnd + cfg * (cnd - unc)
            else:
                logits = logits_all[0:1]
            logits = rep(gen_ids, logits)
            if v.temperature != 1.0:
                logits = logits / v.temperature
            logits = minp(gen_ids, logits)
            logits = topp(gen_ids, logits)
            nxt = torch.multinomial(torch.softmax(logits, dim=-1), num_samples=1)
            if nxt.item() == hp.stop_speech_token:
                eos = True
                break
            pred.append(nxt)
            gen_ids = torch.cat([gen_ids, nxt], dim=1)
            e = t3.speech_emb(nxt) + t3.speech_pos_emb.get_fixed_embedding(i + 1)
            if self.fast is not None:
                h = self.fast(e.expand(B, -1, -1))
            else:
                out = tf(inputs_embeds=e.expand(B, -1, -1), past_key_values=past, use_cache=True)
                past = out.past_key_values
                h = out.last_hidden_state
        toks = torch.cat(pred, dim=1)[0] if pred else torch.zeros(0, dtype=torch.long)
        return toks, eos

    @torch.inference_mode()
    def generate(self, text: str, v: VoiceSpec, seed: int = 1234, conds=None) -> tuple[np.ndarray, dict]:
        """Returns (float32 mono 24 kHz waveform, info)."""
        from chatterbox.models.s3tokenizer import drop_invalid_tokens
        conds = conds or self.conds(v)
        text = self._punc_norm(text)
        # ~25 speech tokens/s; normal Indonesian ~12-16 chars/s -> ~2 tokens/char
        max_new = int(min(1000, 60 + 4.0 * len(text)))
        info = {}
        torch.manual_seed(seed)
        t0 = time.time()
        toks, eos = self._t3(conds, text, v, max_new)
        info["t3_s"] = time.time() - t0
        info["eos"] = eos
        info["n_tok"] = int(toks.numel())
        toks = drop_invalid_tokens(toks)
        toks = toks[toks < 6561]
        if toks.numel() < 3:
            return np.zeros(int(0.2 * SR), np.float32), dict(info, s3_s=0.0, empty=True)
        torch.manual_seed(seed + 7)
        t1 = time.time()
        wav, _ = self.tts.s3gen.inference(speech_tokens=toks, ref_dict=conds.gen, n_cfm_timesteps=v.cfm_steps)
        wav = wav.squeeze(0).detach().cpu().numpy()
        wav = self.tts.watermarker.apply_watermark(wav, sample_rate=SR)
        info["s3_s"] = time.time() - t1
        return np.asarray(wav, dtype=np.float32), info


def _selftest(ckpt: str, threads: int = 4, wd: str = "fp32") -> None:
    """Compare FastLlama against the HF backbone on a real T3 prompt and time both decode paths."""
    E = Engine(ckpt, threads=threads, fast=True, t3_weights=wd)
    t3 = E.tts.t3
    v = VoiceSpec(cfg_weight=0.5)
    c = E.conds(v)
    tok = E.tts.tokenizer.text_to_tokens("Konvoi berangkat pukul enam. Lewat mana?")
    tok = torch.cat([tok, tok], 0)
    tok = F.pad(F.pad(tok, (1, 0), value=t3.hp.start_text_token), (0, 1), value=t3.hp.stop_text_token).long()
    bos = t3.hp.start_speech_token * torch.ones_like(tok[:, :1])
    with torch.inference_mode():
        emb, _ = t3.prepare_input_embeds(t3_cond=c.t3, text_tokens=tok, speech_tokens=bos, cfg_weight=0.5)
        steps = [torch.randn(2, 1, emb.shape[-1]) * 0.1 for _ in range(40)]
        o = t3.tfmr(inputs_embeds=emb, use_cache=True)
        past, ref = o.past_key_values, [o.last_hidden_state[:, -1]]
        t0 = time.time()
        for e in steps:
            o = t3.tfmr(inputs_embeds=e, past_key_values=past, use_cache=True)
            past = o.past_key_values
            ref.append(o.last_hidden_state[:, -1])
        t_hf = (time.time() - t0) / len(steps)
        E.fast.reset(2, emb.shape[1] + 64)
        got = [E.fast(emb)[:, -1]]
        t0 = time.time()
        for e in steps:
            got.append(E.fast(e)[:, -1])
        t_fast = (time.time() - t0) / len(steps)
        dl = max((t3.speech_head(a) - t3.speech_head(b)).abs().max().item() for a, b in zip(ref, got))
    print(f"[{wd}] max |logit diff| HF vs fast = {dl:.2e}; ms/step HF {t_hf*1000:.1f}  fast {t_fast*1000:.1f}")


if __name__ == "__main__":
    import sys
    if len(sys.argv) >= 3 and sys.argv[1] == "--selftest":
        _selftest(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 4, sys.argv[4] if len(sys.argv) > 4 else "fp32")
