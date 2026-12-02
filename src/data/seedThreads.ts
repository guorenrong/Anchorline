import { ThreadItem } from '../types';
import { addDaysIso, getTodayIso } from '../utils/threadHelpers';

export function createSeedThreads(): ThreadItem[] {
  const today = getTodayIso();

  return [
    {
      id: 'thr_outreach_nordvik',
      horizon: 'outreach',
      title: 'Enterprise Pilot — Nordvik Logistics',
      originalIntention:
        'Convert Nordvik Logistics Operations VP into a paid 90-day pilot for automated freight exception triage.',
      definitionOfEnd:
        'Signed 90-day pilot SOW ($18k) with kickoff date scheduled, or explicit closed-lost confirmation.',
      constraints: [
        'Keep pilot scope strictly to customs hold exceptions — no full ERP integration in Phase 1.',
        'Max 1 thoughtful follow-up every 3 weeks during budget freeze; zero generic check-in fluff.',
      ],
      status: 'waiting',
      createdAt: addDaysIso(today, -259),
      lastTouchedAt: addDaysIso(today, -24),
      nextCheckInAt: today,
      outreachContact: {
        name: 'Henrik Solberg',
        org: 'Nordvik Logistics',
        channel: 'Email + LinkedIn',
      },
      milestones: [
        {
          id: 'ms_n1',
          title: 'Initial intro & discovery call on manual exception bottlenecks',
          done: true,
          completedAt: addDaysIso(today, -230),
        },
        {
          id: 'ms_n2',
          title: 'Deliver 2-page ROI brief from anonymized shipping logs',
          done: true,
          completedAt: addDaysIso(today, -165),
        },
        {
          id: 'ms_n3',
          title: 'Re-engage after Q3 IT freeze lifts with Q1 pilot slot offer',
          done: false,
        },
        {
          id: 'ms_n4',
          title: 'Security review & signed 90-day Pilot SOW',
          done: false,
        },
      ],
      interactions: [
        {
          id: 'int_n1',
          parentId: null,
          createdAt: addDaysIso(today, -259),
          agentName: 'Research Agent',
          promptSummary: 'Map Nordvik recent port expansion press releases and freight pain points.',
          outcomeSummary:
            'Identified customs clearance backlog at Gothenburg hub; anchored cold pitch around exception triage.',
          alignment: 'on_track',
          nextAction: 'Send 4-sentence intro email to Henrik',
        },
        {
          id: 'int_n2',
          parentId: 'int_n1',
          createdAt: addDaysIso(today, -172),
          agentName: 'Outreach Draft Agent',
          promptSummary: 'Draft tailored ROI memo using their 1,200 monthly customs holds estimate.',
          outcomeSummary:
            'Delivered crisp 2-page PDF; Henrik replied praising clarity but noted Q3 IT freeze until late Nov.',
          alignment: 'checkpoint',
          nextAction: 'Park in Waiting until Dec follow-up window',
        },
        {
          id: 'int_n3',
          parentId: 'int_n2',
          createdAt: addDaysIso(today, -95),
          agentName: 'Outreach Draft Agent',
          promptSummary: 'Explore building an interactive custom dashboard prototype before reply.',
          outcomeSummary:
            'Stopped before overbuilding — prototype would violate Phase 1 zero-custom-UI constraint.',
          alignment: 'pruned',
        },
        {
          id: 'int_n4',
          parentId: 'int_n2',
          createdAt: addDaysIso(today, -24),
          agentName: 'Outreach Draft Agent',
          promptSummary: 'Share short case study on 38% faster customs release ahead of Q1 budgeting.',
          outcomeSummary:
            'Sent concise note; Henrik asked to reconnect first week of December for Q1 pilot allocation.',
          alignment: 'waiting',
          nextAction: 'Send Q1 pilot slot calendar link today',
        },
      ],
    },
    {
      id: 'thr_idea_voicenote',
      horizon: 'idea',
      title: 'Voice-Note to CRM Follow-Up Pipeline',
      originalIntention:
        'Ship a personal 60-second voice memo pipeline that extracts prospect commitments and schedules next check-ins automatically.',
      definitionOfEnd:
        'Live personal workflow running daily after sales calls with zero manual CRM typing for 14 consecutive days.',
      constraints: [
        'Use hosted transcription API first — do not spend weeks tuning local GPU models.',
        'Must output structured JSON with explicit follow-up date and original context.',
      ],
      status: 'drifted',
      createdAt: addDaysIso(today, -114),
      lastTouchedAt: addDaysIso(today, -5),
      nextCheckInAt: addDaysIso(today, -2),
      milestones: [
        {
          id: 'ms_v1',
          title: 'Define structured extraction schema (contact, promise, next date)',
          done: true,
          completedAt: addDaysIso(today, -98),
        },
        {
          id: 'ms_v2',
          title: 'Connect audio upload script to extraction prompt',
          done: false,
        },
        {
          id: 'ms_v3',
          title: 'Run live for 14 days on real outreach calls',
          done: false,
        },
      ],
      interactions: [
        {
          id: 'int_v1',
          parentId: null,
          createdAt: addDaysIso(today, -114),
          agentName: 'Architecture Agent',
          promptSummary: 'Design minimal pipeline from iPhone Voice Memo share sheet to structured JSON.',
          outcomeSummary:
            'Agreed on 3-step webhook: upload audio -> transcribe -> extract follow-up fields.',
          alignment: 'on_track',
          nextAction: 'Write extraction schema & test on 3 sample notes',
        },
        {
          id: 'int_v2',
          parentId: 'int_v1',
          createdAt: addDaysIso(today, -41),
          agentName: 'Coding Agent',
          promptSummary: 'Benchmark local Whisper quantization vs. llama.cpp diarization.',
          outcomeSummary:
            'Spent 3 sessions compiling C++ bindings locally; distracted from shipping the webhook.',
          alignment: 'side_quest',
        },
        {
          id: 'int_v3',
          parentId: 'int_v2',
          createdAt: addDaysIso(today, -5),
          agentName: 'Coding Agent',
          promptSummary: 'Debug Apple Silicon Metal memory leak in local diarization branch.',
          outcomeSummary:
            'Flagged as drift! Violates hosted-API-first constraint and delayed MVP by 5 weeks.',
          alignment: 'needs_reanchor',
          nextAction: 'Prune local-model branch and wire hosted API webhook from int_v1',
        },
      ],
    },
    {
      id: 'thr_daily_onboarding',
      horizon: 'daily',
      title: 'Finalize Q4 Client Onboarding Pack & Fix Export Bug',
      originalIntention:
        'Send error-free onboarding checklist and working CSV export patch to Meridian Studio before 5 PM.',
      definitionOfEnd:
        'CSV export verified on UTF-8 client names and onboarding email sent with attachment.',
      constraints: [
        'Do not refactor unrelated billing components while patching the export parser.',
      ],
      status: 'active',
      createdAt: addDaysIso(today, -1),
      lastTouchedAt: today,
      nextCheckInAt: today,
      milestones: [
        {
          id: 'ms_d1',
          title: 'Reproduce UTF-8 BOM bug in export route',
          done: true,
          completedAt: today,
        },
        {
          id: 'ms_d2',
          title: 'Verify fix against sample European client names',
          done: true,
          completedAt: today,
        },
        {
          id: 'ms_d3',
          title: 'Send finalized onboarding checklist email to Meridian',
          done: false,
        },
      ],
      interactions: [
        {
          id: 'int_d1',
          parentId: null,
          createdAt: addDaysIso(today, -1),
          agentName: 'Coding Agent',
          promptSummary: 'Locate why accented characters break in Excel CSV import.',
          outcomeSummary:
            'Identified missing UTF-8 BOM header on response stream; patched in 12 lines.',
          alignment: 'on_track',
          nextAction: 'Run verification test and draft Meridian handoff email',
        },
        {
          id: 'int_d2',
          parentId: 'int_d1',
          createdAt: today,
          agentName: 'Writing Agent',
          promptSummary: 'Draft concise 5-bullet onboarding email referencing fixed export.',
          outcomeSummary:
            'Draft ready for final human check before hitting send.',
          alignment: 'on_track',
          nextAction: 'Send email and mark thread Implemented',
        },
      ],
    },
    {
      id: 'thr_outreach_kestrel',
      horizon: 'outreach',
      title: 'Design Advisory Retainer — Kestrel Robotics',
      originalIntention:
        'Position as embedded workflow advisor for Kestrel Robotics once their Series B hardware sprint wraps.',
      definitionOfEnd:
        'Signed 6-month advisory retainer or warm referral to incoming VP of Product.',
      constraints: [
        'Stay helpful with occasional industry notes; never push before their Q1 roadmap kickoff.',
      ],
      status: 'waiting',
      createdAt: addDaysIso(today, -424),
      lastTouchedAt: addDaysIso(today, -32),
      nextCheckInAt: addDaysIso(today, 44),
      outreachContact: {
        name: 'Maya Lin-Vance',
        org: 'Kestrel Robotics',
        channel: 'Direct Email',
      },
      milestones: [
        {
          id: 'ms_k1',
          title: 'Coffee chat after warehouse demo day',
          done: true,
          completedAt: addDaysIso(today, -400),
        },
        {
          id: 'ms_k2',
          title: 'Share operator telemetry teardown note',
          done: true,
          completedAt: addDaysIso(today, -180),
        },
        {
          id: 'ms_k3',
          title: 'Q1 2027 roadmap kickoff check-in',
          done: false,
        },
      ],
      interactions: [
        {
          id: 'int_k1',
          parentId: null,
          createdAt: addDaysIso(today, -424),
          agentName: 'Human Follow-Up',
          promptSummary: 'Log initial founder coffee conversation and Series B timing.',
          outcomeSummary:
            'Maya wants help with operator fleet UI after Series B close and hardware freeze.',
          alignment: 'checkpoint',
          nextAction: 'Send telemetry teardown in spring',
        },
        {
          id: 'int_k2',
          parentId: 'int_k1',
          createdAt: addDaysIso(today, -32),
          agentName: 'Outreach Draft Agent',
          promptSummary: 'Congratulate Series B announcement and offer Q1 operator review.',
          outcomeSummary:
            'Warm reply from Maya: hiring VP Product in Jan, will loop me in mid-January.',
          alignment: 'waiting',
          nextAction: 'Follow up mid-January 2027',
        },
      ],
    },
    {
      id: 'thr_life_book',
      horizon: 'life_goal',
      title: 'Publish Field Guide on Human-Agent Craft',
      originalIntention:
        'Build a lasting body of essays and practical patterns showing how individuals stay sovereign and finish meaningful work alongside AI agents.',
      definitionOfEnd:
        'Ongoing life work: publish 12 foundational field essays and compile into an independent print/digital edition.',
      constraints: [
        'Every chapter must come from lived daily experiments — zero abstract hype.',
        'Protect 3 hours every Sunday morning for synthesis and editing.',
      ],
      status: 'active',
      createdAt: addDaysIso(today, -689),
      lastTouchedAt: addDaysIso(today, -9),
      nextCheckInAt: addDaysIso(today, 5),
      milestones: [
        {
          id: 'ms_l1',
          title: 'Essay 01–04: Intention Anchors & Anti-Drift Logs',
          done: true,
          completedAt: addDaysIso(today, -310),
        },
        {
          id: 'ms_l2',
          title: 'Essay 05–08: Multi-Year Outreach & Long Memory',
          done: true,
          completedAt: addDaysIso(today, -85),
        },
        {
          id: 'ms_l3',
          title: 'Essay 09: Reviewing 100 Agent Sessions Without Burnout',
          done: false,
        },
        {
          id: 'ms_l4',
          title: 'Compile 12-chapter manuscript & typeset print proof',
          done: false,
        },
      ],
      interactions: [
        {
          id: 'int_l1',
          parentId: null,
          createdAt: addDaysIso(today, -689),
          agentName: 'Synthesis Agent',
          promptSummary: 'Cluster 18 months of personal productivity notes into 12 durable chapter themes.',
          outcomeSummary:
            'Established 3-part arc: Intentions, Long Loops, and Finishing.',
          alignment: 'checkpoint',
          nextAction: 'Draft Essay 01 from real workflow logs',
        },
        {
          id: 'int_l2',
          parentId: 'int_l1',
          createdAt: addDaysIso(today, -9),
          agentName: 'Editing Agent',
          promptSummary: 'Critique Essay 09 outline for concrete examples vs. theory.',
          outcomeSummary:
            'Cut 40% abstract framing; replaced with 2 real multi-month outreach traces.',
          alignment: 'on_track',
          nextAction: 'Finish section 3 draft this Sunday',
        },
      ],
    },
    {
      id: 'thr_done_billing',
      horizon: 'daily',
      title: 'Idempotent Webhook Queue for Billing Events',
      originalIntention:
        'Eliminate duplicate invoice triggers when payment webhooks retry during peak load.',
      definitionOfEnd:
        'Idempotency key enforcement live in production with replay test passing.',
      constraints: [
        'Zero downtime migration on existing webhook event log.',
      ],
      status: 'implemented',
      createdAt: addDaysIso(today, -19),
      lastTouchedAt: addDaysIso(today, -8),
      nextCheckInAt: null,
      implementedAt: addDaysIso(today, -8),
      finalOutcomeNote:
        'Shipped unique event_id constraint + deduplication worker; 0 duplicate invoices across 4,200 events.',
      milestones: [
        {
          id: 'ms_b1',
          title: 'Add unique index on provider_event_id',
          done: true,
          completedAt: addDaysIso(today, -14),
        },
        {
          id: 'ms_b2',
          title: 'Verify replay test under 50 concurrent retries',
          done: true,
          completedAt: addDaysIso(today, -8),
        },
      ],
      interactions: [
        {
          id: 'int_b1',
          parentId: null,
          createdAt: addDaysIso(today, -19),
          agentName: 'Coding Agent',
          promptSummary: 'Design safe idempotent webhook ingestion without blocking fast 200 ACK.',
          outcomeSummary:
            'Implemented upsert-on-conflict before queue dispatch; verified under concurrent replay.',
          alignment: 'checkpoint',
        },
      ],
    },
  ];
}
