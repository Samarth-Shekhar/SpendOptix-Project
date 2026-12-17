import React, { useEffect, useRef, useState } from 'react';
import { Bell, ChevronRight, Menu, Moon, Search, Sun, User } from 'lucide-react';
import * as Popover from '@radix-ui/react-popover';
import { useTheme } from '../../contexts/ThemeContext';
import type { NavSection } from './Sidebar';

interface TopNavProps {
  activeSection: NavSection;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenMobileMenu: () => void;
  onNavigate: (section: NavSection) => void;
  dqSummary?: {
    mergedDuplicateGroups: number;
    excludedRecords: number;
    cpmOutliersCount: number;
  };
}

const SECTION_META: Record<NavSection, { group: string; title: string }> = {
  explorer: { group: 'Planning', title: 'Inventory Explorer' },
  shortlists: { group: 'Planning', title: 'Saved Shortlists' },
  analytics: { group: 'Planning', title: 'Analytics & Budget' },
  'audience-insights': { group: 'Intelligence', title: 'Audience Insights' },
  'data-quality': { group: 'Intelligence', title: 'Data Quality' },
  settings: { group: 'Workspace', title: 'Settings' },
};

export const TopNav: React.FC<TopNavProps> = ({
  activeSection,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onNavigate,
  dqSummary,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const searchRef = useRef<HTMLInputElement>(null);
  const meta = SECTION_META[activeSection];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <header className="h-14 bg-white/95 dark:bg-[#131720]/95 backdrop-blur border-b border-slate-200 dark:border-[#262E3D] px-4 lg:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#1E2430]"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Breadcrumb + Page Title */}
        <div className="flex items-center gap-1.5 text-xs min-w-0">
          <span className="hidden sm:inline text-slate-400 dark:text-slate-500 font-medium">
            {meta.group}
          </span>
          <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {meta.title}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Global Search */}
        <div className="relative w-44 sm:w-64 lg:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            ref={searchRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (activeSection !== 'explorer') onNavigate('explorer');
            }}
            placeholder="Search property, language..."
            className="w-full h-8 pl-8 pr-7 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500 dark:bg-[#1E2430] dark:border-[#2D3648] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-[#161B24] transition-colors"
          />
          <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 h-4 text-[10px] font-medium text-slate-400 bg-white dark:bg-[#161B24] border border-slate-200 dark:border-[#2D3648] rounded absolute right-2 top-1/2 -translate-y-1/2">
            /
          </kbd>
        </div>

        {/* Light / Dark Theme Switch */}
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle color theme"
          className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-[#2D3648] dark:text-slate-300 dark:hover:bg-[#1E2430] transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notifications */}
        <Popover.Root open={notifOpen} onOpenChange={setNotifOpen}>
          <Popover.Trigger asChild>
            <button
              type="button"
              className="relative p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-[#2D3648] dark:text-slate-300 dark:hover:bg-[#1E2430] transition-colors"
              aria-label="Data quality notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="end"
              sideOffset={8}
              className="z-50 w-80 bg-white dark:bg-[#161B24] border border-slate-200 dark:border-[#2D3648] rounded-xl shadow-xl p-3.5"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                Dataset Hygiene Alerts
              </div>
              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <div className="p-2 rounded-lg bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60">
                  <strong>{dqSummary?.mergedDuplicateGroups ?? 1} duplicate group merged:</strong>{' '}
                  Aaj Tak Web + Live TV App unified (75M assumed union).
                </div>
                <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900/60">
                  <strong>{dqSummary?.cpmOutliersCount ?? 4} CPM outliers detected:</strong>{' '}
                  Samsung TV Plus (₹330) &amp; sub-scale apps flagged.
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648]">
                  <strong>{dqSummary?.excludedRecords ?? 3} excluded records</strong> (Plex,
                  Coolita, BrowseHere).
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  onNavigate('data-quality');
                }}
                className="mt-3 w-full py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-950/80"
              >
                Open Data Quality Audit →
              </button>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>

        {/* User Profile Menu */}
        <Popover.Root open={profileOpen} onOpenChange={setProfileOpen}>
          <Popover.Trigger asChild>
            <button
              type="button"
              className="hidden md:flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1E2430] transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-semibold">
                <User className="w-3.5 h-3.5" />
              </div>
              <div className="text-left text-xs leading-tight">
                <div className="font-semibold text-slate-800 dark:text-slate-100">Media Planner</div>
                <div className="text-[10px] text-slate-400">SpendOptix IN</div>
              </div>
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="end"
              sideOffset={8}
              className="z-50 w-56 bg-white dark:bg-[#161B24] border border-slate-200 dark:border-[#2D3648] rounded-xl shadow-xl p-2 text-xs"
            >
              <div className="px-2.5 py-2 border-b border-slate-100 dark:border-[#262E3D]">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  India Media Workspace
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  planner@spendoptix.ai
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate('settings');
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E2430] mt-1"
              >
                Workspace Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleTheme();
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E2430]"
              >
                Switch to {theme === 'dark' ? 'Light' : 'Dark'} Theme
              </button>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </header>
  );
};
