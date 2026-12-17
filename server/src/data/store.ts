import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  DataQualityReport,
  InventoryProperty,
  Shortlist,
} from '../../../shared/types/inventory.js';
import { writeProcessedArtifacts } from './pipeline.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
function resolveRootDir(startDir: string): string {
  let curr = startDir;
  for (let i = 0; i < 8; i++) {
    if (fs.existsSync(path.join(curr, 'data', 'original', 'inventory_sample.csv'))) {
      return curr;
    }
    const parent = path.dirname(curr);
    if (parent === curr) break;
    curr = parent;
  }
  return path.resolve(startDir, '..', '..', '..');
}
export const ROOT_DIR = resolveRootDir(__dirname);

/**
 * Repository interface designed for seamless drop-in swap from JSON storage to PostgreSQL.
 */
export interface IInventoryRepository {
  getAllProperties(): InventoryProperty[];
  getPropertyById(id: string): InventoryProperty | undefined;
  getDataQualityReport(): DataQualityReport;
  getShortlists(): Shortlist[];
  saveShortlist(shortlist: Shortlist): Shortlist;
  deleteShortlist(id: string): boolean;
}

class JsonInventoryRepository implements IInventoryRepository {
  private properties: InventoryProperty[] = [];
  private report!: DataQualityReport;
  private shortlistsPath: string;
  private shortlists: Shortlist[] = [];

  constructor(private readonly rootDir: string) {
    this.shortlistsPath = path.join(rootDir, 'data', 'processed', 'shortlists.json');
    this.loadOrBuild();
  }

  private loadOrBuild() {
    const invPath = path.join(this.rootDir, 'data', 'processed', 'inventory.json');
    const repPath = path.join(this.rootDir, 'data', 'processed', 'data_quality_report.json');

    if (!fs.existsSync(invPath) || !fs.existsSync(repPath)) {
      const built = writeProcessedArtifacts(this.rootDir);
      this.properties = built.properties;
      this.report = built.report;
    } else {
      this.properties = JSON.parse(fs.readFileSync(invPath, 'utf-8')) as InventoryProperty[];
      this.report = JSON.parse(fs.readFileSync(repPath, 'utf-8')) as DataQualityReport;
    }

    if (fs.existsSync(this.shortlistsPath)) {
      this.shortlists = JSON.parse(fs.readFileSync(this.shortlistsPath, 'utf-8')) as Shortlist[];
    } else {
      // Seed 1 realistic example shortlist so planners can immediately inspect comparison & export
      const now = new Date().toISOString();
      this.shortlists = [
        {
          id: 'sl-metro-women-video',
          name: 'Q1 Metro Women 25-34 Video Plan',
          description: 'High-reach Hindi & English OTT/CTV video properties under ₹250 CPM',
          createdAt: now,
          updatedAt: now,
          propertyIds: ['jiohotstar-ott', 'zee5-ott', 'jiohotstar-ctv'],
        },
      ];
      this.persistShortlists();
    }
  }

  private persistShortlists() {
    fs.mkdirSync(path.dirname(this.shortlistsPath), { recursive: true });
    fs.writeFileSync(this.shortlistsPath, JSON.stringify(this.shortlists, null, 2), 'utf-8');
  }

  getAllProperties(): InventoryProperty[] {
    return this.properties;
  }

  getPropertyById(id: string): InventoryProperty | undefined {
    return this.properties.find((p) => p.id === id);
  }

  getDataQualityReport(): DataQualityReport {
    return this.report;
  }

  getShortlists(): Shortlist[] {
    return this.shortlists;
  }

  saveShortlist(shortlist: Shortlist): Shortlist {
    const idx = this.shortlists.findIndex((s) => s.id === shortlist.id);
    if (idx >= 0) {
      this.shortlists[idx] = shortlist;
    } else {
      this.shortlists.unshift(shortlist);
    }
    this.persistShortlists();
    return shortlist;
  }

  deleteShortlist(id: string): boolean {
    const before = this.shortlists.length;
    this.shortlists = this.shortlists.filter((s) => s.id !== id);
    if (this.shortlists.length !== before) {
      this.persistShortlists();
      return true;
    }
    return false;
  }
}

export const repository: IInventoryRepository = new JsonInventoryRepository(ROOT_DIR);
