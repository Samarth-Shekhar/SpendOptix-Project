import React from 'react';
import {
  BarChart3,
  Bookmark,
  Compass,
  Database,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { SpendOptixLogo } from '../brand/SpendOptixLogo';
import { cn } from '../ui/primitives';

export type NavSection =
  | 'explorer'
  | 'shortlists'
  | 'analytics'
  | 'audience-insights'
  | 'data-quality'
  | 'settings';

interface SidebarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onOpenOptixAi: () => void;
  optixAiOpen: boolean;
  shortlistCount: number;
  flaggedCount: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: NavSection | 'optix-ai';
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: number;
  badgeTone?: 'slate' | 'amber' | 'blue';
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onNavigate,
  onOpenOptixAi,
  optixAiOpen,
  shortlistCount,
  flaggedCount,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const groups: Array<{ title: string; items: NavItem[] }> = [
    {
      title: 'Planning',
      items: [
        { id: 'explorer', label: 'Inventory Explorer', icon: Compass },
        {
          id: 'shortlists',
          label: 'Saved Shortlists',
          icon: Bookmark,
          badge: shortlistCount > 0 ? shortlistCount : undefined,
          badgeTone: 'slate',
        },
        { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      ],
    },
    {
      title: 'Intelligence',
      items: [
        { id: 'optix-ai', label: 'Optix AI', icon: Sparkles, badgeTone: 'blue' },
        {
          id: 'data-quality',
          label: 'Data Quality',
          icon: Database,
          badge: flaggedCount > 0 ? flaggedCount : undefined,
          badgeTone: 'amber',
        },
        { id: 'audience-insights', label: 'Audience Insights', icon: Users },
      ],
    },
    {
      title: 'Workspace',
      items: [{ id: 'settings', label: 'Settings', icon: Settings }],
    },
  ];

  const handleClick = (id: NavItem['id']) => {
    if (id === 'optix-ai') {
      onOpenOptixAi();
      onCloseMobile();
      return;
    }
    onNavigate(id);
    onCloseMobile();
  };

  const renderSidebarContent = (isCollapsed: boolean) => (
    <div
      className={cn(
        'flex flex-col h-full bg-[#FBFCFD] dark:bg-[#131720] border-r border-slate-200 dark:border-[#262E3D] transition-all duration-150',
        isCollapsed ? 'w-[68px]' : 'w-60'
      )}
    >
      {/* Brand Row */}
      <div
        className={cn(
          'h-14 px-3.5 flex items-center border-b border-slate-200/80 dark:border-[#262E3D]',
          isCollapsed ? 'justify-center' : 'justify-between'
        )}
      >
        <SpendOptixLogo compact={isCollapsed} size="md" />
        {!isCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Collapse sidebar"
            className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-[#1E2430] dark:hover:text-slate-200 transition-colors"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1E2430]"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {isCollapsed && (
        <div className="hidden lg:flex justify-center pt-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Expand sidebar"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-[#1E2430] dark:hover:text-slate-200 transition-colors"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 px-2.5 py-3 space-y-4 overflow-y-auto">
        {groups.map((group) => (
          <div key={group.title} className="space-y-0.5">
            {!isCollapsed && (
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.id === 'optix-ai' ? optixAiOpen : activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleClick(item.id)}
                  title={isCollapsed ? item.label : undefined}
                  className={cn(
                    'group relative w-full flex items-center rounded-lg text-[13px] font-medium transition-all duration-150',
                    isCollapsed ? 'justify-center p-2.5' : 'justify-between px-2.5 py-2',
                    isActive
                      ? 'bg-white text-blue-700 shadow-[0_1px_2px_rgba(15,23,42,0.05)] border border-slate-200/90 dark:bg-[#1E2430] dark:text-blue-400 dark:border-[#2E384B]'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 border border-transparent dark:text-slate-400 dark:hover:bg-[#1A202C] dark:hover:text-slate-100'
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={cn(
                        'w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-105',
                        isActive
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                      )}
                    />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </span>

                  {!isCollapsed && item.badge !== undefined && (
                    <span
                      className={cn(
                        'px-1.5 py-0.5 text-[10px] font-semibold rounded-full',
                        item.badgeTone === 'amber'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-[#262E3D] dark:text-slate-300'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                  {!isCollapsed && item.id === 'optix-ai' && (
                    <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                      Beta
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Governance Card */}
      {!isCollapsed && (
        <div className="p-3 m-2.5 rounded-xl bg-white dark:bg-[#161B24] border border-slate-200/80 dark:border-[#262E3D]">
          <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
            Transparent Estimation
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Every derived audience split, metro share, and floor CPM shows method &amp;
            confidence.
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">
        {renderSidebarContent(collapsed)}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10">{renderSidebarContent(false)}</div>
        </div>
      )}
    </>
  );
};
