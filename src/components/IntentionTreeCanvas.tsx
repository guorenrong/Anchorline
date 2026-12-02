import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flag,
  GitBranch,
  Plus,
  Scissors,
  Target,
} from 'lucide-react';
import { AlignmentState, InteractionNode, ThreadItem } from '../types';
import { ALIGNMENT_LABELS, formatShortDate } from '../utils/threadHelpers';

interface IntentionTreeCanvasProps {
  thread: ThreadItem;
  onUpdateNodeAlignment: (nodeId: string, alignment: AlignmentState) => void;
  onBranchFromNode: (parentId: string | null) => void;
  onPromoteToMilestone: (node: InteractionNode) => void;
}

interface PositionedNode {
  id: string;
  kind: 'root' | 'interaction' | 'end';
  col: number;
  row: number;
  x: number;
  y: number;
  parentId: string | null;
  interaction?: InteractionNode;
}

const NODE_W = 240;
const NODE_H = 104;
const COL_GAP = 72;
const ROW_GAP = 32;
const PAD_X = 28;
const PAD_Y = 28;

export const IntentionTreeCanvas: React.FC<IntentionTreeCanvasProps> = ({
  thread,
  onUpdateNodeAlignment,
  onBranchFromNode,
  onPromoteToMilestone,
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('__root__');

  const layout = useMemo(() => {
    const childrenMap = new Map<string, InteractionNode[]>();
    const byId = new Map<string, InteractionNode>();
    thread.interactions.forEach((n) => byId.set(n.id, n));

    thread.interactions.forEach((n) => {
      const key = n.parentId && byId.has(n.parentId) ? n.parentId : '__root__';
      const list = childrenMap.get(key) ?? [];
      list.push(n);
      childrenMap.set(key, list);
    });

    // Sort children so on_track / checkpoint appear above side_quests / pruned
    const priority: Record<AlignmentState, number> = {
      checkpoint: 0,
      on_track: 1,
      waiting: 2,
      needs_reanchor: 3,
      side_quest: 4,
      pruned: 5,
    };
    childrenMap.forEach((list) => {
      list.sort((a, b) => {
        const diff = priority[a.alignment] - priority[b.alignment];
        if (diff !== 0) return diff;
        return a.createdAt.localeCompare(b.createdAt);
      });
    });

    const positioned: PositionedNode[] = [];
    let nextRow = 0;

    function visit(id: string, col: number, parentId: string | null, node?: InteractionNode): number {
      const kids = childrenMap.get(id) ?? [];
      let myRow: number;

      if (kids.length === 0) {
        myRow = nextRow;
        nextRow += 1;
      } else {
        const kidRows = kids.map((k) => visit(k.id, col + 1, id, k));
        myRow = kidRows[0];
      }

      positioned.push({
        id,
        kind: id === '__root__' ? 'root' : 'interaction',
        col,
        row: myRow,
        x: PAD_X + col * (NODE_W + COL_GAP),
        y: PAD_Y + myRow * (NODE_H + ROW_GAP),
        parentId,
        interaction: node,
      });

      return myRow;
    }

    visit('__root__', 0, null);

    // Find primary trunk leaf (deepest non-pruned, non-side_quest node) to attach End node
    const interactionNodes = positioned.filter((p) => p.kind === 'interaction');
    const trunkCandidates = interactionNodes.filter(
      (p) => p.interaction && p.interaction.alignment !== 'pruned' && p.interaction.alignment !== 'side_quest'
    );
    const anchorForEnd =
      trunkCandidates.sort((a, b) => b.col - a.col || a.row - b.row)[0] ??
      positioned.find((p) => p.id === '__root__')!;

    const maxCol = positioned.reduce((acc, p) => Math.max(acc, p.col), 0);
    const endCol = maxCol + 1;
    const endNode: PositionedNode = {
      id: '__end__',
      kind: 'end',
      col: endCol,
      row: anchorForEnd.row,
      x: PAD_X + endCol * (NODE_W + COL_GAP),
      y: anchorForEnd.y,
      parentId: anchorForEnd.id,
    };
    positioned.push(endNode);

    const maxRow = positioned.reduce((acc, p) => Math.max(acc, p.row), 0);
    const width = PAD_X * 2 + (endCol + 1) * NODE_W + endCol * COL_GAP;
    const height = PAD_Y * 2 + (maxRow + 1) * NODE_H + maxRow * ROW_GAP;

    return { nodes: positioned, width, height };
  }, [thread.interactions]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, PositionedNode>();
    layout.nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [layout.nodes]);

  const selectedNode =
    thread.interactions.find((n) => n.id === selectedNodeId) ?? null;

  const doneMilestones = thread.milestones.filter((m) => m.done).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Intention-to-End Branch Map
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Track how every agent turn connects back to your original intention, and spot side-quests before drifting.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-4 h-0.5 bg-blue-700" aria-hidden="true" />
            <span>On Track</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-4 border-t-2 border-dashed border-amber-600" aria-hidden="true" />
            <span>Side-Quest / Drift</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-4 border-t-2 border-dotted border-slate-400" aria-hidden="true" />
            <span>Pruned</span>
          </span>
        </div>
      </div>

      <div className="relative overflow-x-auto bg-slate-50 border border-slate-200 rounded-lg">
        <div
          className="relative"
          style={{
            width: `${Math.max(layout.width, 760)}px`,
            height: `${Math.max(layout.height, 260)}px`,
          }}
        >
          <svg
            className="absolute inset-0 pointer-events-none"
            width={Math.max(layout.width, 760)}
            height={Math.max(layout.height, 260)}
          >
            {layout.nodes.map((node) => {
              if (!node.parentId) return null;
              const parent = nodeMap.get(node.parentId);
              if (!parent) return null;

              const x1 = parent.x + NODE_W;
              const y1 = parent.y + NODE_H / 2;
              const x2 = node.x;
              const y2 = node.y + NODE_H / 2;
              const midX = (x1 + x2) / 2;
              const d = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;

              let stroke = '#1D4ED8';
              let strokeDasharray: string | undefined;
              let strokeWidth = 2;

              if (node.kind === 'end') {
                stroke = thread.status === 'implemented' ? '#16A34A' : '#0F172A';
                strokeDasharray = thread.status === 'implemented' ? undefined : '5 4';
              } else if (node.interaction) {
                const al = node.interaction.alignment;
                if (al === 'side_quest' || al === 'needs_reanchor') {
                  stroke = '#D97706';
                  strokeDasharray = '6 4';
                } else if (al === 'pruned') {
                  stroke = '#94A3B8';
                  strokeDasharray = '2 4';
                  strokeWidth = 1.5;
                } else if (al === 'waiting') {
                  stroke = '#475569';
                } else if (al === 'checkpoint') {
                  stroke = '#16A34A';
                }
              }

              return (
                <path
                  key={`${parent.id}->${node.id}`}
                  d={d}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeDasharray={strokeDasharray}
                />
              );
            })}
          </svg>

          {layout.nodes.map((node) => {
            const isSelected = selectedNodeId === node.id;

            if (node.kind === 'root') {
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNodeId('__root__')}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${NODE_W}px`,
                    height: `${NODE_H}px`,
                  }}
                  className={`absolute text-left p-3.5 rounded-md border bg-white transition-colors ${
                    isSelected
                      ? 'border-blue-700 ring-2 ring-blue-700/15'
                      : 'border-slate-300 hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-medium text-blue-700">
                    <span className="inline-flex items-center gap-1">
                      <Target className="h-3.5 w-3.5" />
                      <span>Original Intention</span>
                    </span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      {formatShortDate(thread.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-slate-900 line-clamp-3 leading-snug">
                    {thread.originalIntention}
                  </p>
                </button>
              );
            }

            if (node.kind === 'end') {
              const isDone = thread.status === 'implemented';
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNodeId('__end__')}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${NODE_W}px`,
                    height: `${NODE_H}px`,
                  }}
                  className={`absolute text-left p-3.5 rounded-md border transition-colors ${
                    isDone
                      ? 'bg-emerald-50/70 border-emerald-600'
                      : 'bg-white border-dashed border-slate-400 hover:border-slate-600'
                  } ${isSelected ? 'ring-2 ring-blue-700/15' : ''}`}
                >
                  <div
                    className={`flex items-center justify-between text-[11px] font-medium ${
                      isDone ? 'text-emerald-700' : 'text-slate-700'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {isDone ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Flag className="h-3.5 w-3.5" />
                      )}
                      <span>{isDone ? 'Implemented' : 'Target End State'}</span>
                    </span>
                    <span className="font-mono tabular-nums">
                      {doneMilestones}/{thread.milestones.length}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-800 line-clamp-3 leading-snug">
                    {thread.definitionOfEnd}
                  </p>
                </button>
              );
            }

            const item = node.interaction!;
            const isPruned = item.alignment === 'pruned';
            const isDrift =
              item.alignment === 'side_quest' || item.alignment === 'needs_reanchor';

            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedNodeId(item.id)}
                style={{
                  left: `${node.x}px`,
                  top: `${node.y}px`,
                  width: `${NODE_W}px`,
                  height: `${NODE_H}px`,
                }}
                className={`absolute text-left p-3 rounded-md border transition-colors ${
                  isPruned
                    ? 'bg-slate-100 border-slate-200 opacity-75'
                    : isDrift
                    ? 'bg-amber-50/50 border-amber-300'
                    : 'bg-white border-slate-200 hover:border-slate-400'
                } ${isSelected ? 'border-blue-700 ring-2 ring-blue-700/15' : ''}`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span
                    className={`font-medium truncate ${
                      isDrift
                        ? 'text-amber-800'
                        : item.alignment === 'checkpoint'
                        ? 'text-emerald-700'
                        : isPruned
                        ? 'text-slate-500'
                        : 'text-slate-700'
                    }`}
                  >
                    {ALIGNMENT_LABELS[item.alignment]}
                  </span>
                  <span className="font-mono text-slate-400 tabular-nums shrink-0">
                    {item.createdAt}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-500 truncate">
                  {item.agentName}
                </div>
                <p
                  className={`mt-1 text-xs leading-snug line-clamp-2 ${
                    isPruned ? 'text-slate-500 line-through' : 'text-slate-900'
                  }`}
                >
                  {item.outcomeSummary}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Node Inspector */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        {selectedNodeId === '__root__' && (
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-blue-700">
                Root Anchor · Started {formatShortDate(thread.createdAt)}
              </div>
              <p className="text-sm font-medium text-slate-900">{thread.originalIntention}</p>
              <p className="text-xs text-slate-600">
                End Target: {thread.definitionOfEnd}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onBranchFromNode(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log Interaction from Root</span>
            </button>
          </div>
        )}

        {selectedNodeId === '__end__' && (
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-700">
              Destination · {doneMilestones} of {thread.milestones.length} milestones complete
            </div>
            <p className="text-sm font-medium text-slate-900">{thread.definitionOfEnd}</p>
            {thread.finalOutcomeNote && (
              <p className="text-xs text-emerald-700 pt-1">
                Final Outcome: {thread.finalOutcomeNote}
              </p>
            )}
          </div>
        )}

        {selectedNode && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-medium text-slate-900">{selectedNode.agentName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{selectedNode.createdAt}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-medium ${
                    selectedNode.alignment === 'needs_reanchor' ||
                    selectedNode.alignment === 'side_quest'
                      ? 'text-amber-700'
                      : selectedNode.alignment === 'checkpoint'
                      ? 'text-emerald-700'
                      : 'text-slate-700'
                  }`}
                >
                  {ALIGNMENT_LABELS[selectedNode.alignment]}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onBranchFromNode(selectedNode.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  <span>Branch Here</span>
                </button>
                {selectedNode.alignment !== 'on_track' && (
                  <button
                    type="button"
                    onClick={() => onUpdateNodeAlignment(selectedNode.id, 'on_track')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-white border border-slate-300 hover:bg-emerald-50 rounded-md whitespace-nowrap"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Mark On Track</span>
                  </button>
                )}
                {selectedNode.alignment !== 'needs_reanchor' && (
                  <button
                    type="button"
                    onClick={() => onUpdateNodeAlignment(selectedNode.id, 'needs_reanchor')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 bg-white border border-slate-300 hover:bg-amber-50 rounded-md whitespace-nowrap"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Flag Drift</span>
                  </button>
                )}
                {selectedNode.alignment !== 'pruned' && (
                  <button
                    type="button"
                    onClick={() => onUpdateNodeAlignment(selectedNode.id, 'pruned')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 hover:bg-slate-100 rounded-md whitespace-nowrap"
                  >
                    <Scissors className="h-3.5 w-3.5" />
                    <span>Prune Branch</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onPromoteToMilestone(selectedNode)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-slate-300 hover:bg-blue-50 rounded-md whitespace-nowrap"
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>Promote to Step</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-xs">
              <div>
                <div className="font-medium text-slate-500 mb-1">Prompt / Intention Going In</div>
                <p className="text-slate-800 leading-relaxed">{selectedNode.promptSummary}</p>
              </div>
              <div>
                <div className="font-medium text-slate-500 mb-1">Outcome / Decision Captured</div>
                <p className="text-slate-900 leading-relaxed">{selectedNode.outcomeSummary}</p>
                {selectedNode.nextAction && (
                  <p className="mt-1.5 font-medium text-blue-700">
                    Next Action: {selectedNode.nextAction}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
