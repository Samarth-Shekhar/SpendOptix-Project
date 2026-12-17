import React from 'react';
import { Database, Layers, Palette, ShieldCheck } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { Badge, Button, Card } from '../ui/primitives';

interface SettingsViewProps {
  includeExcluded: boolean;
  onToggleIncludeExcluded: (next: boolean) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  includeExcluded,
  onToggleIncludeExcluded,
}) => {
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-4 max-w-3xl text-xs">
      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Appearance &amp; Theme
          </h2>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-[#2D3648] bg-slate-50/50 dark:bg-[#1E2430]">
          <div>
            <div className="font-semibold text-slate-800 dark:text-slate-100">
              Color Theme
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Persisted automatically across sessions for charts, tables, drawers &amp; Optix AI.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={theme === 'light' ? 'primary' : 'outline'}
              onClick={() => setTheme('light')}
            >
              Light Mode
            </Button>
            <Button
              type="button"
              size="sm"
              variant={theme === 'dark' ? 'primary' : 'outline'}
              onClick={() => setTheme('dark')}
            >
              Dark Mode
            </Button>
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Inventory Hygiene &amp; Explorer Defaults
          </h2>
        </div>

        <label className="flex items-start justify-between gap-4 p-3 rounded-xl border border-slate-200 dark:border-[#2D3648] bg-slate-50/50 dark:bg-[#1E2430] cursor-pointer">
          <div>
            <div className="font-semibold text-slate-800 dark:text-slate-100">
              Show excluded non-Indian / utility properties in Explorer
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              By default, Plex, BrowseHere, and Coolita Channel are excluded from media planning
              results while remaining visible in the Data Quality audit report.
            </p>
          </div>
          <input
            type="checkbox"
            checked={includeExcluded}
            onChange={(e) => onToggleIncludeExcluded(e.target.checked)}
            className="mt-1 rounded border-slate-300 dark:border-slate-600 text-blue-600"
          />
        </label>
      </Card>

      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Storage &amp; PostgreSQL Readiness
            </h2>
          </div>
          <Badge variant="emerald">JSON Driver Active · PG Ready</Badge>
        </div>
        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
          Derived inventory records, provenance metadata, and saved shortlists are currently
          persisted in{' '}
          <code className="px-1 py-0.5 bg-slate-100 dark:bg-[#1E2430] rounded">
            data/processed/
          </code>{' '}
          via the{' '}
          <code className="px-1 py-0.5 bg-slate-100 dark:bg-[#1E2430] rounded">
            IInventoryRepository
          </code>{' '}
          interface in{' '}
          <code className="px-1 py-0.5 bg-slate-100 dark:bg-[#1E2430] rounded">
            server/src/data/store.ts
          </code>
          . Swapping to PostgreSQL requires implementing the same repository methods against{' '}
          <code className="px-1 py-0.5 bg-slate-100 dark:bg-[#1E2430] rounded">DATABASE_URL</code>.
        </p>
      </Card>

      <Card className="p-5 space-y-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Centralized Estimation Engine
          </h2>
        </div>
        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
          All demographic curves, Top-8 metro shares, floor CPM factors, and language catalogs
          reside in{' '}
          <code className="px-1 py-0.5 bg-slate-100 dark:bg-[#1E2430] rounded">
            server/src/data/estimationEngine.ts
          </code>
          .
        </p>
      </Card>
    </div>
  );
};
