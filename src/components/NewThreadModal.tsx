import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ThreadItem, TrackHorizon } from '../types';
import {
  addDaysIso,
  getTodayIso,
  HORIZON_CADENCE_HINT,
  HORIZON_LABELS,
} from '../utils/threadHelpers';

interface NewThreadModalProps {
  open: boolean;
  defaultHorizon: TrackHorizon;
  onClose: () => void;
  onCreate: (thread: ThreadItem) => void;
}

export const NewThreadModal: React.FC<NewThreadModalProps> = ({
  open,
  defaultHorizon,
  onClose,
  onCreate,
}) => {
  const today = getTodayIso();
  const [horizon, setHorizon] = useState<TrackHorizon>(defaultHorizon);
  const [title, setTitle] = useState('');
  const [originalIntention, setOriginalIntention] = useState('');
  const [definitionOfEnd, setDefinitionOfEnd] = useState('');
  const [constraintText, setConstraintText] = useState('');
  const [firstMilestone, setFirstMilestone] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactOrg, setContactOrg] = useState('');
  const [contactChannel, setContactChannel] = useState('Email');
  const [checkInDate, setCheckInDate] = useState(
    defaultHorizon === 'daily'
      ? today
      : defaultHorizon === 'outreach'
      ? addDaysIso(today, 14)
      : addDaysIso(today, 3)
  );

  if (!open) return null;

  const handleHorizonChange = (next: TrackHorizon) => {
    setHorizon(next);
    if (next === 'daily') setCheckInDate(today);
    else if (next === 'idea') setCheckInDate(addDaysIso(today, 3));
    else if (next === 'outreach') setCheckInDate(addDaysIso(today, 14));
    else setCheckInDate(addDaysIso(today, 7));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !originalIntention.trim()) return;

    const constraints = constraintText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const newThread: ThreadItem = {
      id: `thr_${Date.now()}`,
      horizon,
      title: title.trim(),
      originalIntention: originalIntention.trim(),
      definitionOfEnd:
        definitionOfEnd.trim() ||
        (horizon === 'life_goal'
          ? 'Ongoing milestone progression without drifting from core purpose.'
          : 'Concrete deliverable shipped or decisive conclusion reached.'),
      constraints,
      status: 'active',
      createdAt: today,
      lastTouchedAt: today,
      nextCheckInAt: checkInDate || today,
      outreachContact:
        horizon === 'outreach' && (contactName.trim() || contactOrg.trim())
          ? {
              name: contactName.trim() || 'Primary Contact',
              org: contactOrg.trim() || 'Prospect Organization',
              channel: contactChannel.trim() || 'Email',
            }
          : undefined,
      milestones: firstMilestone.trim()
        ? [
            {
              id: `ms_${Date.now()}`,
              title: firstMilestone.trim(),
              done: false,
            },
          ]
        : [],
      interactions: [],
    };

    onCreate(newThread);
    setTitle('');
    setOriginalIntention('');
    setDefinitionOfEnd('');
    setConstraintText('');
    setFirstMilestone('');
    setContactName('');
    setContactOrg('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div
        className="w-full max-w-xl bg-white border border-slate-200 rounded-lg max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-thread-heading"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="new-thread-heading" className="font-display text-base font-semibold text-slate-900">
            Anchor a New Thread
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Time Horizon
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['daily', 'idea', 'outreach', 'life_goal'] as TrackHorizon[]).map((h) => {
                const active = horizon === h;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => handleHorizonChange(h)}
                    className={`px-3 py-2 text-left rounded-md border text-xs transition-colors ${
                      active
                        ? 'border-blue-700 bg-blue-50 text-blue-950 font-medium'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="whitespace-nowrap">{HORIZON_LABELS[h]}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {HORIZON_CADENCE_HINT[h]}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="thread-title" className="block text-xs font-medium text-slate-700 mb-1.5">
              Thread Title
            </label>
            <input
              id="thread-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                horizon === 'outreach'
                  ? 'e.g., Enterprise Pilot — Acme Freight'
                  : horizon === 'life_goal'
                  ? 'e.g., Launch Independent Hardware Studio'
                  : 'e.g., Ship Customer Portal Export Fix'
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
            />
          </div>

          {horizon === 'outreach' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-md">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Contact Name
                </label>
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Sarah Chen"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Company / Org
                </label>
                <input
                  type="text"
                  value={contactOrg}
                  onChange={(e) => setContactOrg(e.target.value)}
                  placeholder="Acme Corp"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Channel
                </label>
                <input
                  type="text"
                  value={contactChannel}
                  onChange={(e) => setContactChannel(e.target.value)}
                  placeholder="Email / LinkedIn"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="thread-intention"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Original Intention (Locked North Star)
            </label>
            <textarea
              id="thread-intention"
              required
              rows={2}
              value={originalIntention}
              onChange={(e) => setOriginalIntention(e.target.value)}
              placeholder="Why are you starting this, and what must remain true even after 20 agent sessions?"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
            />
          </div>

          <div>
            <label htmlFor="thread-end" className="block text-xs font-medium text-slate-700 mb-1.5">
              {horizon === 'life_goal'
                ? 'How Ongoing Progress Is Measured'
                : 'Definition of Reaching the End'}
            </label>
            <input
              id="thread-end"
              type="text"
              value={definitionOfEnd}
              onChange={(e) => setDefinitionOfEnd(e.target.value)}
              placeholder={
                horizon === 'outreach'
                  ? 'Signed pilot SOW or explicit closed-lost answer'
                  : 'Verified in production with zero manual follow-up needed'
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="thread-milestone"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                First Concrete Step (Optional)
              </label>
              <input
                id="thread-milestone"
                type="text"
                value={firstMilestone}
                onChange={(e) => setFirstMilestone(e.target.value)}
                placeholder="e.g., Draft 3-sentence outreach note"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="thread-checkin"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Next Check-In Date
              </label>
              <input
                id="thread-checkin"
                type="date"
                value={checkInDate}
                onChange={(e) => setCheckInDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="thread-constraints"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Non-Negotiable Constraints (One per line, optional)
            </label>
            <textarea
              id="thread-constraints"
              rows={2}
              value={constraintText}
              onChange={(e) => setConstraintText(e.target.value)}
              placeholder="e.g., Do not build custom UI before signed LOI"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
            >
              Create Anchored Thread
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
