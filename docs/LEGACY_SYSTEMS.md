# Aether Hero — Legacy Systems Reference (`LEGACY_SYSTEMS.md`)

> Dokumen ekstraksi dari repo `Aether-Hero` (branch `feat/anime-visual-phase0`, HEAD `124ff75`) untuk referensi reboot **Aether Hero: Origin**.
> Tidak mencakup `js/poses.js`, `js/render*.js`, `js/cinematic.js`, `js/ui.js`, maupun 21 hero lainnya.

---

## 1. Sistem Tier, Statistik Tempur, Mastery, Sorcery & Weapon Lv

### 1.1 Tier (`T0`–`T5`) — Manual, Bukan Otomatis
> **Catatan Penting:** Repo aktual memakai **6 tier (`T0`–`T5`)**, bukan `T1`–`T5`. **`T0`** adalah yang terkuat (dipakai varian Andre `God of All`).

- **Lokasi:** `js/roster.js:20-27` (`TIERS`), `js/roster.js:1486-1528` (`computeCombatStats`).
- **Penetapan:** **Manual** per hero/varian melalui properti `tier` (tidak dihitung otomatis dari `power`/`speed`/`energy`/`skill`). Jika nilai tidak valid/kosong, fallback ke **`3` (`T3`)**. Pada mode `opts.equalized === true`, tier dipaksa ke `3` (`mult = 2.5`) dan semua stat (`power`, `speed`, `energy`, `skill`) dipaksa `80`.

| Tier | Label | Nama | `mult` |
| ---: | :--- | :--- | ---: |
| `0` | `T0` | Absolut / Omnipotent | `4.80` |
| `1` | `T1` | Transenden / Multiversal | `3.45` |
| `2` | `T2` | Kosmik / Realitas | `2.95` |
| `3` | `T3` | Planet / Apex | `2.50` |
| `4` | `T4` | Nasional / Strategis | `2.10` |
| `5` | `T5` | Garda Depan / Elit | `1.75` |

### 1.2 Rumus Statistik Tempur (`Roster.computeCombatStats`, `js/roster.js:1486-1528`)
```js
maxHp       = Math.max(1200, Math.round((3200 + power * 28 + energy * 10) * Math.pow(mult, 0.85)));
atk         = Math.max(8,    (14 + power * 0.36) * Math.pow(mult, 0.80) * 5); // V16.7: x5
maxEn       = Math.max(80,   100 + Math.round((energy - 50) * 0.6));
enRegen     = 3.4 + energy * 0.05;
speedRating = (25 + speed * 0.95) * (eq ? 1 : (1 + (5 - tier) * 0.05));
```
- Bila `equalized && equalNoPassives`, array `traits` dan `attributes` dikosongkan.

### 1.3 Mastery (`0`–`4` / Grade `D`–`S`)
- **Lokasi:** `js/roster.js:265-295` (`MASTERY_*`, `getMastery`).
- Nilai default untuk hero tanpa field `mastery` eksplisit fallback ke **`1` (`C`)**.

| Level | Grade | Label | Kemampuan Kunci | Peluang Parry Dasar (`engine.js:2849`) |
| ---: | :---: | :--- | :--- | ---: |
| `0` | `D` | Tanpa Bela Diri | Jab, Cross, Tebasan, Palu, Body Slam | `0%` |
| `1` | `C` | Pemula | Tekel, Tusukan, blok atas/bawah, mundur, merunduk | `14%` |
| `2` | `B` | Ahli | Uppercut, Sapuan, Roundhouse, Parry aktif, Slip/Weave, Flip Get-up | `22%` |
| `3` | `A` | Master | Superman Punch, Tornado Kick, Ground Pound, Counter langsung, Salto/Wall Flip | `28%` |
| `4` | `S` | Grandmaster | Suplex, Throw Reversal | `34%` |

- Pengali bersenjata pada peluang parry: `× 1.15`; terhadap serangan berat/tekel: `× 0.35`.
- Efek selisih mastery (`BALANCE`, `js/engine.js:53-69`, `4068-4072`, `4187-4188`):
  - Serangan melee: jika `d = attacker.mastery - target.mastery > 0`, `dmg *= 1.08 ** (d * bonusScale)`.
  - Pertahanan terlatih (`_trainedGuard`): jika `d = target.mastery - attacker.mastery > 0`, `dmg *= 0.94 ** (d * bonusScale)`.

### 1.4 Sorcery (`1`–`5` / Romawi `I`–`V`)
- **Lokasi:** `js/roster.js:299-348` (`SORCERY_*`, `getSorcery`, `getMaxElements`).
- Terpisah dari Mastery & Gadget (`tech`, `webbing`). Fallback default: **`1` (`I`)**.

| Level | Romawi | Label | Maks. Elemen (`SORCERY_MAX_ELEMS`) | `SORCERY_LV_MUL` | Pola Terbuka (`SORCERY_PATTERNS`) |
| ---: | :---: | :--- | ---: | ---: | :--- |
| `1` | `I` | Tanpa Sihir | `0` | `1.00` | Fisik atau Alat/Tech saja |
| `2` | `II` | Pemula | `2` | `1.03` | `B1` Bola tunggal |
| `3` | `III` | Ahli | `3` | `1.06` | `B2` Semburan, `B3` Banyak bola, `G1` Sembur tanah |
| `4` | `IV` | Master | `4` | `1.09` | `G2` Rambat lantai, `L1` Raksasa langit |
| `5` | `V` | Grandmaster | `4` | `1.12` | `L2` Hujan langit + 2 sumber sekaligus |

- Catatan index array `SORCERY_LV_MUL = [1.00, 1.00, 1.03, 1.06, 1.09, 1.12]` (diakses langsung dengan index level `1..5`).
- Bonus selisih sorcery (`js/engine.js:4189-4190`): untuk serangan non-melee (`!o.isMelee`), jika `ds = attacker.sorcery - target.sorcery > 0`, `dmg *= 1.06 ** (ds * bonusScale)`.
- Catatan khusus Gadget (`js/engine.js:191-197`): jika `sorcery <= 1` dan punya `'tech'`, elemen dipaksa `['tech']`; jika `sorcery >= 2`, `'tech'` di-`unshift` dan `'webbing'` di-`push`.

### 1.5 Weapon Level (`1`–`3`)
- **Lokasi:** `js/roster.js:384-394` (`WEAPON_LV_*`).
- `WEAPON_LV_LABELS = ['Pemula', 'Ahli', 'Master']`
- `WEAPON_LV_MUL = [1.00, 1.00, 1.05, 1.10]` (Lv1 `+0%`, Lv2 `+5%`, Lv3 `+10%` damage senjata).
- Lv3 membuka 2 **Jurus Master** (CD `10.0s`, biaya `0 EN`, total damage `2–3×` dasar).
- Default 3 hero: `andre: 3`, `aryasena: 3`, `yaya_killer: 2` (`Tiaranoir`: `3`).

---

## 2. Daftar Lengkap Traits (11 Trait)

Definisi UI: `js/roster.js:49-61`. Implementasi aktif: `js/engine.js`.

| ID | Nama | Rumus / Efek Aktual di Kode | Lokasi Penerapan |
| :--- | :--- | :--- | :--- |
| `lifesteal` | Lifesteal | `heal = dmg * 0.12 * od.ls` (12% damage jadi HP, dilemahkan saat Overdrive). Berlaku juga pada throw/grab. | `js/engine.js:4306-4310`, `5409-5413` |
| `regen` | Regenerasi | `hp += maxHp * 0.0045 * od.heal * dt` (0,45% HP maks/detik, saat `hp < maxHp`). | `js/engine.js:1420-1422` |
| `crit` | Kritikal | Peluang crit dasar `0.08` (`+0.06` jika `elem === 'slash'`), **`+0.18`** bila punya `crit`. Multiplier crit **`1.85×`** (normal `1.5×`). Hanya pada `cleanHit`. | `js/engine.js:4169-4174` |
| `ui` | Ultra Instinct | Menambah peluang dodge refleks sebesar **`+0.10` (+10%)** (total dodge di-cap `0.28`, atau `0.42` untuk underdog `gap`). CD dodge `1.25s`, nonaktif saat `ult` / `tumble`. **Ketidaksesuaian UI:** `roster.js:53` menulis `+14%`, kode memakai `0.10`. | `js/engine.js:4120-4138` |
| `totem` | Nafas Surga | Mulai dengan `totemChance = 100`. Saat `hp <= 0`, roll `random()*100 < totemChance`: bangkit di **`35% maxHp`**, `invulnTimer = 1.2s`, reset stun/tumble, dorong penyerang; lalu decay `prev <= 12 ? 0 : max(0, round(prev * 0.6 - 4))` (`100→56→30→14→4→0`). Jika gagal, langsung `0`. | `js/engine.js:186`, `366`, `4362-4388` |
| `armor` | Baja | Semua damage masuk yang melalui `_dealDamage` dikali **`0.82`** (-18%). | `js/engine.js:4176` |
| `berserk` | Berserk | Bonus damage bertahap berdasarkan `%HP` penyerang: `<=70%: +8%`, `<=50%: +16%`, `<=25%: +26%`, `<=10%: +36%`. | `js/engine.js:4153-4158` |
| `drain` | Serap Energi | Saat hit mengenai target, curi EN `min(target.en, tier === 'basic' ? 3.5 : 8)` dan tambahkan ke penyerang (di-clamp `maxEn`). | `js/engine.js:4300-4304` |
| `thorns` | Pantul | Pada hit melee bersih (`o.isMelee && cleanHit`), pantulkan **`dmg * 0.14`** ke penyerang via `_applyRawDamage` (`source: 'thorns'`, `elem: 'slash'`). | `js/engine.js:4343-4345` |
| `adapt` | Adaptasi | Makin lama duel (`this.time` dalam detik): damage keluar `*= 1 + min(0.35, (t / 3) * 0.01)` (cap `+35%` di ~105s); damage masuk `*= 1 - min(0.22, (t / 3) * 0.006)` (cap `-22%` di ~110s). | `js/engine.js:4159-4161`, `4177` |
| `demon` | Demon | Counter dewa (aktif saat `target.tier <= 1`, termasuk di throw/grab): jika penyerang `tier <= 1`, `×1.35` vs `T0` / `×1.20` vs `T1`; jika penyerang `tier >= 2`, `×1.55` vs `T0` / `×1.45` vs `T1`. | `js/engine.js:4162-4166`, `5404` |

*(Catatan tambahan `engine.js:1416`: atribut `tech_frame` menambah regen energi pasif `+2.1 EN/detik`.)*

---

## 3. Data Mentah 2 Hero Inti (Base)

Sumber: `js/roster.js:277-279`, `322-324`, `392-393`, `555-798`, `1004-1037`.

### 3.1 Andre (`id: 'andre'`)
```json
{
  "id": "andre",
  "name": "Andre",
  "category": "Custom",
  "icon": "crown",
  "tier": 2,
  "power": 92,
  "speed": 92,
  "energy": 94,
  "skill": 94,
  "mastery": 4,
  "sorcery": 5,
  "weapon": "star_staff",
  "weaponLv": 3,
  "archetype": "zoner",
  "mobility": "flight",
  "beamOrigin": "weapon",
  "ultBeamOrigin": "hands",
  "elements": ["cosmic", "void", "light", "telekinesis"],
  "traits": ["adapt", "ui", "regen", "crit"],
  "attributes": ["crown", "cape"],
  "visuals": ["stoic_glow"],
  "skillNames": ["TITAH AETHER", "GERHANA MUTLAK", "SINGULARITAS NOL"],
  "aura": "#f5b841",
  "color": "#0f0a1f",
  "secondary": "#f5b841",
  "accent": "#ffe58f",
  "skinColor": "#f4f4f8",
  "eyeColor": "#141126",
  "bodyBuild": "athletic",
  "faceStyle": "expressive",
  "outfitTop": "coat",
  "outfitBottom": "greaves",
  "hairStyle": "short_spiky",
  "hairColor": "#18181b",
  "shoeStyle": "armor",
  "shoeColor": "#0f0a1f",
  "headStyle": "plain",
  "scale": 1.04,
  "thick": 1.04,
  "variants": [
    {
      "name": "Base",
      "tier": 2,
      "power": 92, "speed": 92, "energy": 94, "skill": 94,
      "aura": "#f5b841", "color": "#0f0a1f", "secondary": "#f5b841", "accent": "#ffe58f",
      "skinColor": "#f4f4f8", "hairColor": "#18181b", "eyeColor": "#141126", "shoeColor": "#0f0a1f",
      "visuals": ["stoic_glow"],
      "art": { "portrait": "./assets/art/andre_portrait.webp", "full": "./assets/art/andre_full.webp" }
    }
  ]
}
```

### 3.2 Yaya Killer (`id: 'yaya_killer'`)
```json
{
  "id": "yaya_killer",
  "name": "Yaya Killer",
  "category": "Custom",
  "icon": "flower",
  "tier": 3,
  "power": 84,
  "speed": 90,
  "energy": 86,
  "skill": 88,
  "mastery": 2,
  "sorcery": 3,
  "weapon": "scythe",
  "weaponLv": 2,
  "archetype": "assassin",
  "mobility": "hybrid",
  "jumpPower": 1.28,
  "beamOrigin": "weapon",
  "elements": ["energy", "light", "void"],
  "traits": ["lifesteal", "crit", "ui"],
  "attributes": ["wings"],
  "visuals": ["floral_win"],
  "skillNames": ["KELOPAK MAUT", "BADAI SAKURA", "MEKARSARI VOID"],
  "aura": "#ff4da6",
  "color": "#ec4899",
  "secondary": "#831843",
  "accent": "#ffe4f2",
  "skinColor": "#f3d2b8",
  "eyeColor": "#ff4da6",
  "bodyType": "female",
  "bodyBuild": "slim",
  "faceStyle": "expressive",
  "outfitTop": "robe",
  "outfitBottom": "skirt",
  "hairStyle": "long_ponytail",
  "hairColor": "#431278",
  "shoeStyle": "boot",
  "shoeColor": "#9d174d",
  "headStyle": "flower",
  "scale": 0.98,
  "thick": 0.94,
  "variants": [
    {
      "name": "Yaya Killer",
      "tier": 3,
      "power": 84, "speed": 90, "energy": 86, "skill": 88,
      "mastery": 2, "sorcery": 3, "weaponLv": 2,
      "archetype": "assassin",
      "aura": "#ff4da6", "color": "#ec4899", "secondary": "#831843", "accent": "#ffe4f2",
      "skinColor": "#f3d2b8", "headStyle": "flower", "faceStyle": "expressive",
      "outfitTop": "robe", "outfitBottom": "skirt", "shoeStyle": "boot", "shoeColor": "#9d174d",
      "hairStyle": "long_ponytail", "hairColor": "#431278", "eyeColor": "#ff4da6",
      "weapon": "scythe", "mobility": "hybrid", "beamOrigin": "weapon",
      "elements": ["energy", "light", "void"],
      "traits": ["lifesteal", "crit", "ui"],
      "attributes": ["wings"],
      "visuals": ["floral_win"],
      "skillNames": ["KELOPAK MAUT", "BADAI SAKURA", "MEKARSARI VOID"],
      "art": { "portrait": "./assets/art/yaya_killer_portrait.webp", "full": "./assets/art/yaya_killer_full.webp" }
    }
  ]
}
```

---

## 4. Ringkasan Alur Tempur & Modul Pendukung

### 4.1 Konstanta Dunia & Fisika (`js/engine.js:12-40`)
- Arena side-view `2200 × 1050` (`FLOOR_Y = 900`, `CEIL_Y = 24`, `WALL_PAD = 24`).
- Gravitasi asimetris: `GRAVITY_UP = 2100`, `GRAVITY_DOWN = 3350`, `GRAVITY_TUMBLE_DOWN = 3700`.
- Biaya EN (`COSTS`): `basic: 0`, `sig: 25`, `ult: 65`, `dash: 8`, `vanish: 12`.
- Cooldown dasar (`BASE_CD`): `basic: 0.34`, `sig: 2.65`, `ult: 8.6`, `dash: 0.92`, `vanish: 4.5`, `jump: 0.16`, `superJump: 1.5`, `webZip: 2.4`, `diveSlam: 4.2`, `tackle: 3.8`, `weaponMaster: 10.0`.
- Perolehan EN basic: hit `+9`, clash `+5`, swing `+2.2`. Target bertahan juga mendapat EN saat terkena hit (`basic +2.2`, `sig +5.5`, `ult +11`, `engine.js:4314`).
- Regen EN pasif: `(enRegen * 0.42 + techEn) * od.en * dt` (`engine.js:1417`).

### 4.2 Overdrive & Timeout (`js/engine.js:835-843`, `1194-1231`)
| Fase | Waktu | `dmg` | `spd` | `en` | `cd` | `heal` | `ls` |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Normal | `00:00–00:59` | `1.0×` | `1.0×` | `1.0×` | `1.0×` | `1.0×` | `1.0×` |
| Overdrive 2× | `01:00–01:59` | `2.0×` | `1.26×` | `1.9×` | `1.24×` | `0.42×` | `0.34×` |
| Overdrive 4× | `02:00+` | `4.0×` | `1.46×` | `2.5×` | `1.42×` | `0.16×` | `0.14×` |
- Batas waktu duel penuh: `240s` (seri `%HP` ditentukan total damage lalu undi).

### 4.3 Combo, Guard, Parry, Clash & Beam Struggle
- **AI / Basic Chain (`_doBasicMeleeChain`, `_chooseClip`, `js/engine.js:2471-2544`):** 3-step combo (`comboStep 0→1→2`), reset timer `1.35s`. Jika hero punya keluarga senjata (`AH.Weapons.getFamilyId`), pemilihan klip didelegasikan ke `AH.Weapons.chooseMove`. Di mode `calc`, AI menahan serangan saat lawan rebah atau sedang menyerang (peluang 80% beri jeda parry).
- **Combo Scaling (`js/engine.js:4144-4150`):** tiap `cleanHit` beruntun menurunkan damage `8%`, lantai `45%` (`comboTakenTimer = 1.25s`).
- **Guard (`js/engine.js:4100-4115`):** serangan dari depan saat `guarding` dikurangi ke `0.28×` (melee bershield) / `0.34×` (beam bershield) / `0.48×` (melee) / `0.58×` (beam), ditambah knockback `0.32×`.
- **Parry / Counter (`_tryParry`, `js/engine.js:2842-2936`):** pool opsi naik sesuai `mastery` (`high_block`/`low_block`/`backstep`/`duck` → `parry`/`slip`/`weave`/`check` → `counter`/`reversal_sweep`). `block` tetap memberi chip damage `0.32×`; `parry`/`counter` berpeluang melucuti senjata (`weapons.tryDrop`). `parryCd = 1.55s`, `parryT = 0.3s`.
- **Clash & Beam Struggle (`js/engine.js:2949-2964`, `3590-3625`):** dua serangan aktif bersamaan menghasilkan clash + dorong mundur `320` + EN `+5`. Dua beam Ult bertabrakan memicu `beamStruggle` (`1.35s`, adu `atk * (1 + energy * 0.005)`).
- **Hitstop & Impact (`js/engine.js:4326-4338`):** hit berat/crit/ult memicu `fx.addHitstop`, `fx.triggerImpactFrame(0.052, true)`, dan `fx.addShake` (dinonaktifkan di `isMiniDuel`).
- **Urutan Pengali `_dealDamage` (`js/engine.js:4086-4347`):** `invuln` → `guard` → `dodge (UI/spd/skill)` → `od.dmg` → `comboScale` → `berserk` → `adapt (atk)` → `demon` → `crit` → `armor` → `adapt (def)` → jitter `0.94..1.06` → `isMiniDuel ×1.15` → `mastery/sorcery bonus` → `_trainedGuard` → `floor` → `_capDamage` → status efek (`burn`/`bleed`/`blind`/dll.) → `drain` & `lifesteal` → `_applyRawDamage` → `thorns`.

### 4.4 Peran Modul Referensi Lain di Dalam Paket
- `js/weapons.js` (1626 baris): 6 keluarga senjata aktif (`hammer`, `shield`, `sword`, `dagger`, `polearm`, `thrown`), 36 variasi gerakan (2 Pemula / 2 Ahli / 2 Master), mekanik lepas/curi senjata (`tryDrop`).
- `js/sorcery.js` (3359 baris): 7 pola sihir (`B1–B3`, `G1–G2`, `L1–L2`) + dual-source Lv V, 10 elemen sihir + `tech`, predictive lead, dan jurus fisik/alat hero Lv I.
- `js/audio.js` (1445 baris): synthesizer SFX Web Audio API + pemutar BGM custom via IndexedDB.
- `js/storage.js` (906 baris): dual storage (`localStorage` + `IndexedDB`), migrasi schema v5→v6, simpan OC/settings/riwayat.
- `js/effects.js` (2623 baris): VFX partikel, hitstop, inverted impact frame, afterimage siluet anime, crater/debris, zero `shadowBlur`.

---

## 5. Peta Ketergantungan ke Rig Lama (Untuk Memutus ke Skeleton V2)

> **Catatan `DIM`:** Simbol `DIM` **tidak muncul sama sekali** (`0` hit) di `js/engine.js`, `js/weapons.js`, maupun `js/sorcery.js` — `DIM` terisolasi di lapisan rig/renderer lama.
> Seluruh ketergantungan logika tempur terhadap rig lama berada pada antarmuka berikut:

### 5.1 Titik Ketergantungan di `js/engine.js` (99 baris match)
1. **Helper Geometri & Jangkauan Lokal:**
   - `bodyCenter(f)` (`L124-133`): membaca `f.skel.chest.{x,y}` dan `f.skel.hip.{x,y}` (fallback ke `{ x: f.x, y: f.y - 45 * scale }`). Dipakai di ~24 titik (collision, projectile, beam, VFX, kamera, grab IK `L5395`).
   - `bodyRadius(f)` (`L135-139`): `30 * s * (0.85 + th * 0.15)`. Dipakai untuk spacing (`L2346`), dive slam (`L1618`), melee reach (`L2945`), AoE (`L3457`), beam width hit (`L3550`), projectile hit (`L3889`), orbit blade (`L4005`).
   - `meleeReachOf(f)` (`L141-146`): `82 + (s - 1) * 28 + weapBonus` (`38` untuk `spear`/`star_staff`, `24` senjata panjang lain). Dipakai di `L1660`, `1664`, `1808`, `2765`, `2816`, `2945`.
2. **Pembacaan Langsung Subfield `f.skel`:**
   - `f.skel.shieldPos` (`L1077-1078`): posisi ring VFX guard/shield.
   - `f.skel.handF` (`L1094-1095`): posisi ring VFX tangan depan.
   - `f.skel` dilempar utuh ke VFX (`fx.spawnAfterimage`, `fx.spawnVanish`): `L1614-1616`, `1656-1658`, `1824-1826`, `1981-1985`, `2389`, `2400`, `2421`, `3495`, `4134`.
3. **Kontrak API `AH.Poses`:**
   - `AH.Poses.getWeaponCategory(x)` (`L44`)
   - `AH.Poses.createPoseState()` (`L370`)
   - `AH.Poses.computeSkeleton(f, dt)` (`L378`, `2416`, `3594-3595`, `4648`)
   - `AH.Poses.getIdlePose(f)` (`L1015`, `4569`, `4595`, `4640`)
   - `AH.Poses.stepPose(f.pose, target, dt, opts)` (`L4645`)
   - `AH.Poses.CLIP_V2` (`L2547`, `2628`, `2671`)
   - `AH.Poses.getBeamOrigin(f.skel, origType, f.weaponThrown)` (`L3048`, `3123`, `3203`, `3236`, `3598-3599`)

### 5.2 Titik Ketergantungan di `js/weapons.js`
- `centerOf` (`L27-30`): membaca `f.skel.chest` & `f.skel.hip`.
- `AH.Poses.getBeamOrigin(f.skel, 'hand', false)` (`L43-44`).
- Registrasi & pembacaan klip `AH.Poses.CLIP_V2`: `L9`, `530-532`, `595`, `1261`.
- Subfield langsung: `f.skel.shieldPos` (`L846-847`), `f.skel.handF` (`L950-951`).
- VFX yang menerima `f.skel`: `spawnAfterimage` / `spawnVanish` (`L932`, `966`, `998-999`, `1007`, `1043`).

### 5.3 Titik Ketergantungan di `js/sorcery.js`
- `centerOf` (`L156-159`): membaca `f.skel.chest` & `f.skel.hip`.
- `AH.Poses.getBeamOrigin(f.skel, orig, f.weaponThrown)` (`L172-178`).
- `owner.skel` untuk `spawnAfterimage` (`L1885-1887`, `2053-2055`).
- `ow.skel.handF` (`L3190`).

### 5.4 Rekomendasi Adapter untuk Skeleton V2
Untuk memutus rig lama dengan perubahan minimal di logika tempur, cukup bungkus **1 objek adapter `RigAdapter`** yang menyediakan:
1. `getAnchor(f, name)` → mengembalikan `{ x, y }` untuk `'center'`, `'chest'`, `'hip'`, `'handF'`, `'shieldPos'`, `'weaponTip'`, `'eyes'`.
2. `getBounds(f)` → menggantikan `bodyRadius(f)` dan `meleeReachOf(f)`.
3. `getBeamOrigin(f, originType)` → menggantikan `AH.Poses.getBeamOrigin(...)`.
4. `getSnapshotPose(f)` → format pose ringkas pengganti `f.skel` mentah untuk `spawnAfterimage` / `spawnVanish` di `effects.js`.
5. `stepPose(f, clipOrState, dt, opts)` & `getClipMeta(clipId)` → menggantikan `AH.Poses.stepPose`, `computeSkeleton`, `getIdlePose`, dan `CLIP_V2`.
