import { RaidCompSelection, RosterMember } from '../types';

export const PARTY_SIZE = 5;

const MELEE_HINTS = ['fury', 'arms', 'rogue', 'combat', 'assassin', 'subtlety', 'feral', 'cat', 'enhance', 'ret'];

function isMelee(m: RosterMember): boolean {
  if (m.parsedClass === 'Warrior' || m.parsedClass === 'Rogue') return true;
  const spec = `${m.parsedSpec} ${m.specClass}`.toLowerCase();
  return MELEE_HINTS.some((hint) => spec.includes(hint));
}

/**
 * Cleans a stored party layout against the current comp: drops ids no longer in
 * the comp, de-duplicates, and pads/trims to the right number of parties.
 */
export function normalizeParties(parties: string[][], comp: RaidCompSelection, partyCount: number) {
  const inComp = new Set([...comp.tanks, ...comp.healers, ...comp.dps]);
  const seen = new Set<string>();
  const result: string[][] = Array.from({ length: partyCount }, (_, i) =>
    (parties[i] ?? []).filter((id) => {
      if (!inComp.has(id) || seen.has(id)) return false;
      seen.add(id);
      return true;
    }).slice(0, PARTY_SIZE),
  );
  const compOrder = [...comp.tanks, ...comp.healers, ...comp.dps];
  const unassigned = compOrder.filter((id) => !result.some((p) => p.includes(id)));
  return { parties: result, unassigned };
}

/**
 * Suggested layout:
 *  - Tanks spread across parties.
 *  - Healers spread so every party has one where possible; shamans in particular
 *    (Mana Tide Totem is still party-only).
 *  - Paladins spread so each party gets an aura (Devotion/Retribution are party-only).
 *  - Melee grouped together, then casters/ranged together.
 */
export function autoArrangeParties(compMembers: RosterMember[], tankIds: Set<string>, healerIds: Set<string>, partyCount: number): string[][] {
  const parties: RosterMember[][] = Array.from({ length: partyCount }, () => []);
  const placed = new Set<string>();
  const hasRoom = (p: RosterMember[]) => p.length < PARTY_SIZE;

  const spread = (list: RosterMember[], score: (p: RosterMember[]) => number) => {
    for (const m of list) {
      if (placed.has(m.id)) continue;
      const target = parties
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => hasRoom(p))
        .sort((a, b) => score(a.p) - score(b.p) || a.p.length - b.p.length || a.i - b.i)[0];
      if (!target) return;
      target.p.push(m);
      placed.add(m.id);
    }
  };

  const tanks = compMembers.filter((m) => tankIds.has(m.id));
  const healers = compMembers.filter((m) => healerIds.has(m.id));
  // Shaman healers first so Mana Tide reaches as many parties as possible.
  healers.sort((a, b) => Number(b.parsedClass === 'Shaman') - Number(a.parsedClass === 'Shaman'));
  const paladins = compMembers.filter((m) => m.parsedClass === 'Paladin');

  spread(tanks, (p) => p.filter((m) => tankIds.has(m.id)).length);
  spread(healers, (p) => p.filter((m) => healerIds.has(m.id)).length);
  spread(paladins, (p) => p.filter((m) => m.parsedClass === 'Paladin').length);

  // Remaining DPS: melee fill parties that already have melee/tanks first, then ranged.
  const rest = compMembers.filter((m) => !placed.has(m.id));
  const melee = rest.filter(isMelee);
  const ranged = rest.filter((m) => !isMelee(m));
  spread(melee, (p) => -p.filter((m) => isMelee(m) || tankIds.has(m.id)).length);
  spread(ranged, (p) => -p.filter((m) => !isMelee(m)).length);

  return parties.map((p) => p.map((m) => m.id));
}

/** Party-only effects worth showing on each party card. */
export function partyEffects(party: RosterMember[]): { label: string; ok: boolean }[] {
  const has = (cls: RosterMember['parsedClass']) => party.some((m) => m.parsedClass === cls);
  const restoShaman = party.some(
    (m) => m.parsedClass === 'Shaman' && /resto/i.test(`${m.parsedSpec} ${m.specClass}`),
  );
  return [
    { label: 'Paladin aura', ok: has('Paladin') },
    { label: 'Mana Tide', ok: restoShaman },
    { label: 'Blood Pact', ok: has('Warlock') },
  ];
}
