import crypto from 'node:crypto';
import type { Shortlist } from '../../../shared/types/inventory.js';
import type { IInventoryRepository } from '../data/store.js';

export function listShortlists(repo: IInventoryRepository): Shortlist[] {
  return repo.getShortlists();
}

export function createOrUpdateShortlist(
  repo: IInventoryRepository,
  payload: {
    id?: string;
    name: string;
    description?: string;
    propertyIds: string[];
  }
): Shortlist {
  const validIds = new Set(repo.getAllProperties().map((p) => p.id));
  const cleanPropertyIds = [...new Set(payload.propertyIds)].filter((id) => validIds.has(id));
  const now = new Date().toISOString();

  if (payload.id) {
    const existing = repo.getShortlists().find((s) => s.id === payload.id);
    if (existing) {
      const updated: Shortlist = {
        ...existing,
        name: payload.name.trim(),
        description: payload.description?.trim(),
        propertyIds: cleanPropertyIds,
        updatedAt: now,
      };
      return repo.saveShortlist(updated);
    }
  }

  const created: Shortlist = {
    id: payload.id ?? `sl-${crypto.randomUUID().slice(0, 8)}`,
    name: payload.name.trim(),
    description: payload.description?.trim(),
    propertyIds: cleanPropertyIds,
    createdAt: now,
    updatedAt: now,
  };

  return repo.saveShortlist(created);
}

export function removeShortlist(repo: IInventoryRepository, id: string): boolean {
  return repo.deleteShortlist(id);
}

