/**
 * js/traits-v2.js — Aether Hero: Origin (Tahap 4A)
 * Definisi & helper perhitungan murni untuk 11 trait V1:
 *   lifesteal, regen, crit, ui, totem, armor, berserk, drain, thorns, adapt, demon
 *
 * Catatan sinkronisasi: trait `ui` (Ultra Instinct) memakai +10% (0.10) baik di teks
 * maupun kode agar selaras dengan implementasi aktual V1.
 * Trait `Darkhold` tetap disimpan di backlog AGENTS.md (belum dimasukkan).
 *
 * Global namespace: window.AHO.TraitsV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  const TRAITS = Object.freeze([
    Object.freeze({
      id: 'lifesteal',
      name: 'Lifesteal',
      desc: 'Memulihkan 12% damage sebagai HP (diskala Overdrive).'
    }),
    Object.freeze({
      id: 'regen',
      name: 'Regenerasi',
      desc: 'Memulihkan 0,45% HP maks per detik saat HP di bawah penuh.'
    }),
    Object.freeze({
      id: 'crit',
      name: 'Kritikal',
      desc: 'Peluang crit +18% dan pengali crit naik menjadi 1,85× (normal 1,5×).'
    }),
    Object.freeze({
      id: 'ui',
      name: 'Ultra Instinct',
      desc: 'Peluang dodge refleks +10% (0.10) pada hit bersih non-ult.'
    }),
    Object.freeze({
      id: 'totem',
      name: 'Nafas Surga',
      desc: 'Saat HP habis, peluang bangkit 35% HP maks dengan invuln 1,2s (decay bertahap).'
    }),
    Object.freeze({
      id: 'armor',
      name: 'Baja',
      desc: 'Mengurangi semua damage masuk sebesar 18% (×0,82).'
    }),
    Object.freeze({
      id: 'berserk',
      name: 'Berserk',
      desc: 'Damage naik bertahap saat HP turun: ≤70% +8%, ≤50% +16%, ≤25% +26%, ≤10% +36%.'
    }),
    Object.freeze({
      id: 'drain',
      name: 'Serap Energi',
      desc: 'Mencuri 3,5 EN (basic) atau 8 EN (skill/heavy/ult) dari target saat mengenai hit.'
    }),
    Object.freeze({
      id: 'thorns',
      name: 'Pantul',
      desc: 'Memantulkan 14% damage melee bersih kembali ke penyerang.'
    }),
    Object.freeze({
      id: 'adapt',
      name: 'Adaptasi',
      desc: 'Semakin lama duel: damage keluar +1% tiap 3s (cap +35%), damage masuk -0,6% tiap 3s (cap -22%).'
    }),
    Object.freeze({
      id: 'demon',
      name: 'Demon',
      desc: 'Bonus damage vs T0/T1: +55%/+45% (penyerang T2–T5) atau +35%/+20% (penyerang T0–T1).'
    })
  ]);

  const TRAIT_MAP = Object.create(null);
  for (let i = 0; i < TRAITS.length; i++) {
    TRAIT_MAP[TRAITS[i].id] = TRAITS[i];
  }

  function hasTrait(fighter, id) {
    if (!fighter || !id || !Array.isArray(fighter.traits)) return false;
    return fighter.traits.indexOf(id) !== -1;
  }

  function getTrait(id) {
    if (!id) return null;
    return TRAIT_MAP[String(id)] || null;
  }

  function listTraits() {
    return TRAITS.slice();
  }

  /**
   * Bonus dodge refleks dari trait `ui` (+10% / 0.10, selaras implementasi V1).
   */
  function getDodgeBonus(fighter) {
    return hasTrait(fighter, 'ui') ? 0.10 : 0;
  }

  /**
   * Pengali damage keluar dari traits penyerang: berserk, adapt (atk), demon.
   */
  function getDamageOutMult(attacker, defender, timeSec, opts) {
    if (!attacker) return 1;
    let mult = 1;
    const t = Math.max(0, Number(timeSec) || 0);

    if (hasTrait(attacker, 'berserk')) {
      const maxHp = Math.max(1, Number(attacker.maxHp) || 1);
      const hp = Math.max(0, Number(attacker.hp) || 0);
      const hpPct = (hp / maxHp) * 100;
      const bBonus =
        hpPct <= 10 ? 0.36 :
        hpPct <= 25 ? 0.26 :
        hpPct <= 50 ? 0.16 :
        hpPct <= 70 ? 0.08 : 0;
      if (bBonus > 0) mult *= 1 + bBonus;
    }

    if (hasTrait(attacker, 'adapt')) {
      mult *= 1 + Math.min(0.35, (t / 3) * 0.01);
    }

    const skipDemon = Boolean(opts && opts.ignoreDemon);
    if (!skipDemon && hasTrait(attacker, 'demon') && defender) {
      const defTier = Number.isFinite(Number(defender.tier)) ? Number(defender.tier) : 3;
      if (defTier <= 1) {
        const atkTier = Number.isFinite(Number(attacker.tier)) ? Number(attacker.tier) : 3;
        const isHigh = atkTier <= 1;
        mult *= defTier === 0 ? (isHigh ? 1.35 : 1.55) : (isHigh ? 1.20 : 1.45);
      }
    }

    return mult;
  }

  /**
   * Pengali damage masuk dari traits bertahan: armor (0.82), adapt (def, cap -22%).
   */
  function getDamageInMult(defender, timeSec) {
    if (!defender) return 1;
    let mult = 1;
    const t = Math.max(0, Number(timeSec) || 0);

    if (hasTrait(defender, 'armor')) {
      mult *= 0.82;
    }
    if (hasTrait(defender, 'adapt')) {
      mult *= 1 - Math.min(0.22, (t / 3) * 0.006);
    }

    return mult;
  }

  /**
   * Parameter peluang & pengali kritikal (engine.js:4169-4174).
   */
  function getCritParams(attacker, elem) {
    const hasCrit = hasTrait(attacker, 'crit');
    const chance = 0.08 + (hasCrit ? 0.18 : 0) + (elem === 'slash' ? 0.06 : 0);
    const mult = hasCrit ? 1.85 : 1.5;
    return { chance, mult };
  }

  /**
   * Jumlah HP yang dipulihkan dari lifesteal (12% damage * odLs).
   */
  function calcLifesteal(attacker, dmg, odLs) {
    if (!attacker || attacker.dead || !hasTrait(attacker, 'lifesteal')) return 0;
    const d = Math.max(0, Number(dmg) || 0);
    const od = odLs == null ? 1 : Math.max(0, Number(odLs) || 0);
    return d * 0.12 * od;
  }

  /**
   * Jumlah HP regenerasi per frame (0.45% maxHp/detik * odHeal * dt).
   */
  function calcRegen(fighter, dt, odHeal) {
    if (!fighter || fighter.dead || !hasTrait(fighter, 'regen')) return 0;
    const maxHp = Math.max(0, Number(fighter.maxHp) || 0);
    const hp = Number(fighter.hp) || 0;
    if (maxHp <= 0 || hp >= maxHp) return 0;
    const dTime = Math.max(0, Number(dt) || 0);
    const od = odHeal == null ? 1 : Math.max(0, Number(odHeal) || 0);
    return maxHp * 0.0045 * od * dTime;
  }

  /**
   * Jumlah EN yang dicuri dari target (basic: 3.5, selainnya: 8).
   */
  function calcDrain(attacker, target, tier) {
    if (!attacker || !target || !hasTrait(attacker, 'drain')) return 0;
    const curEn = Math.max(0, Number(target.en) || 0);
    const amt = tier === 'basic' ? 3.5 : 8;
    return Math.min(curEn, amt);
  }

  /**
   * Jumlah damage pantulan thorns pada serangan melee bersih (14% dmg).
   */
  function calcThorns(defender, dmg, isMelee, cleanHit) {
    if (!defender || !isMelee || !cleanHit || !hasTrait(defender, 'thorns')) return 0;
    const d = Math.max(0, Number(dmg) || 0);
    return d * 0.14;
  }

  /**
   * Menghitung peluang totem berikutnya setelah sukses bangkit:
   * 100 -> 56 -> 30 -> 14 -> 4 -> 0
   */
  function nextTotemChance(prev) {
    const p = Number(prev) || 0;
    return p <= 12 ? 0 : Math.max(0, Math.round(p * 0.6 - 4));
  }

  /**
   * Menguji kebangkitan Nafas Surga (`totem`).
   * Fungsi murni: tidak memutasi fighter kecuali pemanggil menerapkan hasilnya,
   * atau mengembalikan detail hasil { revived, prevChance, nextChance, reviveHp, invulnTimer }.
   */
  function rollTotemRevive(fighter, rng) {
    if (!fighter || !hasTrait(fighter, 'totem')) {
      return { revived: false, prevChance: 0, nextChance: 0, reviveHp: 0, invulnTimer: 0 };
    }
    const prevChance = fighter.totemChance === undefined ? 100 : Math.max(0, Number(fighter.totemChance) || 0);
    if (prevChance <= 0) {
      return { revived: false, prevChance: 0, nextChance: 0, reviveHp: 0, invulnTimer: 0 };
    }
    const rollFn = typeof rng === 'function' ? rng : Math.random;
    const hit = rollFn() * 100 < prevChance;
    if (!hit) {
      return { revived: false, prevChance, nextChance: 0, reviveHp: 0, invulnTimer: 0 };
    }
    const maxHp = Math.max(1, Number(fighter.maxHp) || 1);
    return {
      revived: true,
      prevChance,
      nextChance: nextTotemChance(prevChance),
      reviveHp: Math.round(maxHp * 0.35),
      invulnTimer: 1.2
    };
  }

  AHO.TraitsV2 = {
    TRAITS,
    hasTrait,
    getTrait,
    listTraits,
    getDodgeBonus,
    getDamageOutMult,
    getDamageInMult,
    getCritParams,
    calcLifesteal,
    calcRegen,
    calcDrain,
    calcThorns,
    nextTotemChance,
    rollTotemRevive
  };
})(window);
