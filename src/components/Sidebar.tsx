import React, { useRef } from 'react';
import {
  AlertCircle,
  Archive,
  Briefcase,
  CheckSquare,
  Compass,
  Download,
  Layers,
  Lightbulb,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { NavFilter, ThreadItem } from '../types';
import { needsAttention } from '../utils/threadHelpers';

interface SidebarProps {
  threads: ThreadItem[];
  activeFilter: NavFilter;
  onSelectFilter: (filter: NavFilter) => void;
  todayIso: string;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetDemo: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  threads,
  activeFilter,
  onSelectFilter,
  todayIso,
  onExportJson,
  onImportJson,
  onResetDemo,
  mobileOpen,
  onCloseMobile,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const counts = {
    attention: threads.filter((t) => needsAttention(t, todayIso)).length,
    all_active: threads.filter((t) => t.status !== 'implemented').length,
    daily: threads.filter((t) => t.horizon === 'daily' && t.status !== 'implemented').length,
    idea: threads.filter((t) => t.horizon === 'idea' && t.status !== 'implemented').length,
    outreach: threads.filter((t) => t.horizon === 'outreach' && t.status !== 'implemented').length,
    life_goal: threads.filter((t) => t.horizon === 'life_goal' && t.status !== 'implemented').length,
    implemented: threads.filter((t) => t.status === 'implemented').length,
  };

  const navGroups: Array<{
    heading: string;
    items: Array<{
      id: NavFilter;
      label: string;
      count: number;
      icon: React.ReactNode;
      urgent?: boolean;
    }>;
  }> = [
    {
      heading: 'Focus Queue',
      items: [
        {
          id: 'attention',
          label: 'Needs Attention',
          count: counts.attention,
          icon: <AlertCircle className="h-4 w-4 shrink-0" />,
          urgent: counts.attention > 0,
        },
        {
          id: 'all_active',
          label: 'All Active Threads',
          count: counts.all_active,
          icon: <Layers className="h-4 w-4 shrink-0" />,
        },
      ],
    },
    {
      heading: 'Time Horizons',
      items: [
        {
          id: 'daily',
          label: 'Daily Tasks',
          count: counts.daily,
          icon: <CheckSquare className="h-4 w-4 shrink-0" />,
        },
        {
          id: 'idea',
          label: 'Ideas',
          count: counts.idea,
          icon: <Lightbulb className="h-4 w-4 shrink-0" />,
        },
        {
          id: 'outreach',
          label: 'Sales Outreach',
          count: counts.outreach,
          icon: <Briefcase className="h-4 w-4 shrink-0" />,
        },
        {
          id: 'life_goal',
          label: 'Life Goals & Dreams',
          count: counts.life_goal,
          icon: <Compass className="h-4 w-4 shrink-0" />,
        },
      ],
    },
    {
      heading: 'Reached the End',
      items: [
        {
          id: 'implemented',
          label: 'Implemented Archive',
          count: counts.implemented,
          icon: <Archive className="h-4 w-4 shrink-0" />,
        },
      ],
    },
  ];

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200 w-64">
      <div>
        <div className="flex items-center justify-between px-5 h-14 border-b border-slate-200">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Anchorline
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md focus-visible:outline-2 focus-visible:outline-blue-700"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="px-3 py-4 space-y-6" aria-label="Workspace navigation">
          {navGroups.map((group) => (
            <div key={group.heading}>
              <div className="px-2.5 pb-1.5 text-xs font-medium text-slate-500">
                {group.heading}
              </div>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = activeFilter === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectFilter(item.id);
                          onCloseMobile();
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-sm rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-700 ${
                          isActive
                            ? 'bg-slate-900 text-white font-medium'
                            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={
                              isActive
                                ? 'text-white'
                                : item.urgent
                                ? 'text-amber-600'
                                : 'text-slate-400'
                            }
                          >
                            {item.icon}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </span>
                        <span
                          className={`font-mono text-xs tabular-nums shrink-0 ${
                            isActive
                              ? 'text-slate-300'
                              : item.urgent
                              ? 'text-amber-700 font-semibold'
                              : 'text-slate-400'
                          }`}
                        >
                          {item.count}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="px-3 py-3 border-t border-slate-200 space-y-1">
        <div className="px-2.5 pb-1 text-xs font-medium text-slate-500">
          Local Backup
        </div>
        <button
          type="button"
          onClick={onExportJson}
          className="w-full flex items-center gap-2.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span>Export JSON</span>
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full flex items-center gap-2.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
        >
          <Upload className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span>Import JSON</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onImportJson(file);
              e.target.value = '';
            }
          }}
        />
        <button
          type="button"
          onClick={onResetDemo}
          className="w-full flex items-center gap-2.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span>Restore Starter Data</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-full">{sidebarBody}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
};
