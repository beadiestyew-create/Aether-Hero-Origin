# AGENTS.md — Aether Hero: Origin

## Identitas & Visi
- **Proyek:** Aether Hero: Origin (reboot orisinal dari Aether Hero V1).
- **Fokus Utama:** Animasi bela diri 2D ekstra luwes dan berbobot ala *Shadow Fight* menggunakan **Skeleton V2** (tulang belakang multi-ruas, IK kaki, *foot roll*).
- **Roster resmi (`RosterV2`, stats/HUD):** Tetap **2 karakter orisinal wujud Base**:
  1. **Andre (Base)** — `T2`, Mastery `S (4)`, Sorcery `V (5)`, senjata `star_staff` Lv 3, `zoner`, `flight`.
  2. **Yaya Killer (Base)** — `T3`, Mastery `B (2)`, Sorcery `III (3)`, senjata `scythe` Lv 2, `assassin`, `hybrid`.
- **Dilarang:** Menambahkan karakter Marvel/DC atau varian (`God of All`, `Tiaranoir`) pada fase *vertical slice* ini. `Aryasena`, `Yukishiro Akane`, `Emperor`, dan `Genderuwo` baru berupa preset visual; jangan tambahkan ke `RosterV2` tanpa persetujuan pemilik.

## Aturan Arsitektur & Kode
- **Stack:** Vanilla JS murni + HTML5 Canvas 2D + CSS (tanpa *bundler*, tanpa *framework*). Jangan buat `package.json`, npm, atau linter.
- **Deploy:** Vercel auto-deploy file statis. **Dilarang membuat `vercel.json`** (pernah membuat deploy ditolak).
- **Offline/PWA:** Masih *planned*; `sw.js` dan manifest belum ada.
- **Orientasi:** *Landscape-only* sejak awal (target uji utama `844×390` dan `1280×720`).
- **Performa:** **0 `ctx.shadowBlur` aktif**, hindari alokasi array/objek baru per frame, jaga keseimbangan `ctx.save()`/`ctx.restore()`.
- **UI:** Jangan gunakan tag `<select>`/`<option>` di HTML (gunakan *segmented button* / grid). Tema visual navy-kuning *slanted*. Potret `.webp` `512×512` dipakai di avatar/profil/grid/HUD ala *Tekken*; *spotlight* dan arena memakai renderer Canvas JS *live* (kecuali diputuskan lain pada tahap UI).
- **Aset lama:** `assets/art/*_portrait.webp` dan `*_full.webp` masih dipakai HUD arena dan `roster-v2.js`; tahan sampai migrasi ke `assets/portraits/`.
- **Storage & Cache:** Gunakan key baru yang terpisah dari V1 (mis. `aether_origin_v1_*`) dan `CACHE_NAME` baru saat `sw.js` dibuat.
- **Single Source of Truth:** Semua *hitbox*, `bodyRadius`, `meleeReach`, `getBeamOrigin`, dan *afterimage* wajib membaca **Skeleton V2** melalui `RigAdapter` — jangan membuat angka geometri *hardcoded* terpisah.
- **Git:** Pastikan `git config user.name` dan `user.email` cocok dengan akun pemilik repo GitHub (bukan `web-flow`) agar preview Vercel tidak diblokir.

## Status Visual Skinned V2
- **6 preset hero:** `Andre`, `Yaya Killer`, `Aryasena`, `Yukishiro Akane`, `Emperor`, `Genderuwo`. `RosterV2` (stats/HUD) tetap 2 hero.
- **Tanpa senjata:** `Emperor` dan `Genderuwo`. **`flight` aktif:** hanya `Andre`.
- **Rig opsional `beast` (khusus Genderuwo):** mesh aktif otomatis di `bindEngine`; proporsi bungkuk, lengan panjang, kaki pendek, dan `worldScale` 1.24 disusun ulang di `SkinnedAdapterV2` (`buildRigJoints`, di luar blok Astra) tanpa mengubah SkeletonV2. Hitbox tetap mengikuti SkeletonV2.
- **9 slot modular:** `hair`, `headgear`, `neckwear`, `torsoTop`, `outerBack`, `bottom`, `arms`, `legs`, `weapon`.
- **Aturan render (Pure Canvas 2D):** 0 gambar pada karakter tempur, 0 `ctx.shadowBlur`, 0 `ctx.filter`, 0 `createLinearGradient`, 0 `ctx.clip()`, 0 alokasi per frame, `save`/`restore` seimbang 1:1, 0 `<select>`.
- Renderer vektor lama (`RenderBodyV2`/`RenderHeroV2`) tetap dipertahankan sebagai fallback.

## Alur Kerja Astra
- Studio kanonik: `Origin_SkinnedBody_Studio_v9_2.html`, **wajib tetap standalone** sebagai bahan lampiran untuk upgrade berikutnya.
- `js/render-skinned-body-v2.js` adalah ekstrak 1:1 blok `AHO_SKINNED_RENDERER_START..END` ditambah adapter `SkinnedAdapterV2`. **Dilarang dipecah atau diformat ulang.**
- Di dalam blok Astra pada file JS tersebut ada **3 patch repo** yang tidak ada di studio. Saat upgrade versi Astra, terapkan ulang ketiganya agar tidak tertimpa:
  1. **`weaponAngle`:** `o.weaponAngle` eksplisit tetap dihormati saat pose `down` (rebah).
  2. **Jubah `Knockdown`:** `down` hanya aktif bila tubuh dekat lantai (`nearFloor`), dengan penanganan lantai saat `groundY` tidak diberikan.
  3. **Ekspor `A._drawAstraWeapon`:** fungsi `drawDropped`, dipakai `SkinnedAdapterV2.drawDroppedWeapon` untuk senjata jatuh.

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
