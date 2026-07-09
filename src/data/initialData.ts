/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Company, User, AuditLog, Equipment, WearLimit, Tyre, Mounting, Inspection, Demounting, Repair, ScrapAnalysis, AssetMigrationEvent, Budget, BudgetLog, PriceListItem, ScrapGuide } from '../types';

// Initial Companies - preserved to have only VrindoLink
export const initialCompanies: Company[] = [
  {
    id: 1,
    parent_id: null,
    name: "VrindoLink",
    code: "HO-JKT",
    industry_type: "mining",
    address: "Kantor Pusat / Head Office",
    is_active: true,
    created_at: "2026-01-10T08:00:00Z"
  }
];

// Initial Users - preserved to keep vbsystem management active
export const initialUsers: User[] = [
  {
    id: 6,
    company_id: 1,
    name: "VrindoLink Management System",
    email: "management@vbsystem.net",
    role: "super_admin",
    phone: "+628111222333",
    is_active: true,
    username: "VrindoLink",
    password: "Smkn1Blitar!",
    created_at: "2026-01-10T08:05:00Z",
    last_login_at: "2026-06-07T10:30:00Z",
    password_changed_at: "2026-01-10T08:10:00Z"
  }
];

// Initial Wear Limits (Cleaned/Empitied)
export const initialWearLimits: WearLimit[] = [];

// Initial Equipment (Cleaned/Empitied)
export const initialEquipment: Equipment[] = [];

// Initial Tyres (Cleaned/Empitied)
export const initialTyres: Tyre[] = [];

// Initial Mountings (Cleaned/Empitied)
export const initialMountings: Mounting[] = [];

// Initial Inspections (Cleaned/Empitied)
export const initialInspections: Inspection[] = [];

// Initial Repairs (Cleaned/Empitied)
export const initialRepairs: Repair[] = [];

// Initial Scrap Analyses (Cleaned/Empitied)
export const initialScrapAnalyses: ScrapAnalysis[] = [];

// Initial Scrap Guides (Cleaned/Empitied)
export const initialScrapGuides: ScrapGuide[] = [];

// Initial Audit Logs (Cleaned/Empitied)
export const initialAuditLogs: AuditLog[] = [];

// Price list database (Cleaned/Empitied for fresh pricing setup)
export const initialPriceList: PriceListItem[] = [];

// budgets (Cleaned/Empitied)
export const initialBudgets: Budget[] = [];

// budget logs (Cleaned/Empitied)
export const initialBudgetLogs: BudgetLog[] = [];

export class Database {
  static get<T>(key: string, backup: T): T {
    const data = localStorage.getItem(`tms_db_${key}`);
    if (!data) {
      localStorage.setItem(`tms_db_${key}`, JSON.stringify(backup));
      return backup;
    }
    try {
      return JSON.parse(data) as T;
    } catch {
      return backup;
    }
  }

  static save<T>(key: string, data: T): void {
    try {
      localStorage.setItem(`tms_db_${key}`, JSON.stringify(data));
    } catch (e: any) {
      if (e.name === 'QuotaExceededError' || e.message.includes('quota')) {
        console.warn(`[CACHE LIMIT REACHED] LocalStorage quota exceeded when saving '${key}'. Attempting to prune old logs...`);
        // Prune large log arrays to free up space (keep latest 50%)
        const pruneTargets = ['auditLogs', 'productionLogs', 'tkphLogs', 'budgetLogs'];
        let spaceFreed = false;
        
        for (const target of pruneTargets) {
          try {
            const stored = localStorage.getItem(`tms_db_${target}`);
            if (stored) {
              let parsedLogs = JSON.parse(stored);
              if (Array.isArray(parsedLogs) && parsedLogs.length > 50) {
                // Remove oldest half
                parsedLogs = parsedLogs.slice(Math.floor(parsedLogs.length / 2));
                localStorage.setItem(`tms_db_${target}`, JSON.stringify(parsedLogs));
                spaceFreed = true;
              }
            }
          } catch (pruneErr) {
            console.error(`Error pruning ${target}:`, pruneErr);
          }
        }
        
        // Retry saving after pruning
        if (spaceFreed) {
          try {
            localStorage.setItem(`tms_db_${key}`, JSON.stringify(data));
          } catch (retryErr) {
             console.error(`[CACHE FATAL] Failed to save '${key}' even after pruning. Discarding offline changes.`, retryErr);
          }
        }
      } else {
        console.error("LocalStorage write failed:", e);
      }
    }
  }

  static reset() {
    localStorage.removeItem("tms_db_companies");
    localStorage.removeItem("tms_db_users");
    localStorage.removeItem("tms_db_wearLimits");
    localStorage.removeItem("tms_db_equipment");
    localStorage.removeItem("tms_db_tyres");
    localStorage.removeItem("tms_db_mountings");
    localStorage.removeItem("tms_db_inspections");
    localStorage.removeItem("tms_db_repairs");
    localStorage.removeItem("tms_db_scrapAnalyses");
    localStorage.removeItem("tms_db_auditLogs");
    localStorage.removeItem("tms_db_migrations");
    localStorage.removeItem("tms_db_priceList");
    localStorage.removeItem("tms_db_budgets");
    localStorage.removeItem("tms_db_budgetLogs");
    window.location.reload();
  }
}
