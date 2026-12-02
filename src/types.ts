export type TrackHorizon = 'daily' | 'idea' | 'outreach' | 'life_goal';

export type ThreadStatus = 'active' | 'waiting' | 'drifted' | 'implemented';

export type AlignmentState =
  | 'on_track'
  | 'side_quest'
  | 'needs_reanchor'
  | 'waiting'
  | 'pruned'
  | 'checkpoint';

export type NavFilter =
  | 'attention'
  | 'all_active'
  | 'daily'
  | 'idea'
  | 'outreach'
  | 'life_goal'
  | 'implemented';

export interface InteractionNode {
  id: string;
  parentId: string | null;
  createdAt: string;
  agentName: string;
  promptSummary: string;
  outcomeSummary: string;
  alignment: AlignmentState;
  nextAction?: string;
}

export interface Milestone {
  id: string;
  title: string;
  done: boolean;
  completedAt?: string;
}

export interface OutreachContact {
  name: string;
  org: string;
  channel: string;
}

export interface ThreadItem {
  id: string;
  horizon: TrackHorizon;
  title: string;
  originalIntention: string;
  definitionOfEnd: string;
  constraints: string[];
  status: ThreadStatus;
  createdAt: string;
  lastTouchedAt: string;
  nextCheckInAt: string | null;
  implementedAt?: string;
  finalOutcomeNote?: string;
  outreachContact?: OutreachContact;
  milestones: Milestone[];
  interactions: InteractionNode[];
}
