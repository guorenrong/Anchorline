import React, { useEffect, useMemo, useState } from 'react';
import { Menu, Plus, Search } from 'lucide-react';
import { NewThreadModal } from './components/NewThreadModal';
import { Sidebar } from './components/Sidebar';
import { ThreadDetailWorkspace } from './components/ThreadDetailWorkspace';
import { ThreadList } from './components/ThreadList';
import { createSeedThreads } from './data/seedThreads';
import { NavFilter, ThreadItem, TrackHorizon } from './types';
import { diffDays, getTodayIso, needsAttention } from './utils/threadHelpers';

const STORAGE_KEY = 'anchorline_threads_v1';

const FILTER_BREADCRUMBS: Record<NavFilter, { section: string; label: string }> = {
  attention: { section: 'Focus Queue', label: 'Needs Attention' },
  all_active: { section: 'Focus Queue', label: 'All Active Threads' },
  daily: { section: 'Time Horizons', label: 'Daily Tasks' },
  idea: { section: 'Time Horizons', label: 'Ideas' },
  outreach: { section: 'Time Horizons', label: 'Sales Outreach' },
  life_goal: { section: 'Time Horizons', label: 'Life Goals & Dreams' },
  implemented: { section: 'Reached the End', label: 'Implemented Archive' },
};

function loadInitialThreads(): ThreadItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as ThreadItem[];
      }
    }
  } catch {
    // Fall back to seed data
  }
  return createSeedThreads();
}

export default function App() {
  const todayIso = useMemo(() => getTodayIso(), []);
  const [threads, setThreads] = useState<ThreadItem[]>(loadInitialThreads);
  const [activeFilter, setActiveFilter] = useState<NavFilter>('attention');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
    } catch {
      // Ignore storage quota errors
    }
  }, [threads]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = threads.filter((t) => {
      if (activeFilter === 'attention') {
        if (!needsAttention(t, todayIso)) return false;
      } else if (activeFilter === 'all_active') {
        if (t.status === 'implemented') return false;
      } else if (activeFilter === 'implemented') {
        if (t.status !== 'implemented') return false;
      } else {
        if (t.horizon !== activeFilter || t.status === 'implemented') return false;
      }

      if (!q) return true;
      const haystack = [
        t.title,
        t.originalIntention,
        t.definitionOfEnd,
        t.outreachContact?.name ?? '',
        t.outreachContact?.org ?? '',
        ...t.milestones.map((m) => m.title),
        ...t.interactions.map((i) => `${i.promptSummary} ${i.outcomeSummary}`),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    // Sort so drifted & overdue check-ins appear first
    return [...list].sort((a, b) => {
      if (a.status === 'drifted' && b.status !== 'drifted') return -1;
      if (b.status === 'drifted' && a.status !== 'drifted') return 1;
      if (a.status === 'implemented' && b.status === 'implemented') {
        return (b.implementedAt ?? b.lastTouchedAt).localeCompare(
          a.implementedAt ?? a.lastTouchedAt
        );
      }
      const da = a.nextCheckInAt ? diffDays(todayIso, a.nextCheckInAt) : 9999;
      const db = b.nextCheckInAt ? diffDays(todayIso, b.nextCheckInAt) : 9999;
      if (da !== db) return da - db;
      return b.lastTouchedAt.localeCompare(a.lastTouchedAt);
    });
  }, [threads, activeFilter, searchQuery, todayIso]);

  const activeThread = useMemo(() => {
    if (filteredThreads.length === 0) return null;
    return filteredThreads.find((t) => t.id === selectedId) ?? filteredThreads[0];
  }, [filteredThreads, selectedId]);

  const defaultNewHorizon: TrackHorizon =
    activeFilter === 'daily' ||
    activeFilter === 'idea' ||
    activeFilter === 'outreach' ||
    activeFilter === 'life_goal'
      ? activeFilter
      : 'outreach';

  const handleSelectFilter = (next: NavFilter) => {
    setActiveFilter(next);
    setMobileShowDetail(false);
  };

  const handleSelectThread = (id: string) => {
    setSelectedId(id);
    setMobileShowDetail(true);
  };

  const handleCreateThread = (created: ThreadItem) => {
    setThreads((prev) => [created, ...prev]);
    setSelectedId(created.id);
    if (activeFilter === 'implemented') {
      setActiveFilter('all_active');
    } else if (
      activeFilter !== 'all_active' &&
      activeFilter !== 'attention' &&
      activeFilter !== created.horizon
    ) {
      setActiveFilter(created.horizon);
    }
    setMobileShowDetail(true);
    showNotice(`Created "${created.title}"`);
  };

  const handleUpdateThread = (updated: ThreadItem) => {
    setThreads((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  const handleDeleteThread = (id: string) => {
    setThreads((prev) => prev.filter((t) => t.id !== id));
    if (selectedId === id) {
      setSelectedId(null);
      setMobileShowDetail(false);
    }
    showNotice('Thread deleted');
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(threads, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `anchorline-backup-${todayIso}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showNotice('Exported local backup JSON');
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          setThreads(parsed as ThreadItem[]);
          setSelectedId(null);
          showNotice(`Imported ${parsed.length} threads`);
        } else {
          showNotice('Invalid backup format');
        }
      } catch {
        showNotice('Could not read JSON file');
      }
    };
    reader.readAsText(file);
  };

  const handleResetDemo = () => {
    const seeded = createSeedThreads();
    setThreads(seeded);
    setSelectedId(seeded[0]?.id ?? null);
    setActiveFilter('attention');
    showNotice('Restored starter examples');
  };

  const breadcrumb = FILTER_BREADCRUMBS[activeFilter];

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 text-slate-900">
      <Sidebar
        threads={threads}
        activeFilter={activeFilter}
        onSelectFilter={handleSelectFilter}
        todayIso={todayIso}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onResetDemo={handleResetDemo}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0 h-full">
        {/* Top Header */}
        <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                {breadcrumb.section}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {breadcrumb.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {notice && (
              <span className="hidden md:inline text-xs font-medium text-emerald-700 whitespace-nowrap">
                {notice}
              </span>
            )}

            <div className="relative hidden sm:block">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search threads..."
                aria-label="Search threads"
                className="w-48 md:w-64 pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:border-blue-700"
              />
            </div>

            <button
              type="button"
              onClick={() => setNewModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Thread</span>
            </button>
          </div>
        </header>

        {/* Master-Detail Workspace */}
        <main className="flex flex-1 min-h-0 overflow-hidden">
          <section
            className={`w-full md:w-[340px] xl:w-[380px] shrink-0 bg-white border-r border-slate-200 overflow-y-auto ${
              mobileShowDetail ? 'hidden md:block' : 'block'
            }`}
            aria-label="Thread list"
          >
            <div className="sm:hidden p-3 border-b border-slate-200">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search threads..."
                  aria-label="Search threads mobile"
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:border-blue-700"
                />
              </div>
            </div>

            <ThreadList
              threads={filteredThreads}
              selectedId={activeThread?.id ?? null}
              onSelect={handleSelectThread}
              todayIso={todayIso}
              emptyTitle={
                searchQuery
                  ? 'No matching threads'
                  : activeFilter === 'attention'
                  ? 'All threads are on schedule'
                  : 'No threads in this horizon'
              }
              emptyDescription={
                searchQuery
                  ? 'Try clearing your search query or switching time horizons.'
                  : activeFilter === 'attention'
                  ? 'Nothing is overdue or drifted right now. Check All Active Threads or start a new anchored thread.'
                  : 'Create an anchored thread to track your original intention and agent interactions until the end.'
              }
              onCreateNew={() => setNewModalOpen(true)}
            />
          </section>

          <section
            className={`flex-1 min-w-0 h-full overflow-hidden ${
              mobileShowDetail ? 'block' : 'hidden md:block'
            }`}
            aria-label="Thread detail workspace"
          >
            {activeThread ? (
              <ThreadDetailWorkspace
                thread={activeThread}
                todayIso={todayIso}
                onUpdateThread={handleUpdateThread}
                onDeleteThread={handleDeleteThread}
                onBackToList={() => setMobileShowDetail(false)}
              />
            ) : (
              <div className="flex flex-col items-start justify-center h-full p-10 max-w-lg">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  No thread selected
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Select a thread from the list, or anchor a new daily task, idea, multi-month sales outreach, or lifelong goal to keep every agent interaction aligned until implementation.
                </p>
                <button
                  type="button"
                  onClick={() => setNewModalOpen(true)}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Anchor a New Thread</span>
                </button>
              </div>
            )}
          </section>
        </main>
      </div>

      <NewThreadModal
        open={newModalOpen}
        defaultHorizon={defaultNewHorizon}
        onClose={() => setNewModalOpen(false)}
        onCreate={handleCreateThread}
      />
    </div>
  );
}
