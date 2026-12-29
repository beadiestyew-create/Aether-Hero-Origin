# Blueprint Skeleton V2 — Aether Hero: Origin

## 1. Proporsi Tubuh (Tinggi Ternormalisasi = `1.00`)
Semua panjang tulang didefinisikan sebagai fraksi dari tinggi total (`BASE_HEIGHT`, mis. `124` unit dunia pada `scale = 1.0`). Tidak ada lagi *hack* skala kepala terpisah.

| Segmen / Parameter | Male / Athletic (Andre, ~1:6.0) | Female / Slim (Yaya, ~1:5.8) | Catatan |
| :--- | ---: | ---: | :--- |
| `headR` (jari-jari) | `0.083` | `0.086` | Diameter kepala ~`1/6` tinggi total |
| `neck` | `0.042` | `0.044` | Condong alami ringan ke depan |
| `spineLower` (`pelvis→waist`) | `0.075` | `0.072` | Pusat kelenturan pinggang / *S-curve* |
| `spineMid` (`waist→chest`) | `0.115` | `0.110` | Rotasi dada saat pukulan / tendangan |
| `spineUpper` (`chest→neckBase`) | `0.085` | `0.083` | Transisi bahu & trapezius |
| `clavicle` (offset bahu) | `0.025` | `0.020` | Mendukung *shrug* naik-turun saat guard/hit |
| `upperArm` | `0.155` | `0.148` | — |
| `forearm` | `0.140` | `0.134` | — |
| `hand` | `0.060` | `0.056` | 5 pose: `fist`, `open`, `grip`, `claw`, `relaxed` |
| `thigh` | `0.240` | `0.242` | Total kaki > 50% tinggi tubuh |
| `shin` | `0.225` | `0.228` | — |
| `ankleHeight` (dari lantai) | `0.042` | `0.040` | Jarak mata kaki ke telapak datar |
| `footBall` (`ankle→ball`) | `0.055` | `0.050` | Pivot saat jinjit / *pivot* tendangan |
| `footToe` (`ball→toe`) | `0.025` | `0.022` | Ujung jari kaki |

*(Total vertikal netral: `ankleHeight + shin + thigh + spine(3) + neck + 2*headR ≈ 1.00`. `Andre` memakai `scale: 1.04`, `Yaya Killer` memakai `scale: 0.98`.)*

## 2. Hirarki Sendi (2 Sisi: `F` Depan, `B` Belakang)
- `root` — jangkar lantai `(f.x, f.y)`
  - `pelvis` (`hip` pusat, dapat bergeser `hipOffX`, `hipOffY`)
    - `waist` → `chest` → `neck` → `head`
      - `clavicleF` → `shoulderF` → `elbowF` → `wristF` → `handF`
      - `clavicleB` → `shoulderB` → `elbowB` → `wristB` → `handB`
    - `hipF` → `kneeF` → `ankleF` → `ballF` → `toeF`
    - `hipB` → `kneeB` → `ankleB` → `ballB` → `toeB`
- **Anchor Virtual:** `center` (titik tengah `pelvis` & `chest`), `eyes`, `weaponGripF/B`, `weaponTipF/B`, `shieldPos`.

## 3. Solver IK, *Foot Roll* & Fisika Sekunder
- **2-Bone Analytical IK (Kaki):** Menggerakkan `hip → knee → ankle` menuju target `(footX, footY)` dengan *pole vector* ke arah `facing` (lutut tidak pernah terbalik). Setiap kaki punya `ikWeight` (`0.0` = FK murni saat lompat/tendangan, `1.0` = IK penuh saat menapak/jongkok/kuda-kuda).
- **Floor Clamp & *Foot Roll*:** Saat `ikWeight > 0` dan `footRoll` positif, `ball` tetap menempel lantai sedangkan `ankle`/tumit terangkat (efek jinjit natural saat mendorong *dash*, memukul, atau memutar pinggul).
- **Fisika Sekunder (Verlet / Spring Ringan):** Maksimal 3–5 node per untai, terpisah dari tulang utama: rambut (`ponytail` Yaya, *spike* Andre), jubah/sayap, dan ujung rok/mantel.

## 4. Format Klip Animasi V2 (`OriginClip`)
Semua sudut sendi bersifat **opsional** (default `0` / nilai *idle*) agar penambahan sendi baru di masa depan tetap *backward-compatible*.
- Properti klip: `id`, `duration` (detik), `loop` (bool), `phases` (`anticipationEnd`, `activeEnd` dalam rasio `0..1`), `keys` (array keyframe), `events` (array `{ t, type, data }`).
- Properti tiap keyframe: `t` (`0..1`), `ease` (`linear`, `easeInOutSine`, `easeOutCubic`, `easeOutExpo`, `easeInBack`), `hip` (`x, y, rot`), `angles` (map sendi → radian), `ikF` / `ikB` (`w, x, y, roll`), `hands` (`F, B`), `expr` (`calm, shout, hurt, focus`).
- Event standar: `hitOn`, `hitOff`, `cancelOn`, `sfx`, `step`, `smearOn`, `smearOff`, `vfx`.

## 5. Kontrak `RigAdapter` (Jembatan untuk Logika Tempur V1)
Saat *porting* `engine.js`, `weapons.js`, dan `sorcery.js` pada Tahap 4, logika tempur hanya boleh memanggil 5 metode ini:
1. `getAnchor(f, name)` → `{ x, y }` (`center`, `chest`, `hip`, `handF`, `handB`, `shieldPos`, `weaponTip`, `eyes`).
2. `getBounds(f)` → `{ radius, height, meleeReach }` (menggantikan `bodyRadius` & `meleeReachOf` *hardcoded*).
3. `getBeamOrigin(f, originType)` → `{ x, y, angle }` (`weapon`, `hands`, `eyes`, dll.).
4. `getSnapshotPose(f)` → objek posisi sendi ringkas untuk `spawnAfterimage` / `spawnVanish` di `effects.js`.
5. `stepPose(f, clipOrState, dt, opts)` & `getClipMeta(clipId)` → menggantikan `AH.Poses.stepPose`, `computeSkeleton`, `getIdlePose`, dan `CLIP_V2`.

## 6. Prinsip Pose Bela Diri (Gaya *Shadow Fight*)
- **Anticipation → Snap → Recovery:** Jangan gunakan *easing* linear pada serangan. Tarik pinggul/bahu lebih dulu (`15–25%`), ledakkan tebasan dalam *frame* cepat (`10–20%`), lalu biarkan momentum mereda dengan *overshoot* halus (`55–75%`).
- **Leading with the Pelvis:** Pukulan dan tendangan dimulai dari rotasi `pelvis → waist → chest`, baru disusul `shoulder → elbow → hand` (jeda 1–2 *frame*).
