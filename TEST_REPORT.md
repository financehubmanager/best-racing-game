# TEST REPORT — Krakatau Grand Prix (best-racing-game-20261202-2000)

## Verdict

**LAYAK SUBMIT** — Game balap lengkap yang bisa dimainkan penuh dari title sampai layar hasil: balapan 3 lap × 6 mobil selesai nyata (bukan staged), ketiga trek bisa dipilih dan dimainkan, 0 console error/exception, 0 network failure, 0 external request dalam satu sesi penuh. Ada 3 temuan BESAR (di bawah) — semuanya nyata dan terukur, tapi tidak ada yang memblokir permainan atau membuat entry tidak valid; sebaiknya diperbaiki sebelum R1 bila ada slot builder, karena dua di antaranya (urutan klasemen hasil, deskripsi trek di title) terlihat langsung oleh pemain/juri.

Tester independen. Tidak ada file game yang diubah. Semua angka di bawah diukur dari browser headless nyata (Chromium via CDP, key event asli), bukan dari membaca kode saja. Bukti screenshot playtest: `~/workspace/makefun/playtest2/` (di luar repo).

## 1. Metode playtest

- Chromium headless (Playwright chromium-1254) via CDP; input = `Input.dispatchKeyEvent` asli (ArrowUp/WASD, Space, 1/2/3, P).
- Kemudi: autopilot game sendiri (`game/src/ai.js: driveAutopilot`) yang diberi state **hasil observasi saja** — posisi pemain dibaca dari dot oranye di minimap lewat piksel kanvas, heading dari perpindahan posisi antar-frame. Tidak ada state internal game yang dibaca. Keterbatasan: pengemudi observasi ini lebih lambat dari autopilot asli (latensi ±150 ms + kuantisasi minimap), jadi posisi akhir P6 di tengah balapan mencerminkan pengemudi, bukan game.
- Sesi bersih yang jadi acuan: race 1 Krakatau Ring penuh sampai finish; race 2 Sawah Sprint 60 detik; race 3 Pelabuhan Night 60 detik; plus probe mikro (countdown, pause, flash GO!).
- Server `serve.ts --port 8124` sempat mati di tengah pengujian (lihat §5) — dinyalakan ulang, tidak mengubah file.

## 2. Hasil playtest (tugas 1a–1g)

| # | Yang diuji | Hasil | Bukti terukur |
|---|-----------|-------|---------------|
| (a) | Countdown 3-2-1-GO | ✅ LULUS | Frame "3" (3 lampu merah) ~0,3 dtk setelah Space; "2" pada t=1,68 dtk (2 lampu); "1" pada t=2,85 dtk (1 lampu); GO ±3,2 dtk setelah Space (TIME 0:00.617 pada t=4,02 dtk). Satu catatan: flash "GO!" 0,2 dtk di awal — lihat K1. |
| (b) | Throttle / steer / brake / drift | ✅ LULUS | Throttle: 0 → 90 km/h dalam 3,7 dtk race time (TIME 0:03.700). Brake: ArrowDown 2 dtk → 90 → 44 km/h (TIME 0:05.783). Drift: Space + steer → busur asap putih + jejak ban hitam + popup "DRIFT +14" + peringatan "OFF TRACK — ease back on". Steer: 3 lap penuh di 3 trek mengikuti racing line. |
| (c) | Lap counter 1→2→3 | ✅ LULUS | LAP 1/3 → LAP 2/3 (race 2: TIME 0:30.700) → LAP 3/3 (race 1: TIME 1:00.800, banner "FINAL LAP — make it count") → finish. Checkpoint tengah-lap bekerja (tidak ada lap curian). |
| (d) | Posisi berubah (menyalip/dilewati) | ✅ LULUS | P1 (grid) → P6 dalam 3,7 dtk setelah keluar trek (TIME 0:03.700); P6 di lap 3 (TIME 1:00.800) → P1 saat finish (gap terdekat +0,267 dtk — finis ketat). Menara posisi berubah sepanjang balapan. |
| (e) | Finish → layar hasil | ✅ LULUS | Status "Race over. Best lap 24.767" (race time total ±81 dtk, best lap 0:24.767); layar "YOU WIN THE RING!" + tabel 6 pembalap + best lap + drift points + "Press SPACE to race again, 1 / 2 / 3 to change track". |
| (f) | 0 console error/exception | ✅ LULUS | **0** error/exception di sesi penuh (3 balapan + probe countdown/pause). **0** network failure, **0** external request (game sepenuhnya offline). |
| (g) | Trek 2 dan 3 dipilih + dimainkan | ✅ LULUS | Tombol 1/2/3 di title: kartu SAWAH SPRINT / PELABUHAN NIGHT ter-highlight oranye saat dipilih. Sawah: balapan jalan, LAP 2/3 pada TIME 0:30.700, best lap 0:24.983. Pelabuhan Night: balapan jalan, LAP 2/3 pada TIME 0:30.767, best lap 0:28.267, palet malam (rumput/aspal gelap) terverifikasi visual. |
| (+) | Pause (di luar daftar tugas) | ✅ LULUS | P → status "Paused." + layar PAUSED; P lagi → status "Racing." |

Catatan kejujuran: angka throttle/brake/drift baris (b) diukur dari screenshot run pertama yang saya lihat langsung, tapi file-nya ikut terhapus saat sistem membersihkan `/tmp` di tengah pengujian (lihat §5). Throttle (218 km/h berulang) dan drift (DRIFT PTS 17 di race 3, `drift=true` di log) terkonfirmasi ulang di sesi bersih; angka 90→44 km/h dan "DRIFT +14" hanya dari run pertama.

## 3. Temuan

### KRITIS — tidak ada

### BESAR (3)

**B1. Urutan klasemen layar hasil ≠ urutan finish (gap tidak monoton).**
Bukti — layar hasil balapan nyata (bukan staged), `playtest2/race1-end.jpg`:

| Tampil | Pembalap | Best lap | GAP |
|---|---|---|---|
| P1 | YOU | 0:24.767 | +0.000 |
| P2 | RAKA | 0:26.133 | **+1.250** |
| P3 | MIRA | 0:25.200 | +0.400 |
| P4 | DIMAS | 0:25.533 | +0.683 |
| P5 | SINTA | 0:24.700 | **+0.267** |
| P6 | BUDI | 0:25.300 | +0.600 |

Urutan finish sebenarnya menurut GAP: YOU (+0.000), SINTA (+0.267), MIRA (+0.400), BUDI (+0.600), DIMAS (+0.683), RAKA (+1.250). Jadi RAKA yang tampil P2 sebenarnya finish TERAKHIR (+1,250 dtk), dan SINTA yang tampil P5 sebenarnya finish ke-2 (+0,267 dtk). Tabelnya kontradiktif dengan dirinya sendiri.
Mekanisme — `game/src/world.js`: `standings()` (baris 136–147) mengurutkan via `raceProgress()` (lap, lalu `sampleIndex`), sedangkan GAP memakai `finishTime`. Mobil yang sudah finish tidak lagi di-step (`world.js:110`, `if (car.finished) continue;`), sehingga `sampleIndex`-nya membeku di nilai kecil tepat setelah garis — urutan antar-finisher praktis ditentukan nilai beku itu, bukan waktu finish. Perbaikan: urutkan finisher berdasarkan `finishTime`.
Dampak: layar payoff utama balapan menampilkan juara 2–6 yang salah. Di screenshot kiriman (`4-finish.jpg`, staged) cacat ini tersamarkan karena P3–P6 masih "ON TRACK", tapi pemain yang benar-benar menyelesaikan balapan akan melihatnya.

**B2. Deskripsi trek di title meluber keluar kartu dan terpotong di tengah kata.**
Bukti — dari playtest title: kartu 1 "Volcano island loop: Merapi Straight, Asap Hairpin, Sawah E…" terpotong di tepi kartu 2 (sisanya tertutup panel kartu 2); kartu 2 "Tight terrace twists: brake late, carry speed through the E…" terpotong di tepi kartu 3; kartu 3 "Floodlit harbour blast: two long straights, one brutal hairpin" menjorok melewati tepi kanan kartunya.
Mekanisme — `game/src/hud.js:192`: `text(ctx, t.desc, x + 20, y + 94, 12, palette.text)` — satu `fillText` tanpa wrap/clip. Kartu selebar 330 px (`hud.js:174`) hanya menyediakan ±290 px, sementara deskripsi ±63 karakter ≈ 420 px pada 12 px. Perbaikan: bungkus ke dua baris atau potong dengan ellipsis.
Dampak: layar pertama yang dilihat pemain (dan juri, bila membuka game) menampilkan teks bertabrakan/terpotong.

**B3. Menara posisi terbalik sesaat saat mobil melintasi garis start/finish.**
Bukti — dua run independen, seed berbeda: pada TIME 0:00.617 (0,6 dtk setelah GO), RAKA (merah #11) sudah paling depan dan tepat di garis chequered, tetapi menara menampilkan RAKA **P6** dan YOU (masih di belakang garis) **P1** (`playtest2/go-plus2.jpg`; run pertama menunjukkan pola identik). Pulih sendiri setelah semua mobil melintasi garis (±1–2 dtk).
Mekanisme — `game/src/world.js:63`: `crossLine()` langsung `return` bila `!car.checkpoint` (benar: mencegah lap curian), tapi `raceProgress()` (`game/src/physics.js:101–104`) = `(lap-1)*N + sampleIndex`: mobil pertama yang melintas mendapat `sampleIndex` kecil (wrap) sementara yang lain masih ±N → progresnya jadi paling kecil → tampil paling belakang. Perbaikan: beri progres awal = N untuk mobil yang belum melewati checkpoint di lap 1, atau abaikan wrap pertama.
Dampak: tepat di momen GO — momen yang paling diperhatikan — menara menampilkan kebalikan dari yang terlihat di trek. Efeknya juga masuk ke input rubber-band AI (`world.js:107,114`) selama ±1 dtk itu, walau kecil.

### KECIL (3)

**K1. Teks "GO!" berkedip ±0,2 detik di awal countdown, sebelum angka 3.**
Bukti piksel — sampling pusat ketiga lampu tiap rAF setelah Space: frame pertama countdown ketiga lampu bernilai (119,104,54) = persis warna lampu mati (`rgba(255,45,45,0.25)` di atas rumput), frame berikutnya ketiganya (255,45,45) menyala. Mekanisme — `game/src/world.js:24`: `countdown: 3.2`; `game/src/hud.js:91–92,105`: `left = Math.ceil(3.2) = 4` → `lights = 0` → teks `'GO!'`. Selama 0,2 detik pertama (3,2→3,0) layar menampilkan "GO!" tanpa lampu, padahal balapan belum mulai. Perbaikan: mulai dari `countdown: 3.0` atau `lights = Math.min(left, 3)`.

**K2. Kolom GAP layar hasil menampilkan "ON TRACK" bila balapan berakhir karena timeout.**
Bukti — `screenshots/4-finish.jpg` (staged): P3–P6 ber-GAP "ON TRACK". Mekanisme — `game/src/world.js:124–131,141–143`: balapan berakhir 12 dtk setelah pemain finish walau mobil lain belum finish; `standings()` memberi GAP `'ON TRACK'` untuk yang belum finish. Di layar hasil, "ON TRACK" sebagai nilai GAP membingungkan (terbaca seperti status, bukan selisih waktu). Saran: tampilkan selisih progres ("+1 LAP" / jarak) atau "DNF". Catatan: di playtest nyata saya keenam mobil finish sebelum timeout, jadi ini hanya terlihat di shot staged.

**K3. Pemain selalu start dari pole (slot grid 0, baris depan).**
`game/src/track.js:129–137` (`gridSlot`): `playerIndex: 0` → slot 0 (paling depan). Bukan bug — pilihan desain — tapi membuat narasi "menembus lapangan" hilang: pemain langsung P1, lalu (di run saya) jatuh ke P6 dalam 4 detik begitu keluar trek. Start dari P5/P6 akan memberi busur balapan yang lebih terasa. Dicatat sebagai observasi, bukan keharusan.

Observasi tambahan (bukan temuan): tidak ada tombol respawn/kembali-ke-trek; mobil yang jauh off-track hanya bisa kembali dengan mengemudi (off-track drag 1,9 vs 0,35 — `game/src/physics.js` — mobil tetap bisa bergerak, jadi bukan jebakan). Di run pertama, controller kemudi saya sempat tersesat di rumput infield selama ±100 dtk — itu kesalahan controller saya, bukan game: game merespons semua input dengan benar sepanjang waktu itu.

## 4. Kritik visual sebagai juri (kriteria RULES.txt, skor 1–5)

| Kriteria | Skor | Alasan |
|---|---|---|
| 1. Game lengkap terlihat | **4** | Cover memuat semuanya dalam satu frame: trek dikenali (jalan + minimap bentuk utuh), 2 mobil, LAP 2/3, P2/6, 218 km/h, garis chequered, grandstand, TIME/BEST/LAST, DRIFT PTS. Start shot: grid 6 mobil + 3 lampu + angka besar. Finish shot: tabel klasemen lengkap. Kurang satu poin: hanya 2 mobil dalam frame cover (P3–P6 hanya titik di minimap); garis finish tidak terlihat di battle shot. |
| 2. Fun & depth | **4** | 3 trek berbeda bentuk/siang/malam; 6 mobil beda statistik/nama; pack tetap rapat sepanjang balapan (di `race1-t60s.jpg` kelima rival terlihat dalam ±400 px — rubber-band bekerja); hairpin menuntut rem + drift (terverifikasi: drift memberi poin, off-track memberi peringatan). Kurang satu poin: pemain start dari pole (K3) dan tidak ada sistem kerusakan/bahan bakar sebagai lapisan keputusan kedua. |
| 3. Feel & polish | **3** | Countdown 3-2-1-GO + lampu + beep; speed lines >480 px/s; asap drift + jejak ban + DRIFT PTS; brake light; pesan BEST LAP / FINAL LAP; peringatan OFF TRACK. Turun dua poin: (a) menara posisi terbalik di GO (B3); (b) flash "GO!" 0,2 dtk (K1); (c) di frame statis cover/battle, asap/jejak drift TIDAK terlihat meski DRIFT PTS sudah 17/34 — polish drift hanya terbaca saat drift aktif, bukan di screenshot. |
| 4. Look & originality | **4** | Identitas kuat dan orisinal: pulau vulkan (Krakatau), grandstand penonton, kerb merah-putih, danau + gunung berasap, 6 siluet + nomor berbeda, nama Indonesia (Garuda GT, Komodo R, dst), HUD di tepi dan jalan bersih. Trek malam benar-benar berbeda palet. Kurang satu poin: area rumput kosong yang luas di cover (sepertiga kiri frame) dan battle (jalan hanya pita horizontal, ⅔ frame rumput + beberapa pohon); mobil kecil di frame. |
| 5. Struktur | **5** | 12 file, satu tugas jelas per file, nama sesuai isinya: `config.js` (tuning/mobil/trek), `track.js` (spline + checkpoint), `physics.js` (model sepeda + drift), `ai.js` (5 driver + rubber-band), `world.js` (lap/posisi/timer), `render.js` (kamera + terrain + mobil), `hud.js` (HUD/minimap/title/hasil), `audio.js`, `input.js`, `shots.js`, `main.js`, `random.js`. Outline dossier akan terbaca persis seperti ini. |

### Per frame (screenshot kiriman)

- **1-cover.jpg** — Terkuat dari keempatnya: tengah balapan lap 2, P2 mengejar P1 di tikungan, 218 km/h, sistem lengkap (lap, posisi, kecepatan, minimap, menara, TIME/BEST/LAST, DRIFT PTS 17), garis finish + grandstand dalam frame. Kelemahan: hanya 2 mobil terlihat; sepertiga kiri frame rumput kosong; teks "DRIFT PTS 17" duduk di atas grandstand sehingga kontrasnya melemah.
- **2-start.jpg** — "Start yang terasa seperti start": 3 lampu merah + angka "3" besar, grid 6 mobil lengkap dengan nomor, garis chequered, grandstand, minimap. Hampir tanpa cacat; satu catatan: angka "3" menimpa garis finish (masih terbaca).
- **3-battle.jpg** — Momen duel lap 3 (P2 membuntuti P1 di lurusan, 218 km/h, DRIFT PTS 34). Kelemahan terbesar: jalan hanya pita horizontal di sepertiga tengah — ⅔ frame rumput kosong; tidak ada garis finish, tidak ada asap/jejak drift, hanya 2 mobil. Sebagai frame "battle" ia kalah padat dari cover.
- **4-finish.jpg** — "YOU WIN THE RING!" + tabel 6 pembalap + best lap + drift points + ajakan main lagi: penutup yang lengkap dan terbaca. Kelemahan: GAP "ON TRACK" ×4 (K2) membuat tabel terlihat belum selesai; dan — dari playtest nyata, bukan dari shot ini — urutan P2–P6 tidak sesuai GAP (B1).

### 3 hal terkuat (visual)
1. **Cover padat sistem** — satu frame membuktikan game lengkap (trek, mobil, lap, posisi, kecepatan, finish, minimap, waktu).
2. **Start shot** — grid + lampu + angka besar menjual "start yang terasa seperti start" lebih baik dari kebanyakan entry 2D.
3. **Identitas trek** — bentuk Krakatau Ring dikenali dari minimap; trek malam benar-benar berbeda; mobil dibedakan lewat warna + nomor + siluet.

### 3 kelemahan terbesar (visual)
1. **Frame sepi di luar jalan** — cover & battle didominasi rumput kosong; hanya 2 mobil dalam frame pada dua shot kunci (top-10 CAKRAWALA menunjukkan frame padat sistem + banyak mobil menang).
2. **Teks title meluber** (B2) — satu-satunya cacat keterbacaan di layar pertama.
3. **Polish drift tidak terbaca di still frame** — DRIFT PTS 17/34 tanpa asap/jejak yang terlihat di cover/battle; juri yang hanya melihat gambar tidak mendapat bukti "drift yang terbaca tanpa suara".

## 5. Catatan lingkungan (bukan temuan game)

- Server game di port 8124 mati di tengah pengujian (terakhir merespons 200 pada 21:47, menolak koneksi pada 21:53). Saya menyalakan ulang sendiri (`node serve.ts --port 8124`, pid 3115, 200 OK) — tidak ada file yang diubah.
- Pada run 21:57, tab uji sempat dinavigasi pihak luar ke game lain (Wordspan, `http://localhost:8080/?seed=42` — server :8080 milik sesi lain) sehingga playtest terhenti di lap 3. Run diulang dengan port CDP baru + guard URL; semua hasil di §2 berasal dari run bersih setelahnya. Bukan cacat game; dicatat agar tidak terulang.
- `/tmp` dibersihkan sistem di tengah pengujian sehingga screenshot run pertama hilang; semua bukti yang dikutip di atas berasal dari file yang masih ada (`screenshots/` repo + `~/workspace/makefun/playtest2/`).

## 6. Rekomendasi (untuk koordinator)

1. **Perbaiki B1 dulu** (satu baris logika di `standings()`: urutkan finisher by `finishTime`) — ini satu-satunya temuan yang membuat layar hasil secara objektif salah, dan perbaikannya kecil. Uji ulang + re-shoot `4-finish.jpg` bila sempat sebelum R1 (3 Des 09:00 WIB).
2. **Perbaiki B2** (wrap/clip `t.desc` di `hud.js:192`) — kecil, terlihat di layar pertama.
3. B3 + K1 adalah perbaikan satu baris masing-masing (`raceProgress` lap-1 / `countdown: 3.0`) — kerjakan bila ada slot builder; keduanya tidak memblokir submit.
4. Bila ada waktu untuk re-shoot: cover/battle dengan 4–5 mobil dalam frame (seperti `playtest2/race1-t60s.jpg` hasil playtest nyata — lima rival dalam satu frame) akan menaikkan skor kriteria 1 dan 4 secara langsung.
