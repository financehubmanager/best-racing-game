# BUILD REPORT — Krakatau Grand Prix (best-racing-game-20261202-2000)

## 1. Workflow bounty ini (RULES.txt + competition.yaml + README kit, dibaca sebelum build)
- Program/v1 game: `main.ts` di root repo menyalin `game/` + `screenshots/` ke `/output` dan menulis `/output/dossier.json` via `buildDossier` dari `vendor/makefun-game.ts` (tidak boleh diubah). Wall budget main.ts 10 detik, 1 CPU.
- `game/` = file statis offline: `index.html` + ES modules, tanpa network request; library boleh di-vendor sebagai `*.min.js` (kami pakai none — pure canvas).
- Screenshots: 3–4, JPEG/PNG, masing-masing ≤256 KiB, sisi panjang ≤1280, sisi pendek ≥480; pertama menurut nama = cover. Harus render nyata dari kode game sendiri, tidak diedit.
- Dossier: teks sumber ≤160 KiB; judge view = contact sheet (cover besar di atas, sisanya kecil di bawah) + outline sumber (nama file/fungsi) ≤1.536 token — juri melihat game HAMPIR SELURUHNYA lewat screenshot.
- 4 blind rounds (R1 3 Des 09:00, R2 15:00, R3 21:00, final 4 Des 03:00 WIB); 50 tempat berbayar dari $100; top 10 final playable di makefun.gg; final heat = 200 besar dev board → 3 Swiss → playoff 40 besar.
- Transcript gate: sesi builder harus dimulai SETELAH bounty dibuka (3 Des 03:00 WIB) — sesi koordinator ini dimulai ~04:19 WIB. Semua kode game ditulis di sesi ini (bukan copy starter).

## 2. Kriteria juri (RULES.txt, verbatim, berurutan) — dan desain melawan tiap kriteria
1. **Complete racing game, shown in screenshots: track recognisable from one screenshot, a car on it, a lap counter, a speed readout, a finish line that means something.** → Cover = LAP 2/3, P2/6, 218 km/h, garis chequered + grandstand dalam satu frame; minimap menunjukkan bentuk trek utuh; shot 2 = start (3 lampu merah + grid 6 mobil); shot 4 = hasil (YOU WIN THE RING! + tabel standings + best lap).
2. **Fun and depth: corners that reward braking early, cars and tracks that play differently, a field that stays close for a whole race.** → 3 trek (Krakatau Ring / Sawah Sprint / Pelabuhan Night, bentuk + siang/malam berbeda); 6 mobil dengan top speed/akselerasi/grip/boldness berbeda; AI rubber-band diukur dalam PIXEL (bukan sample — pelajaran probe: band per-sample nyaris nol) sehingga pack tetap 100–220 px sepanjang balapan; hairpin menuntut rem + drift (handbrake Space, skor drift).
3. **Feel and polish: speed you can see, a drift/scrape that reads without sound, a start that feels like a start.** → Speed lines >480 px/s; asap drift + jejak ban yang menetap; lampu countdown 3-2-1-GO + beep; brake light; pesan BEST LAP / FINAL LAP; suara mesin WebAudio mengikuti kecepatan.
4. **Look and originality: tracks with a shape you remember, cars told apart by silhouette, interface that stays off the road.** → Trek pulau vulkan (kerucut + kawah berasap, danau, grandstand penonton, pohon, kerb merah-putih, runoff pasir); 6 siluet berbeda (nose long/blunt/short, spoiler wide/tall/low, nomor); nama asli Indonesia (Garuda GT, Komodo R, Cendrawasih S, Banteng X, Elang Aero, Naga Drift) — bukan tiruan game komersial; HUD di tepi, jalan bersih.
5. **Structure: source split into files with one clear job each, named for what they do.** → `config.js` (tuning/mobil/trek), `track.js` (spline Catmull-Rom + checkpoint), `physics.js` (model sepeda arcade + drift), `ai.js` (5 driver + rubber-band), `world.js` (balapan: lap/posisi/timer), `render.js` (kamera + terrain + mobil), `hud.js` (HUD/minimap/title/hasil), `audio.js` (WebAudio sintesis), `input.js`, `shots.js` (staging deterministik), `main.js` (loop), `random.js`.

## 3. Cara main top leaderboard (blind rounds → top-10 terpublikasi bounty game terdekat)
- Referensi: CAKRAWALA flight game, final 28 Nov 2026 — rank 640/1.687, 54,2%, KALAH (tidak masuk playoff). Evaluasi penuh di `~/workspace/makefun/lessons-learned.md`.
- Pola top 10 CAKRAWALA (skor 826–910, semua 42 game finalis): (a) SATU frame padat sistem di tengah permainan yang sudah berjalan — checklist/sortie, timer, skor SUDAH besar, bahan bakar + kerusakan; (b) SATU MOMEN KEPUTUSAN di tengah frame (LAND vs GO AROUND, BINGO FUEL); (c) umpan balik manusia (radio tower, crew chief, skor feedback).
- Yang kami terapkan: cover = tengah balapan lap 2 (bukan frame awal), skor SUDAH berjalan (TIME 0:26, BEST 0:25.7, DRIFT PTS 17), momen keputusan (P2 mengejar P1 di tikungan, 218 km/h), sistem terlihat (lap, posisi, kecepatan, minimap, tower posisi, best/last lap).
- Di mana kami berbeda: CAKRAWALA kalah karena cover frame START (skor 0, cincin 0/8) + sistem tak terlihat; kami sebaliknya — cover adalah klimaks tengah balapan. Kelemahan yang kami sadari: hanya 2 mobil dalam frame cover (P3–P6 di luar frame; minimap menunjukkan mereka), dan trek kami top-down 2D (bukan 3D) — juri membandingkan melawan game 3D juga; keunggulan kami harus datang dari kepadatan sistem + keterbacaan, bukan dari kedalaman 3D.
- Referensi hanya dibaca, TIDAK PERNAH disalin: semua kode, nama, dan art dibuat sendiri.

## 4. Yang dibangun
- Game balap top-down 2D canvas, 6 mobil, 3 lap, 3 trek, keyboard + mouse, suara sintesis WebAudio, tanpa aset eksternal.
- Fisika: akselerasi/rem/mundur, grip vs drift (handbrake), off-track drag rumput, tabrakan antar-mobil (soft push), lap hanya dihitung setelah checkpoint tengah-lap (anti-potong trek).
- AI: racing line (aim ke dalam tikungan), corner speed dari kurvatura di depan, rubber-band pixel, boldness per-driver (drift hairpin).
- Screenshot staging deterministik (`?shot=start|cover|battle|finish&seed=7`): cover dicari kondisi (lap 2 + tikungan + rival ≤700 px), battle dicari kondisi (lap 3 + tengah lap + rival ≤320 px) — bukan pose tangan.
- Verifikasi: probe headless Node (`/tmp/racing-probe.mjs`) — pack tetap 100–220 px, lap ~22–25 detik, balapan ~82 detik, 0 console error di semua shot.

## 5. File
- Repo kerja: `~/workspace/makefun/best-racing-game/` (game/src 12 file, main.ts, serve.ts, shots.json, LICENSE MIT, screenshots 4× JPEG 1280×720).
- Shoot driver (di luar repo): `~/workspace/makefun/racing-shoot.mjs` (CDP Chromium headless).
- Status: MENUNGGU TESTER. Belum di-push; belum di-bundle (top-level yang bundle+submit).
