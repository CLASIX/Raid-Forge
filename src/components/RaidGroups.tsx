import { useState } from 'react';
import { RaidGroup, RosterMember } from '../types';
import { CLASS_COLORS, CLASS_ICONS } from '../utils/wowData';
import { normName, resolveGroup } from '../utils/raidGroups';
import { Link2, Plus, Trash2, X } from 'lucide-react';

interface Props {
  groups: RaidGroup[];
  members: RosterMember[];
  onChange: (next: RaidGroup[]) => void;
}

/**
 * Manually maintained list of players who want to raid together. These are not
 * part of the spreadsheet import; they live with your preferences.
 */
export function RaidGroups({ groups, members, onChange }: Props) {
  const [newName, setNewName] = useState('');

  const groupedNames = new Set(groups.flatMap((g) => g.memberNames.map(normName)));
  const ungrouped = members
    .filter((m) => !groupedNames.has(normName(m.name)))
    .sort((a, b) => a.name.localeCompare(b.name));

  const updateGroup = (id: string, patch: Partial<RaidGroup>) =>
    onChange(groups.map((g) => (g.id === id ? { ...g, ...patch } : g)));

  const createGroup = () => {
    const name = newName.trim() || `Group ${groups.length + 1}`;
    onChange([...groups, { id: `group-${Date.now().toString(36)}`, name: name.slice(0, 40), memberNames: [] }]);
    setNewName('');
  };

  return (
    <div className="rounded-2xl border border-purple-800/40 bg-purple-950/10 p-4 space-y-3">
      <h3 className="text-sm font-bold text-purple-300 uppercase tracking-wider flex items-center gap-2">
        <Link2 className="w-4 h-4" />
        Raid Together Groups ({groups.length})
      </h3>
      <p className="text-xs text-gray-500">
        Players who want to raid together. Adding one of them to the comp will warn you about the rest.
      </p>

      <div className="flex gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') createGroup(); }}
          placeholder="Group name, e.g. The Smith family"
          className="flex-1 min-w-0 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-purple-500"
        />
        <button
          onClick={createGroup}
          className="inline-flex items-center gap-1 px-3 py-2 bg-purple-700 hover:bg-purple-600 text-white font-bold rounded-lg text-sm transition-colors"
        >
          <Plus className="w-4 h-4" /> New
        </button>
      </div>

      <div className="space-y-2 max-h-80 overflow-y-auto">
        {groups.map((group) => {
          const { found, missing } = resolveGroup(group, members);
          return (
            <div key={group.id} className="rounded-lg border border-purple-700/30 bg-gray-900/50 p-2.5 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  value={group.name}
                  onChange={(e) => updateGroup(group.id, { name: e.target.value.slice(0, 40) })}
                  className="flex-1 min-w-0 bg-transparent text-sm font-bold text-purple-200 focus:outline-none focus:bg-gray-900 rounded px-1"
                />
                {group.memberNames.length < 2 && (
                  <span className="text-[10px] text-orange-400">needs 2+ players</span>
                )}
                <button
                  onClick={() => onChange(groups.filter((g) => g.id !== group.id))}
                  className="text-red-400/80 hover:text-red-300"
                  title="Delete group"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {found.map((m) => (
                  <span
                    key={m.id}
                    className="inline-flex items-center gap-1 text-xs rounded-full border border-gray-700 bg-gray-800 px-2 py-0.5"
                    style={{ color: CLASS_COLORS[m.parsedClass] }}
                  >
                    {CLASS_ICONS[m.parsedClass]} {m.name}
                    <button
                      onClick={() => updateGroup(group.id, {
                        memberNames: group.memberNames.filter((n) => normName(n) !== normName(m.name)),
                      })}
                      className="text-gray-500 hover:text-red-300"
                      title="Remove from group"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                {missing.map((name) => (
                  <span
                    key={name}
                    className="inline-flex items-center gap-1 text-xs rounded-full border border-dashed border-gray-700 px-2 py-0.5 text-gray-500"
                    title="Not in the current roster"
                  >
                    {name} (not signed up)
                    <button
                      onClick={() => updateGroup(group.id, {
                        memberNames: group.memberNames.filter((n) => n !== name),
                      })}
                      className="hover:text-red-300"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              <select
                value=""
                onChange={(e) => {
                  if (!e.target.value) return;
                  updateGroup(group.id, { memberNames: [...group.memberNames, e.target.value] });
                }}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-2 py-1.5 text-xs text-gray-300 focus:outline-none focus:border-purple-500"
              >
                <option value="">+ Add player…</option>
                {ungrouped.map((m) => (
                  <option key={m.id} value={m.name}>{m.name} — {m.parsedSpec || m.parsedClass}</option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}
