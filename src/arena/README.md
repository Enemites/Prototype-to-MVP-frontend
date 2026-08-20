# NovaX Arena Frontend

Dokumen ini menjelaskan frontend arena baru yang berada di folder `src/arena`.
Frontend ini dibuat khusus untuk arena modular NovaX dan tidak mengganti atau
mengubah backend.

## Scope

Frontend ini fokus pada arena saja:

- Start arena dari `arena_def_id` dan `user_id`
- Buka arena existing dari `arena_instance_id`
- Local preview untuk testing tanpa backend
- Render step arena dari `step_history`
- Render module Function Flow berdasarkan `module.type`
- Capture output module lalu submit ke backend modular arena
- Slot overlay untuk Control dan Experience Layer
- Flow editor terpisah untuk module `flow`

Yang tidak termasuk scope frontend ini:

- Auth
- Profile
- Leaderboard
- Calibration
- User onboarding
- Full account/session management

## Routes

Routes aktif didefinisikan di `src/App.jsx`.

| Route | Fungsi |
|---|---|
| `/` | Redirect-style entry ke arena start screen |
| `/arena` | Arena start screen |
| `/arena/local` | Local arena preview tanpa backend |
| `/arena/:arenaInstanceId` | Buka arena dari backend modular arena |

Local preview adalah jalur tercepat untuk cek UI:

```bash
npm run dev
```

Lalu buka:

```text
http://127.0.0.1:3000/arena/local
```

## Main Files

| File | Tanggung jawab |
|---|---|
| `ArenaStart.jsx` | Entry screen untuk start backend arena, open existing arena, dan local preview |
| `ArenaShell.jsx` | Host arena, state loading, HUD, overlay slots, terminal state |
| `ArenaStep.jsx` | Render satu arena step, collect output module, submit step output |
| `modules.jsx` | Registry dan renderer untuk feature modules |
| `useArena.js` | Hook state arena remote/local, fetch, submit, status update |
| `demoArena.js` | Payload local preview untuk testing UI tanpa backend |
| `../flow-editor/FlowEditor.jsx` | Editor diagram untuk module `flow` |
| `../api/arenaApi.js` | Client API untuk backend modular arena |
| `../overlays/ControlSlot.jsx` | Overlay control, saat ini mendukung countdown jika ada di `measurement_state` |
| `../overlays/ExperienceLayer.jsx` | Overlay notification/EXP dari `measurement_state` |
| `../index.css` | Styling NovaX product UI untuk arena |

## Backend Contract

Frontend memakai backend modular arena:

```text
/api/modular-arena
```

Endpoint yang dipakai:

| Method | Endpoint | Fungsi |
|---|---|---|
| `POST` | `/api/modular-arena/start` | Start arena baru |
| `GET` | `/api/modular-arena/:id` | Fetch arena state |
| `POST` | `/api/modular-arena/:id/step` | Submit output step |
| `PATCH` | `/api/modular-arena/:id/status` | Complete atau abandon arena |
| `GET` | `/api/modular-arena/:id/steps` | Fetch step history |

State utama yang diharapkan:

```js
{
  arena_instance_id,
  arena_def_id,
  user_id,
  status,
  current_step,
  step_history,
  measurement_state,
  started_at,
  completed_at
}
```

Setiap step mengikuti bentuk:

```js
{
  step_id,
  step_number,
  modules,
  started_at,
  completed_at
}
```

Setiap module minimal mengikuti bentuk:

```js
{
  module_id,
  type,
  payload,
  user_output,
  skipped
}
```

## Module Registry

Renderer module berada di `modules.jsx`.

Module yang sudah didukung:

| Module type | Renderer | Output utama |
|---|---|---|
| `text_output` | `TextModule` | generic display text / optional acknowledgment |
| `text_input` | `TextModule` | text response, word count, edit count |
| `text` | `TextModule` | auto-detect input/output dari payload |
| `implication` | `ImplicationModule` | display-only confirmed consequence |
| `fast_implication` | `ImplicationModule` | display-only pre-decision hint |
| `selection` | `SelectionModule` | `selected_ids` |
| `adjustable_bar` | `AdjustableBarModule` | values per bar |
| `drag_and_drop` | `DragDropModule` | assignments per zone |
| `swipe` | `SwipeModule` | card decisions |
| `voting` | `VotingModule` | selected consensus option |
| `manual_assignment` | `ManualAssignmentModule` | role-to-target assignments |
| `auto_assignment` | `AutoAssignmentModule` | display-only generated assignments |
| `visual_mission_board` | `VisualMissionBoardModule` | selected visual state, deployment, crisis response, replay toggle |
| `spatial_route_command` | `SpatialRouteCommandModule` | selected route, deployed unit, drop zone, command stance |
| `system_circuit_console` | `SystemCircuitConsoleModule` | active traces, signal path, safeguards, stability score |
| `prompt_suggestion_popup` | `PromptSuggestionPopupModule` | selected suggestion, target, apply/dismiss state |
| `crisis_interrupt` | `CrisisInterruptModule` | selected crisis response |
| `pulse_lock` | `PulseLockModule` | locked timing pulses and sync score |
| `stake_wager` | `StakeWagerModule` | selected confidence/risk stake |
| `constraint_switchboard` | `ConstraintSwitchboardModule` | active constraints and tradeoff pressure |
| `consequence_domino` | `ConsequenceDominoModule` | ordered consequence chain |
| `alternate_timeline` | `AlternateTimelineModule` | selected what-if timeline and learning signal |
| `bot_council` | `BotCouncilModule` | selected or rejected council signal |
| `data` | `DataModule` | display-only visualization |
| `flow` | `FlowEntryModule` + `FlowEditor` | serialized canvas state |
| `flow_input` | `FlowEntryModule` + `FlowEditor` | serialized canvas state |
| `flow_output` | `FlowEntryModule` + `FlowEditor` | view/editor entry depending payload |

Unknown module type tetap dirender sebagai payload preview supaya integrasi backend
tidak langsung blank saat ada module baru.

## Interaction Layer

Arena step sekarang memakai pola `mission run` frontend-only:

- `MissionBoard` menampilkan objective aktif, pressure, team channel, dan objective rail.
- Objective rail bisa diklik untuk lompat ke module terkait.
- Objective rail memakai nama feature/module yang eksplisit, seperti `Implication`,
  `Fast Implication`, `Data`, `Flow Output`, `Auto Assignment`, `Selection`,
  `Text Input`, `Adjustable Bar`, `Drag and Drop`, `Flow Input`, `Swipe`,
  `Voting`, `Manual Assignment`, dan nama kandidat baru.
- `InteractionDeck` menampilkan satu module per screen. User bisa memakai tombol
  previous/next, objective rail, atau horizontal swipe/scroll untuk pindah interaction.
- Module yang sedang dilihat diberi state `active`, module yang sudah lengkap diberi
  state `locked`, dan module lain tetap ada sebagai screen lain dalam deck.
- Progress dan pressure dihitung dari output module yang sudah lengkap dan countdown
  di `measurement_state`, tanpa menambah kontrak backend.
- Local preview juga berfungsi sebagai interaction lab: output dan input feature
  Confluence dimasukkan bersama kandidat interaksi baru dalam satu arena run, tetapi
  dipisah menjadi satu screen per interaction agar desain tidak terlalu padat.
- `text_output` tidak dijadikan screen eksplorasi khusus di local preview karena teks
  output bisa hidup di dalam semua module.
- `spatial_route_command` dipakai untuk interaksi berbasis jarak, rute, wilayah,
  penempatan unit, jalur logistik, dan keputusan spasial.
- `system_circuit_console` dipakai untuk interaksi logic/teknis/arsitektur dengan
  bentuk circuit board, bukan editor diagram flow.
- `prompt_suggestion_popup` dipakai untuk prompt-style suggestion yang muncul di
  depan layar arena, bisa diklik, lalu bisa di-apply atau di-dismiss oleh user.
- `alternate_timeline` diposisikan sebagai post-commit reflection: user melihat jalur
  yang tidak dipilih setelah keputusan dikunci, bukan sebagai bocoran saat memilih.
- Copy UI utama memakai bahasa arena run/mission, bukan step, walaupun backend masih
  membaca `step_history` sebagai kontrak internal.

## Visual Mission Board Preview

`visual_mission_board` adalah eksplorasi UI untuk membuat arena terasa seperti
shared mission board, bukan hanya daftar card. Semua nama fitur sengaja ditampilkan
jelas di UI agar mudah dipilih atau ditolak saat desain disortir.

Nama fitur visual yang muncul:

- `Visual Mission Board`: container besar untuk peta, panel kontrol, dan state visual.
- `Command Scanner`: sweep angle + focus depth untuk menangkap signal seperti radar,
  bukan drag/drop token sebagai aksi utama.
- `Mission Map`: peta/grid utama tempat objek, ping, dan jalur konsekuensi muncul.
- `AI Teammate Ring`: avatar teammate/bot di sekitar map yang bisa dipilih.
- `Live Tactical Pings`: marker di map yang memberi sinyal masalah atau peluang.
- `Object Deployment`: token seperti QA shield atau research probe yang bisa di-drag ke zona map.
- `Visual Consequence Animation`: toggle untuk membuat konsekuensi terasa bergerak di map.
- `Pressure Layer`: countdown/pressure cue visual di tengah map.
- `Team Vote Conflict Overlay`: ringkasan vote teammate yang saling berbeda.
- `Shared Board Tokens`: token constraint, evidence, dan decision yang bisa diinspeksi.
- `Visual Unknown Zones`: area terkunci/gelap yang bisa dibuka dalam preview.
- `Post-Commit Replay Layer`: cabang what-if visual setelah keputusan dikunci.
- `Crisis Drop-In Panel`: event mendadak dengan respons cepat.
- `Role View Mode`: mode Strategy, Ops, Risk, dan Evidence yang mengubah highlight map.

## New Game-Like Interaction Previews

Nama fitur baru sengaja ditampilkan jelas di UI:

- `Spatial Route Command`: tactical map untuk perjalanan ruang angkasa, wilayah,
  pemilihan jalan, logistik, strategi penempatan, dan tradeoff jarak/waktu/resource.
  Map bisa di-pan, zoom, dan dibaca melalui view mode seperti Navigation, Supply,
  Risk, dan Territory. Operasi utamanya sekarang guided: UI selalu menampilkan
  tugas berikutnya seperti memilih corridor berikutnya, memilih support position,
  atau menjalankan dispatch.
- `Optimization Target`: mode seperti fastest ETA, fuel safe, atau low risk yang
  mengubah cara user membaca route score.
- `Trajectory Vector`: kontrol launch vector, burn power, dan shield bias muncul
  sebagai dock di dalam map, bukan hanya panel kanan.
- `Route Segments`: jalur antar lokasi dipilih langsung di map sebagai chain dari
  origin ke destination, dan hanya corridor valid dari posisi sekarang yang
  ditonjolkan sebagai aksi utama.
- `Route Simulation`: simulasi ETA/fuel/risk yang harus dijalankan sebelum route locked.
- `Deployable Unit`: unit hangar ada di dalam map; unit bisa dipilih, di-drag, atau
  diberi command untuk bergerak ke lokasi tertentu.
- `Drop Zone`: titik tujuan operasional yang menerima unit, dengan contextual
  command popup saat diklik.
- `Command Stance`: mode keputusan seperti safe arc, fast push, atau hold line.
- `Prompt Suggestion Popup`: pop-up suggestion di depan screen arena. Ini memberi
  arahan aksi spesifik seperti bertanya satu framing question, deploy perlindungan,
  atau memangkas branch. User tetap bisa memilih suggestion lain, apply suggestion,
  atau dismiss.
- `Suggestion Target`: area di layar arena yang sedang diarahkan oleh suggestion,
  misalnya question lane, risk lane, atau scope lane.
- `Suggestion Apply/Dismiss`: state eksplisit untuk melihat apakah user mengikuti
  suggestion atau menolaknya.
- `System Circuit Console`: technical logic console untuk diagnosis arsitektur, bukan
  diagram flow biasa dan bukan map ulang. Bentuknya sekarang machine console dengan
  component rack, packet injector, patch bay, logic levers, safeguard belt, dan
  assertion console. Operasinya dibuat seperti block/program builder agar user fokus
  ke urutan logic, bukan menebak cara memakai UI.
- `Test Packet`: payload uji seperti arena submit, late retry, atau burst load dipilih
  dari packet injector di dalam console.
- `Component Logic Mode`: konfigurasi mode komponen muncul sebagai contextual
  toolhead saat component bay diklik, sementara packet path dibangun lewat
  component block yang bisa ditambah atau dilepas.
- `Logic Switchboard`: switch futuristik berbentuk lever untuk dedupe gate, atomic
  lock, retry guard, telemetry mirror, dan packet clock phase.
- `Patch Traces`: koneksi teknis diaktifkan dari patch bay agar terasa seperti
  menghubungkan mesin, bukan sekadar menekan list kanan.
- `Signal Path`: urutan component bay yang dilalui packet saat user mengklik rack.
- `Safeguards`: proteksi sistem dinyalakan dari safeguard belt di dalam console.
- `Logic Assertions`: checks dipilih dari assertion console sebelum test packet
  dijalankan.

## Swipe Semantics

Swipe module mengikuti keputusan terbaru:

| Gesture/action | Direction | Decision |
|---|---|---|
| Geser kiri | `left` | `discard` |
| Diam atau tombol tengah | `stay` | `keep` |
| Geser kanan | `right` | `flag` |

Tombol `discard`, `keep`, dan `flag` tetap tersedia sebagai fallback untuk browser
atau device yang tidak nyaman memakai gesture.

## Step Submit Shape

Saat user submit step, frontend mengirim:

```js
{
  step_number,
  module_outputs: [
    {
      module_id,
      value,
      captured_at
    }
  ]
}
```

`value` berisi bentuk output internal module, misalnya:

```js
{
  module_type: "selection",
  feature_type: "selection",
  action_data: {
    selected_ids: ["scope"],
    time_to_decide_ms: 4200
  },
  captured_at: 1770000000000
}
```

## Local Preview

`demoArena.js` menyediakan arena lokal dengan semua feature utama. Ini berguna
saat backend belum jalan di `127.0.0.1:3001`.

Preview lokal tidak menulis ke backend. Submit di mode lokal hanya mengupdate
state React lokal agar flow UI bisa dites end to end.

## Styling

Arena memakai NovaX product styling di `src/index.css`.

Prinsip styling:

- Base background: `#0F1117`
- Surface/card: `#1C2030`
- Text utama: `#E8E4D9`
- Brand CTA: `#D97757`, maksimal satu action utama per screen
- Data/angka memakai `JetBrains Mono`
- Heading memakai `Space Grotesk`
- Body memakai `Inter`
- Product UI dibuat padat, tanpa nav/profile chrome

## Verification

Baseline check:

```bash
npm run build
```

Browser check lokal:

```text
http://127.0.0.1:3000/arena/local
```

Hal yang perlu dicek setelah perubahan:

- Page terbuka tanpa console error
- Local preview menampilkan modules dalam Interaction Deck satu-screen-per-interaction
- Text acknowledgment bisa dipilih
- Selection bisa memilih option
- Adjustable bar bisa berubah
- Drag/drop bisa assign item
- Swipe menampilkan `discard`, `keep`, `flag`
- Visual mission board bisa mengganti role view, memilih teammate/ping, drag token ke zona,
  memilih crisis response, menjalankan consequence animation, dan membuka replay layer
- Prompt suggestion popup bisa memilih suggestion, mengubah target highlight, apply suggestion,
  dismiss suggestion, dan membuka popup lagi
- Crisis interrupt bisa memilih response
- Pulse lock bisa mengunci semua timing pulse dan menghasilkan sync score
- Stake wager bisa memilih dan lock confidence/risk
- Constraint switchboard bisa toggle constraint dan mengubah tradeoff
- Consequence domino bisa menyusun chain
- Alternate timeline bisa membuka satu jalur what-if setelah commit dan lock learning signal
- Bot council bisa memilih atau menolak rekomendasi
- Flow editor bisa dibuka dan disimpan
- Arena submit aktif setelah semua required outputs lengkap

## Integration Notes

- Frontend ini tidak membuat step backend. Ia hanya merender `step_history` yang
  dikembalikan backend.
- Jika backend mengembalikan arena tanpa active step/module, UI menampilkan empty
  arena state.
- Jika `127.0.0.1:3001` tidak aktif, gunakan `/arena/local` untuk validasi UI.
- Jika backend menambah module type baru, tambahkan renderer ke `moduleRegistry`
  di `modules.jsx`.
