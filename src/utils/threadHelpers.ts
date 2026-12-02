import { AlignmentState, ThreadItem, ThreadStatus, TrackHorizon } from '../types';

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function diffDays(fromIso: string, toIso: string): number {
  const [y1, m1, d1] = fromIso.split('-').map(Number);
  const [y2, m2, d2] = toIso.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
}

export function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDurationAge(createdAt: string, todayIso: string): string {
  const days = Math.max(0, diffDays(createdAt, todayIso));
  if (days === 0) return 'Today';
  if (days < 30) return `${days}d open`;
  if (days < 365) {
    const months = Math.floor(days / 30);
    return `${months}mo ${days % 30}d`;
  }
  const years = Math.floor(days / 365);
  const remMonths = Math.floor((days % 365) / 30);
  return remMonths > 0 ? `${years}y ${remMonths}mo` : `${years}y`;
}

export interface CheckInUrgency {
  label: string;
  tone: 'overdue' | 'due_soon' | 'scheduled' | 'none';
  daysDelta: number | null;
}

export function getCheckInUrgency(thread: ThreadItem, todayIso: string): CheckInUrgency {
  if (thread.status === 'implemented') {
    return { label: 'Implemented', tone: 'none', daysDelta: null };
  }
  if (!thread.nextCheckInAt) {
    return { label: 'No check-in set', tone: 'due_soon', daysDelta: null };
  }
  const delta = diffDays(todayIso, thread.nextCheckInAt);
  if (delta < 0) {
    return {
      label: `${Math.abs(delta)}d overdue`,
      tone: 'overdue',
      daysDelta: delta,
    };
  }
  if (delta === 0) {
    return { label: 'Due today', tone: 'overdue', daysDelta: 0 };
  }
  if (delta <= 3) {
    return { label: `In ${delta}d`, tone: 'due_soon', daysDelta: delta };
  }
  if (delta < 30) {
    return { label: `In ${delta}d`, tone: 'scheduled', daysDelta: delta };
  }
  const months = Math.round(delta / 30);
  return { label: `In ~${months}mo`, tone: 'scheduled', daysDelta: delta };
}

export function needsAttention(thread: ThreadItem, todayIso: string): boolean {
  if (thread.status === 'implemented') return false;
  if (thread.status === 'drifted') return true;
  if (!thread.nextCheckInAt) return true;
  return diffDays(todayIso, thread.nextCheckInAt) <= 1;
}

export const HORIZON_LABELS: Record<TrackHorizon, string> = {
  daily: 'Daily Task',
  idea: 'Idea',
  outreach: 'Sales Outreach',
  life_goal: 'Life Goal',
};

export const HORIZON_CADENCE_HINT: Record<TrackHorizon, string> = {
  daily: 'Hours to days',
  idea: 'Weeks to months',
  outreach: 'Months to years',
  life_goal: 'Ongoing forever',
};

export const STATUS_LABELS: Record<ThreadStatus, string> = {
  active: 'On Track',
  waiting: 'Waiting',
  drifted: 'Drifted',
  implemented: 'Implemented',
};

export const ALIGNMENT_LABELS: Record<AlignmentState, string> = {
  on_track: 'On Track',
  side_quest: 'Side-Quest',
  needs_reanchor: 'Needs Re-Anchor',
  waiting: 'Waiting Reply',
  pruned: 'Dead End (Pruned)',
  checkpoint: 'Checkpoint',
};

export function buildHandoffBrief(thread: ThreadItem, todayIso: string): string {
  const completedMilestones = thread.milestones
    .filter((m) => m.done)
    .map((m) => `  - [x] ${m.title}`);
  const pendingMilestones = thread.milestones
    .filter((m) => !m.done)
    .map((m) => `  - [ ] ${m.title}`);

  const activeCheckpoints = thread.interactions
    .filter((n) => n.alignment !== 'pruned')
    .slice(-4)
    .map(
      (n) =>
        `  - (${n.createdAt} · ${n.agentName} · ${ALIGNMENT_LABELS[n.alignment]}): ${n.outcomeSummary}${n.nextAction ? ` -> Next: ${n.nextAction}` : ''}`
    );

  const lines = [
    `# Re-Anchor Context Brief: ${thread.title}`,
    `Horizon: ${HORIZON_LABELS[thread.horizon]} | Started: ${thread.createdAt} (${formatDurationAge(thread.createdAt, todayIso)})`,
    thread.outreachContact
      ? `Contact: ${thread.outreachContact.name} (${thread.outreachContact.org}) via ${thread.outreachContact.channel}`
      : '',
    '',
    '## Original Intention (Do Not Drift From This)',
    thread.originalIntention,
    '',
    '## Definition of Reaching the End',
    thread.definitionOfEnd,
    '',
    thread.constraints.length > 0 ? '## Non-Negotiable Constraints' : '',
    ...thread.constraints.map((c) => `- ${c}`),
    thread.constraints.length > 0 ? '' : '',
    '## Milestones',
    ...(completedMilestones.length > 0 ? completedMilestones : ['  - (None completed yet)']),
    ...(pendingMilestones.length > 0 ? pendingMilestones : ['  - (All current milestones complete)']),
    '',
    '## Verified Recent Interaction Checkpoints',
    ...(activeCheckpoints.length > 0 ? activeCheckpoints : ['  - (No interactions logged yet)']),
    '',
    '## Instruction for Next Agent Turn',
    'Stay strictly aligned with the Original Intention and pending milestones above. Do not introduce side-quests unless explicitly approved.',
  ];

  return lines.filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n');
}
