# AGENTS.md — Aether Hero: Origin

## Identitas & Visi
- **Proyek:** Aether Hero: Origin (reboot orisinal dari Aether Hero V1).
- **Fokus Utama:** Animasi bela diri 2D ekstra luwes dan berbobot ala *Shadow Fight* menggunakan **Skeleton V2** (tulang belakang multi-ruas, IK kaki, *foot roll*).
- **Roster Awal (Vertical Slice):** Hanya **2 karakter orisinal wujud Base**:
  1. **Andre (Base)** — `T2`, Mastery `S (4)`, Sorcery `V (5)`, senjata `star_staff` Lv 3, `zoner`, `flight`.
  2. **Yaya Killer (Base)** — `T3`, Mastery `B (2)`, Sorcery `III (3)`, senjata `scythe` Lv 2, `assassin`, `hybrid`.
- **Dilarang:** Menambahkan karakter Marvel/DC, `Aryasena`, atau varian (`God of All`, `Tiaranoir`) pada fase *vertical slice* ini.

## Aturan Arsitektur & Kode
- **Stack:** Vanilla JS murni + HTML5 Canvas 2D + CSS (tanpa *bundler*, tanpa *framework*, 100% *offline-ready*).
- **Orientasi:** *Landscape-only* sejak awal (target uji utama `844×390` dan `1280×720`).
- **Performa:** **0 `ctx.shadowBlur` aktif**, hindari alokasi `createLinearGradient()`/array baru di dalam loop render (gunakan cache `WeakMap` berbatas), jaga keseimbangan `ctx.save()`/`ctx.restore()`.
- **UI:** Jangan gunakan tag `<select>`/`<option>` di HTML (gunakan *segmented button* / grid). Tema visual navy-kuning *slanted*. Potret `.webp` `512×512` dipakai di avatar/profil/grid/HUD ala *Tekken*; *spotlight* dan arena memakai renderer Canvas JS *live* (kecuali diputuskan lain pada tahap UI).
- **Storage & Cache:** Gunakan key baru yang terpisah dari V1 (mis. `aether_origin_v1_*`) dan `CACHE_NAME` baru di `sw.js`.
- **Single Source of Truth:** Semua *hitbox*, `bodyRadius`, `meleeReach`, `getBeamOrigin`, dan *afterimage* wajib membaca **Skeleton V2** melalui `RigAdapter` — jangan membuat angka geometri *hardcoded* terpisah.
- **Git:** Pastikan `git config user.name` dan `user.email` cocok dengan akun pemilik repo GitHub (bukan `web-flow`) agar preview Vercel tidak diblokir.

## Peta Referensi
- `docs/SKELETON_V2_BLUEPRINT.md` — Spesifikasi resmi rig, proporsi, IK, format klip V2, dan `RigAdapter`.
- `docs/LEGACY_SYSTEMS.md` — Aturan main yang diwarisi dari V1 (Tier `T0`–`T5`, Mastery `D`–`S`, Sorcery `I`–`V`, Traits, alur tempur, dan data Base Andre & Yaya Killer).
- `_legacy_ref/` — *(Telah dihapus setelah Tahap 4 selesai; arsip asli tersimpan di repo `Aether-Hero`.)*

## Backlog Catatan Porting (Tahap 4)
- [x] Trait `ui` (Ultra Instinct) disinkronkan ke **`+10%` (`0.10`)** pada teks & kode (`js/traits-v2.js`), selaras dengan implementasi aktual V1.
- Trait `Darkhold` (magic damage +30%; 2× lipat vs tier lebih unggul) disimpan sebagai *backlog* opsional untuk hero penyihir nanti.

## Roadmap Status
- [x] Tahap 0 — Setup repo baru, `AGENTS.md`, `SKELETON_V2_BLUEPRINT.md`, & pembersihan `LEGACY_SYSTEMS.md`
- [x] Tahap 1 — Engine Skeleton V2 + Pose Studio V2 (sandbox *slow-motion* `0.25×`)
- [x] Tahap 2 — Renderer Anatomi V2 (*sculpted bezier*, *colored lineart*, 2-tone shading) + manekin uji
- [x] Tahap 3 — Core Moveset Bela Diri (*anticipation → snap → recovery*) + 2 gaya senjata (`star_staff`, `scythe`)
  - [x] Tahap 3A — 12 klip gerak/pertahanan/reaksi + *cross-fade* blending + tab kategori studio
  - [x] Tahap 3B — Combo tangan kosong, `star_staff`, `scythe`, & *smear*
- [x] Tahap 4 — Porting sistem tempur V1 via `RigAdapter` (Tier, Mastery, Sorcery, Traits, AI, Audio, VFX)
  - [x] Tahap 4A — Data 2 Hero Base, Tier/Mastery/Sorcery, 11 Traits, Storage V2, & audit `RigAdapter`
  - [x] Tahap 4B — Engine tempur, AI, collision & sorcery proyektil via `RigAdapter`
  - [x] Tahap 4C — Audio SFX & VFX tanpa `shadowBlur`
- [ ] Tahap 5 — Rakit 2 Hero Inti Base (Andre & Yaya Killer)
  - [x] Tahap 5A — Infrastruktur `RenderHeroV2`, Andre (Base), poles `star_staff`, & hapus `_legacy_ref/`
  - [ ] Tahap 5B — Yaya Killer (Base) & poles `scythe`
- [ ] Tahap 6 — UI Navy-Kuning *Slanted* & Deploy Preview
