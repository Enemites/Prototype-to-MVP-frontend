# Limited Evidence Disclosure di EMF

## Ringkasan

`Limited Evidence Disclosure` sebaiknya masuk ke EMF sebagai aturan penentuan konten, bukan sebagai module interaksi frontend.

Alasannya sederhana: yang dibatasi bukan bentuk interaksinya, tetapi informasi yang boleh diketahui user pada kondisi arena tertentu. Frontend bisa menampilkan informasi itu lewat banyak bentuk, misalnya text, data card, bot council, selection, consequence domino, atau interaction lain. Namun keputusan tentang "apa yang boleh dibuka" adalah keputusan EMF.

## Definisi

`Limited Evidence Disclosure` adalah mekanisme EMF untuk menentukan:

- informasi apa yang boleh diberikan kepada user
- informasi apa yang harus ditahan
- seberapa lengkap jawaban AI boleh muncul
- kapan informasi boleh dibuka
- apakah user perlu diberi hint, partial evidence, full explanation, atau penolakan halus
- feature/interaksi apa yang paling cocok untuk membawa informasi tersebut

Dengan kata lain, ini bukan "user menekan probe lalu clue muncul" sebagai mekanisme utama. Itu hanya salah satu kemungkinan UI. Mekanisme utamanya adalah EMF mengatur batas disclosure.

## Bedanya Dengan Arena Dinamis

Arena dinamis berarti situasi arena berubah secara real-time berdasarkan progress user, keputusan user, state tugas, dan evaluasi AI.

Contoh:

- tekanan naik karena user terlalu lama ragu
- module berikutnya berubah karena jawaban user membuka masalah baru
- objective diganti karena user sudah melewati threshold tertentu
- AI membuat situasi baru sesuai performa user

Arena dinamis menjawab pertanyaan:

```text
Apa yang sedang terjadi di arena sekarang?
```

`Limited Evidence Disclosure` menjawab pertanyaan yang lebih spesifik:

```text
Dari semua informasi yang diketahui sistem, bagian mana yang boleh ditampilkan ke user sekarang?
```

Jadi arena dinamis adalah state/world update. Limited disclosure adalah content visibility rule.

## Bedanya Dengan Ask AI

Ask AI adalah kanal user-initiated. User bertanya karena ada istilah sulit, ingin klarifikasi, ingin framing problem, atau ingin menguji asumsi.

Namun saat user bertanya, AI tetap tidak boleh otomatis memberi semua informasi. EMF perlu menentukan batas jawaban.

Contoh:

- user bertanya "jawaban yang benar apa?"
- EMF memutuskan hanya boleh memberi hint, bukan jawaban final
- user bertanya "apa maksud tradeoff ini?"
- EMF boleh memberi definisi dan contoh
- user bertanya "data mana yang paling penting?"
- EMF boleh memberi arah berpikir, tetapi menahan kesimpulan final

Ask AI menjawab pertanyaan:

```text
User sedang menanyakan apa?
```

`Limited Evidence Disclosure` menjawab pertanyaan:

```text
Sejauh mana AI boleh menjawab pertanyaan itu dalam kondisi arena ini?
```

Jadi Ask AI adalah channel inquiry. Limited disclosure adalah rule yang mengontrol isi jawaban.

## Kenapa Bukan Interaction Module Frontend

Jika `limited evidence` dibuat sebagai interaction module khusus, konsepnya menjadi terlalu sempit. Ia akan terlihat seperti satu UI tertentu, padahal secara arsitektur ia harus bisa mempengaruhi banyak interaction.

Contoh:

- Di `text_output`, EMF hanya memberi briefing parsial.
- Di `data`, EMF hanya menampilkan 2 dari 5 metrik.
- Di `selection`, EMF menyembunyikan konsekuensi sebagian option.
- Di `bot_council`, EMF membatasi argumen advisor tertentu.
- Di `consequence_domino`, EMF hanya memberi sebagian domino awal.
- Di Ask AI, EMF menjawab dengan hint, bukan solusi penuh.

Frontend tidak perlu tahu seluruh alasan pedagogis atau aturan visibility. Frontend hanya menerima payload yang sudah diputuskan.

## Posisi Dalam Arsitektur

Secara arsitektur, EMF dapat menghasilkan keputusan disclosure sebelum EFR memilih atau merender feature.

Alur konseptual:

```text
Arena State
  -> EMF evaluates user progress, task context, and learning pressure
  -> EMF decides disclosure scope
  -> EFR maps disclosure output into a concrete interaction feature
  -> Frontend renders the selected module payload
```

EMF bertanggung jawab atas:

- konteks masalah
- tujuan kognitif
- batas bantuan
- tingkat informasi yang boleh dibuka
- timing informasi
- alasan informasi ditahan

EFR bertanggung jawab atas:

- bentuk feature
- module type
- layout interaksi
- cara user memberi respons
- cara output dikirim kembali

Frontend bertanggung jawab atas:

- rendering payload
- local state interaksi
- micro-feedback
- submit output
- tidak mengambil keputusan disclosure sendiri

## Output Konseptual EMF

Ini bukan kontrak backend wajib, tetapi bentuk konseptual yang bisa dipakai dalam dokumen arsitektur:

```json
{
  "disclosure_mode": "partial_hint",
  "allowed_information_scope": ["definition", "constraint", "next_question"],
  "withheld_information_scope": ["final_answer", "optimal_strategy"],
  "reason": "User still needs to frame the problem before receiving direct evidence.",
  "evidence_budget": {
    "level": "limited",
    "max_items": 2
  },
  "recommended_feature": "bot_council",
  "content_payload": {
    "visible_hint": "Look at the resource constraint before choosing scope.",
    "hidden_rationale": "The best option depends on a tradeoff the user has not identified yet."
  }
}
```

Field penting:

- `disclosure_mode`: mode pembukaan informasi.
- `allowed_information_scope`: jenis informasi yang boleh muncul.
- `withheld_information_scope`: jenis informasi yang ditahan.
- `reason`: alasan internal atau debug mengapa informasi dibatasi.
- `evidence_budget`: batas kuantitas evidence/hint.
- `recommended_feature`: feature yang disarankan EFR.
- `content_payload`: konten yang sudah dipotong sesuai batas disclosure.

## Mode Disclosure

Contoh mode yang bisa dipakai:

| Mode | Makna |
|---|---|
| `full_answer` | AI boleh memberi jawaban lengkap |
| `partial_hint` | AI hanya memberi hint atau arah berpikir |
| `bounded_evidence` | AI memberi evidence terbatas |
| `clarifying_question` | AI harus mengembalikan pertanyaan untuk memperbaiki framing |
| `definition_only` | AI hanya menjelaskan istilah |
| `withhold_solution` | AI menahan solusi final |
| `challenge_assumption` | AI menantang asumsi user tanpa memberi jawaban langsung |
| `unlock_after_action` | Informasi baru dibuka setelah user melakukan aksi tertentu |

## Contoh Penerapan

### Saat User Bertanya Terlalu Langsung

User:

```text
Apa jawaban paling benar?
```

EMF:

```json
{
  "disclosure_mode": "withhold_solution",
  "allowed_information_scope": ["hint", "evaluation_criteria"],
  "withheld_information_scope": ["final_answer"],
  "recommended_feature": "text_output"
}
```

Frontend hanya menampilkan jawaban yang sudah dibatasi:

```text
Jangan cari satu jawaban dulu. Bandingkan pilihan dari sisi risiko waktu, dampak user, dan bukti yang tersedia.
```

### Saat User Butuh Istilah

User:

```text
Maksudnya constraint apa?
```

EMF:

```json
{
  "disclosure_mode": "definition_only",
  "allowed_information_scope": ["definition", "example"],
  "withheld_information_scope": ["recommended_choice"],
  "recommended_feature": "text_output"
}
```

Frontend menampilkan definisi, bukan solusi.

### Saat Arena Ingin Lebih Menegangkan

EMF dapat memilih `bounded_evidence`, lalu EFR memetakan ke `bot_council` atau `consequence_domino`.

Contoh:

```json
{
  "disclosure_mode": "bounded_evidence",
  "evidence_budget": {
    "level": "limited",
    "max_items": 3
  },
  "recommended_feature": "bot_council"
}
```

Hasilnya user merasa menerima sinyal dari tim, bukan sekadar membaca clue statis.

## Kesimpulan Arsitektur

`Limited Evidence Disclosure` masuk ke EMF karena ia menentukan konten dan batas informasi.

EFR boleh menggunakan keputusan itu untuk memilih interaction.

Frontend tidak perlu memiliki module khusus bernama `signal_scan` untuk konsep ini. Jika suatu hari ingin ada UI eksplorasi evidence, itu bisa dibuat sebagai salah satu renderer, tetapi bukan tempat utama aturan disclosure.

Posisi final:

```text
Limited evidence = EMF content/disclosure decision
Ask AI = user inquiry channel
Dynamic arena = state/world generation
Interaction module = frontend/EFR expression of the EMF decision
```
