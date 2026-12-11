import { useState } from 'react';
import { RaidLogEntry } from '../types';
import { History, Trash2 } from 'lucide-react';

interface Props {
  log: RaidLogEntry[];
  /** Snapshot of the current comp to log; null when the comp is empty. */
  pending: { raided: string[]; sat: string[] } | null;
  onLog: () => void;
  onDelete: (id: string) => void;
}

/** Attendance history: who raided and who sat each logged raid. */
export function RaidLog({ log, pending, onLog, onDelete }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const recent = [...log].reverse();

  return (
    <div className="rounded-2xl border border-gray-800 bg-gray-950/60 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wider flex items-center gap-2">
          <History className="w-4 h-4 text-yellow-400" /> Raid Log
        </h3>
        <button
          onClick={onLog}
          disabled={!pending}
          title={pending ? `Log ${pending.raided.length} raiding and ${pending.sat.length} sitting out` : 'Build a comp first'}
          className="px-3 py-1.5 bg-yellow-600 hover:bg-yellow-500 disabled:opacity-40 disabled:cursor-not-allowed text-black font-bold rounded-lg text-xs"
        >
          Log this raid
        </button>
      </div>
      <p className="text-xs text-gray-500">
        Logging records who raided and who was available but sat out. Candidates who sat recently get a
        <span className="text-sky-300"> “sat N”</span> tag so benching stays fair.
      </p>

      {recent.length === 0 ? (
        <p className="text-xs text-gray-600">No raids logged yet.</p>
      ) : (
        <div className="space-y-1.5 max-h-60 overflow-y-auto">
          {recent.map((entry) => (
            <div key={entry.id} className="rounded-lg border border-gray-700/40 bg-gray-900/50 px-2.5 py-1.5">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setOpen(open === entry.id ? null : entry.id)}
                  className="flex-1 min-w-0 text-left"
                >
                  <div className="text-xs font-bold text-white">
                    {new Date(entry.loggedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })} ·{' '}
                    <span className="capitalize">{entry.day.slice(0, 3)}</span> {entry.time}
                  </div>
                  <div className="text-[10px] text-gray-500">
                    {entry.raided.length} raided · {entry.sat.length} sat
                  </div>
                </button>
                <button onClick={() => onDelete(entry.id)} className="text-red-400/80 hover:text-red-300" title="Delete entry">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              {open === entry.id && (
                <div className="mt-1.5 space-y-1 text-[11px]">
                  <div className="text-green-300/90">Raided: {entry.raided.join(', ') || '—'}</div>
                  <div className="text-sky-300/90">Sat: {entry.sat.join(', ') || '—'}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * How many of the most recent logged raids in a row this player sat out.
 * Raids they weren't part of at all (not signed up) are skipped, not counted.
 */
export function satStreak(log: RaidLogEntry[], name: string): number {
  const key = name.trim().toLowerCase();
  let streak = 0;
  for (let i = log.length - 1; i >= 0; i--) {
    if (log[i].raided.some((n) => n.toLowerCase() === key)) break;
    if (log[i].sat.some((n) => n.toLowerCase() === key)) streak++;
  }
  return streak;
}
