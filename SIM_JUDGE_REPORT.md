# SIM-JUDGE REPORT — best-racing-game-20261202-2000

- Model proxy: deepseek/deepseek-v4.1-flash:free (deepseek; BUKAN juri asli z-ai/glm-5.3-flash — sinyal RELATIF, bukan prediksi rank)
- NEW: /home/hatch/workspace/makefun/best-racing-game
- OLD: /home/hatch/workspace/makefun/racing-game-kit/best-racing-game-20261202-2000-kit/starter
- REF: REF-SQUALL-LINE-#1 — known result: Flight game FINAL #1 (kiencx, SQUALL LINE), judge win rate 91.05% (42W-0L), $100 prize — top rank published 28 Nov 2026
- Panggilan deepseek: 4 (max 8/run) | token total: 28471
- Panel win rate NEW: 0.50 (1.0/2 duel)

## Verdict: WORTH SUBMIT (weak)

new beats old, but loses most reference duels: the revision is a real improvement yet still below published top entries; submit if the cutoff is near, otherwise iterate on the reference-duel reasons

## Duel

### NEW vs OLD

- call order NEW-first: winner NEW margin +5, deciding criterion #1; reason: Criterion 1 decides: Entry A is a recognizable, playable racing game with visible lap, speed, finish, and results systems, while Entry B is a different genre entirely.
  - k1: A — A is visibly a complete racing game with track, car, lap counter, speed readout, finish line, and results; B is a block-dodging game, not racing.
  - k2: A — A shows race standings, lap timing, drift points, and multiple cars; B shows only simple obstacle dodging.
  - k3: A — A communicates speed, racing line, drift scoring, and race-start/finish states; B has minimal arcade feedback.
  - k4: A — A has a distinctive volcano-ring track, minimap, car silhouettes, and unobtrusive HUD; B is generic block-dodging.
  - k5: A — A's source is cleanly split into clear game modules such as world, render, hud, input, audio, and shots.
- call order OLD-first: winner NEW margin +5, deciding criterion #1; reason: Entry A is not a racing game, while Entry B visibly delivers a complete race with a recognizable track, car, lap counter, speed readout, finish line, and results screen. That makes criterion 1 decisive in B's favor.
  - k1: B — B is visibly a complete racing game with track, car, lap counter, speed readout, finish line, and results; A is a block-dodging arcade game.
  - k2: B — B shows lap position, multiple named cars, best-lap timing, drift points, and a minimap, while A only shows block dodging.
  - k3: B — B communicates speed, drift scoring, final-lap tension, and race HUD clearly in the screenshots; A is much simpler.
  - k4: B — B has a distinctive volcano-ring racing presentation and compact HUD; A looks like a generic block-dodging game.
  - k5: B — B's outline shows clear modular source files for config, world, render, HUD, input, audio, and shots.
- **hasil duel: NEW (avg margin +5.0)**

### NEW vs REF-SQUALL-LINE-#1

- call order NEW-first: winner REF-SQUALL-LINE-#1 margin +4, deciding criterion #3; reason: A is a complete racing game and wins criterion 1, but B is vastly denser and more polished in its visible HUD, mission flow, and art, so the later criteria outweigh.
  - k1: A — A shows a recognizable track, car, lap counter, speed readout, and finish line; B is a flight game, not a racing game.
  - k2: B — B shows far more mission systems and depth; A is a simple three-lap race.
  - k3: B — B's HUD, gauges, and feedback are much richer; A is clean but sparse.
  - k4: B — B has a distinctive, dense visual identity; A is a generic top-down racing look.
  - k5: A — A's outline shows clear source modules; B's source is withheld.
- call order REF-SQUALL-LINE-#1-first: winner NEW margin +3, deciding criterion #1; reason: B is the only entry that satisfies the racing-game criterion, with a recognizable track, car, lap counter, speed readout, and finish line; A is a flight game and cannot meet the racing criteria.
  - k1: B — B is a complete racing game with a recognizable track, car, lap counter, speed readout, and finish line; A is a flight game.
  - k2: B — B shows racing depth with six cars, laps, drift points, and positions; A's depth is flight-specific.
  - k3: B — B shows speed, drift points, and a final-lap finish; A's polish is not racing feel.
  - k4: A — A has a more distinctive, dense visual identity; B is clean but simple.
  - k5: B — B's source is split into clear modules; A's source is withheld.
- **hasil duel: REF-SQUALL-LINE-#1 (avg margin -0.5)**

## Framing yang direplikasi (RULES.txt kit, dossier-view/v1)

- Contact sheet: cover di atas muat 768x480, sisanya sebaris di bawah di sel kecil (140px), tidak pernah diperbesar; satu JPEG per entry.
- Outline: outline.txt bila ada, else teks dossier.json dipotong ~3.500 karakter, else daftar file + deklarasi pertama.
- Duel: tanpa seri, margin 1-5, 2 panggilan (dua urutan), skor = rata-rata; kriteria pertama yang berbeda memutuskan kecuali kriteria berikut berbeda jauh lebih besar.

## Batasan jujur

- Model proxy (deepseek) seleranya BERBEDA dari juri asli (GLM-5.3-flash). Sim mengukur 'apakah revisi mengalahkan versi lama / referensi DI MATA MODEL INI', bukan rank asli.
- 4 anchor house tidak diketahui (screenshot/dossier mereka tidak tersedia), jadi tidak ada kalibrasi win rate absolut.
- Dinamika playoff/Swiss (Thankful: 3 game Swiss tidak cukup masuk playoff) tidak bisa disimulasikan dari duel.
- 1-2 duel per pasangan = sampel kecil; ulangi panel bila hasilnya split/imbang sebelum mengambil keputusan submit.