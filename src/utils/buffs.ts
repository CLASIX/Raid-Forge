import { RosterMember, WowClass } from '../types';

/**
 * Buff and debuff coverage for vanilla-era comps.
 *
 * Data-driven on purpose: add, remove, or re-weight any entry here and both the
 * coverage panel and the auto-fill scoring follow. Coverage is decided by class,
 * narrowed by `requiresSpec` for talent buffs only when the signup clearly names
 * a different spec (free text like "Druid? (better be resto mf)" stays eligible),
 * and limited by `pool` so one player can't fill two exclusive slots.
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
  /**
   * Talent/spec needed (lowercase hints matched against the signup's spec text).
   * A player whose spec is clearly something else can't provide it.
   */
  requiresSpec?: string[];
  /** Each player can provide only ONE buff from the same pool. */
  pool?: BuffPool;
}

/**
 * Per-player limits in Forever:
 *  - One Greater Blessing per paladin on each class (Kings/Wisdom/Might compete;
 *    Mass Salvation is no longer exclusive with blessings).
 *  - One totem per element per shaman: Windfury and Grace of Air are both Air.
 *  - One curse per warlock on a target.
 */
export type BuffPool = 'paladin-blessing' | 'shaman-earth' | 'shaman-air' | 'shaman-water' | 'warlock-curse';

export const POOL_LABELS: Record<BuffPool, string> = {
  'paladin-blessing': 'Blessings',
  'shaman-earth': 'Earth totem',
  'shaman-air': 'Air totem',
  'shaman-water': 'Water totem',
  'warlock-curse': 'Curses',
};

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
  { id: 'leader-of-the-pack', name: 'Leader of the Pack', category: 'buff', className: 'Druid', preferredSpecs: ['feral'], requiresSpec: ['feral', 'bear', 'cat'], weight: 2 },
  { id: 'moonkin-aura', name: 'Moonkin Aura (spell crit)', category: 'buff', className: 'Druid', preferredSpecs: ['balance'], requiresSpec: ['balance', 'moonkin', 'boomkin'], weight: 2 },
  { id: 'blessing-of-kings', name: 'Greater Blessing of Kings', category: 'buff', className: 'Paladin', pool: 'paladin-blessing', weight: 3 },
  { id: 'blessing-of-wisdom', name: 'Greater Blessing of Wisdom', category: 'buff', className: 'Paladin', pool: 'paladin-blessing', weight: 2 },
  { id: 'blessing-of-might', name: 'Greater Blessing of Might', category: 'buff', className: 'Paladin', pool: 'paladin-blessing', weight: 2 },
  { id: 'blessing-of-salvation', name: 'Mass Salvation', category: 'buff', className: 'Paladin', weight: 2 },
  { id: 'trueshot-aura', name: 'Trueshot Aura', category: 'buff', className: 'Hunter', preferredSpecs: ['marksmanship'], requiresSpec: ['marks', 'mm'], weight: 2 },
  { id: 'battle-shout', name: 'Battle Shout', category: 'buff', className: 'Warrior', weight: 2 },
  { id: 'blood-pact', name: 'Blood Pact (Imp)', category: 'buff', className: 'Warlock', weight: 1 },
  { id: 'windfury-totem', name: 'Windfury Totem', category: 'buff', className: 'Shaman', preferredSpecs: ['enhancement'], pool: 'shaman-air', weight: 3 },
  { id: 'strength-of-earth', name: 'Strength of Earth Totem', category: 'buff', className: 'Shaman', pool: 'shaman-earth', weight: 2 },
  { id: 'grace-of-air', name: 'Grace of Air Totem', category: 'buff', className: 'Shaman', pool: 'shaman-air', weight: 2 },
  { id: 'mana-spring', name: 'Mana Spring Totem', category: 'buff', className: 'Shaman', preferredSpecs: ['restoration'], pool: 'shaman-water', weight: 2 },

  // ── Debuffs on the target ──────────────────────────────────────────────────
  { id: 'sunder-armor', name: 'Sunder Armor', category: 'debuff', className: 'Warrior', weight: 2 },
  { id: 'expose-armor', name: 'Expose Armor', category: 'debuff', className: 'Rogue', weight: 2 },
  { id: 'faerie-fire', name: 'Faerie Fire', category: 'debuff', className: 'Druid', weight: 1 },
  { id: 'curse-of-elements', name: 'Curse of the Elements', category: 'debuff', className: 'Warlock', pool: 'warlock-curse', weight: 2 },
  { id: 'curse-of-recklessness', name: 'Curse of Recklessness', category: 'debuff', className: 'Warlock', pool: 'warlock-curse', weight: 1 },
  { id: 'improved-shadow-bolt', name: 'Improved Shadow Bolt', category: 'debuff', className: 'Warlock', preferredSpecs: ['destruction'], requiresSpec: ['destro'], weight: 1 },
  { id: 'hunters-mark', name: "Hunter's Mark", category: 'debuff', className: 'Hunter', weight: 1 },
  { id: 'demoralizing-shout', name: 'Demoralizing Shout', category: 'debuff', className: 'Warrior', weight: 1 },
];

export interface CoverageEntry {
  def: BuffDef;
  /** Members currently in the comp who could bring it (class + spec allow it). */
  providers: RosterMember[];
  /** Who is actually assigned to it after per-player limits (blessings, totems, curses). */
  assigned?: RosterMember;
  covered: boolean;
  /** Why it's missing: no one of that class/spec, or everyone who could is already busy. */
  missingReason?: 'no-provider' | 'pool-exhausted';
}

export interface PoolUsage {
  pool: BuffPool;
  label: string;
  /** Distinct buffs in this pool the comp wants. */
  wanted: number;
  /** How many of them the comp can actually cover. */
  covered: number;
  providers: number;
}

export interface CoverageSummary {
  entries: CoverageEntry[];
  coveredCount: number;
  totalCount: number;
  /** Buffs only — the ones most worth fixing first. */
  missingBuffs: CoverageEntry[];
  missingDebuffs: CoverageEntry[];
  pools: PoolUsage[];
}

/**
 * Spec words we can recognise per class. Used to rule a player OUT of a
 * talent-based buff only when their spec is clearly a different one; a vague
 * spec ("Druid?") still counts, so free-text signups don't create fake gaps.
 */
const SPEC_WORDS: Partial<Record<WowClass, string[]>> = {
  Druid: ['balance', 'moonkin', 'boomkin', 'feral', 'bear', 'cat', 'resto'],
  Hunter: ['beast', 'bm', 'marks', 'mm', 'surv'],
  Warlock: ['affli', 'demo', 'destro'],
};

/** Can this member provide this buff, given class and (when stated) spec? */
export function canProvide(def: BuffDef, member: RosterMember): boolean {
  if (member.parsedClass !== def.className) return false;
  if (!def.requiresSpec) return true;
  const spec = `${member.parsedSpec} ${member.specClass}`.toLowerCase();
  if (def.requiresSpec.some((hint) => spec.includes(hint))) return true;
  const known = SPEC_WORDS[def.className] ?? [];
  return !known.some((word) => spec.includes(word));
}

/**
 * Which buffs/debuffs a single member could bring (ignores per-player limits).
 */
export function buffsForMember(member: RosterMember, disabled?: Set<string>): BuffDef[] {
  if (member.parsedClass === 'Unknown') return [];
  return BUFF_DEFS.filter((def) => !disabled?.has(def.id) && canProvide(def, member));
}

/** Defs the user has switched on, in definition order. */
export function enabledDefs(disabled: Set<string>): BuffDef[] {
  return BUFF_DEFS.filter((def) => !disabled.has(def.id));
}

/**
 * Coverage with per-player limits. Inside a pool (e.g. a shaman's Air totem)
 * each player can supply only one buff, so buffs are matched to players with
 * a small bipartite matching, highest-weight buffs first.
 */
export function computeCoverage(
  compMembers: RosterMember[],
  disabled: Set<string> = new Set(),
): CoverageSummary {
  const defs = enabledDefs(disabled);
  const assignedTo = new Map<string, RosterMember>();

  // Unpooled: anyone eligible covers it; first eligible is the nominal assignee.
  for (const def of defs.filter((d) => !d.pool)) {
    const first = compMembers.find((m) => canProvide(def, m));
    if (first) assignedTo.set(def.id, first);
  }

  // Pooled: Kuhn's augmenting-path matching, defs in priority order.
  const poolIds = [...new Set(defs.flatMap((d) => (d.pool ? [d.pool] : [])))];
  for (const pool of poolIds) {
    const poolDefs = defs
      .filter((d) => d.pool === pool)
      .sort((a, b) => b.weight - a.weight);
    const owner = new Map<string, string>(); // memberId -> defId
    const tryAssign = (def: BuffDef, seen: Set<string>): boolean => {
      for (const m of compMembers) {
        if (!canProvide(def, m) || seen.has(m.id)) continue;
        seen.add(m.id);
        const current = owner.get(m.id);
        if (!current || tryAssign(poolDefs.find((d) => d.id === current)!, seen)) {
          owner.set(m.id, def.id);
          return true;
        }
      }
      return false;
    };
    for (const def of poolDefs) tryAssign(def, new Set());
    const byId = new Map(compMembers.map((m) => [m.id, m]));
    owner.forEach((defId, memberId) => assignedTo.set(defId, byId.get(memberId)!));
  }

  const entries: CoverageEntry[] = defs.map((def) => {
    const providers = compMembers.filter((m) => canProvide(def, m));
    const assigned = assignedTo.get(def.id);
    return {
      def,
      providers,
      assigned,
      covered: Boolean(assigned),
      missingReason: assigned ? undefined : providers.length > 0 ? 'pool-exhausted' : 'no-provider',
    };
  });

  const pools: PoolUsage[] = poolIds.map((pool) => {
    const poolEntries = entries.filter((e) => e.def.pool === pool);
    const providerIds = new Set(poolEntries.flatMap((e) => e.providers.map((p) => p.id)));
    return {
      pool,
      label: POOL_LABELS[pool],
      wanted: poolEntries.length,
      covered: poolEntries.filter((e) => e.covered).length,
      providers: providerIds.size,
    };
  });

  return {
    entries,
    coveredCount: entries.filter((entry) => entry.covered).length,
    totalCount: entries.length,
    missingBuffs: entries.filter((entry) => !entry.covered && entry.def.category === 'buff'),
    missingDebuffs: entries.filter((entry) => !entry.covered && entry.def.category === 'debuff'),
    pools,
  };
}

/** Human text for why a buff is missing, e.g. "needs another Shaman (Air totem)". */
export function missingText(entry: CoverageEntry): string {
  const who = entry.def.requiresSpec
    ? `${entry.def.requiresSpec[0][0].toUpperCase()}${entry.def.requiresSpec[0].slice(1)} ${entry.def.className}`
    : entry.def.className;
  if (entry.missingReason === 'pool-exhausted' && entry.def.pool) {
    return `needs another ${who} (${POOL_LABELS[entry.def.pool]})`;
  }
  return `needs ${who}`;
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
