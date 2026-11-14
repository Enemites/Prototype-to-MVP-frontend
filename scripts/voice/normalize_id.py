#!/usr/bin/env python3
"""Indonesian display text -> speakable text, for TTS baking.

Pure Python (stdlib only). Used by bake.py before synthesis; the TTS model
(Chatterbox-TTS-Indonesian) does not normalise anything itself and garbles
digits, %, Rp, units and acronyms.

    from normalize_id import normalize
    normalize("Kas tersisa Rp 380 jt, frekuensi 49,98 Hz!")
    -> "Kas tersisa tiga ratus delapan puluh juta rupiah, frekuensi empat puluh
        sembilan koma sembilan delapan hertz."

CLI:
    python normalize_id.py "teks ..."        print the normalised text
    python normalize_id.py --test            run the self-test
    python normalize_id.py --file lines.json print text -> normalised for a lines file

Extending: pronunciation fixes live in the dictionaries below (LEX_WORDS,
LEX_SPELL, ABBREV, PHRASES, UNITS, SEG_WORDS). Keys are matched as whole
tokens, case-sensitively unless noted.
"""
from __future__ import annotations

import json
import re
import sys
import unicodedata

# --------------------------------------------------------------------------
# Lexicon (edit me)
# --------------------------------------------------------------------------

# Acronyms / tokens read as words (case-sensitive token -> spoken form).
LEX_WORDS = {
    "RISC-V": "risk lima",
    "SCADA": "skada",
    "QRIS": "kris",
    "SAR": "sar",
    "DIN": "din",
    "DOUT": "de out",
    "IoT": "ai o ti",
    "AC": "a se",
    "NASA": "nasa",
    "COVID": "kovid",
    "BUMN": "be u em en",
    "OK": "oke",
    "Ok": "oke",
    "WhatsApp": "wotsap",
    "DevOps": "dev ops",
    # English acronyms Indonesians say with English letter names
    "CEO": "si i o", "CTO": "si ti o", "CFO": "si ef o", "COO": "si o o",
    "QA": "kiu e", "PR": "pi ar", "PO": "pi o", "CI": "si ai",
    "CSV": "si es vi", "ECO": "i si o", "GMV": "ji em vi",
}

# Acronyms always spelled with Indonesian letter names (unknown ALL-CAPS 2-5
# letter tokens are spelled too; list mixed-case ones and >5-letter ones here).
LEX_SPELL = {
    "PLTS", "PLTU", "PLTA", "PLTD", "PLN", "IGD", "ICU", "SRE",
    "STA", "ALU", "SSO", "PDF", "API", "UMKM", "KM", "BBM", "DBD", "HR", "MoM", "IP", "CPU", "ID",
    "RS", "BPBD", "SLA", "TPS", "PLL", "KPI", "OTP", "UI", "UX",
    "BPJS", "SOP", "GPU", "RAM", "SMS", "GPS", "DPR", "TNI", "POLRI", "BMKG", "OJK", "BI", "KTP",
    "NIK", "SIM", "ATM", "PIN", "URL", "VIP", "MVP", "QC", "CS", "IT", "PT", "CV", "TV", "SS",
}

# Abbreviations (case-sensitive whole token, optional trailing '.').
ABBREV = {
    "dll": "dan lain-lain", "dsb": "dan sebagainya", "dst": "dan seterusnya", "yg": "yang",
    "tdk": "tidak", "dgn": "dengan", "utk": "untuk", "krn": "karena", "sdh": "sudah", "blm": "belum",
    "vs": "lawan", "No": "nomor", "no": "nomor", "Jl": "jalan", "hlm": "halaman", "Dr": "doktor",
    "Ir": "insinyur", "Kab": "kabupaten", "Kec": "kecamatan",
}

# Literal phrase overrides applied first (exact substring, case-sensitive).
PHRASES = {
    "1:1 dengan": "empat mata dengan",
    "24/7": "dua puluh empat jam",
}

# Units: only expanded right after a number. Case-sensitive.
UNITS = {
    "%": "persen",
    "MW": "megawatt", "mW": "miliwatt", "kW": "kilowatt", "GW": "gigawatt",
    "kWh": "kilowatt jam", "MWh": "megawatt jam", "GWh": "gigawatt jam",
    "kV": "kilovolt",
    "GHz": "gigahertz", "MHz": "megahertz", "kHz": "kilohertz", "Hz": "hertz",
    "km": "kilometer", "cm": "sentimeter", "mm": "milimeter",
    "kl": "kiloliter", "kL": "kiloliter", "ml": "mililiter", "mL": "mililiter", "liter": "liter",
    "kg": "kilogram", "ton": "ton", "ha": "hektare",
    "°C": "derajat celsius", "° C": "derajat celsius", "℃": "derajat celsius", "°": "derajat",
    "jam": "jam", "mnt": "menit", "dtk": "detik",
    "ms": "milidetik", "ns": "nanodetik", "ps": "pikodetik",
    "GB": "gigabait", "MB": "megabait", "TB": "terabait",
    "Mbps": "megabit per detik", "kbps": "kilobit per detik",
    "jt": "juta", "rb": "ribu", "rbu": "ribu", "rb rec": "ribu data",
    "TPS": "transaksi per detik",  # bare "TPS" stays spelled (polling station)
}
# single-letter units: only when glued to the number ("5m", "220V")
UNITS_TIGHT = {"m": "meter", "g": "gram", "l": "liter", "L": "liter", "W": "watt", "V": "volt", "A": "ampere",
               "s": "detik", "x": "kali", "×": "kali"}

# Vocabulary for splitting hashtags / handles ("#listrikpadam" -> "listrik padam").
SEG_WORDS = set("""
listrik padam mati nyala banjir longsor gempa macet jalan tol kota desa pasar harga murah mahal promo
diskon gratis ongkir kirim kurir paket resi lacak toko jaya maju makmur sejahtera indonesia jakarta
bandung surabaya bali jawa sumatra kalimantan aman cepat lambat baru lama sales tim kerja kantor
rapat bos ceo umkm usaha kecil menengah warga rakyat bantuan posko darurat siaga bencana cuaca hujan
angin badai panas air bersih bersama kita kami kamu semua satu dua tiga hari ini besok malam pagi
sore siang bisa tidak ada untuk dari dan di ke yang gudang ku mu nya trending viral berita info
update rilis app aplikasi layanan pelanggan tolong bantu protes demo mogok buruh kirimin gudangku
""".split())
SEG_SPOKEN = {"umkm": "u em ka em", "ceo": "si i o"}

# --------------------------------------------------------------------------
# Numbers
# --------------------------------------------------------------------------
_ONES = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan"]
_SCALES = [(10**12, "triliun"), (10**9, "miliar"), (10**6, "juta")]


def terbilang(n: int) -> str:
    """Integer -> Indonesian words."""
    if n < 0:
        return "minus " + terbilang(-n)
    if n < 10:
        return _ONES[n]
    if n == 10:
        return "sepuluh"
    if n == 11:
        return "sebelas"
    if n < 20:
        return _ONES[n - 10] + " belas"
    if n < 100:
        t, o = divmod(n, 10)
        return _ONES[t] + " puluh" + ("" if o == 0 else " " + _ONES[o])
    if n < 1000:
        h, r = divmod(n, 100)
        return ("seratus" if h == 1 else _ONES[h] + " ratus") + ("" if r == 0 else " " + terbilang(r))
    if n < 10**6:
        th, r = divmod(n, 1000)
        return ("seribu" if th == 1 else terbilang(th) + " ribu") + ("" if r == 0 else " " + terbilang(r))
    for scale, name in _SCALES:
        if n >= scale:
            q, r = divmod(n, scale)
            if q >= 1000 and scale == 10**12:
                break
            return terbilang(q) + " " + name + ("" if r == 0 else " " + terbilang(r))
    return digits(str(n))


def digits(s: str) -> str:
    return " ".join(_ONES[int(d)] for d in s if d.isdigit())


def int_words(s: str) -> str:
    """'06' -> 'enam'; '0812' -> digit by digit; very long -> digit by digit."""
    s = s.strip()
    if len(s) > 15 or (len(s) >= 3 and s.startswith("0")):
        return digits(s)
    return terbilang(int(s))


def ordinal(n: int) -> str:
    return "pertama" if n == 1 else "ke" + terbilang(n)


def num_words(s: str) -> str:
    """'49,98' -> '... koma sembilan delapan'; '2.1' -> 'dua titik satu'; '1500' -> words."""
    if "," in s:
        a, b = s.split(",", 1)
        return int_words(a or "0") + " koma " + digits(b)
    if "." in s:
        parts = s.split(".")
        return " titik ".join(int_words(p) if len(p) <= 2 or not p.startswith("0") else digits(p) for p in parts)
    return int_words(s)


LETTERS = {"a": "a", "b": "be", "c": "ce", "d": "de", "e": "e", "f": "ef", "g": "ge", "h": "ha", "i": "i",
           "j": "je", "k": "ka", "l": "el", "m": "em", "n": "en", "o": "o", "p": "pe", "q": "ki", "r": "er",
           "s": "es", "t": "te", "u": "u", "v": "ve", "w": "we", "x": "eks", "y": "ye", "z": "zet"}


def spell(tok: str) -> str:
    out = []
    for ch in tok:
        if ch.isalpha() and ch.lower() in LETTERS:
            out.append(LETTERS[ch.lower()])
        elif ch.isdigit():
            out.append(_ONES[int(ch)])
    return " ".join(out)


def segment(word: str) -> str:
    """Split a lowercase run-together word using SEG_WORDS; unchanged if it doesn't split cleanly."""
    w = word.lower()
    vocab = SEG_WORDS | set(SEG_SPOKEN)
    best = [None] * (len(w) + 1)
    best[0] = []
    for i in range(1, len(w) + 1):
        for j in range(max(0, i - 14), i):
            if best[j] is not None and w[j:i] in vocab:
                cand = best[j] + [w[j:i]]
                if best[i] is None or len(cand) < len(best[i]):
                    best[i] = cand
    parts = best[len(w)]
    if not parts:
        return SEG_SPOKEN.get(w, word)
    return " ".join(SEG_SPOKEN.get(p, p) for p in parts)


# --------------------------------------------------------------------------
# Normaliser
# --------------------------------------------------------------------------
_NUM = r"\d+(?:[.,]\d+)*"
_PRE_TIME = re.compile(r"\b(pukul|Pukul|jam|Jam)\s+(\d{1,2})[.:](\d{2})(?![\d])")
_TIME = re.compile(r"(?<![\d.,:])(\d{1,2})[.:](\d{2})(?![\d]|[.,:]\d)")
_CAMPAIGN = re.compile(r"(?<![\d.,])(9\.9|10\.10|11\.11|12\.12)(?![\d]|[.,]\d)")
_VERSION = re.compile(r"\b(rilis|Rilis|versi|Versi|build|Build|update|Update)\s+(\d+(?:\.\d+)+)")
_VPREFIX = re.compile(r"(?<![A-Za-z0-9])v(\d+(?:\.\d+)*)\b")
_THOUSANDS = re.compile(r"(?<![\d.,])\d{1,3}(?:\.\d{3})+(?![\d]|\.\d)")
_RANGE = re.compile(r"(?<![\w.,])(\d+(?:[.,:]\d+)?)\s?[–—-]\s?(\d+(?:[.,:]\d+)?)(?![\d])")
_MONEY = re.compile(r"\bRp\.?\s?(\d+(?:[.,]\d+)?)(?:\s?(jt|juta|rb|ribu|M|miliar|T|triliun)\b)?")
_SCALE = {"jt": "juta", "juta": "juta", "rb": "ribu", "ribu": "ribu", "M": "miliar", "miliar": "miliar",
          "T": "triliun", "triliun": "triliun"}
_SIGNED_PCT = re.compile(r"(?<![\w.,])([+−-])\s?(\d+(?:[.,]\d+)?)\s?%")
_SIGNED = re.compile(r"(?<![\w.,)])([+−])\s?(?=\d)")
_MINUS_ASCII = re.compile(r"(?:(?<=^)|(?<=[\s(]))-(?=\d)")
_MULT_POST = re.compile(r"(\d+)\s?[x×](?![A-Za-z0-9])")
_MULT_PRE = re.compile(r"(?<![A-Za-z0-9])×\s?(\d+)")
_ORD = re.compile(r"\bke-?(\d+)\b")
_BUS = re.compile(r"\[(\d+):(\d+)\]")
_RATIO = re.compile(r"(?<![\d.,])(\d+):(\d+)(?![\d])")
_PLATE = re.compile(r"\b([A-Z]{1,2})\s(\d{3,4})(?:\s([A-Z]{1,3}))?\b")
_PLATE_SKIP = {"KM", "RT", "RW", "NO", "PT"}
_LETNUM = re.compile(r"(?<![A-Za-z0-9])([A-Za-z]{1,3})-?(\d+)\b")
_NUMLET = re.compile(r"(?<![A-Za-z0-9.,])(\d+)([A-Z]{1,3})\b")
_DASHNUM = re.compile(r"([A-Za-z])-(\d+)\b")
_HASHTAG = re.compile(r"(?<![\w&])#([A-Za-z][\w]*)")
_HASHNUM = re.compile(r"(?<![\w&])#(\d+)")
_MENTION = re.compile(r"(?<![\w.])@([A-Za-z0-9_]+)")
_TOKEN = re.compile(r"[A-Za-z][A-Za-z]*(?:-[A-Za-z]+)*")


def _unit_regex():
    keys = sorted(UNITS, key=len, reverse=True)
    loose = "|".join(re.escape(k) for k in keys)
    tight = "|".join(re.escape(k) for k in UNITS_TIGHT)
    return (re.compile(r"(\d+(?:[.,]\d+)?)\s?(" + loose + r")(?![A-Za-z0-9])"),
            re.compile(r"(\d+(?:[.,]\d+)?)(" + tight + r")(?![A-Za-z0-9])"))


def _time_words(h: int, m: int) -> str:
    if h == 0 and m == 0:
        return "dua belas malam"
    return terbilang(h) + ("" if m == 0 else " lewat " + terbilang(m))


def _sub_pre_time(mt):
    h, m = int(mt.group(2)), int(mt.group(3))
    if h > 24 or m > 59:
        return mt.group(0)
    return f"{mt.group(1)} {_time_words(h, m)}"


def _sub_time(mt):
    h, m = int(mt.group(1)), int(mt.group(2))
    if h > 24 or m > 59:
        return mt.group(0)
    return f" pukul {_time_words(h, m)} "


def _acronym(tok: str) -> str | None:
    if tok in LEX_WORDS:
        return LEX_WORDS[tok]
    if tok in LEX_SPELL:
        return spell(tok)
    if tok in ABBREV:
        return ABBREV[tok]
    if tok.isupper() and tok.isalpha():
        if 2 <= len(tok) <= 5:
            return spell(tok)
        if len(tok) == 1:
            return LETTERS.get(tok.lower(), tok)
        return tok.lower()  # long shouted words: "DARURAT" -> "darurat"
    return None


def _sub_token(mt):
    tok = mt.group(0)
    r = _acronym(tok)
    if r is not None:
        return r
    # acronym with Indonesian clitic/suffix: "BBM-nya" -> "be be emnya"
    m = re.fullmatch(r"([A-Za-z]+)-(nya|ku|mu|lah|kah|an)", tok)
    if m:
        r = _acronym(m.group(1))
        if r is not None and m.group(1) not in ABBREV:
            return r + m.group(2)
    if "-" in tok:
        parts = tok.split("-")
        sep = " " if any(p.isupper() or p in LEX_SPELL for p in parts) else "-"
        return sep.join(_acronym(p) or p for p in parts)
    return tok


def normalize(text: str) -> str:
    s = unicodedata.normalize("NFC", text)
    s = re.sub(r"[​-‍﻿]", "", s)
    s = re.sub(r"[    ]", " ", s)
    s = s.replace("‐", "-").replace("‑", "-")
    for k, v in PHRASES.items():
        s = s.replace(k, v)
    # quotes (keep in-word apostrophes)
    s = re.sub(r"[“”„‟\"«»]", "", s)
    s = re.sub(r"(?<![A-Za-z])['‘’]|['‘’](?![A-Za-z])", "", s)
    s = s.replace("’", "'").replace("‘", "'")
    # emoji / pictographs
    s = re.sub(r"[\U0001F000-\U0001FAFF☀-➿]", " ", s)
    # lexicon words that contain punctuation/digits must win early
    for k in sorted(LEX_WORDS, key=len, reverse=True):
        if not k.isalpha():
            s = re.sub(r"(?<![A-Za-z0-9])" + re.escape(k) + r"(?![A-Za-z0-9])", LEX_WORDS[k], s)
    # hashtags / mentions
    s = _HASHNUM.sub(lambda m: "nomor " + m.group(1), s)
    s = _HASHTAG.sub(lambda m: "tagar " + segment(m.group(1)), s)
    s = _MENTION.sub(lambda m: "at " + segment(m.group(1)), s)
    # bus notation DIN[31:0]
    s = _BUS.sub(lambda m: f" {m.group(1)} sampai {m.group(2)} ", s)
    # money
    def _money(m):
        scale = _SCALE.get(m.group(2) or "", "")
        num = m.group(1)
        if re.fullmatch(r"\d{1,3}(?:\.\d{3})+", num):
            num = num.replace(".", "")
        return f"{num_words(num)}{' ' + scale if scale else ''} rupiah"
    s = re.sub(r"\bRp\.?\s?(\d{1,3}(?:\.\d{3})+)(?![\d,])", lambda m: f"{int_words(m.group(1).replace('.', ''))} rupiah", s)
    s = _MONEY.sub(_money, s)
    s = re.sub(r"\bRp\b\.?", "rupiah", s)
    s = re.sub(r"(?:US)?\$\s?(\d+(?:[.,]\d+)?)", lambda m: f"{num_words(m.group(1))} dolar", s)
    # signed percentages, plus/minus, comparators
    s = _SIGNED_PCT.sub(lambda m: ("naik " if m.group(1) == "+" else "turun ") + m.group(2) + " %", s)
    s = _SIGNED.sub(lambda m: "plus " if m.group(1) == "+" else "minus ", s)
    s = _MINUS_ASCII.sub("minus ", s)
    s = s.replace("±", " sekitar ").replace("≈", " sekitar ")
    s = re.sub(r"~\s?(?=\d)", "sekitar ", s)
    s = s.replace("≥", " minimal ").replace("⩾", " minimal ").replace("≤", " maksimal ").replace("⩽", " maksimal ")
    s = re.sub(r"\s>\s?(?=\d)", " lebih dari ", s)
    s = re.sub(r"\s<\s?(?=\d)", " kurang dari ", s)
    s = re.sub(r"\s=\s", " sama dengan ", s)
    # multipliers, ordinals
    s = _MULT_POST.sub(lambda m: m.group(1) + " kali", s)
    s = _MULT_PRE.sub(lambda m: m.group(1) + " kali", s)
    s = _ORD.sub(lambda m: ordinal(int(m.group(1))), s)
    # numeric ranges "06–10", "2–8 °C", "06.00–10.00"
    s = _RANGE.sub(lambda m: f"{m.group(1)} sampai {m.group(2)}", s)
    # versions and clock times
    s = _VERSION.sub(lambda m: m.group(1) + " " + " titik ".join(int_words(p) for p in m.group(2).split(".")), s)
    s = _VPREFIX.sub(lambda m: "ve " + " titik ".join(int_words(p) for p in m.group(1).split(".")), s)
    s = _PRE_TIME.sub(_sub_pre_time, s)
    s = _CAMPAIGN.sub(lambda m: " ".join(int_words(p) for p in m.group(1).split(".")), s)
    s = _TIME.sub(_sub_time, s)
    s = re.sub(r"\b(pukul|Pukul)\s+(\d{1,2})(?![\d.,:])", lambda m: f"{m.group(1)} {int_words(m.group(2))}", s)
    # thousands separators
    s = _THOUSANDS.sub(lambda m: m.group(0).replace(".", ""), s)
    # ratios 50:50
    s = _RATIO.sub(lambda m: f"{int_words(m.group(1))} banding {int_words(m.group(2))}", s)
    # vehicle plates "B 9055 XYZ"
    def _plate(m):
        if m.group(1) in _PLATE_SKIP or m.group(1) in LEX_WORDS:
            return m.group(0)
        tail = (" " + spell(m.group(3))) if m.group(3) else ""
        return f"{spell(m.group(1))} {digits(m.group(2))}{tail}"
    s = _PLATE.sub(_plate, s)
    # units after numbers
    loose, tight = _unit_regex()
    s = tight.sub(lambda m: f"{num_words(m.group(1))} {UNITS_TIGHT[m.group(2)]}", s)
    s = loose.sub(lambda m: f"{num_words(m.group(1))} {UNITS[m.group(2)]}", s)
    s = re.sub(r"(meter|kilometer|kilogram|liter|kiloliter|watt|kilowatt|megawatt|gram|ton|rupiah|ribu|juta"
               r"|persen|derajat celsius)\s?/\s?(?=[a-z])", r"\1 per ", s)
    s = re.sub(r"\bkm\s?(?=\d)", "kilometer ", s)
    # mixed letter+digit tokens: p95, P2, T10, D1, NX-R1, Elang-2, 4G
    def _letnum(m):
        let, num = m.group(1), m.group(2)
        if let.islower() and len(let) > 1:
            return m.group(0)
        if let == "p" or len(num) >= 3:
            nw = digits(num)
        else:
            nw = int_words(num)
        return f"{spell(let)} {nw}"
    s = _NUMLET.sub(lambda m: f"{int_words(m.group(1))} {spell(m.group(2))}", s)
    s = _LETNUM.sub(_letnum, s)
    s = _DASHNUM.sub(lambda m: f"{m.group(1)} {int_words(m.group(2))}", s)
    # decimals and remaining integers
    s = re.sub(r"(\d+),(\d+)", lambda m: " " + num_words(m.group(0)) + " ", s)
    s = re.sub(r"(\d+)\.(\d+)", lambda m: " " + num_words(m.group(0)) + " ", s)
    s = re.sub(r"(\d+)-an\b", lambda m: int_words(m.group(1)) + "an", s)
    s = re.sub(r"\d+", lambda m: " " + int_words(m.group(0)) + " ", s)
    # acronyms / abbreviations / shouted words
    s = re.sub(r"\b(" + "|".join(re.escape(k) for k in ABBREV) + r")\.(?=\s+[a-z0-9])", r"\1", s)
    s = _TOKEN.sub(_sub_token, s)
    # symbols
    s = s.replace("→", " ke ").replace("->", " ke ").replace("⇒", " lalu ")  # A → B: from A to B
    # placeholder symbols (platform packs): "metrik α", "Butir 1′"
    s = s.replace("α", " alfa ").replace("β", " beta ").replace("γ", " gama ").replace("δ", " delta ")
    s = s.replace("′", " aksen ")
    s = s.replace("·", ", ").replace("•", ", ").replace("|", ", ")
    s = re.sub(r"(?<=[A-Za-z])[–—](?=[A-Za-z])", " ", s)     # Jawa–Bali, email–sandi
    s = re.sub(r"\s*[—–]\s*", ", ", s)
    s = re.sub(r"\s+-\s+", ", ", s)
    s = s.replace("…", ", ").replace("...", ", ")
    s = re.sub(r"[!¡]+", ".", s)
    s = re.sub(r"\?\.+", "?", s)
    s = s.replace("&", " dan ").replace("%", " persen ").replace("°", " derajat ").replace("+", " plus ")
    s = re.sub(r"(?<=[A-Za-z])\s*/\s*(?=[A-Za-z])", " atau ", s)
    s = re.sub(r"[()\[\]{}]", ", ", s)
    s = re.sub(r"[:;]", ",", s)
    s = re.sub(r"[#*_^`<>=~@\\/]", " ", s)
    # tidy
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"\s+([,.?])", r"\1", s)
    s = re.sub(r"([,.?])(?=[A-Za-z])", r"\1 ", s)
    s = re.sub(r",(\s*,)+", ",", s)
    s = re.sub(r"[,]\s*([.?])", r"\1", s)
    s = re.sub(r"([.?])\s*,", r"\1", s)
    s = re.sub(r"\.(\s*\.)+", ".", s)
    s = s.strip(" ,")
    if not s:
        return s
    s = s[0].upper() + s[1:]
    s = re.sub(r"([.?]\s+)([a-z])", lambda m: m.group(1) + m.group(2).upper(), s)
    if s[-1] not in ".?":
        s += "."
    return s


def speak_key(text: str) -> str:
    """Lowercase, punctuation-free form of normalize(text) (ASR reference)."""
    s = normalize(text).lower()
    s = re.sub(r"[^a-z0-9\s'-]", " ", s).replace("-", " ")
    return re.sub(r"\s+", " ", s).strip()


# --------------------------------------------------------------------------
# Self-test
# --------------------------------------------------------------------------
# The 8 bake-off lines (V/lines.json): expected = their `ref` field, except two
# deliberate, spec-mandated differences noted inline.
_TEST_BAKEOFF = [
    ("Matahari terbenam, PLTS meredup, beban rumah tangga naik. Tiga jam sampai beban turun, jangan biarkan satu pun kelaparan.",
     # ref has raw "plts"; spec: PLTS is spelled out
     "matahari terbenam pe el te es meredup beban rumah tangga naik tiga jam sampai beban turun jangan biarkan satu pun kelaparan"),
    ("Darurat! Genset rumah sakit Harapan gagal. Kebutuhan rumah sakit naik seratus dua puluh lima megawatt.",
     "darurat genset rumah sakit harapan gagal kebutuhan rumah sakit naik seratus dua puluh lima megawatt"),
    ("Diam juga keputusan. Biasanya yang paling mahal.", "diam juga keputusan biasanya yang paling mahal"),
    ("Tunggu laporan saya tiga puluh menit. Jalur bukit mungkin longsor.",
     "tunggu laporan saya tiga puluh menit jalur bukit mungkin longsor"),
    ("Kota tetap menyala, dengan beberapa lubang gelap.", "kota tetap menyala dengan beberapa lubang gelap"),
    ("Konvoi berangkat pukul enam. Lewat mana?", "konvoi berangkat pukul enam lewat mana"),
    ("Terkunci! Permukiman terkunci di target.", "terkunci permukiman terkunci di target"),
    ("Gudangku banting harga 40% di Kota Raya. Kas tersisa Rp 380 jt, frekuensi 49,98 Hz.",
     # ref says "rupiah tiga ratus delapan puluh juta"; spec: "... juta rupiah"
     "gudangku banting harga empat puluh persen di kota raya kas tersisa tiga ratus delapan puluh juta rupiah "
     "frekuensi empat puluh sembilan koma sembilan delapan hertz"),
]

# Tricky lines picked from lines-inventory.json (+ the spec examples).
_TEST_TRICKY = [
    ("Suhu kargo naik 2 °C — pendingin bekerja keras.", "Suhu kargo naik dua derajat celsius, pendingin bekerja keras."),
    ("Rantai dingin 2–8 °C.", "Rantai dingin dua sampai delapan derajat celsius."),
    ("Tronton dilarang masuk pusat kota 06–10", "Tronton dilarang masuk pusat kota enam sampai sepuluh."),
    ("Uji beban terakhir: p99 naik 40% di 2× trafik.",
     "Uji beban terakhir, pe sembilan sembilan naik empat puluh persen di dua kali trafik."),
    ("p95 checkout naik ke 1,8 detik dan uptime turun. Kamu punya 30 menit sebelum promo jam 12.",
     "Pe sembilan lima checkout naik ke satu koma delapan detik dan uptime turun. Kamu punya tiga puluh menit "
     "sebelum promo jam dua belas."),
    ("Inti RISC-V kecil untuk sensor IoT", "Inti risk lima kecil untuk sensor ai o ti."),
    ("Crosstalk di DIN[31:0]. Integritas sinyal pad turun ke 45%.",
     "Crosstalk di din tiga puluh satu sampai nol. Integritas sinyal pad turun ke empat puluh lima persen."),
    ("B 9055 mogok di KM 34 dengan vaksin dan daging beku di manifest. Armada berangkat 05.30.",
     "Be sembilan nol lima lima mogok di ka em tiga puluh empat dengan vaksin dan daging beku di manifest. "
     "Armada berangkat pukul lima lewat tiga puluh."),
    ("Twitter: #listrikpadam mulai trending", "Twitter, tagar listrik padam mulai trending."),
    ("@umkmjaya memuji fitur lacak resi di X", "At u em ka em jaya memuji fitur lacak resi di eks."),
    ("Ruas pesisir bisa ditutup sebelum hub — 50:50.",
     "Ruas pesisir bisa ditutup sebelum hub, lima puluh banding lima puluh."),
    ("+30% kapasitas saluran Gardu Utara → penstabil. Kabel memanas.",
     "Naik tiga puluh persen kapasitas saluran Gardu Utara ke penstabil. Kabel memanas."),
    ("Harga −30%.", "Harga turun tiga puluh persen."),
    ("Koneksi baru message bus → Bank mitra A (−40 jt).",
     "Koneksi baru message bus ke Bank mitra a, minus empat puluh juta."),
    ("Kumpulkan Rp 2,5 M dari angel lama dengan valuasi datar.",
     "Kumpulkan dua koma lima miliar rupiah dari angel lama dengan valuasi datar."),
    ("Bagi Rp 1,2 M untuk 90 hari ke depan.", "Bagi satu koma dua miliar rupiah untuk sembilan puluh hari ke depan."),
    ("Kamu memimpin Kirimin — aplikasi yang menghubungkan 1.200 UMKM dengan kurir lokal.",
     "Kamu memimpin Kirimin, aplikasi yang menghubungkan seribu dua ratus u em ka em dengan kurir lokal."),
    ("Pukul 11.10 kampanye 11.11 dimulai: persetujuan harus lebih cepat.",
     "Pukul sebelas lewat sepuluh kampanye sebelas sebelas dimulai, persetujuan harus lebih cepat."),
    ("Jumat, 23.10.", "Jumat, pukul dua puluh tiga lewat sepuluh."),
    ("Rute bukit menambah 3 jam — mustahil tiba sebelum 18.00.",
     "Rute bukit menambah tiga jam, mustahil tiba sebelum pukul delapan belas."),
    ("Data center bank menaikkan standar: respons ≥ 1,15, kualitas ≥ 92%.",
     "Data center bank menaikkan standar, respons minimal satu koma satu lima, kualitas minimal sembilan puluh dua "
     "persen."),
    ("Sintesis pohon clock ulang: skew harus ≤ 12 ps, clock dituntut lebih bersih.",
     "Sintesis pohon clock ulang, skew harus maksimal dua belas pikodetik, clock dituntut lebih bersih."),
    ("QA menemukan bug di alur pembayaran pada hari ke-7; diperbaiki dalam sehari.",
     "Kiu e menemukan bug di alur pembayaran pada hari ketujuh, diperbaiki dalam sehari."),
    ("Gudangku raise 3x lipat", "Gudangku raise tiga kali lipat."),
    ("Tiket ×3.", "Tiket tiga kali."),
    ("Catat pemakaian BBM-nya, ya.", "Catat pemakaian be be emnya, ya."),
    ("Rute bukit butuh 5,2 kL; depo hanya punya 4 kL.",
     "Rute bukit butuh lima koma dua kiloliter, depo hanya punya empat kiloliter."),
    ("Engkel tidak boleh muatan > 4 ton", "Engkel tidak boleh muatan lebih dari empat ton."),
    ("Checkout baru ditunda ke v3.1.", "Checkout baru ditunda ke ve tiga titik satu."),
    ("Checkout melambat sejak rilis 4.12", "Checkout melambat sejak rilis empat titik dua belas."),
    ("Pesan kedua masuk: \"Ada update?\" — kepercayaan reviewer turun.",
     "Pesan kedua masuk, Ada update? Kepercayaan reviewer turun."),
    ("Perintah biasa: P2 bergerak ke D1 dan merebutnya.", "Perintah biasa, pe dua bergerak ke de satu dan merebutnya."),
    ("NX-R1: tutup timing datapath sebelum ECO freeze", "En eks er satu, tutup timing datapath sebelum i si o freeze."),
    ("Suhu 38°C. Semua orang menyalakan AC.", "Suhu tiga puluh delapan derajat celsius. Semua orang menyalakan a se."),
    ("Jaga Jawa–Bali menyala sampai 21.00.", "Jaga Jawa Bali menyala sampai pukul dua puluh satu."),
    ("Pukul 00.00 flash sale dibuka: trafik aplikasi mobile akan berlipat.",
     "Pukul dua belas malam flash sale dibuka, trafik aplikasi mobile akan berlipat."),
    ("Flash sale dibuka. Aplikasi mobile kini mengirim 4.050 TPS.",
     "Flash sale dibuka. Aplikasi mobile kini mengirim empat ribu lima puluh transaksi per detik."),
    ("412 orang · dapur belum jalan", "Empat ratus dua belas orang, dapur belum jalan."),
    ("−80 jt sekarang · Gudangku tertahan ±8 hari",
     "Minus delapan puluh juta sekarang, Gudangku tertahan sekitar delapan hari."),
    ("Kampanye dimulai. Persetujuan instan kini menuntut kecepatan ≥ 0,95 dan 18 rb rec.",
     "Kampanye dimulai. Persetujuan instan kini menuntut kecepatan minimal nol koma sembilan lima dan delapan belas "
     "ribu data."),
    ("Kalender: 1:1 dengan Raka bergeser lagi", "Kalender, empat mata dengan Raka bergeser lagi."),
    ("Kontraktor mulai mengirim PR; PO memutuskan. Runner CI ditambah.",
     "Kontraktor mulai mengirim pi ar, pi o memutuskan. Runner si ai ditambah."),
    ("ECO freeze. Ekspor CSV ikut, GMV dipantau.", "I si o freeze. Ekspor si es vi ikut, ji em vi dipantau."),
    ("TPS 12 dibuka, 5 rb pemilih.", "Te pe es dua belas dibuka, lima ribu pemilih."),
    ("Zona α cepat aman; γ dan δ turun, β naik.", "Zona alfa cepat aman, gama dan delta turun, beta naik."),
    ("Diganti Butir 1′ yang belum teruji.", "Diganti Butir satu aksen yang belum teruji."),
    ("Stok BBM posko: 4,2 kl, cukup untuk jalur bukit.",
     "Stok be be em posko, empat koma dua kiloliter, cukup untuk jalur bukit."),
    ("Pemakaian 1.500 kWh, frekuensi 2,4 GHz, daya 300 mW.",
     "Pemakaian seribu lima ratus kilowatt jam, frekuensi dua koma empat gigahertz, daya tiga ratus miliwatt."),
    ("Konvoi berangkat 06.00. Lewat mana?", "Konvoi berangkat pukul enam. Lewat mana?"),
    ("Konvoi berangkat pukul 6.", "Konvoi berangkat pukul enam."),
    ("Rp 410 jt untuk 25 kg beras dan 3 ton solar dalam 45 mnt.",
     "Empat ratus sepuluh juta rupiah untuk dua puluh lima kilogram beras dan tiga ton solar dalam empat puluh lima "
     "menit."),
    ("SCADA, SRE, CEO, CTO dan COO rapat soal SSO, PDF dan API untuk IGD, ICU, DBD, HR, MoM, IP, CPU, ID.",
     "Skada, es er e, si i o, si ti o dan si o o rapat soal es es o, pe de ef dan a pe i untuk i ge de, i ce u, "
     "de be de, ha er, em o em, i pe, ce pe u, i de."),
]


def _selftest() -> int:
    fails = 0
    n = 0
    for raw, exp in _TEST_BAKEOFF:
        n += 1
        got = speak_key(raw)
        if got != exp:
            fails += 1
            print(f"FAIL [bakeoff]\n  in : {raw}\n  got: {got}\n  exp: {exp}")
    for raw, exp in _TEST_TRICKY:
        n += 1
        got = normalize(raw)
        if got != exp:
            fails += 1
            print(f"FAIL\n  in : {raw}\n  got: {got}\n  exp: {exp}")
    # nothing un-speakable may survive
    for raw, _ in _TEST_BAKEOFF + _TEST_TRICKY:
        out = normalize(raw)
        bad = re.findall(r"[0-9%#@→·—–≥≤×±\"“”αβγδ′]", out)
        if bad:
            fails += 1
            print(f"FAIL residue {bad!r} in: {out}")
    print(f"{n - fails if fails <= n else 0}/{n} passed" if not fails else f"{fails} failure(s) out of {n} cases")
    return 1 if fails else 0


def main(argv: list[str]) -> int:
    if not argv or argv[0] in ("-h", "--help"):
        print(__doc__)
        return 0
    if argv[0] == "--test":
        return _selftest()
    if argv[0] == "--file":
        data = json.load(open(argv[1], encoding="utf-8"))
        rows = data["lines"] if isinstance(data, dict) else data
        for r in rows:
            t = r.get("text", "")
            n = normalize(t)
            if n.rstrip(".") != t.rstrip(".!"):
                print(f"{t}\n  -> {n}")
        return 0
    print(normalize(" ".join(argv)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
