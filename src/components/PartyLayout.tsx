import { useState } from 'react';
import { RosterMember } from '../types';
import { CLASS_COLORS, CLASS_ICONS } from '../utils/wowData';
import { PARTY_SIZE, partyEffects } from '../utils/parties';
import { LayoutGrid, Wand2 } from 'lucide-react';

interface Props {
  parties: RosterMember[][];
  unassigned: RosterMember[];
  tankIds: Set<string>;
  healerIds: Set<string>;
  /** Move a member to a party index, or -1 for unassigned. */
  onMove: (memberId: string, partyIndex: number) => void;
  onAutoArrange: () => void;
  onClear: () => void;
}

/**
 * Party groups for the comp. Drag a player onto a party, or use the little
 * dropdown on each chip (works on phones, where drag-and-drop doesn't).
 */
export function PartyLayout({ parties, unassigned, tankIds, healerIds, onMove, onAutoArrange, onClear }: Props) {
  const [dragOver, setDragOver] = useState<number | null>(null);

  const dropProps = (index: number) => ({
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(index);
    },
    onDragLeave: () => setDragOver((cur) => (cur === index ? null : cur)),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(null);
      const id = e.dataTransfer.getData('text/plain');
      if (id) onMove(id, index);
    },
  });

  const Chip = ({ member, current }: { member: RosterMember; current: number }) => {
    const color = CLASS_COLORS[member.parsedClass];
    const roleIcon = tankIds.has(member.id) ? '🛡️' : healerIds.has(member.id) ? '💚' : '';
    return (
      <div
        draggable
        onDragStart={(e) => e.dataTransfer.setData('text/plain', member.id)}
        className="flex items-center gap-1.5 rounded-lg border border-gray-700/40 bg-gray-900/70 px-2 py-1 cursor-grab active:cursor-grabbing"
        style={{ borderLeftColor: color, borderLeftWidth: '3px' }}
      >
        <span className="text-sm">{CLASS_ICONS[member.parsedClass]}</span>
        <span className="text-xs font-bold text-white truncate flex-1">{member.name}</span>
        {roleIcon && <span className="text-[11px]">{roleIcon}</span>}
        <select
          value={current}
          onChange={(e) => onMove(member.id, Number(e.target.value))}
          className="bg-gray-800 border border-gray-700 rounded text-[10px] text-gray-400 px-0.5 py-0 focus:outline-none"
          title="Move to party"
          aria-label={`Move ${member.name} to party`}
        >
          <option value={-1}>—</option>
          {parties.map((p, i) => (
            <option key={i} value={i} disabled={i !== current && p.length >= PARTY_SIZE}>
              P{i + 1}
            </option>
          ))}
        </select>
      </div>
    );
  };

  const total = parties.reduce((n, p) => n + p.length, 0) + unassigned.length;

  return (
    <div className="rounded-2xl border border-gray-800 bg-gray-950/60 p-4 space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wider flex items-center gap-2">
          <LayoutGrid className="w-4 h-4 text-yellow-400" /> Parties
        </h3>
        <span className="text-xs text-gray-600">Drag players between parties · Paladin auras, Mana Tide and Blood Pact are party-only</span>
        <div className="ml-auto flex gap-2">
          <button
            onClick={onAutoArrange}
            disabled={total === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-700 hover:bg-indigo-600 disabled:opacity-40 text-white rounded-lg text-xs font-medium"
          >
            <Wand2 className="w-3.5 h-3.5" /> Auto arrange
          </button>
          <button onClick={onClear} className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg text-xs">
            Clear
          </button>
        </div>
      </div>

      {total === 0 ? (
        <p className="text-xs text-gray-600">Add players to the comp, then arrange them into parties.</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {parties.map((party, i) => (
              <div
                key={i}
                {...dropProps(i)}
                className={`rounded-xl border p-2.5 space-y-1.5 min-h-32 transition-colors ${
                  dragOver === i ? 'border-yellow-500 bg-yellow-900/10' : 'border-gray-700/50 bg-gray-900/30'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-300">Party {i + 1}</span>
                  <span className={`text-[11px] ${party.length === PARTY_SIZE ? 'text-green-400' : 'text-gray-500'}`}>
                    {party.length}/{PARTY_SIZE}
                  </span>
                </div>
                {party.map((m) => <Chip key={m.id} member={m} current={i} />)}
                {party.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {partyEffects(party).map((fx) => (
                      <span
                        key={fx.label}
                        className={`text-[10px] px-1.5 py-0.5 rounded border ${
                          fx.ok ? 'border-green-800/40 bg-green-950/30 text-green-300/90' : 'border-gray-800 text-gray-600'
                        }`}
                      >
                        {fx.ok ? '✓' : '✗'} {fx.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {unassigned.length > 0 && (
            <div
              {...dropProps(-1)}
              className={`rounded-xl border border-dashed p-2.5 space-y-1.5 ${
                dragOver === -1 ? 'border-yellow-500' : 'border-gray-700'
              }`}
            >
              <div className="text-xs font-bold text-orange-300">Not in a party ({unassigned.length})</div>
              <div className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-4">
                {unassigned.map((m) => <Chip key={m.id} member={m} current={-1} />)}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
