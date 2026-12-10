import { RaidCompSelection, RaidGroup, RosterMember } from '../types';

/** Names are matched case-insensitively and ignoring surrounding spaces. */
export const normName = (name: string) => name.trim().toLowerCase();

/** Finds the group a member belongs to (a player can only be in one group). */
export function groupForMember(groups: RaidGroup[], member: RosterMember): RaidGroup | undefined {
  const key = normName(member.name);
  return groups.find((group) => group.memberNames.some((n) => normName(n) === key));
}

/** Resolves a group's names to roster members; names not in the roster are reported separately. */
export function resolveGroup(group: RaidGroup, members: RosterMember[]) {
  const byName = new Map(members.map((m) => [normName(m.name), m]));
  const found: RosterMember[] = [];
  const missing: string[] = [];
  for (const name of group.memberNames) {
    const member = byName.get(normName(name));
    if (member) found.push(member);
    else missing.push(name);
  }
  return { found, missing };
}

/** The comp slot a member naturally belongs in. Unknown roles default to DPS. */
export function slotForRole(member: RosterMember): keyof RaidCompSelection {
  if (member.role === 'Tank') return 'tanks';
  if (member.role === 'Healer') return 'healers';
  return 'dps';
}

/**
 * Groups that are only partly in the comp: at least one member is in, at least
 * one (who exists in the roster) is not.
 */
export function partialGroups(groups: RaidGroup[], members: RosterMember[], selectedIds: Set<string>) {
  return groups.flatMap((group) => {
    const { found } = resolveGroup(group, members);
    const inComp = found.filter((m) => selectedIds.has(m.id));
    const outOfComp = found.filter((m) => !selectedIds.has(m.id));
    return inComp.length > 0 && outOfComp.length > 0 ? [{ group, inComp, outOfComp }] : [];
  });
}
