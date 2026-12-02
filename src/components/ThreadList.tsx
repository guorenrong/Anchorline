import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Plus } from 'lucide-react';
import { ThreadItem } from '../types';
import {
  formatDurationAge,
  getCheckInUrgency,
  HORIZON_LABELS,
  STATUS_LABELS,
} from '../utils/threadHelpers';

interface ThreadListProps {
  threads: ThreadItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  todayIso: string;
  emptyTitle: string;
  emptyDescription: string;
  onCreateNew: () => void;
}

export const ThreadList: React.FC<ThreadListProps> = ({
  threads,
  selectedId,
  onSelect,
  todayIso,
  emptyTitle,
  emptyDescription,
  onCreateNew,
}) => {
  if (threads.length === 0) {
    return (
      <div className="flex flex-col items-start justify-center p-8 text-left h-full">
        <p className="font-display text-base font-semibold text-slate-900">{emptyTitle}</p>
        <p className="mt-1.5 text-sm text-slate-600 max-w-xs leading-relaxed">
          {emptyDescription}
        </p>
        <button
          type="button"
          onClick={onCreateNew}
          className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Thread</span>
        </button>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-slate-200">
      {threads.map((thread) => {
        const isSelected = thread.id === selectedId;
        const urgency = getCheckInUrgency(thread, todayIso);
        const doneCount = thread.milestones.filter((m) => m.done).length;
        const totalCount = thread.milestones.length;
        const ageLabel = formatDurationAge(thread.createdAt, todayIso);

        return (
          <li key={thread.id}>
            <button
              type="button"
              onClick={() => onSelect(thread.id)}
              className={`w-full text-left px-5 py-4 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-700 ${
                isSelected ? 'bg-blue-50/70' : 'bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <h3
                  className={`font-display text-sm font-semibold leading-snug line-clamp-2 ${
                    isSelected ? 'text-blue-950' : 'text-slate-900'
                  }`}
                >
                  {thread.title}
                </h3>
              </div>

              <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                {thread.originalIntention}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                <span className="font-medium text-slate-700">
                  {HORIZON_LABELS[thread.horizon]}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{ageLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {doneCount}/{totalCount} steps
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                {thread.status === 'drifted' ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-red-700">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{STATUS_LABELS[thread.status]} — Needs re-anchor</span>
                  </span>
                ) : thread.status === 'implemented' ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Implemented {thread.implementedAt ? `· ${thread.implementedAt}` : ''}
                    </span>
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      urgency.tone === 'overdue'
                        ? 'text-red-700'
                        : urgency.tone === 'due_soon'
                        ? 'text-amber-700'
                        : 'text-slate-600'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-mono tabular-nums">{urgency.label}</span>
                  </span>
                )}

                <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                  {thread.interactions.length} logs
                </span>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
};
