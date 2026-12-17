import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Sparkles } from 'lucide-react';
import type {
  DataQualityReport,
  FilteredInventoryProperty,
  InventoryFilterState,
  InventoryQueryResponse,
  Shortlist,
  SortDirection,
  SortField,
} from './types';
import { api } from './services/api';
import { exportPropertiesToCsv } from './utils/format';
import { Sidebar, type NavSection } from './components/layout/Sidebar';
import { TopNav } from './components/layout/TopNav';
import { KpiCards } from './components/explorer/KpiCards';
import { FilterPanel } from './components/explorer/FilterPanel';
import { MetroOverviewChart } from './components/explorer/MetroOverviewChart';
import { InventoryTable } from './components/explorer/InventoryTable';
import { PropertyDetailDrawer } from './components/drawer/PropertyDetailDrawer';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { AudienceInsightsView } from './components/analytics/AudienceInsightsView';
import { ShortlistsView } from './components/shortlists/ShortlistsView';
import { DataQualityView } from './components/data-quality/DataQualityView';
import { SettingsView } from './components/settings/SettingsView';
import { OptixAiAssistant } from './components/ai/OptixAiAssistant';
import { Button } from './components/ui/primitives';

const INITIAL_FILTERS: InventoryFilterState = {
  search: '',
  platforms: [],
  mediaTypes: [],
  environments: [],
  geographies: [],
  contentCategories: [],
  languages: [],
  floorCpmMin: null,
  floorCpmMax: null,
  affinities: [],
  genders: [],
  ages: [],
  householdIncomes: [],
  includeFlagged: true,
  includeExcluded: false,
};

export function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('explorer');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [optixAiOpen, setOptixAiOpen] = useState(false);
  const [briefComposerTrigger, setBriefComposerTrigger] = useState(0);

  // Staged (draft) vs committed (applied) filter state
  const [draftFilters, setDraftFilters] = useState<InventoryFilterState>(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<InventoryFilterState>(INITIAL_FILTERS);

  // Sorting & pagination
  const [sortBy, setSortBy] = useState<SortField>('filteredReach');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(50);

  // Data state
  const [inventoryRes, setInventoryRes] = useState<InventoryQueryResponse | null>(null);
  const [allLiveProps, setAllLiveProps] = useState<FilteredInventoryProperty[]>([]);
  const [overviewData, setOverviewData] = useState<
    Awaited<ReturnType<typeof api.getAnalyticsOverview>> | undefined
  >(undefined);
  const [metroData, setMetroData] = useState<
    Awaited<ReturnType<typeof api.getAnalyticsMetros>> | null
  >(null);
  const [reachData, setReachData] = useState<
    Awaited<ReturnType<typeof api.getAnalyticsReach>> | null
  >(null);
  const [dqReport, setDqReport] = useState<DataQualityReport | null>(null);
  const [shortlists, setShortlists] = useState<Shortlist[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Selection, Drawer & Budget bridge
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [drawerProperty, setDrawerProperty] = useState<FilteredInventoryProperty | null>(null);
  const [budgetTargetIds, setBudgetTargetIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Load initial reference data
  useEffect(() => {
    void (async () => {
      try {
        const [allInv, dq, sl] = await Promise.all([
          api.getInventory(INITIAL_FILTERS, {
            sortBy: 'totalIndiaReach',
            sortDir: 'desc',
            page: 1,
            limit: 100,
          }),
          api.getDataQuality(),
          api.getShortlists(),
        ]);
        setAllLiveProps(allInv.items);
        setDqReport(dq);
        setShortlists(sl.items);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load initial data');
      }
    })();
  }, []);

  // Fetch filtered inventory, KPIs, Metro & Reach analytics
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);

    void (async () => {
      try {
        const [inv, ov, metros, reach] = await Promise.all([
          api.getInventory(appliedFilters, { sortBy, sortDir, page, limit }),
          api.getAnalyticsOverview(appliedFilters),
          api.getAnalyticsMetros(appliedFilters),
          api.getAnalyticsReach(appliedFilters),
        ]);
        if (cancelled) return;
        setInventoryRes(inv);
        setOverviewData(ov);
        setMetroData(metros);
        setReachData(reach);
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Failed to load inventory');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [appliedFilters, sortBy, sortDir, page, limit]);

  useEffect(() => {
    if (!drawerProperty || !inventoryRes) return;
    const match = inventoryRes.items.find((i) => i.id === drawerProperty.id);
    if (match) setDrawerProperty(match);
  }, [inventoryRes]);

  const handleApplyFilters = () => {
    setPage(1);
    setAppliedFilters(draftFilters);
  };

  const handleApplyImmediate = (next: InventoryFilterState) => {
    setDraftFilters(next);
    setAppliedFilters(next);
    setPage(1);
  };

  const handleClearAll = () => {
    setDraftFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setPage(1);
    setSelectedIds([]);
  };

  const handleSearchChange = (search: string) => {
    const nextDraft = { ...draftFilters, search };
    const nextApplied = { ...appliedFilters, search };
    setDraftFilters(nextDraft);
    setAppliedFilters(nextApplied);
    setPage(1);
  };

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir(
        field === 'name' || field === 'cpmInr' || field === 'floorCpmInr' ? 'asc' : 'desc'
      );
    }
    setPage(1);
  };

  const shortlistedIdsSet = useMemo(() => {
    const set = new Set<string>();
    shortlists.forEach((s) => s.propertyIds.forEach((id) => set.add(id)));
    return set;
  }, [shortlists]);

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    const visible = inventoryRes?.items ?? [];
    const allSelected = visible.length > 0 && visible.every((i) => selectedIds.includes(i.id));
    if (allSelected) {
      const visibleSet = new Set(visible.map((v) => v.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...visible.map((v) => v.id)])]);
    }
  };

  const handleAddToShortlist = async (ids: string[]) => {
    const primary = shortlists[0];
    if (primary) {
      const merged = [...new Set([...primary.propertyIds, ...ids])];
      const updated = await api.saveShortlist({
        id: primary.id,
        name: primary.name,
        description: primary.description,
        propertyIds: merged,
      });
      setShortlists((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      showToast(
        `Saved ${ids.length} propert${ids.length === 1 ? 'y' : 'ies'} to "${updated.name}"`
      );
    } else {
      const created = await api.saveShortlist({
        name: 'My Media Plan Shortlist',
        description: 'Created from Inventory Explorer',
        propertyIds: ids,
      });
      setShortlists([created]);
      showToast(`Created shortlist "${created.name}" with ${ids.length} properties`);
    }
  };

  const handleCreateShortlist = async (
    name: string,
    description: string,
    propertyIds: string[]
  ) => {
    const created = await api.saveShortlist({ name, description, propertyIds });
    setShortlists((prev) => [created, ...prev]);
    showToast(`Created shortlist "${created.name}"`);
  };

  const handleUpdateShortlist = async (sl: Shortlist) => {
    const updated = await api.saveShortlist(sl);
    setShortlists((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleDeleteShortlist = async (id: string) => {
    await api.deleteShortlist(id);
    setShortlists((prev) => prev.filter((s) => s.id !== id));
    showToast('Shortlist deleted');
  };

  const handleExportCsv = async (onlySelected: boolean) => {
    if (onlySelected) {
      const items = (inventoryRes?.items ?? []).filter((i) => selectedIds.includes(i.id));
      exportPropertiesToCsv(items, 'spendoptix-selected-inventory.csv');
      showToast(`Exported ${items.length} selected properties to CSV`);
      return;
    }
    const allMatched = await api.getInventory(appliedFilters, {
      sortBy,
      sortDir,
      page: 1,
      limit: 200,
    });
    exportPropertiesToCsv(allMatched.items, 'spendoptix-filtered-inventory.csv');
    showToast(`Exported ${allMatched.items.length} filtered properties to CSV`);
  };

  const handleSendToBudget = (ids: string[]) => {
    setBudgetTargetIds(ids);
    setActiveSection('analytics');
  };

  const handleOpenPropertyById = async (id: string) => {
    const local =
      inventoryRes?.items.find((i) => i.id === id) ??
      allLiveProps.find((i) => i.id === id);
    if (local) {
      setDrawerProperty(local);
      return;
    }
    const fetched = await api.getInventoryById(id, appliedFilters);
    setDrawerProperty(fetched);
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        onOpenOptixAi={() => setOptixAiOpen(true)}
        optixAiOpen={optixAiOpen}
        shortlistCount={shortlists.length}
        flaggedCount={dqReport?.summary.flaggedLiveRecords ?? 0}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopNav
          activeSection={activeSection}
          searchQuery={draftFilters.search}
          onSearchChange={handleSearchChange}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={setActiveSection}
          dqSummary={dqReport?.summary}
        />

        <main className="flex-1 p-4 lg:p-6 space-y-4 max-w-[1440px] w-full mx-auto">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200">
              {errorMsg}
            </div>
          )}

          {activeSection === 'explorer' && (
            <>
              {/* Explorer Hero Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                    Inventory Explorer
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Discover and plan Indian digital media inventory across OTT, CTV, Mobile Apps &amp; Web.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setBriefComposerTrigger((n) => n + 1)}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    Campaign Brief
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleExportCsv(false)}
                    disabled={(inventoryRes?.totalMatching ?? 0) === 0}
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export
                  </Button>
                </div>
              </div>

              <KpiCards kpis={overviewData?.kpis} loading={loading && !overviewData} />

              <FilterPanel
                draftFilters={draftFilters}
                appliedFilters={appliedFilters}
                onChangeDraft={setDraftFilters}
                onApply={handleApplyFilters}
                onApplyImmediate={handleApplyImmediate}
                onClearAll={handleClearAll}
                briefComposerTrigger={briefComposerTrigger}
              />

              {metroData && metroData.matchingProperties > 0 && (
                <MetroOverviewChart
                  metros={metroData.metros}
                  totalMetroGross={metroData.totalMetroGross}
                  note={metroData.note}
                />
              )}

              <InventoryTable
                items={inventoryRes?.items ?? []}
                totalMatching={inventoryRes?.totalMatching ?? 0}
                page={inventoryRes?.page ?? page}
                limit={inventoryRes?.limit ?? limit}
                totalPages={inventoryRes?.totalPages ?? 1}
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={handleSort}
                onPageChange={setPage}
                onLimitChange={(nextLimit) => {
                  setLimit(nextLimit);
                  setPage(1);
                }}
                selectedIds={selectedIds}
                onToggleSelect={handleToggleSelect}
                onToggleSelectAll={handleToggleSelectAll}
                onOpenProperty={(p) => setDrawerProperty(p)}
                onAddToShortlist={handleAddToShortlist}
                onSendToBudget={handleSendToBudget}
                onExportCsv={handleExportCsv}
                shortlistedIdsSet={shortlistedIdsSet}
                emptyStateSuggestions={inventoryRes?.emptyStateSuggestions ?? []}
                onClearAllFilters={handleClearAll}
                summary={
                  inventoryRes?.summary ?? {
                    avgCpmInr: 0,
                    combinedGrossFilteredReach: 0,
                    overlapWarning: '',
                  }
                }
                loading={loading}
              />
            </>
          )}

          {activeSection === 'shortlists' && (
            <ShortlistsView
              shortlists={shortlists}
              allProperties={allLiveProps}
              onCreateShortlist={handleCreateShortlist}
              onUpdateShortlist={handleUpdateShortlist}
              onDeleteShortlist={handleDeleteShortlist}
              onSendToBudget={handleSendToBudget}
              onOpenProperty={(p) => setDrawerProperty(p)}
            />
          )}

          {activeSection === 'analytics' && (
            <AnalyticsView
              allLiveProperties={allLiveProps}
              initialBudgetPropertyIds={budgetTargetIds}
              overviewData={overviewData}
              metroData={metroData}
            />
          )}

          {activeSection === 'audience-insights' && (
            <AudienceInsightsView
              matchingProperties={inventoryRes?.items ?? []}
              reachSummary={reachData}
              onOpenProperty={(p) => setDrawerProperty(p)}
            />
          )}

          {activeSection === 'data-quality' && <DataQualityView report={dqReport} />}

          {activeSection === 'settings' && (
            <SettingsView
              includeExcluded={appliedFilters.includeExcluded}
              onToggleIncludeExcluded={(next) =>
                handleApplyImmediate({ ...appliedFilters, includeExcluded: next })
              }
            />
          )}
        </main>
      </div>

      <PropertyDetailDrawer
        property={drawerProperty}
        onClose={() => setDrawerProperty(null)}
        onAddToShortlist={(id) => void handleAddToShortlist([id])}
        isShortlisted={drawerProperty ? shortlistedIdsSet.has(drawerProperty.id) : false}
      />

      <OptixAiAssistant
        open={optixAiOpen}
        onOpenChange={setOptixAiOpen}
        appliedFilters={appliedFilters}
        allLiveProperties={allLiveProps}
        currentMatches={inventoryRes?.items ?? []}
        dqReport={dqReport}
        onApplySuggestedFilters={(next) => {
          handleApplyImmediate(next);
          setActiveSection('explorer');
          showToast('Filters applied from Optix AI');
        }}
        onOpenPropertyById={(id) => void handleOpenPropertyById(id)}
      />

      {toast && (
        <div className="fixed bottom-5 left-5 z-50 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg border border-slate-700 dark:border-slate-300">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
