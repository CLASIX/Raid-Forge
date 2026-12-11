import { Day, RaidCompSelection, RosterMember } from '../types';
import { getAvailabilityForSlot, hoursOutsideWindow } from './availability';
import { computeCoverage, prefersSpecFor } from './buffs';

/**
 * Buff-aware auto-fill, using WoW: Forever rules.
 *
 * A candidate's buff value is the real coverage gain from adding them, computed
 * with the same per-player limits as the coverage panel: one Greater Blessing per
 * paladin, one totem per element per shaman (Windfury and Grace of Air are both
 * Air), one curse per warlock, and talent buffs only from the right spec. So a
 * second shaman is still wanted while an Air totem is uncovered, and a fourth
 * paladin isn't once Kings/Wisdom/Might are all taken.
 *
 * Players outside their availability window are eligible up to `stretchHours`
 * (the Raid Builder slider), but always rank below in-window players unless
 * they bring a buff nobody else can.
 *
 *
 * The old fill was `pool.slice(0, count)`: it took the first N in sort order, so
 * it would hand you five warriors and no shaman. This fills each role by a score
 * that rewards bringing *uncovered* buffs first, then class diversity, then
 * availability quality, and prefers the spec that actually brings the buff.
 *
 * Pure and deterministic (ties broken by id) so it can be tested directly.
 */

export interface AutoFillInput {
  members: RosterMember[];
  requirements: { tanks: number; healers: number; dps: number };
  day: Day;
  time: string;
  excludedIds: string[];
  /** Buffs the user switched off; ignored when scoring so they can't skew picks. */
  disabledBuffIds?: string[];
  /** Matches the Raid Builder stretch slider: hours outside the ±1hr window allowed. */
  stretchHours?: number;
}

/** Higher is better: exact match > open availability > within an hour. */
function availabilityScore(member: RosterMember, day: Day, time: string): number {
  const result = getAvailabilityForSlot(member, day, time);
  switch (result.status) {
    case 'exact':
      return 3;
    case 'open':
      return 2.5;
    case 'within1hr':
      return 1.5;
    default: {
      // Stretched in: a clear step below anyone in-window, worse the further out.
      const off = hoursOutsideWindow(member, day, time) ?? 8;
      return -5 - 2 * off;
    }
  }
}

export function autoBuildComp({
  members,
  requirements,
  day,
  time,
  excludedIds,
  disabledBuffIds = [],
  stretchHours = 0,
}: AutoFillInput): RaidCompSelection {
  const excluded = new Set(excludedIds);
  const disabledBuffs = new Set(disabledBuffIds);

  // Same eligibility as the candidate lists: in-window, or within the stretch.
  const fits = (member: RosterMember) => {
    if (getAvailabilityForSlot(member, day, time).available) return true;
    const off = hoursOutsideWindow(member, day, time);
    return off !== null && off <= stretchHours;
  };
  const pool = members.filter((member) => !excluded.has(member.id) && fits(member));

  const picked: RosterMember[] = [];
  const taken = new Set<string>();
  const classCounts = new Map<string, number>();
  const comp: RaidCompSelection = { tanks: [], healers: [], dps: [] };

  /** Total weight of buffs/debuffs covered, honouring Forever's per-player limits. */
  const coveredWeight = (group: RosterMember[]) =>
    computeCoverage(group, disabledBuffs).entries.reduce(
      (total, entry) => total + (entry.covered ? entry.def.weight : 0),
      0,
    );

  const scoreOf = (member: RosterMember, baseline: number): number => {
    const gain = coveredWeight([...picked, member]) - baseline;
    // Small nudge toward the spec that's best at what it newly covers.
    const after = computeCoverage([...picked, member], disabledBuffs);
    const specBonus = after.entries.some((e) => e.assigned?.id === member.id && prefersSpecFor(e.def, member)) ? 0.5 : 0;

    // Coverage saturates: once every buff is covered, reward classes not yet in
    // the comp and penalise repeats so it doesn't stack one class.
    const alreadyOfClass = classCounts.get(member.parsedClass) ?? 0;
    const diversity = alreadyOfClass === 0 ? 3 : -0.75 * alreadyOfClass;

    // Buffs dominate headcount: 10x weight, so covering a missing totem beats a
    // marginally better availability match.
    return (gain + specBonus) * 10 + diversity + availabilityScore(member, day, time);
  };

  const fillRole = (role: RosterMember['role'], slot: keyof RaidCompSelection, needed: number) => {
    for (let slotIndex = 0; slotIndex < needed; slotIndex++) {
      const candidates = pool.filter((member) => member.role === role && !taken.has(member.id));
      if (candidates.length === 0) break;

      // Re-scored every pick: coverage and class counts change as the comp grows.
      const baseline = coveredWeight(picked);
      const best = candidates
        .map((member) => ({ member, score: scoreOf(member, baseline) }))
        .sort((a, b) => b.score - a.score || a.member.id.localeCompare(b.member.id))[0];

      comp[slot].push(best.member.id);
      taken.add(best.member.id);
      picked.push(best.member);
      classCounts.set(best.member.parsedClass, (classCounts.get(best.member.parsedClass) ?? 0) + 1);
    }
  };

  fillRole('Tank', 'tanks', requirements.tanks);
  fillRole('Healer', 'healers', requirements.healers);
  fillRole('DPS', 'dps', requirements.dps);

  return comp;
}
