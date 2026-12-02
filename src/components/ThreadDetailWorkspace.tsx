import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Edit3,
  GitBranch,
  Plus,
  RotateCcw,
  Scissors,
  Trash2,
} from 'lucide-react';
import {
  AlignmentState,
  InteractionNode,
  ThreadItem,
  ThreadStatus,
} from '../types';
import {
  addDaysIso,
  ALIGNMENT_LABELS,
  buildHandoffBrief,
  formatDurationAge,
  formatShortDate,
  getCheckInUrgency,
  HORIZON_CADENCE_HINT,
  HORIZON_LABELS,
  STATUS_LABELS,
} from '../utils/threadHelpers';
import { IntentionTreeCanvas } from './IntentionTreeCanvas';

interface ThreadDetailWorkspaceProps {
  thread: ThreadItem;
  todayIso: string;
  onUpdateThread: (updated: ThreadItem) => void;
  onDeleteThread: (id: string) => void;
  onBackToList: () => void;
}

export const ThreadDetailWorkspace: React.FC<ThreadDetailWorkspaceProps> = ({
  thread,
  todayIso,
  onUpdateThread,
  onDeleteThread,
  onBackToList,
}) => {
  const [viewMode, setViewMode] = useState<'workspace' | 'tree'>('workspace');
  const [copiedBrief, setCopiedBrief] = useState(false);

  // Edit Intention state
  const [editingAnchor, setEditingAnchor] = useState(false);
  const [draftIntention, setDraftIntention] = useState(thread.originalIntention);
  const [draftEndDef, setDraftEndDef] = useState(thread.definitionOfEnd);
  const [draftConstraints, setDraftConstraints] = useState(thread.constraints.join('\n'));

  // Milestone composer
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');

  // Interaction composer
  const [showLogForm, setShowLogForm] = useState(false);
  const [logParentId, setLogParentId] = useState<string>(
    thread.interactions.length > 0
      ? thread.interactions[thread.interactions.length - 1].id
      : '__root__'
  );
  const [logAgentName, setLogAgentName] = useState('Coding Agent');
  const [logPrompt, setLogPrompt] = useState('');
  const [logOutcome, setLogOutcome] = useState('');
  const [logAlignment, setLogAlignment] = useState<AlignmentState>('on_track');
  const [logNextAction, setLogNextAction] = useState('');
  const [logNextCheckIn, setLogNextCheckIn] = useState(
    thread.nextCheckInAt ?? addDaysIso(todayIso, 3)
  );

  // Implement modal/inline confirmation
  const [showImplementBox, setShowImplementBox] = useState(false);
  const [finalOutcomeInput, setFinalOutcomeInput] = useState(thread.finalOutcomeNote ?? '');

  useEffect(() => {
    setEditingAnchor(false);
    setDraftIntention(thread.originalIntention);
    setDraftEndDef(thread.definitionOfEnd);
    setDraftConstraints(thread.constraints.join('\n'));
    setShowLogForm(false);
    setShowImplementBox(false);
    setFinalOutcomeInput(thread.finalOutcomeNote ?? '');
    setLogParentId(
      thread.interactions.length > 0
        ? thread.interactions[thread.interactions.length - 1].id
        : '__root__'
    );
    setLogNextCheckIn(thread.nextCheckInAt ?? addDaysIso(todayIso, 3));
  }, [thread.id, thread.originalIntention, thread.definitionOfEnd, thread.constraints, thread.finalOutcomeNote, thread.interactions, thread.nextCheckInAt, todayIso]);

  const urgency = getCheckInUrgency(thread, todayIso);
  const doneMilestones = thread.milestones.filter((m) => m.done).length;

  const handleSaveAnchor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftIntention.trim()) return;
    onUpdateThread({
      ...thread,
      originalIntention: draftIntention.trim(),
      definitionOfEnd: draftEndDef.trim() || thread.definitionOfEnd,
      constraints: draftConstraints
        .split('\n')
        .map((c) => c.trim())
        .filter(Boolean),
    });
    setEditingAnchor(false);
  };

  const handleToggleMilestone = (msId: string) => {
    const nextMilestones = thread.milestones.map((m) =>
      m.id === msId
        ? {
            ...m,
            done: !m.done,
            completedAt: !m.done ? todayIso : undefined,
          }
        : m
    );
    onUpdateThread({
      ...thread,
      lastTouchedAt: todayIso,
      milestones: nextMilestones,
    });
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestoneTitle.trim()) return;
    onUpdateThread({
      ...thread,
      lastTouchedAt: todayIso,
      milestones: [
        ...thread.milestones,
        {
          id: `ms_${Date.now()}`,
          title: newMilestoneTitle.trim(),
          done: false,
        },
      ],
    });
    setNewMilestoneTitle('');
  };

  const handleDeleteMilestone = (msId: string) => {
    onUpdateThread({
      ...thread,
      milestones: thread.milestones.filter((m) => m.id !== msId),
    });
  };

  const handleScheduleCheckIn = (daysFromToday: number) => {
    onUpdateThread({
      ...thread,
      nextCheckInAt: addDaysIso(todayIso, daysFromToday),
    });
  };

  const handleStatusChange = (nextStatus: ThreadStatus) => {
    onUpdateThread({
      ...thread,
      status: nextStatus,
      lastTouchedAt: todayIso,
    });
  };

  const handleLogInteraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logOutcome.trim()) return;

    const newNode: InteractionNode = {
      id: `int_${Date.now()}`,
      parentId: logParentId === '__root__' ? null : logParentId,
      createdAt: todayIso,
      agentName: logAgentName.trim() || 'AI Agent',
      promptSummary: logPrompt.trim() || 'Follow-up turn',
      outcomeSummary: logOutcome.trim(),
      alignment: logAlignment,
      nextAction: logNextAction.trim() || undefined,
    };

    const derivedStatus: ThreadStatus =
      logAlignment === 'needs_reanchor' || logAlignment === 'side_quest'
        ? 'drifted'
        : logAlignment === 'waiting'
        ? 'waiting'
        : thread.status === 'implemented'
        ? 'implemented'
        : 'active';

    onUpdateThread({
      ...thread,
      status: derivedStatus,
      lastTouchedAt: todayIso,
      nextCheckInAt: logNextCheckIn || thread.nextCheckInAt,
      interactions: [...thread.interactions, newNode],
    });

    setLogPrompt('');
    setLogOutcome('');
    setLogNextAction('');
    setLogAlignment('on_track');
    setLogParentId(newNode.id);
    setShowLogForm(false);
  };

  const handleUpdateNodeAlignment = (nodeId: string, alignment: AlignmentState) => {
    const updatedInteractions = thread.interactions.map((n) =>
      n.id === nodeId ? { ...n, alignment } : n
    );
    const hasDrift = updatedInteractions.some(
      (n) => n.alignment === 'needs_reanchor'
    );
    onUpdateThread({
      ...thread,
      status:
        thread.status === 'implemented'
          ? 'implemented'
          : hasDrift
          ? 'drifted'
          : 'active',
      lastTouchedAt: todayIso,
      interactions: updatedInteractions,
    });
  };

  const handlePromoteToMilestone = (node: InteractionNode) => {
    const label = node.nextAction || node.outcomeSummary;
    onUpdateThread({
      ...thread,
      lastTouchedAt: todayIso,
      milestones: [
        ...thread.milestones,
        {
          id: `ms_${Date.now()}`,
          title: label.length > 110 ? `${label.slice(0, 107)}...` : label,
          done: false,
        },
      ],
    });
  };

  const handleCopyBrief = async () => {
    const brief = buildHandoffBrief(thread, todayIso);
    try {
      await navigator.clipboard.writeText(brief);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleMarkImplemented = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateThread({
      ...thread,
      status: 'implemented',
      implementedAt: todayIso,
      lastTouchedAt: todayIso,
      nextCheckInAt: null,
      finalOutcomeNote:
        finalOutcomeInput.trim() || 'Completed and verified against original intention.',
    });
    setShowImplementBox(false);
  };

  const handleReopenThread = () => {
    onUpdateThread({
      ...thread,
      status: 'active',
      implementedAt: undefined,
      nextCheckInAt: addDaysIso(todayIso, 3),
    });
  };

  const getParentLabel = (parentId: string | null) => {
    if (!parentId) return 'Original Intention';
    const parent = thread.interactions.find((n) => n.id === parentId);
    if (!parent) return 'Original Intention';
    return `${parent.agentName} (${parent.createdAt})`;
  };

  return (
    <div className="flex flex-col h-full bg-slate-50">
      {/* Workspace Toolbar */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToList}
            className="md:hidden inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('workspace')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                viewMode === 'workspace'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Anchor & Log
            </button>
            <button
              type="button"
              onClick={() => setViewMode('tree')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                viewMode === 'tree'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Intention Branch Tree
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyBrief}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {copiedBrief ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" />
                <span className="text-emerald-700">Brief Copied</span>
              </>
            ) : (
              <>
                <ClipboardCopy className="h-3.5 w-3.5 text-slate-500" />
                <span>Copy Re-Anchor Brief</span>
              </>
            )}
          </button>

          {thread.status !== 'implemented' ? (
            <button
              type="button"
              onClick={() => setShowImplementBox((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Mark Implemented</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReopenThread}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reopen Thread</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
        {/* Implement Confirmation Drawer */}
        {showImplementBox && thread.status !== 'implemented' && (
          <form
            onSubmit={handleMarkImplemented}
            className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-emerald-950">
                Confirm Reaching the End
              </h3>
              <button
                type="button"
                onClick={() => setShowImplementBox(false)}
                className="text-xs text-emerald-800 hover:underline"
              >
                Cancel
              </button>
            </div>
            <p className="text-xs text-emerald-900">
              Original Intention: {thread.originalIntention}
            </p>
            <input
              type="text"
              value={finalOutcomeInput}
              onChange={(e) => setFinalOutcomeInput(e.target.value)}
              placeholder="Summarize what was actually implemented or concluded..."
              className="w-full px-3 py-2 text-sm bg-white border border-emerald-300 rounded-md focus:outline-none focus:border-emerald-700"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md whitespace-nowrap"
              >
                Confirm & Archive as Implemented
              </button>
            </div>
          </form>
        )}

        {/* Header & North Star Original Intention */}
        <section className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                <span className="font-medium text-slate-800">
                  {HORIZON_LABELS[thread.horizon]}
                </span>
                <span aria-hidden="true">·</span>
                <span>{HORIZON_CADENCE_HINT[thread.horizon]}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Started {formatShortDate(thread.createdAt)} ({formatDurationAge(thread.createdAt, todayIso)})
                </span>
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 leading-snug">
                {thread.title}
              </h2>
              {thread.outreachContact && (
                <div className="text-xs text-slate-600 pt-0.5">
                  Contact: <span className="font-medium text-slate-900">{thread.outreachContact.name}</span>
                  {' · '}
                  {thread.outreachContact.org}
                  {' · '}
                  {thread.outreachContact.channel}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {thread.status !== 'implemented' && (
                <select
                  aria-label="Thread status"
                  value={thread.status}
                  onChange={(e) => handleStatusChange(e.target.value as ThreadStatus)}
                  className={`px-2.5 py-1.5 text-xs font-medium border rounded-md bg-white focus:outline-none focus:border-blue-700 ${
                    thread.status === 'drifted'
                      ? 'border-red-300 text-red-700'
                      : thread.status === 'waiting'
                      ? 'border-amber-300 text-amber-800'
                      : 'border-slate-300 text-slate-800'
                  }`}
                >
                  <option value="active">{STATUS_LABELS.active}</option>
                  <option value="waiting">{STATUS_LABELS.waiting}</option>
                  <option value="drifted">{STATUS_LABELS.drifted}</option>
                </select>
              )}
              <button
                type="button"
                onClick={() => setEditingAnchor((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>{editingAnchor ? 'Cancel Edit' : 'Edit Anchor'}</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteThread(thread.id)}
                className="p-1.5 text-slate-400 hover:text-red-700 border border-slate-200 hover:border-red-200 rounded-md"
                aria-label="Delete thread"
                title="Delete thread"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {!editingAnchor ? (
            <div className="mt-5 pt-5 border-t border-slate-200 grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-7 space-y-4">
                <div>
                  <div className="text-xs font-medium text-blue-700 mb-1">
                    Original Intention (North Star)
                  </div>
                  <p className="text-sm text-slate-900 leading-relaxed font-medium">
                    {thread.originalIntention}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-500 mb-1">
                    {thread.horizon === 'life_goal'
                      ? 'How Progress Is Measured'
                      : 'What Reaching the End Looks Like'}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {thread.definitionOfEnd}
                  </p>
                </div>

                {thread.finalOutcomeNote && (
                  <div className="pt-2 border-t border-slate-100">
                    <div className="text-xs font-medium text-emerald-700 mb-1">
                      Final Implemented Outcome ({thread.implementedAt})
                    </div>
                    <p className="text-sm text-emerald-950">{thread.finalOutcomeNote}</p>
                  </div>
                )}
              </div>

              <div className="xl:col-span-5 space-y-4 xl:border-l xl:border-slate-200 xl:pl-6">
                <div>
                  <div className="text-xs font-medium text-slate-500 mb-1.5">
                    Non-Negotiable Constraints
                  </div>
                  {thread.constraints.length === 0 ? (
                    <p className="text-xs text-slate-400">No constraints defined.</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {thread.constraints.map((c, idx) => (
                        <li key={idx} className="leading-relaxed">
                          — {c}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {thread.status !== 'implemented' && (
                  <div className="pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-medium text-slate-500">
                        Next Check-In Cadence
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-mono tabular-nums font-medium ${
                          urgency.tone === 'overdue'
                            ? 'text-red-700'
                            : urgency.tone === 'due_soon'
                            ? 'text-amber-700'
                            : 'text-slate-700'
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>
                          {thread.nextCheckInAt
                            ? `${thread.nextCheckInAt} (${urgency.label})`
                            : 'Unscheduled'}
                        </span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { label: 'Today', days: 0 },
                        { label: '+3d', days: 3 },
                        { label: '+2w', days: 14 },
                        { label: '+1mo', days: 30 },
                        { label: '+3mo', days: 90 },
                        { label: '+6mo', days: 180 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => handleScheduleCheckIn(preset.days)}
                          className="px-2 py-1 text-[11px] font-mono text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap"
                        >
                          {preset.label}
                        </button>
                      ))}
                      <input
                        type="date"
                        aria-label="Custom check-in date"
                        value={thread.nextCheckInAt ?? ''}
                        onChange={(e) =>
                          onUpdateThread({
                            ...thread,
                            nextCheckInAt: e.target.value || null,
                          })
                        }
                        className="px-2 py-1 text-[11px] font-mono border border-slate-200 rounded bg-white text-slate-700"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSaveAnchor}
              className="mt-5 pt-5 border-t border-slate-200 space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Original Intention
                </label>
                <textarea
                  rows={2}
                  value={draftIntention}
                  onChange={(e) => setDraftIntention(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Definition of Reaching the End
                </label>
                <input
                  type="text"
                  value={draftEndDef}
                  onChange={(e) => setDraftEndDef(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Constraints (One per line)
                </label>
                <textarea
                  rows={2}
                  value={draftConstraints}
                  onChange={(e) => setDraftConstraints(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingAnchor(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                >
                  Save Anchor
                </button>
              </div>
            </form>
          )}
        </section>

        {viewMode === 'tree' ? (
          <IntentionTreeCanvas
            thread={thread}
            onUpdateNodeAlignment={handleUpdateNodeAlignment}
            onBranchFromNode={(parentId) => {
              setLogParentId(parentId ?? '__root__');
              setViewMode('workspace');
              setShowLogForm(true);
            }}
            onPromoteToMilestone={handlePromoteToMilestone}
          />
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Milestones / Path to End */}
            <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Path to Implementation
                </h3>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {doneMilestones}/{thread.milestones.length} complete
                </span>
              </div>

              {thread.milestones.length === 0 ? (
                <p className="py-5 text-xs text-slate-500">
                  No steps yet. Add the concrete milestones required to finish this thread.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {thread.milestones.map((ms) => (
                    <li key={ms.id} className="py-3 flex items-start justify-between gap-3 group">
                      <label className="flex items-start gap-2.5 cursor-pointer flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={ms.done}
                          onChange={() => handleToggleMilestone(ms.id)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                        />
                        <span className="min-w-0">
                          <span
                            className={`block text-xs leading-relaxed ${
                              ms.done ? 'text-slate-400 line-through' : 'text-slate-800'
                            }`}
                          >
                            {ms.title}
                          </span>
                          {ms.completedAt && (
                            <span className="block font-mono text-[11px] text-emerald-700 mt-0.5 tabular-nums">
                              Done {ms.completedAt}
                            </span>
                          )}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleDeleteMilestone(ms.id)}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-slate-400 hover:text-red-700"
                        aria-label="Remove milestone"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleAddMilestone} className="mt-4 pt-3 border-t border-slate-200 flex gap-2">
                <input
                  type="text"
                  value={newMilestoneTitle}
                  onChange={(e) => setNewMilestoneTitle(e.target.value)}
                  placeholder="Add concrete milestone..."
                  className="flex-1 min-w-0 px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap shrink-0"
                >
                  Add Step
                </button>
              </form>
            </section>

            {/* Agent Interaction Capture Feed */}
            <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Captured Agent Interactions
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Log prompts, decisions, and branches so long threads never lose context.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLogForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{showLogForm ? 'Close Form' : 'Log Interaction'}</span>
                </button>
              </div>

              {showLogForm && (
                <form
                  onSubmit={handleLogInteraction}
                  className="my-4 p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        Agent / Channel
                      </label>
                      <input
                        type="text"
                        value={logAgentName}
                        onChange={(e) => setLogAgentName(e.target.value)}
                        placeholder="Coding Agent / Email"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        Branch From
                      </label>
                      <select
                        value={logParentId}
                        onChange={(e) => setLogParentId(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                      >
                        <option value="__root__">Original Intention (Root)</option>
                        {thread.interactions.map((n) => (
                          <option key={n.id} value={n.id}>
                            {n.createdAt} · {n.agentName}: {n.outcomeSummary.slice(0, 32)}...
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        Alignment Check
                      </label>
                      <select
                        value={logAlignment}
                        onChange={(e) => setLogAlignment(e.target.value as AlignmentState)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                      >
                        <option value="on_track">On Track</option>
                        <option value="checkpoint">Checkpoint (Verified)</option>
                        <option value="waiting">Waiting External Reply</option>
                        <option value="side_quest">Side-Quest (Exploration)</option>
                        <option value="needs_reanchor">Needs Re-Anchor (Drifted)</option>
                        <option value="pruned">Dead End (Pruned)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      What You Asked / Intended in This Turn
                    </label>
                    <input
                      type="text"
                      value={logPrompt}
                      onChange={(e) => setLogPrompt(e.target.value)}
                      placeholder="e.g., Draft concise follow-up referencing Q1 pilot slot"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Outcome / Decision Captured
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={logOutcome}
                      onChange={(e) => setLogOutcome(e.target.value)}
                      placeholder="Distill what actually resulted or was decided (skip raw chat noise)"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        Next Concrete Action (Optional)
                      </label>
                      <input
                        type="text"
                        value={logNextAction}
                        onChange={(e) => setLogNextAction(e.target.value)}
                        placeholder="e.g., Send email & wait 3 weeks"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        Update Next Check-In Date
                      </label>
                      <input
                        type="date"
                        value={logNextCheckIn}
                        onChange={(e) => setLogNextCheckIn(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowLogForm(false)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                    >
                      Save Interaction Node
                    </button>
                  </div>
                </form>
              )}

              {thread.interactions.length === 0 ? (
                <div className="py-8 text-left">
                  <p className="text-xs text-slate-600">
                    No agent interactions captured yet for this thread. Log your first prompt and outcome to anchor the trail.
                  </p>
                </div>
              ) : (
                <ol className="divide-y divide-slate-200">
                  {[...thread.interactions].reverse().map((node) => {
                    const isDrift =
                      node.alignment === 'needs_reanchor' || node.alignment === 'side_quest';
                    const isPruned = node.alignment === 'pruned';

                    return (
                      <li key={node.id} className="py-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2 text-slate-500">
                            <span className="font-mono tabular-nums text-slate-700 font-medium">
                              {node.createdAt}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-slate-800">
                              {node.agentName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>From: {getParentLabel(node.parentId)}</span>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              isDrift
                                ? 'text-amber-700'
                                : node.alignment === 'checkpoint'
                                ? 'text-emerald-700'
                                : isPruned
                                ? 'text-slate-400'
                                : 'text-blue-700'
                            }`}
                          >
                            {isDrift && <AlertTriangle className="h-3.5 w-3.5" />}
                            {node.alignment === 'checkpoint' && (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            {isPruned && <Scissors className="h-3.5 w-3.5" />}
                            <span>{ALIGNMENT_LABELS[node.alignment]}</span>
                          </span>
                        </div>

                        <div className="text-xs text-slate-500">
                          Intent: <span className="text-slate-700">{node.promptSummary}</span>
                        </div>

                        <p
                          className={`text-sm leading-relaxed ${
                            isPruned ? 'text-slate-400 line-through' : 'text-slate-900'
                          }`}
                        >
                          {node.outcomeSummary}
                        </p>

                        {node.nextAction && !isPruned && (
                          <div className="text-xs font-medium text-blue-700">
                            Next: {node.nextAction}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setLogParentId(node.id);
                              setShowLogForm(true);
                            }}
                            className="inline-flex items-center gap-1 text-slate-600 hover:text-blue-700 font-medium"
                          >
                            <GitBranch className="h-3.5 w-3.5" />
                            <span>Branch from turn</span>
                          </button>

                          {!isPruned && (
                            <button
                              type="button"
                              onClick={() => handlePromoteToMilestone(node)}
                              className="text-slate-600 hover:text-slate-900 font-medium"
                            >
                              + Promote to step
                            </button>
                          )}

                          {isDrift && (
                            <button
                              type="button"
                              onClick={() => handleUpdateNodeAlignment(node.id, 'pruned')}
                              className="text-amber-700 hover:text-amber-900 font-medium"
                            >
                              Prune dead end
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
