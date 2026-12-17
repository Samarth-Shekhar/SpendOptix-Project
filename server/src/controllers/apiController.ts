import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type {
  InventoryFilterState,
  SortDirection,
  SortField,
} from '../../../shared/types/inventory.js';
import { repository } from '../data/store.js';
import {
  DEFAULT_FILTER_STATE,
  evaluatePropertyAgainstFilters,
  queryInventory,
} from '../services/inventoryService.js';
import {
  getFilterMetadata,
  getMetroAnalytics,
  getOverviewAnalytics,
  getReachAnalytics,
} from '../services/analyticsService.js';
import {
  createOrUpdateShortlist,
  listShortlists,
  removeShortlist,
} from '../services/shortlistService.js';
import { calculateBudgetEstimate } from '../services/budgetService.js';

function parseArrayParam(val: unknown): string[] {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val
      .flatMap((v) => String(v).split(','))
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return String(val)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseOptionalNumber(val: unknown): number | null {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

export function parseFiltersFromQuery(query: Request['query']): InventoryFilterState {
  return {
    ...DEFAULT_FILTER_STATE,
    search: typeof query.search === 'string' ? query.search : '',
    platforms: parseArrayParam(query.platforms),
    mediaTypes: parseArrayParam(query.mediaTypes),
    environments: parseArrayParam(query.environments),
    geographies: parseArrayParam(query.geographies),
    contentCategories: parseArrayParam(query.contentCategories),
    languages: parseArrayParam(query.languages),
    floorCpmMin: parseOptionalNumber(query.floorCpmMin),
    floorCpmMax: parseOptionalNumber(query.floorCpmMax),
    affinities: parseArrayParam(query.affinities),
    genders: parseArrayParam(query.genders),
    ages: parseArrayParam(query.ages),
    householdIncomes: parseArrayParam(query.householdIncomes),
    includeFlagged: query.includeFlagged !== 'false',
    includeExcluded: query.includeExcluded === 'true',
  };
}

export function getInventory(req: Request, res: Response) {
  const filters = parseFiltersFromQuery(req.query);
  const sortBy = (typeof req.query.sortBy === 'string'
    ? req.query.sortBy
    : 'filteredReach') as SortField;
  const sortDir = (req.query.sortDir === 'asc' ? 'asc' : 'desc') as SortDirection;
  const page = Math.max(1, Number(req.query.page ?? 1) || 1);
  const limit = Math.max(1, Math.min(200, Number(req.query.limit ?? 50) || 50));

  const result = queryInventory(repository.getAllProperties(), filters, {
    sortBy,
    sortDir,
    page,
    limit,
  });

  res.json(result);
}

export function getInventoryById(req: Request, res: Response) {
  const prop = repository.getPropertyById(String(req.params.id));
  if (!prop) {
    res.status(404).json({ error: 'Inventory property not found' });
    return;
  }
  const filters = parseFiltersFromQuery(req.query);
  // Evaluate reach within current filters (bypass exclusion filter when viewing directly)
  const evaluated =
    evaluatePropertyAgainstFilters(prop, { ...filters, includeExcluded: true, includeFlagged: true }) ??
    null;

  res.json(evaluated ?? prop);
}

export function getFilters(_req: Request, res: Response) {
  res.json(getFilterMetadata(repository.getAllProperties()));
}

export function getAnalyticsOverview(req: Request, res: Response) {
  const filters = parseFiltersFromQuery(req.query);
  res.json(getOverviewAnalytics(repository.getAllProperties(), filters));
}

export function getAnalyticsReach(req: Request, res: Response) {
  const filters = parseFiltersFromQuery(req.query);
  res.json(getReachAnalytics(repository.getAllProperties(), filters));
}

export function getAnalyticsMetros(req: Request, res: Response) {
  const filters = parseFiltersFromQuery(req.query);
  res.json(getMetroAnalytics(repository.getAllProperties(), filters));
}

export function getDataQuality(_req: Request, res: Response) {
  res.json(repository.getDataQualityReport());
}

const ShortlistSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Shortlist name is required').max(100),
  description: z.string().max(300).optional(),
  propertyIds: z.array(z.string()).default([]),
});

export function getShortlists(_req: Request, res: Response) {
  res.json({ items: listShortlists(repository) });
}

export function postShortlist(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = ShortlistSchema.parse(req.body);
    const saved = createOrUpdateShortlist(repository, parsed);
    res.status(201).json(saved);
  } catch (err) {
    next(err);
  }
}

export function deleteShortlist(req: Request, res: Response) {
  const id = String(req.params.id);
  const deleted = removeShortlist(repository, id);
  if (!deleted) {
    res.status(404).json({ error: 'Shortlist not found' });
    return;
  }
  res.json({ deleted: true, id });
}

const BudgetEstimateSchema = z.object({
  budgetInr: z.number().positive('Budget must be greater than 0'),
  propertyIds: z.array(z.string()).default([]),
  customCpmInr: z.number().positive().optional(),
  useFloorCpm: z.boolean().optional(),
});

export function postBudgetEstimate(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = BudgetEstimateSchema.parse(req.body);
    const result = calculateBudgetEstimate(repository.getAllProperties(), parsed);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
