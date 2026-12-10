import { RosterMember, WowClass } from '../types';

/**
 * Buff and debuff coverage for vanilla-era comps.
 *
 * Data-driven on purpose: add, remove, or re-weight any entry here and both the
 * coverage panel and the auto-fill scoring follow. `preferredSpecs` are hints
 * only — coverage is decided by class, because imported specs are free text
 * ("Druid? (better be resto mf)") and matching on them would produce phantom
 * gaps that don't exist.
 */

export type BuffCategory = 'buff' | 'debuff';

export interface BuffDef {
  id: string;
  name: string;
  category: BuffCategory;
  /** Class that can bring it. */
  className: WowClass;
  /** Specs that bring it best — used to break ties in auto-fill, never to decide coverage. */
  preferredSpecs?: string[];
  /** How much an auto-fill should want this. Raid-wide buffs matter most. */
  weight: number;
}

/**
 * WoW: Forever (Alliance) raid buffs and debuffs.
 *
 * Sources (checked 2026-12-10):
 *  - Wowhead Forever raid composition tool: wowhead.com/forever/raid-composition
 *  - Wowhead / Icy Veins coverage of the Oct 15 build ("Many buffs now raid-wide")
 *    and Forever class deep dives / hotfix notes.
 *
 * Forever-specific changes reflected here:
 *  - Alliance can play Shaman (Dwarf only), so totems stay in the list.
 *  - Windfury, Grace of Air, Strength of Earth, Trueshot Aura, Battle Shout,
 *    Leader of the Pack and Moonkin Aura are raid-wide. Moonkin Aura is spell crit only.
 *  - Blessing of Salvation was replaced by Salvation / Mass Salvation, which no
 *    longer takes a blessing slot.
 *  - Curse of Shadow was removed; Curse of the Elements now covers all magic.
 *  - Winter's Chill, Improved Scorch and Shadow Weaving only benefit the caster,
 *    so they are no longer listed as raid debuffs.
 *  - Expose Armor was buffed (~5 Sunders) and no longer blocks Sunder Armor.
 */
export const BUFF_DEFS: BuffDef[] = [
  // ── Raid-wide buffs ────────────────────────────────────────────────────────
  { id: 'arcane-intellect', name: 'Arcane Brilliance', category: 'buff', className: 'Mage', weight: 3 },
  { id: 'fortitude', name: 'Prayer of Fortitude', category: 'buff', className: 'Priest', weight: 3 },
  { id: 'divine-spirit', name: 'Prayer of Spirit', category: 'buff', className: 'Priest', weight: 2 },
  { id: 'shadow-protection', name: 'Prayer of Shadow Protection', category: 'buff', className: 'Priest', weight: 1 },
  { id: 'mark-of-the-wild', name: 'Gift of the Wild', category: 'buff', className: 'Druid', weight: 3 },
  { id: 'leader-of-the-pack', name: 'Leader of the Pack', category: 'buff', className: 'Druid', preferredSpecs: ['feral'], weight: 2 },
  { id: 'moonkin-aura', name: 'Moonkin Aura (spell crit)', category: 'buff', className: 'Druid', preferredSpecs: ['balance'], weight: 2 },
  { id: 'blessing-of-kings', name: 'Greater Blessing of Kings', category: 'buff', className: 'Paladin', weight: 3 },
  { id: 'blessing-of-wisdom', name: 'Greater Blessing of Wisdom', category: 'buff', className: 'Paladin', weight: 2 },
  { id: 'blessing-of-might', name: 'Greater Blessing of Might', category: 'buff', className: 'Paladin', weight: 2 },
  { id: 'blessing-of-salvation', name: 'Mass Salvation', category: 'buff', className: 'Paladin', weight: 2 },
  { id: 'trueshot-aura', name: 'Trueshot Aura', category: 'buff', className: 'Hunter', preferredSpecs: ['marksmanship'], weight: 2 },
  { id: 'battle-shout', name: 'Battle Shout', category: 'buff', className: 'Warrior', weight: 2 },
  { id: 'blood-pact', name: 'Blood Pact (Imp)', category: 'buff', className: 'Warlock', weight: 1 },
  { id: 'windfury-totem', name: 'Windfury Totem', category: 'buff', className: 'Shaman', preferredSpecs: ['enhancement'], weight: 3 },
  { id: 'strength-of-earth', name: 'Strength of Earth Totem', category: 'buff', className: 'Shaman', weight: 2 },
  { id: 'grace-of-air', name: 'Grace of Air Totem', category: 'buff', className: 'Shaman', weight: 2 },
  { id: 'mana-spring', name: 'Mana Spring Totem', category: 'buff', className: 'Shaman', preferredSpecs: ['restoration'], weight: 2 },

  // ── Debuffs on the target ──────────────────────────────────────────────────
  { id: 'sunder-armor', name: 'Sunder Armor', category: 'debuff', className: 'Warrior', weight: 2 },
  { id: 'expose-armor', name: 'Expose Armor', category: 'debuff', className: 'Rogue', weight: 2 },
  { id: 'faerie-fire', name: 'Faerie Fire', category: 'debuff', className: 'Druid', weight: 1 },
  { id: 'curse-of-elements', name: 'Curse of the Elements', category: 'debuff', className: 'Warlock', weight: 2 },
  { id: 'curse-of-recklessness', name: 'Curse of Recklessness', category: 'debuff', className: 'Warlock', weight: 1 },
  { id: 'improved-shadow-bolt', name: 'Improved Shadow Bolt', category: 'debuff', className: 'Warlock', preferredSpecs: ['destruction'], weight: 1 },
  { id: 'hunters-mark', name: "Hunter's Mark", category: 'debuff', className: 'Hunter', weight: 1 },
  { id: 'demoralizing-shout', name: 'Demoralizing Shout', category: 'debuff', className: 'Warrior', weight: 1 },
];

export interface CoverageEntry {
  def: BuffDef;
  /** Members currently in the comp that can bring it. */
  providers: RosterMember[];
  covered: boolean;
}

export interface CoverageSummary {
  entries: CoverageEntry[];
  coveredCount: number;
  totalCount: number;
  /** Buffs only — the ones most worth fixing first. */
  missingBuffs: CoverageEntry[];
  missingDebuffs: CoverageEntry[];
}

/**
 * Which buffs/debuffs a single member brings.
 * Class decides coverage; `preferredSpecs` only affects auto-fill tie-breaks.
 */
export function buffsForMember(member: RosterMember, disabled?: Set<string>): BuffDef[] {
  if (member.parsedClass === 'Unknown') return [];
  return BUFF_DEFS.filter(
    (def) => def.className === member.parsedClass && !disabled?.has(def.id),
  );
}

/** Defs the user has switched on, in definition order. */
export function enabledDefs(disabled: Set<string>): BuffDef[] {
  return BUFF_DEFS.filter((def) => !disabled.has(def.id));
}

export function computeCoverage(
  compMembers: RosterMember[],
  disabled: Set<string> = new Set(),
): CoverageSummary {
  const entries: CoverageEntry[] = enabledDefs(disabled).map((def) => {
    const providers = compMembers.filter((member) => member.parsedClass === def.className);
    return { def, providers, covered: providers.length > 0 };
  });

  return {
    entries,
    coveredCount: entries.filter((entry) => entry.covered).length,
    totalCount: entries.length,
    missingBuffs: entries.filter((entry) => !entry.covered && entry.def.category === 'buff'),
    missingDebuffs: entries.filter((entry) => !entry.covered && entry.def.category === 'debuff'),
  };
}

/** True when the member's spec matches one of the buff's preferred hints. */
export function prefersSpecFor(def: BuffDef, member: RosterMember): boolean {
  if (!def.preferredSpecs || def.preferredSpecs.length === 0) return false;
  const spec = member.parsedSpec.toLowerCase();
  return def.preferredSpecs.some((hint) => spec.includes(hint));
}

/**
 * Weight of the buffs this member would newly cover, given what's already picked.
 * Used by auto-fill so it fills scarce utility before raw headcount.
 */
export function uncoveredValue(
  member: RosterMember,
  alreadyCovered: Set<string>,
  disabled: Set<string> = new Set(),
): number {
  return buffsForMember(member, disabled)
    .filter((def) => !alreadyCovered.has(def.id))
    .reduce((total, def) => {
      const specBonus = prefersSpecFor(def, member) ? 0.5 : 0;
      return total + def.weight + specBonus;
    }, 0);
}
