# FIX REPORT — best-racing-game (fixer round, 2026-12-03)

Tester verdict yang diperbaiki: LAYAK SUBMIT, 0 KRITIS, **3 BESAR + 1 KECIL** (dari 3 BESAR + 3 KECIL).
Yang diperbaiki di putaran ini: 3 BESAR + 1 KECIL. Sisa 2 KECIL **tidak** disentuh
(bukan bagian dari tugas ini). Tidak ada perubahan gameplay/fisika/AI lain,
`main.ts`, `vendor/`, maupun `shots.js` (staging tidak disentuh).

## 1. BESAR — Urutan klasemen hasil ≠ urutan finish

- **Bukti tester:** layar hasil balapan nyata P2 RAKA gap +1.250, P5 SINTA gap +0.267
  (SINTA sebenarnya finish ke-2).
- **Akar:** mobil yang sudah finish berhenti di-step, `sampleIndex` beku di nilai kecil
  saat melintasi garis; `raceProgress` lama `(lap-1)*N + sampleIndex` mengurutkan
  mobil finish berdasarkan `sampleIndex` beku (acak 0–84), bukan `finishTime`.
- **Perbaikan** (`game/src/physics.js:112-117`): `raceProgress` kini mengembalikan
  `(lap-1)*N + (3600 - finishTime)` untuk mobil finished — monoton terhadap
  `finishTime` (lebih dulu finish = progress lebih besar) dan selalu di atas mobil
  yang belum finish (maks. progress mobil on-track = `3N-1`). `updatePositions`,
  `standings`, dan menara posisi semuanya benar tanpa mengubah pemanggil.
  Rubber-band AI: mobil finished tidak pernah di-drive (`world.js` melewatinya di
  `stepRace`); satu-satunya jalur yang melihat nilai ini adalah `playerProgress`
  setelah pemain finish — gap-nya masuk clamp band +140 yang sama, yang sudah bisa
  dicapai gap `sampleIndex` beku sebelumnya; efeknya seragam ke semua AI dan hanya
  di jendela ≤12 detik pasca-finish.
- **Bukti:** probe Node balapan penuh (seed 7, Krakatau, N=560): standings
  `P1 Sinta +0.000 | P2 YOU +0.183 | P3 Mira +3.300 | P4 Raka +3.333 |
  P5 Budi +3.900 | P6 Dimas +4.117` **persis** sama dengan urutan `finishTime`
  (`Sinta 70.417 | YOU 70.600 | Mira 73.717 | Raka 73.750 | Budi 74.317 |
  Dimas 74.533`); kolom gap = selisih `finishTime` vs leader; `raceProgress`
  mobil finished monoton terhadap `finishTime`. Diulang dan lolos di 3 kombinasi
  lain: seed 42/Sawah, seed 123/Pelabuhan, seed 99/Krakatau (semua 6 mobil finish,
  semua check PASS).

## 2. BESAR — Deskripsi trek di title meluber keluar kartu

- **Bukti tester:** deskripsi ±420 px dalam kartu 330 px, terpotong di tengah kata
  (`hud.js` `drawTitle`, `fillText` tanpa wrap).
- **Akar:** `drawTitle` menggambar `t.desc` satu baris apa adanya.
- **Perbaikan** (`game/src/hud.js:169-186` helper `wrapLines`, `:213-214` pemakaian,
  `:215`): deskripsi dipecah per kata, lebar maks 290 px (`cardW - 40`), maksimal
  2 baris (baris 1 di `y+94`, baris 2 di `y+112`, leading 18 px), dengan ellipsis
  sebagai pengaman bila teks tetap tidak muat. Baris `LAPS • CARS` digeser dari
  `y+124` ke `y+136` agar tidak menabrak baris deskripsi ke-2 (temuan saat
  verifikasi visual putaran pertama: baris ke-2 sempat tertimpa teks LAPS).
  Ketiga deskripsi muat dalam 2 baris tanpa ellipsis.
- **Bukti:** screenshot title (tanpa `?shot`, 1280×720, 0 console error) —
  ketiga kartu menampilkan deskripsi 2 baris utuh di dalam kartu, tidak ada teks
  terpotong atau tumpang tindih dengan baris `3 LAPS • 6 CARS`.

## 3. BESAR — Menara posisi terbalik saat melintasi garis start

- **Bukti tester:** TIME 0:00.617, RAKA memimpin di garis tapi tampil P6, YOU P1.
- **Akar:** di awal balapan (lap 1, checkpoint belum dilewati) mobil yang melintasi
  garis start mengalami `raceProgress` jatuh dari ~559 ke ~10 karena lap tetap 1.
- **Perbaikan:** flag `started` di `createCar` (`game/src/physics.js:17`);
  di-set di `crossLine` saat wrapped meski checkpoint false
  (`game/src/world.js:66`); `raceProgress` menambahkan N selama lap 1 setelah
  flag set (`game/src/physics.js:116`: `if (car.lap === 1 && car.started)
  return N + car.sampleIndex`). Aturan anti-potong tidak berubah: lap tetap
  hanya dihitung bila checkpoint dilewati.
- **Bukti:** probe Node, 3 detik pertama balapan (seed 7): mobil pertama yang
  melintasi garis (YOU) tercatat **P1 pada t=0.450**; pengecekan inversi tiap
  step (mobil `started` tidak boleh berada di bawah mobil yang belum `started`)
  lolos tanpa satu pun pelanggaran; snapshot t=0.52/1.00/2.02/3.02 menunjukkan
  urutan menara mengikuti `sampleIndex` setelah semua mobil `started=true`.

## 4. KECIL — Flash teks "GO!" ±0,2 dtk di awal countdown

- **Bukti tester:** countdown mulai 3.2 → `Math.ceil`=4 → `drawCountdown`
  menampilkan "GO!".
- **Akar:** `createRace` memakai `countdown: 3.2` dan `drawCountdown` tidak
  menjaga nilai `ceil > 3`.
- **Perbaikan:** countdown awal jadi tepat 3.0 (`game/src/world.js:24`) DAN
  `drawCountdown` tidak menampilkan apa pun bila `ceil(countdown) > 3`
  (`game/src/hud.js:92`).
- **Bukti:** probe Node — `countdown === 3.0`, `ceil(countdown) === 3`; screenshot
  frame awal countdown (~120 ms setelah Space) menampilkan **"3"** dengan 3 lampu
  merah, bukan "GO!"; frame ~1,1 detik menampilkan "2" dengan 2 lampu (urutan
  3 → 2 → 1 utuh). Staged shot `?shot=start` (countdown 2.6) tidak terpengaruh:
  tetap menampilkan "3".

## Verifikasi (ringkas)

- Probe Node `/tmp/racing-fix-probe.mjs` (import langsung `game/src/*.js`):
  seed 7/Krakatau **ALL CHECKS PASSED** (11 check); seed 42/Sawah, seed 123/
  Pelabuhan, seed 99/Krakatau juga lolos semua (standings == urutan finishTime,
  gap = selisih finishTime, raceProgress finished monoton).
- Screenshot visual `/tmp/racing-fix-shots.mjs` (CDP, server :8124): title rapi,
  countdown awal "3" (bukan "GO!"), countdown "2" benar, **0 console error**.
- Keempat staged shot di-shoot ulang ke /tmp (bukan menimpa `screenshots/`):
  cover/start/battle/finish, masing-masing `errs=0`. Shot finish menunjukkan
  tabel hasil P1 SINTA +0.000 / P2 YOU +0.200 (finished cars di atas, urut
  finishTime; sisanya ON TRACK karena staging hanya 1,5 detik setelah pemain
  finish — perilaku yang diterima).
- File diubah: `game/src/physics.js`, `game/src/world.js`, `game/src/hud.js`
  (3 file, tidak ada file lain). File ini (`FIX_REPORT.md`) baru, TIDAK di-commit
  — koordinator yang push.

## Yang belum diperbaiki (di luar cakupan putaran ini)

- 2 KECIL tersisa dari laporan tester (bukan bagian dari tugas fixer ini).
- Kolom GAP "ON TRACK" dan pemain start dari pole: diterima, tidak diubah.
