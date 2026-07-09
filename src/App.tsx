/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Company, User, Equipment, WearLimit, Tyre, Mounting, Inspection, Demounting, Repair, ScrapAnalysis, AuditLog, ProductionLog, TkphLog, Budget, BudgetLog, PriceListItem, WorkOrder, WorkOrderItem, DualPairIssue, WOAttribute } from './types';
import {
  initialCompanies,
  initialUsers,
  initialWearLimits,
  initialEquipment,
  initialTyres,
  initialMountings,
  initialInspections,
  initialRepairs,
  initialScrapAnalyses,
  initialAuditLogs,
  initialBudgets,
  initialBudgetLogs,
  initialPriceList,
  Database
} from './data/initialData';

// Layout & Modular Tab imports
import Header from './components/Header';
import Sidebar, { TabID } from './components/Sidebar';
import Login from './components/Login';
import SetupPassword from './components/SetupPassword';

// Lazy load feature components
const Dashboard = lazy(() => import('./components/Dashboard'));
const CompanyManagement = lazy(() => import('./components/CompanyManagement'));
const UserManagement = lazy(() => import('./components/UserManagement'));
const EquipmentManagement = lazy(() => import('./components/EquipmentManagement'));
const TyreManagement = lazy(() => import('./components/TyreManagement'));
const TransactionManagement = lazy(() => import('./components/TransactionManagement'));
const AssetMigration = lazy(() => import('./components/AssetMigration'));
const TyreHistory = lazy(() => import('./components/TyreHistory'));
const TyreForecast = lazy(() => import('./components/TyreForecast'));
const CostReport = lazy(() => import('./components/CostReport'));
const TyrePerformance = lazy(() => import('./components/TyrePerformance'));
const ScrapDashboard = lazy(() => import('./components/ScrapDashboard'));
const ProductionTonKm = lazy(() => import('./components/ProductionTonKm'));
const TkphManagement = lazy(() => import('./components/TkphManagement'));
const ProductionDashboard = lazy(() => import('./components/ProductionDashboard'));
const AuditLogAndSecurity = lazy(() => import('./components/AuditLogAndSecurity'));
const UserKpiActivity = lazy(() => import('./components/UserKpiActivity'));
const TrailerSwapManagement = lazy(() => import('./components/TrailerSwapManagement'));
const PRDDocManagement = lazy(() => import('./components/PRDDocManagement'));
const InspectionMonitoring = lazy(() => import('./components/InspectionMonitoring'));
const BudgetMonitoring = lazy(() => import('./components/BudgetMonitoring'));
const ERDViewer = lazy(() => import('./components/ERDViewer'));
const NotesDocumentation = lazy(() => import('./components/NotesDocumentation'));
const ArchiveManagement = lazy(() => import('./components/ArchiveManagement'));
const ScrapGuideManagement = lazy(() => import('./components/ScrapGuideManagement'));
import { ScrapGuide } from './types';
import { initialScrapGuides } from './data/initialData';

import { ShieldCheck, ShieldAlert, KeyRound, AlertTriangle } from 'lucide-react';

export default function App() {
  // Check Setup Password invitation token from URL on load
  const [setupToken, setSetupToken] = useState<string | null>(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      return p.get('token');
    } catch {
      return null;
    }
  });

  // Authentication & Login Simulation (Phase 1, Section 5.1 & USR-008)
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tms_is_logged_in') === 'true';
    } catch {
      return false;
    }
  });
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('tms_current_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Database States loaded from local storage persistence
  const [companies, setCompanies] = useState<Company[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [wearLimits, setWearLimits] = useState<WearLimit[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [tyres, setTyres] = useState<Tyre[]>([]);
  const [mountings, setMountings] = useState<Mounting[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [repairs, setRepairs] = useState<Repair[]>([]);
  const [scrapAnalyses, setScrapAnalyses] = useState<ScrapAnalysis[]>([]);
  const [scrapGuides, setScrapGuides] = useState<ScrapGuide[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [productionLogs, setProductionLogs] = useState<ProductionLog[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [budgetLogs, setBudgetLogs] = useState<BudgetLog[]>([]);
  const [priceList, setPriceList] = useState<PriceListItem[]>([]);
  const [sizes, setSizes] = useState<string[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [patterns, setPatterns] = useState<string[]>([]);
  const [tkphLogs, setTkphLogs] = useState<TkphLog[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [dualPairHistory, setDualPairHistory] = useState<DualPairIssue[]>([]);
  const [woAttributes, setWoAttributes] = useState<WOAttribute[]>([]);

  // Selected Scope site filter (Multi-company Isolation Section 3.4 & COMP-006)
  const [selectedSiteId, setSelectedSiteId] = useState<number | 'all'>('all');

  // Sidebar navigation tab selector
  const [activeTab, setActiveTab] = useState<TabID>('dashboard');

  // Global Unified Search synchronization states
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [lastSelectedSearchTab, setLastSelectedSearchTab] = useState<string | null>(null);

  // Auto clean search query when changing tabs manually
  useEffect(() => {
    if (lastSelectedSearchTab !== null && activeTab !== lastSelectedSearchTab) {
      setGlobalSearchQuery('');
      setLastSelectedSearchTab(null);
    }
  }, [activeTab, lastSelectedSearchTab]);

  const handleGlobalSearchSelect = (tab: 'tyres' | 'equipment' | 'transactions', query: string) => {
    setLastSelectedSearchTab(tab);
    setActiveTab(tab);
    setGlobalSearchQuery(query);
  };

  // Operational helpers filtering out archived/soft-deleted items
  const visibleMountings = mountings.filter(m => !m.is_archived);
  const visibleInspections = inspections.filter(i => !i.is_archived);
  const visibleRepairs = repairs.filter(r => !r.is_archived);
  const visibleScrapAnalyses = scrapAnalyses.filter(s => !s.is_archived);
  const visibleEquipment = equipment.filter(e => !e.is_archived);
  const visibleTyres = tyres.filter(t => !t.is_archived);
  const visibleTkphLogs = tkphLogs.filter(tk => !tk.is_archived);
  const visibleProductionLogs = productionLogs.filter(p => !p.is_archived);

  // Soft-Delete / Archive Handlers
  const handleArchiveRecord = (
    type: 'inspections' | 'mountings' | 'repairs' | 'scrapAnalyses' | 'equipment' | 'tyres' | 'workOrders' | 'tkphLogs' | 'productionLogs',
    id: number | string
  ) => {
    let itemDetails: any = null;
    if (type === 'inspections') {
      const next = inspections.map(i => {
        if (i.id === Number(id)) {
          itemDetails = i;
          return { ...i, is_archived: true };
        }
        return i;
      });
      setInspections(next);
      saveAllToDB('inspections', next);
    } else if (type === 'mountings') {
      const next = mountings.map(m => {
        if (m.id === Number(id)) {
          itemDetails = m;
          return { ...m, is_archived: true };
        }
        return m;
      });
      setMountings(next);
      saveAllToDB('mountings', next);
    } else if (type === 'repairs') {
      const next = repairs.map(r => {
        if (r.id === Number(id)) {
          itemDetails = r;
          return { ...r, is_archived: true };
        }
        return r;
      });
      setRepairs(next);
      saveAllToDB('repairs', next);
    } else if (type === 'scrapAnalyses') {
      const next = scrapAnalyses.map(s => {
        if (s.id === Number(id)) {
          itemDetails = s;
          return { ...s, is_archived: true };
        }
        return s;
      });
      setScrapAnalyses(next);
      saveAllToDB('scrapAnalyses', next);
    } else if (type === 'equipment') {
      const next = equipment.map(e => {
        if (e.id === Number(id)) {
          itemDetails = e;
          return { ...e, is_archived: true };
        }
        return e;
      });
      setEquipment(next);
      saveAllToDB('equipment', next);
    } else if (type === 'tyres') {
      const next = tyres.map(t => {
        if (t.serial_number === String(id)) {
          itemDetails = t;
          return { ...t, is_archived: true };
        }
        return t;
      });
      setTyres(next);
      saveAllToDB('tyres', next);
    } else if (type === 'workOrders') {
      const next = workOrders.map(wo => {
        if (wo.id === String(id)) {
          itemDetails = wo;
          return { ...wo, is_archived: true };
        }
        return wo;
      });
      setWorkOrders(next);
      saveAllToDB('workOrders', next);
    } else if (type === 'tkphLogs') {
      const next = tkphLogs.map(tk => {
        if (tk.id === Number(id)) {
          itemDetails = tk;
          return { ...tk, is_archived: true };
        }
        return tk;
      });
      setTkphLogs(next);
      saveAllToDB('tkphLogs', next);
    } else if (type === 'productionLogs') {
      const next = productionLogs.map(p => {
        if (p.id === Number(id)) {
          itemDetails = p;
          return { ...p, is_archived: true };
        }
        return p;
      });
      setProductionLogs(next);
      saveAllToDB('productionLogs', next);
    }

    if (itemDetails) {
      commitAuditTrail('ARCHIVED_RECORD', type, id, { old: itemDetails, next: { ...itemDetails, is_archived: true } });
    }
  };

  const handleRestoreRecord = (
    type: 'inspections' | 'mountings' | 'repairs' | 'scrapAnalyses' | 'equipment' | 'tyres' | 'workOrders' | 'tkphLogs' | 'productionLogs',
    id: number | string
  ) => {
    let itemDetails: any = null;
    if (type === 'inspections') {
      const next = inspections.map(i => {
        if (i.id === Number(id)) {
          itemDetails = i;
          const copy = { ...i };
          delete copy.is_archived;
          return copy;
        }
        return i;
      });
      setInspections(next);
      saveAllToDB('inspections', next);
    } else if (type === 'mountings') {
      const next = mountings.map(m => {
        if (m.id === Number(id)) {
          itemDetails = m;
          const copy = { ...m };
          delete copy.is_archived;
          return copy;
        }
        return m;
      });
      setMountings(next);
      saveAllToDB('mountings', next);
    } else if (type === 'repairs') {
      const next = repairs.map(r => {
        if (r.id === Number(id)) {
          itemDetails = r;
          const copy = { ...r };
          delete copy.is_archived;
          return copy;
        }
        return r;
      });
      setRepairs(next);
      saveAllToDB('repairs', next);
    } else if (type === 'scrapAnalyses') {
      const next = scrapAnalyses.map(s => {
        if (s.id === Number(id)) {
          itemDetails = s;
          const copy = { ...s };
          delete copy.is_archived;
          return copy;
        }
        return s;
      });
      setScrapAnalyses(next);
      saveAllToDB('scrapAnalyses', next);
    } else if (type === 'equipment') {
      const next = equipment.map(e => {
        if (e.id === Number(id)) {
          itemDetails = e;
          const copy = { ...e };
          delete copy.is_archived;
          return copy;
        }
        return e;
      });
      setEquipment(next);
      saveAllToDB('equipment', next);
    } else if (type === 'tyres') {
      const next = tyres.map(t => {
        if (t.serial_number === String(id)) {
          itemDetails = t;
          const copy = { ...t };
          delete copy.is_archived;
          return copy;
        }
        return t;
      });
      setTyres(next);
      saveAllToDB('tyres', next);
    } else if (type === 'workOrders') {
      const next = workOrders.map(wo => {
        if (wo.id === String(id)) {
          itemDetails = wo;
          const copy = { ...wo };
          delete copy.is_archived;
          return copy;
        }
        return wo;
      });
      setWorkOrders(next);
      saveAllToDB('workOrders', next);
    } else if (type === 'tkphLogs') {
      const next = tkphLogs.map(tk => {
        if (tk.id === Number(id)) {
          itemDetails = tk;
          const copy = { ...tk };
          delete copy.is_archived;
          return copy;
        }
        return tk;
      });
      setTkphLogs(next);
      saveAllToDB('tkphLogs', next);
    } else if (type === 'productionLogs') {
      const next = productionLogs.map(p => {
        if (p.id === Number(id)) {
          itemDetails = p;
          const copy = { ...p };
          delete copy.is_archived;
          return copy;
        }
        return p;
      });
      setProductionLogs(next);
      saveAllToDB('productionLogs', next);
    }

    if (itemDetails) {
      commitAuditTrail('RESTORED_RECORD', type, id, { old: itemDetails, next: { ...itemDetails, is_archived: false } });
    }
  };

  // MySQL Database Sync Telemetry State
  const [dbStatus, setDbStatus] = useState<any>(null);
  const [isDbLoading, setIsDbLoading] = useState<boolean>(true);

  // OFFLINE SYNC STATES (PWA Capabilities)
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [unsyncedKeys, setUnsyncedKeys] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('tms_unsynced_keys');
      return stored ? JSON.parse(stored) : [];
    } catch { return []; }
  });
  const [syncLogs, setSyncLogs] = useState<Array<{key: string; status: 'success' | 'failed'; timestamp: string; details: string}>>(() => {
    try {
      const stored = localStorage.getItem('tms_sync_logs');
      return stored ? JSON.parse(stored) : [];
    } catch { return []; }
  });
  const [isSyncingAll, setIsSyncingAll] = useState<boolean>(false);

  // Helper function to check MySQL connectivity status
  const fetchDbStatus = async () => {
    try {
      const res = await fetch('/api/db-status');
      const data = await res.json();
      setDbStatus(data);
      return data;
    } catch (e) {
      console.error("Error fetching db-status:", e);
      const fallbackStatus = { 
        status: 'error', 
        error: "Server connection failed. Under LocalStorage sandbox." 
      };
      setDbStatus(fallbackStatus);
      return fallbackStatus;
    }
  };

  // 1. Full-Stack Remote Database or LocalStorage Loading
  useEffect(() => {
    const loadAllDatabaseSync = async () => {
      setIsDbLoading(true);

      // Programmatic data sweep/wipe except for vrindolink to allow user a clean test dataset
      const dataCleanedFlag = 'tms_vrindolink_sweep_v2';
      if (!localStorage.getItem(dataCleanedFlag)) {
        localStorage.setItem('tms_db_companies', JSON.stringify(initialCompanies));
        localStorage.setItem('tms_db_users', JSON.stringify(initialUsers));
        localStorage.setItem('tms_db_wearLimits', JSON.stringify([]));
        localStorage.setItem('tms_db_equipment', JSON.stringify([]));
        localStorage.setItem('tms_db_tyres', JSON.stringify([]));
        localStorage.setItem('tms_db_mountings', JSON.stringify([]));
        localStorage.setItem('tms_db_inspections', JSON.stringify([]));
        localStorage.setItem('tms_db_repairs', JSON.stringify([]));
        localStorage.setItem('tms_db_scrapAnalyses', JSON.stringify([]));
        localStorage.setItem('tms_db_scrapGuides', JSON.stringify([]));
        localStorage.setItem('tms_db_auditLogs', JSON.stringify([]));
        localStorage.setItem('tms_db_priceList', JSON.stringify([]));
        localStorage.setItem('tms_db_budgets', JSON.stringify([]));
        localStorage.setItem('tms_db_budgetLogs', JSON.stringify([]));
        localStorage.setItem('tms_db_workOrders', JSON.stringify([]));
        
        // Match user login session in local storage with super admin
        localStorage.setItem('tms_current_user', JSON.stringify(initialUsers[0]));
        localStorage.setItem('tms_is_logged_in', 'true');
        
        localStorage.setItem(dataCleanedFlag, 'true');
        window.location.reload();
        return;
      }

      // Fetch status first
      const status = await fetchDbStatus();
      const isConnected = status && status.status === 'connected';

      const syncKeys = [
        { key: 'companies', fallback: initialCompanies, setter: setCompanies },
        { key: 'users', fallback: initialUsers, setter: setUsers },
        { key: 'wearLimits', fallback: initialWearLimits, setter: setWearLimits },
        { key: 'equipment', fallback: initialEquipment, setter: setEquipment },
        { key: 'tyres', fallback: initialTyres, setter: setTyres },
        { key: 'mountings', fallback: initialMountings, setter: setMountings },
        { key: 'inspections', fallback: initialInspections, setter: setInspections },
        { key: 'repairs', fallback: initialRepairs, setter: setRepairs },
        { key: 'scrapAnalyses', fallback: initialScrapAnalyses, setter: setScrapAnalyses },
        { key: 'scrapGuides', fallback: initialScrapGuides, setter: setScrapGuides },
        { key: 'auditLogs', fallback: initialAuditLogs, setter: setAuditLogs },
        { key: 'productionLogs', fallback: [], setter: setProductionLogs },
        { key: 'sizes', fallback: ['27.00R49', '18.00R33', '14.00R24'], setter: setSizes },
        { key: 'brands', fallback: ['Bridgestone', 'Michelin', 'Goodyear', 'Yokohama'], setter: setBrands },
        { key: 'patterns', fallback: ['VLTS', 'X-TRAUD', 'ROCK-G5', 'L5S', 'XRSD'], setter: setPatterns },
        { key: 'tkphLogs', fallback: [], setter: setTkphLogs },
        { key: 'budgets', fallback: initialBudgets, setter: setBudgets },
        { key: 'budgetLogs', fallback: initialBudgetLogs, setter: setBudgetLogs },
        { key: 'priceList', fallback: initialPriceList, setter: setPriceList },
        { key: 'workOrders', fallback: [], setter: setWorkOrders },
        { key: 'dualPairHistory', fallback: [], setter: setDualPairHistory },
        { key: 'woAttributes', fallback: [], setter: setWoAttributes },
      ];

      const loadedUsersBuffer: User[] = [];

      for (const item of syncKeys) {
        let loadedData: any = null;

        // Try getting it from remote MySQL first if healthy
        if (isConnected) {
          try {
            const res = await fetch(`/api/data/${item.key}`);
            const resJson = await res.json();
            if (resJson.success && resJson.data) {
              loadedData = resJson.data;
            }
          } catch (e) {
            console.error(`Error syncing ${item.key} from MySQL:`, e);
          }
        }

        // Get from client storage cache if MySQL had no records or failed
        if (!loadedData) {
          loadedData = Database.get(item.key, item.fallback);
          
          // Seed the MySQL database with the loaded cached data so they don't start with empty DB tables!
          if (isConnected && loadedData) {
            try {
              await fetch(`/api/data/${item.key}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(loadedData)
              });
            } catch (e) {
              console.error(`Error auto-seeding ${item.key} to MySQL:`, e);
            }
          }
        }

        // Apply 30-days retention limit to Audit logs
        if (item.key === 'auditLogs' && loadedData && Array.isArray(loadedData)) {
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          loadedData = loadedData.filter((log: any) => new Date(log.created_at) >= thirtyDaysAgo);
          // If we filtered out old ones and are connected to MySQL, we should ideally delete from db
          // but updating state is the primary concern here. Local Database.save is handled by 'setter' below
          Database.save('auditLogs', loadedData);
        }

        if (item.key === 'users' && loadedData && Array.isArray(loadedData)) {
          const hasVbSystem = loadedData.some((u: any) => u.email.toLowerCase() === 'management@vbsystem.net');
          if (!hasVbSystem) {
            const vbUser = initialUsers.find(u => u.email === 'management@vbsystem.net');
            if (vbUser) {
              loadedData = [...loadedData, vbUser];
              if (isConnected) {
                fetch(`/api/data/users`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(loadedData)
                }).catch(e => console.error("Error auto-adding super_admin vbUser:", e));
              }
              Database.save('users', loadedData);
            }
          }
        }

        item.setter(loadedData);
        if (item.key === 'users') {
          if (Array.isArray(loadedData)) {
            loadedUsersBuffer.push(...loadedData);
          } else {
            console.warn("[SYNC WARNING] Users data is not an array:", loadedData);
          }
        }
      }

      // Default simulation user: User 3 (Samboja Tech Site User) with persistence logic on refresh
      const currentUsers = loadedUsersBuffer.length > 0 ? loadedUsersBuffer : initialUsers;
      
      const savedUserId = (() => {
        try {
          const saved = localStorage.getItem('tms_current_user');
          if (saved) {
            const parsed = JSON.parse(saved);
            return parsed ? parsed.id : null;
          }
        } catch {}
        return null;
      })();

      const savedIsLoggedIn = (() => {
        try {
          return localStorage.getItem('tms_is_logged_in') === 'true';
        } catch {
          return false;
        }
      })();

      let restoredUser = null;
      if (savedUserId) {
        restoredUser = currentUsers.find((u) => u.id === savedUserId);
      }

      if (restoredUser && savedIsLoggedIn) {
        setCurrentUser(restoredUser);
        setSelectedSiteId(restoredUser.company_id);
        setIsLoggedIn(true);
        try {
          localStorage.setItem('tms_current_user', JSON.stringify(restoredUser));
        } catch {}
      } else {
        const defaultUser = currentUsers.find((u) => u.id === 3) || currentUsers[0];
        setCurrentUser(defaultUser);
        setSelectedSiteId(defaultUser.company_id);
        setIsLoggedIn(false);
        try {
          localStorage.removeItem('tms_is_logged_in');
          localStorage.removeItem('tms_current_user');
        } catch {}
      }
      setIsDbLoading(false);
    };

    loadAllDatabaseSync();
  }, []);

  // Helper synchronization queues & logging
  const updateUnsyncedKeys = (key: string, add: boolean) => {
    setUnsyncedKeys(prev => {
      let next;
      if (add) {
        next = prev.includes(key) ? prev : [...prev, key];
      } else {
        next = prev.filter(k => k !== key);
      }
      localStorage.setItem('tms_unsynced_keys', JSON.stringify(next));
      return next;
    });
  };

  const addSyncHistory = (key: string, status: 'success' | 'failed', details: string) => {
    const newLog = {
      key,
      status,
      timestamp: new Date().toLocaleTimeString(),
      details
    };
    setSyncLogs(prev => {
      const next = [newLog, ...prev.slice(0, 24)]; // Keep last 25 entries
      localStorage.setItem('tms_sync_logs', JSON.stringify(next));
      return next;
    });
  };

  const triggerManualSyncAll = async () => {
    // Read current keys to prevent async overlap issues
    let keysToSync: string[] = [];
    try {
      const stored = localStorage.getItem('tms_unsynced_keys');
      keysToSync = stored ? JSON.parse(stored) : [];
    } catch {
      keysToSync = [...unsyncedKeys];
    }

    if (keysToSync.length === 0 || !navigator.onLine) {
      console.log("[SYNC ENGINE] No keys to sync or device is currently offline.");
      return;
    }

    setIsSyncingAll(true);
    console.log("[SYNC ENGINE] Manual bulk sync requested for:", keysToSync);

    for (const key of keysToSync) {
      // Skip syncing 'users' key for users who do not have privilege to write/POST it, to prevent polluting the offline queue with 403 blocks
      if (key === 'users') {
        const canSyncUsers = currentUser && (currentUser.role === 'super_admin' || currentUser.role === 'company_admin');
        if (!canSyncUsers) {
          setUnsyncedKeys(prev => {
            const next = prev.filter(k => k !== key);
            localStorage.setItem('tms_unsynced_keys', JSON.stringify(next));
            return next;
          });
          addSyncHistory(key, 'success', 'Disimpan secara lokal di browser Anda.');
          continue;
        }
      }

      // Find latest state buffer corresponding to table key
      let dataToSync: any = null;
      if (key === 'companies') dataToSync = companies;
      else if (key === 'users') dataToSync = users;
      else if (key === 'wearLimits') dataToSync = wearLimits;
      else if (key === 'equipment') dataToSync = equipment;
      else if (key === 'tyres') dataToSync = tyres;
      else if (key === 'mountings') dataToSync = mountings;
      else if (key === 'inspections') dataToSync = inspections;
      else if (key === 'repairs') dataToSync = repairs;
      else if (key === 'scrapAnalyses') dataToSync = scrapAnalyses;
      else if (key === 'auditLogs') dataToSync = auditLogs;
      else if (key === 'productionLogs') dataToSync = productionLogs;
      else if (key === 'sizes') dataToSync = sizes;
      else if (key === 'brands') dataToSync = brands;
      else if (key === 'patterns') dataToSync = patterns;
      else if (key === 'tkphLogs') dataToSync = tkphLogs;
      else if (key === 'budgets') dataToSync = budgets;
      else if (key === 'budgetLogs') dataToSync = budgetLogs;
      else if (key === 'priceList') dataToSync = priceList;

      // Fallback directly to local storage cache if React state is temporarily uninitialized
      if (!dataToSync || dataToSync.length === 0) {
        dataToSync = Database.get(key, null);
      }

      if (dataToSync && dataToSync.length > 0) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 8000); // 8s safety timeout per table

          const res = await fetch(`/api/data/${key}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dataToSync),
            signal: controller.signal,
          });
          clearTimeout(timeoutId);

          const resJson = await res.json();
          if (resJson.success) {
            setUnsyncedKeys(prev => {
              const next = prev.filter(k => k !== key);
              localStorage.setItem('tms_unsynced_keys', JSON.stringify(next));
              return next;
            });
            addSyncHistory(key, 'success', 'Berhasil sinkronisasi manual ke Hostinger MySQL.');
          } else {
            addSyncHistory(key, 'failed', resJson.message || resJson.error || 'Penyimpanan database ditolak server.');
          }
        } catch (e: any) {
          addSyncHistory(key, 'failed', `Gagal terhubung: ${e.message || 'Timeout Host'}`);
        }
      }
    }

    setIsSyncingAll(false);
    fetchDbStatus();
  };

  // Connection Event Listener
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      console.log("[CONNECTION] Device back online! Starting background auto-sync...");
      // Wrap in timeout so connection stabilizes first
      setTimeout(() => {
        triggerManualSyncAll();
      }, 1500);
    };

    const handleOffline = () => {
      setIsOnline(false);
      console.warn("[CONNECTION] Device went offline. VrindoLink PWA operating in offline mode.");
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [unsyncedKeys, companies, users, wearLimits, equipment, tyres, mountings, inspections, repairs, scrapAnalyses, auditLogs, productionLogs, sizes, brands, patterns, tkphLogs]);

  // Session Enforcer: Validates max-devices allowed
  useEffect(() => {
    if (isDbLoading) return; // Prevent checking with stale or uninitialized database state during refresh loads
    
    if (isLoggedIn && currentUser) {
      const liveUser = users.find(u => u.id === currentUser.id);
      if (liveUser) {
        const currentSessionId = localStorage.getItem('tms_session_id');
        if (currentSessionId && liveUser.active_sessions && Array.isArray(liveUser.active_sessions)) {
          if (!liveUser.active_sessions.includes(currentSessionId)) {
            // Session was kicked out by a third login
            setIsLoggedIn(false);
            setCurrentUser(null);
            localStorage.removeItem('tms_is_logged_in');
            localStorage.removeItem('tms_current_user');
            localStorage.removeItem('tms_session_id');
            alert('Sesi Anda telah berakhir secara otomatis karena batas maksimal (2 perangkat) telah tercapai untuk akun Anda. Anda dikeluarkan oleh perangkat lain.');
          }
        }
      }
    }
  }, [isLoggedIn, currentUser, users, isDbLoading]);

  // 2. MySQL and Local Storage parallel savings (PWA Optimized)
  const saveAllToDB = async (key: string, data: any) => {
    // 1. Keep UI instant and responsive using Local Cache
    Database.save(key, data);

    // If key is 'users' and the current active user does not have admin privileges, prevent remote write (POST/sync)
    // to avoid generating 403 Forbidden responses, and resolve it instantly to local storage.
    if (key === 'users') {
      const canSyncUsers = currentUser && (currentUser.role === 'super_admin' || currentUser.role === 'company_admin');
      if (!canSyncUsers) {
        updateUnsyncedKeys(key, false);
        addSyncHistory(key, 'success', 'Disimpan secara lokal di browser Anda.');
        return;
      }
    }

    // 2. Handle immediate Offline tracking
    if (!navigator.onLine) {
      console.warn(`[OFFLINE MODE] Data key '${key}' cached. Queueing for upload.`);
      updateUnsyncedKeys(key, true);
      addSyncHistory(key, 'failed', 'Disimpan secara lokal (Device offline).');
      return;
    }

    // 3. Fire background sync to Hostinger MySQL
    try {
      const res = await fetch(`/api/data/${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const resJson = await res.json();
      if (resJson.success) {
        updateUnsyncedKeys(key, false);
      } else {
        throw new Error(resJson.message || resJson.error || "MySQL returned success: false");
      }
    } catch (e: any) {
      console.warn(`[SYNC WARNING] Sync failed for '${key}'. Saved locally. Retry queued:`, e);
      updateUnsyncedKeys(key, true);
      addSyncHistory(key, 'failed', `Gagal mengunggah ke Hostinger. Ditambahkan ke antrean.`);
    }
  };

  // Helper log auditor
  const commitAuditTrail = (action: string, targetType: string, targetId: string | number, values?: { old?: any, next?: any }, actorUser?: User) => {
    const activeActor = actorUser || currentUser;
    if (!activeActor) return;
    const newLog: AuditLog = {
      id: Date.now() * 1000 + Math.floor(Math.random() * 1000),
      user_id: activeActor.id,
      user_name: activeActor.name,
      company_id: activeActor.company_id,
      action,
      target_type: targetType,
      target_id: targetId,
      old_value: values?.old ? JSON.stringify(values.old) : undefined,
      new_value: values?.next ? JSON.stringify(values.next) : undefined,
      ip_address: '10.120.14.85', // standard internal site gateway VPN
      created_at: new Date().toISOString()
    };
    
    setAuditLogs(prev => {
      const updated = [newLog, ...prev];
      saveAllToDB('auditLogs', updated);
      return updated;
    });
  };

  // 3. Operational State Mutator API triggers
  const handleUpdateEquipment = (updatedEq: Equipment[]) => {
    setEquipment(updatedEq);
    saveAllToDB('equipment', updatedEq);
  };

  const handleUpdateTyres = (updatedTyres: Tyre[]) => {
    setTyres(updatedTyres);
    saveAllToDB('tyres', updatedTyres);
  };

  const handleUpdateMountings = (updatedMountings: Mounting[]) => {
    setMountings(updatedMountings);
    saveAllToDB('mountings', updatedMountings);
  };

  const handleUpdateProductionLogs = (updatedLogs: ProductionLog[]) => {
    setProductionLogs(updatedLogs);
    saveAllToDB('productionLogs', updatedLogs);
  };

  const handleUpdateSizes = (updatedSizes: string[]) => {
    setSizes(updatedSizes);
    saveAllToDB('sizes', updatedSizes);
  };

  const handleUpdateBrands = (updatedBrands: string[]) => {
    setBrands(updatedBrands);
    saveAllToDB('brands', updatedBrands);
  };

  const handleUpdatePatterns = (updatedPatterns: string[]) => {
    setPatterns(updatedPatterns);
    saveAllToDB('patterns', updatedPatterns);
  };

  const handleUpdateTkphLogs = (updatedTkphLogs: TkphLog[]) => {
    setTkphLogs(updatedTkphLogs);
    saveAllToDB('tkphLogs', updatedTkphLogs);
  };

  const handleUpdateBudgetsAndLogs = (updatedBudgets: Budget[], newLogs: BudgetLog[]) => {
    setBudgets(updatedBudgets);
    saveAllToDB('budgets', updatedBudgets);
    
    if (newLogs.length > 0) {
      const updatedLogs = [...newLogs, ...budgetLogs];
      setBudgetLogs(updatedLogs);
      saveAllToDB('budgetLogs', updatedLogs);
    }
  };

  const handleAddCompany = (newComp: Omit<Company, 'id'> & { id?: number }) => {
    const compId = newComp.id || (Date.now() * 1000 + Math.floor(Math.random() * 1000));
    const comp: Company = {
      ...newComp,
      id: compId
    };
    const updated = [...companies, comp];
    setCompanies(updated);
    saveAllToDB('companies', updated);
    commitAuditTrail('COMPANY_CREATE', 'company', comp.id, { next: comp });
  };

  const handleUpdateCompany = (updatedComp: Company) => {
    updatedComp.updated_at = new Date().toISOString();
    const orig = companies.find(c => c.id === updatedComp.id);
    const updated = companies.map(c => c.id === updatedComp.id ? updatedComp : c);
    setCompanies(updated);
    saveAllToDB('companies', updated);
    commitAuditTrail('COMPANY_UPDATE', 'company', updatedComp.id, { old: orig, next: updatedComp });
  };

  const handleDeleteCompany = (id: number) => {
    const hasUsers = users.some(u => u.company_id === id);
    if (hasUsers) {
      alert('Tidak bisa menghapus Perusahaan/Site karena masih ada pengguna (users) yang terdaftar di dalamnya.');
      return;
    }

    const hasEquipment = equipment.some(eq => eq.site_id === id);
    if (hasEquipment) {
      alert('Tidak bisa menghapus Site karena masih ada peralatan (equipment) yang terdaftar di dalamnya.');
      return;
    }

    const hasChildren = companies.some(c => c.parent_id === id);
    if (hasChildren) {
      alert('Tidak bisa menghapus Holding Induk karena masih memiliki stasiun site di bawahnya.');
      return;
    }

    const orig = companies.find(c => c.id === id);
    if (!orig) return;

    if (confirm(`Apakah Anda yakin ingin menghapus ${orig.name} (${orig.code}) secara permanen? Tindakan ini tidak dapat dibatalkan.`)) {
      const updated = companies.filter(c => c.id !== id);
      setCompanies(updated);
      saveAllToDB('companies', updated);
      commitAuditTrail('COMPANY_DELETE', 'company', id, { old: orig });
      alert('Perusahaan/Site berhasil dihapus.');
    }
  };

  const handleAddUser = (newU: Omit<User, 'id'>) => {
    const isAlreadyFullyFormed = 'id' in newU;
    
    const pUser: User = isAlreadyFullyFormed ? (newU as User) : {
      id: Math.floor(Math.random() * 100000000),
      ...newU,
      is_active: newU.is_active !== false,
      password: (newU as any).password || 'admin123'
    };

    const updated = [...users, pUser];
    setUsers(updated);
    saveAllToDB('users', updated);

    // Only alert for simple, offline user additions without tokens to avoid double dialogues
    if (!pUser.verification_token && !isAlreadyFullyFormed) {
      alert(`Operator '${newU.name}' berhasil didaftarkan secara offline.\nKata sandi default: 'admin123'.`);
    }
    
    commitAuditTrail('USER_CREATE', 'user', pUser.id, { next: pUser });
  };

  const handleUpdateUser = (updatedU: User) => {
    updatedU.updated_at = new Date().toISOString();
    const orig = users.find(u => u.id === updatedU.id);
    const updated = users.map(u => u.id === updatedU.id ? updatedU : u);
    setUsers(updated);
    saveAllToDB('users', updated);
    commitAuditTrail('USER_UPDATE', 'user', updatedU.id, { old: orig, next: updatedU });
  };

  const handleDeleteUser = (userId: number) => {
    const orig = users.find(u => u.id === userId);
    if (!orig) return;
    const updated = users.filter(u => u.id !== userId);
    setUsers(updated);
    saveAllToDB('users', updated);
    commitAuditTrail('USER_DELETE', 'user', userId, { old: orig });
  };

  const handleAddEquipment = (newEq: Omit<Equipment, 'id'>) => {
    const eq: Equipment = {
      id: Date.now() * 1000 + Math.floor(Math.random() * 1000),
      ...newEq
    };
    const updated = [...equipment, eq];
    setEquipment(updated);
    saveAllToDB('equipment', updated);
    commitAuditTrail('EQUIPMENT_CREATE', 'equipment', eq.id, { next: eq });
  };

  const handleAddTyre = (newTyre: Tyre) => {
    const updated = [...tyres, newTyre];
    setTyres(updated);
    saveAllToDB('tyres', updated);
    commitAuditTrail('TYRE_REGISTRATION', 'tyre', newTyre.serial_number, { next: newTyre });
  };

  const handleAddWearLimit = (newLimit: Omit<WearLimit, 'id'>) => {
    const limit: WearLimit = {
      id: Date.now() * 1000 + Math.floor(Math.random() * 1000),
      ...newLimit
    };
    const updated = [...wearLimits, limit];
    setWearLimits(updated);
    saveAllToDB('wearLimits', updated);
    commitAuditTrail('WEAR_LIMIT_SET', 'wear_limit', limit.id, { next: limit });
  };

  const handleUpdateWearLimits = (updatedLimits: WearLimit[]) => {
    setWearLimits(updatedLimits);
    saveAllToDB('wearLimits', updatedLimits);
  };

  const handleAddMounting = (newM: Omit<Mounting, 'id'> & { rtd_1?: number; rtd_2?: number; rtd_3?: number }) => {
    const { rtd_1, rtd_2, rtd_3, ...mountingData } = newM;
    
    setMountings(prev => {
      const nextId = Date.now() * 1000 + Math.floor(Math.random() * 1000);
      const mount: Mounting = {
        id: nextId,
        ...mountingData
      };
      const updatedMountings = [...prev, mount];
      saveAllToDB('mountings', updatedMountings);
      return updatedMountings;
    });

    // Update tyre status to MOUNTED and updated RTDs if provided
    setTyres(prev => {
      const updatedTyres = prev.map((t) => {
        if (t.serial_number === newM.tyre_id) {
          return {
            ...t,
            status: 'MOUNTED' as const,
            ...(typeof rtd_1 === 'number' ? { rtd_1 } : {}),
            ...(typeof rtd_2 === 'number' ? { rtd_2 } : {}),
            ...(typeof rtd_3 === 'number' ? { rtd_3 } : {})
          };
        }
        return t;
      });
      saveAllToDB('tyres', updatedTyres);
      return updatedTyres;
    });

    commitAuditTrail('TYRE_MOUNTING_CREATE', 'tyre', newM.tyre_id, { next: newM });
  };

  const handleAddInspection = (newI: Omit<Inspection, 'id'>) => {
    const inspect: Inspection = {
      id: Date.now() * 1000 + Math.floor(Math.random() * 1000),
      ...newI
    };
    const updatedInspections = [inspect, ...inspections];
    setInspections(updatedInspections);
    saveAllToDB('inspections', updatedInspections);

    // Update current RTD indices on tyre master
    const updatedTyres = tyres.map((t) =>
      t.serial_number === newI.tyre_id ? { ...t, rtd_1: newI.rtd_1, rtd_2: newI.rtd_2, rtd_3: newI.rtd_3 } : t
    );
    setTyres(updatedTyres);
    saveAllToDB('tyres', updatedTyres);

    commitAuditTrail('TYRE_INSPECTION_CREATE', 'tyre', newI.tyre_id, { next: inspect });
  };

  const handleAddDemounting = (newD: Omit<Demounting, 'id'>) => {
    // We need to find the mounting record we are about to remove to calculate delta
    const currentMount = mountings.find((m) => m.tyre_id === newD.tyre_id);
    const addedKm = currentMount && newD.km_at_demounting ? Math.max(0, newD.km_at_demounting - (currentMount.km_at_mounting || 0)) : 0;
    const addedHm = currentMount && newD.hm_at_demounting ? Math.max(0, newD.hm_at_demounting - (currentMount.hm_at_mounting || 0)) : 0;

    // Resolve equipment and find active site_id to move tire to upon demounting
    const equipmentObj = currentMount ? equipment.find((eq) => eq.id === currentMount.equipment_id) : null;
    const targetSiteId = equipmentObj ? equipmentObj.site_id : null;

    setMountings(prev => {
      const updatedMountings = prev.filter((m) => m.tyre_id !== newD.tyre_id);
      saveAllToDB('mountings', updatedMountings);
      return updatedMountings;
    });

    // Update target tire condition, final RTDs, and accumulate lifetime
    setTyres(prev => {
      const updatedTyres = prev.map((t) =>
        t.serial_number === newD.tyre_id
          ? { 
              ...t, 
              status: newD.next_status, 
              rtd_1: newD.rtd_1_final, 
              rtd_2: newD.rtd_2_final, 
              rtd_3: newD.rtd_3_final,
              accumulated_km_prior: (t.accumulated_km_prior || 0) + addedKm,
              accumulated_hm_prior: (t.accumulated_hm_prior || 0) + addedHm,
              site_id: targetSiteId || t.site_id
            }
          : t
      );
      saveAllToDB('tyres', updatedTyres);
      return updatedTyres;
    });

    const demount: Demounting = {
      id: Date.now() * 1000 + Math.floor(Math.random() * 1000),
      ...newD
    };
    commitAuditTrail('TYRE_DEMOUNTING', 'tyre', newD.tyre_id, { next: demount });
  };

  const handleAddRepair = (newRep: Omit<Repair, 'id'>) => {
    const rep: Repair = {
      id: Date.now() * 1000 + Math.floor(Math.random() * 1000),
      ...newRep
    };
    const updatedRepairs = [...repairs, rep];
    setRepairs(updatedRepairs);
    saveAllToDB('repairs', updatedRepairs);

    // Set Tyre status to REPAIR
    const updatedTyres = tyres.map((t) =>
      t.serial_number === newRep.tyre_id ? { ...t, status: 'REPAIR' as const } : t
    );
    setTyres(updatedTyres);
    saveAllToDB('tyres', updatedTyres);

    commitAuditTrail('TYRE_REPAIR_ASSIGN', 'tyre', newRep.tyre_id, { next: rep });
  };

  const handleUpdateRepair = (updatedRep: Repair) => {
    const updatedRepairs = repairs.map((r) => r.id === updatedRep.id ? updatedRep : r);
    setRepairs(updatedRepairs);
    saveAllToDB('repairs', updatedRepairs);

    // Dynamic tyre updates depending on the status of approval
    const updatedTyres = tyres.map((t) => {
      if (t.serial_number === updatedRep.tyre_id) {
        if (updatedRep.repair_status === 'COMPLETED') {
          if (updatedRep.repair_type === 'RETREAD') {
            return {
              ...t,
              status: 'STOCK' as const,
              condition: 'RETREAD' as const,
              pattern: updatedRep.pattern_retread || t.pattern,
              rtd_1: updatedRep.rtd_after_repair !== undefined ? updatedRep.rtd_after_repair : t.rtd_1,
              rtd_2: updatedRep.rtd_after_repair !== undefined ? updatedRep.rtd_after_repair : t.rtd_2,
              rtd_3: updatedRep.rtd_after_repair !== undefined ? updatedRep.rtd_after_repair : t.rtd_3,
            };
          } else {
            return {
              ...t,
              status: 'STOCK' as const
            };
          }
        } else if (updatedRep.repair_status === 'FAILED') {
          return {
            ...t,
            status: 'STOCK' as const
          };
        } else if (updatedRep.repair_status === 'SCRAPPED') {
          return {
            ...t,
            status: 'SCRAP' as const
          };
        }
      }
      return t;
    });

    setTyres(updatedTyres);
    saveAllToDB('tyres', updatedTyres);

    commitAuditTrail(
      updatedRep.repair_status === 'COMPLETED' ? 'TYRE_REPAIR_APPROVE' : 'TYRE_REPAIR_REJECT',
      'repair',
      updatedRep.id,
      { next: updatedRep }
    );
  };

  const handleAddScrap = (newS: Omit<ScrapAnalysis, 'id'>) => {
    const scrap: ScrapAnalysis = {
      id: Date.now() * 1000 + Math.floor(Math.random() * 1000),
      ...newS
    };
    const updatedScraps = [scrap, ...scrapAnalyses];
    setScrapAnalyses(updatedScraps);
    saveAllToDB('scrapAnalyses', updatedScraps);

    // Terminate stock tyre status to SCRAP
    const updatedTyres = tyres.map((t) =>
      t.serial_number === newS.tyre_id ? { ...t, status: 'SCRAP' as const, rtd_1: newS.rtd_1_final, rtd_2: newS.rtd_2_final, rtd_3: newS.rtd_3_final } : t
    );
    setTyres(updatedTyres);
    saveAllToDB('tyres', updatedTyres);

    commitAuditTrail('TYRE_SCRAP_COMMIT', 'tyre', newS.tyre_id, { next: scrap });
  };

  const handleRevertScrap = (scrapId: number | null, tyreId: string) => {
    let targetScrap = null;
    
    if (scrapId !== null) {
      targetScrap = scrapAnalyses.find(s => s.id === scrapId);
      const updatedScraps = scrapAnalyses.filter(s => s.id !== scrapId);
      setScrapAnalyses(updatedScraps);
      saveAllToDB('scrapAnalyses', updatedScraps);
    }

    // Turn the tyre back to STOCK
    const updatedTyres = tyres.map((t) =>
      t.serial_number === tyreId ? { ...t, status: 'STOCK' as const } : t
    );
    setTyres(updatedTyres);
    saveAllToDB('tyres', updatedTyres);

    commitAuditTrail('TYRE_REVERT_SCRAP', 'tyre', tyreId, { old: targetScrap });
  };

  const handleUpdateScrap = (updatedS: ScrapAnalysis) => {
    const updatedScraps = scrapAnalyses.map(s => s.id === updatedS.id ? updatedS : s);
    setScrapAnalyses(updatedScraps);
    saveAllToDB('scrapAnalyses', updatedScraps);

    const updatedTyres = tyres.map((t) =>
      t.serial_number === updatedS.tyre_id ? { ...t, rtd_1: updatedS.rtd_1_final, rtd_2: updatedS.rtd_2_final, rtd_3: updatedS.rtd_3_final } : t
    );
    setTyres(updatedTyres);
    saveAllToDB('tyres', updatedTyres);

    commitAuditTrail('TYRE_SCRAP_UPDATE', 'tyre', updatedS.tyre_id, { next: updatedS });
  };

  const handleAddWorkOrder = (newWO: Omit<WorkOrder, 'id'>) => {
    const wo: WorkOrder = {
      id: `WO-202606-${String(Math.floor(1000 + Math.random() * 9000))}`,
      ...newWO
    };
    const updated = [wo, ...workOrders];
    setWorkOrders(updated);
    saveAllToDB('workOrders', updated);
    commitAuditTrail('WORK_ORDER_CREATE', 'equipment', newWO.equipment_id, { next: wo });
    return wo;
  };

  const handleUpdateWorkOrder = (updatedWO: WorkOrder) => {
    setWorkOrders(prev => {
      const updated = prev.map(wo => wo.id === updatedWO.id ? updatedWO : wo);
      saveAllToDB('workOrders', updated);
      return updated;
    });
    commitAuditTrail('WORK_ORDER_UPDATE', 'equipment', updatedWO.equipment_id, { next: updatedWO });
  };

  const handleDeleteWorkOrder = (id: string) => {
    setWorkOrders(prev => {
      const updated = prev.filter(wo => wo.id !== id);
      saveAllToDB('workOrders', updated);
      return updated;
    });
    commitAuditTrail('WORK_ORDER_DELETE', 'system', 0, { old: { deletedId: id } });
  };

  const handleUpdatePriceList = (updatedPriceList: PriceListItem[]) => {
    setPriceList(updatedPriceList);
    saveAllToDB('priceList', updatedPriceList);
  };

  // Phase 3 Asset Sister Site Migration (Section 7.3: MIG-003)
  const handleAssetMigration = (equipmentId: number, targetSiteId: number) => {
    const origUnit = equipment.find((eq) => eq.id === equipmentId);
    if (!origUnit) return;

    const oldSiteId = origUnit.site_id;

    // 1. Move Equipment site assignment
    const updatedEq = equipment.map((eq) =>
      eq.id === equipmentId ? { ...eq, site_id: targetSiteId } : eq
    );
    setEquipment(updatedEq);
    saveAllToDB('equipment', updatedEq);

    // 2. Move currently mounted tires and active site associations dynamically
    const activeMounts = mountings.filter((m) => m.equipment_id === equipmentId && !m.is_archived);
    const mountedTyreSNs = tyres
      .filter((t) => t.status === 'MOUNTED' && activeMounts.some((m) => m.tyre_id === t.serial_number))
      .map((t) => t.serial_number);

    const updatedTyres = tyres.map((t) =>
      mountedTyreSNs.includes(t.serial_number) ? { ...t, site_id: targetSiteId } : t
    );
    setTyres(updatedTyres);
    saveAllToDB('tyres', updatedTyres);

    commitAuditTrail('ASSET_MIGRATION', 'equipment', equipmentId, {
      old: { unit: origUnit.unit_number, originSiteId: oldSiteId },
      next: { targetSiteId, tyresMoved: mountedTyreSNs }
    });
  };

  // 4. Reset simulation helper
  const handleResetDatabase = () => {
    Database.reset();
  };

  // Switch demonstration simulation users
  const handleSwitchUser = (userId: number) => {
    const targetU = users.find((u) => u.id === userId);
    if (targetU) {
      setCurrentUser(targetU);
      setSelectedSiteId(targetU.company_id);
      setActiveTab('dashboard');
      try {
        localStorage.setItem('tms_is_logged_in', 'true');
        localStorage.setItem('tms_current_user', JSON.stringify(targetU));
      } catch (e) {
        console.error(e);
      }
      // log login audit activity (SEC-012)
      commitAuditTrail('SIMULATED_USER_SWITCH', 'session', targetU.email);
    }
  };

  if (setupToken) {
    return (
      <SetupPassword
        token={setupToken}
        onSuccess={(updatedUser) => {
          // reload the database user lists
          try {
            fetch('/api/data/users')
              .then(res => res.json())
              .then(resJson => {
                if (resJson.success && Array.isArray(resJson.data)) {
                  setUsers(resJson.data);
                  Database.save('users', resJson.data);
                }
              })
              .catch(e => console.error("Error refreshing users list:", e));
          } catch (err) {
            console.error(err);
          }
          
          // Clear query params from browser address bar
          try {
            const url = new URL(window.location.href);
            url.searchParams.delete('token');
            window.history.replaceState({}, '', url.pathname === '/setup-password' ? '/' : url.pathname);
          } catch (e) {
            console.error(e);
          }
          setSetupToken(null);
        }}
      />
    );
  }

  if (isDbLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center font-sans text-slate-100 px-6">
        <div className="text-center space-y-4">
          <ShieldAlert className="h-10 w-10 text-amber-500 animate-spin mx-auto" />
          <h2 className="text-sm font-semibold tracking-wider font-mono">VRINDOLINK DATABASE CONSTRUCTING...</h2>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <Login
        users={users}
        companies={companies}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          setSelectedSiteId(user.company_id);
          setIsLoggedIn(true);
          try {
            localStorage.setItem('tms_is_logged_in', 'true');
            localStorage.setItem('tms_current_user', JSON.stringify(user));
          } catch (e) {
            console.error(e);
          }
          // log login audit activity (SEC-012)
          setTimeout(() => {
            commitAuditTrail('USER_LOGIN_SUCCESS', 'session', user.email);
          }, 100);
        }}
        onUpdateUserPassword={(userId, newPass) => {
          const updated = users.map(u => u.id === userId ? { ...u, password: newPass, password_changed_at: new Date().toISOString() } : u);
          setUsers(updated);
          saveAllToDB('users', updated);
          // log password change audit activity
          setTimeout(() => {
            commitAuditTrail('PASSWORD_RESET_SELF', 'user', userId);
          }, 100);
        }}
        onUpdateUsersList={(updatedUsersList) => {
          setUsers(updatedUsersList);
          saveAllToDB('users', updatedUsersList);
        }}
        onLogAudit={(action, targetType, targetId, values, actorUser) => {
          commitAuditTrail(action, targetType, targetId, values, actorUser);
        }}
      />
    );
  }

  // Filter work orders based on current user session role and active site context (COMP-006 & Multi-company Isolation & user permission boundaries)
  const visibleWorkOrders = workOrders.filter(wo => {
    if (wo.is_archived) return false;
    if (selectedSiteId === 'all') {
      if (currentUser?.role !== 'super_admin') {
        return wo.site_id === currentUser?.company_id;
      }
      return true;
    }
    return wo.site_id === selectedSiteId;
  });

  return (
    <div className="h-screen bg-slate-50 flex flex-col font-sans max-w-[100vw] overflow-hidden">
      {/* Dynamic Header */}
      <Header
        currentUser={currentUser}
        allUsers={users}
        companies={companies}
        onSwitchUser={handleSwitchUser}
        onLogout={() => {
          if (currentUser) {
            const currentSessionId = localStorage.getItem('tms_session_id');
            const cleanSessions = (currentUser.active_sessions || []).filter(s => s !== currentSessionId);
            const updatedUser = { ...currentUser, active_sessions: cleanSessions };
            const updatedUsersList = users.map(u => u.id === currentUser.id ? updatedUser : u);
            setUsers(updatedUsersList);
            saveAllToDB('users', updatedUsersList);
          }
          setIsLoggedIn(false);
          setCurrentUser(null);
          try {
            localStorage.removeItem('tms_is_logged_in');
            localStorage.removeItem('tms_current_user');
            localStorage.removeItem('tms_session_id');
          } catch (e) {
            console.error(e);
          }
        }}
        selectedSiteId={selectedSiteId}
        onChangeSite={(siteId) => setSelectedSiteId(siteId)}
        onResetDatabase={handleResetDatabase}
        dbStatus={dbStatus}
        onRefreshDbStatus={fetchDbStatus}
        isDbLoading={isDbLoading}
        isOnline={isOnline}
        unsyncedKeys={unsyncedKeys}
        onTriggerManualSyncAll={triggerManualSyncAll}
        syncLogs={syncLogs}
        isSyncingAll={isSyncingAll}
        tyres={visibleTyres}
        equipment={visibleEquipment}
        workOrders={visibleWorkOrders}
        onGlobalSearchSelect={handleGlobalSearchSelect}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Dynamic Sidebar */}
        <Sidebar 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          userRole={currentUser.role} 
          allowedMenus={currentUser.allowed_menus}
        />

        {/* Content body with responsive layout sizes */}
        <main id="tms-content-wrapper" className="flex-1 overflow-y-auto p-4 md:p-8 max-w-full">
          <Suspense fallback={<div className="h-full flex flex-col items-center justify-center space-y-4 text-slate-500"><div className="w-8 h-8 rounded-full border-4 border-slate-300 border-t-amber-500 animate-spin"></div><p className="text-sm font-bold animate-pulse">Memuat modul layar, mohon tunggu...</p></div>}>
          {activeTab === 'dashboard' && (
            <Dashboard
              tyres={visibleTyres}
              equipment={visibleEquipment}
              wearLimits={wearLimits}
              repairs={visibleRepairs}
              scrapAnalyses={visibleScrapAnalyses}
              scrapGuides={scrapGuides}
              onUpdateScrap={handleUpdateScrap}
              inspections={visibleInspections}
              currentSiteId={selectedSiteId}
              mountings={visibleMountings}
              priceList={priceList}
              auditLogs={auditLogs}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'companies' && (
            <CompanyManagement
              companies={companies}
              currentUser={currentUser}
              onAddCompany={handleAddCompany}
              onUpdateCompany={handleUpdateCompany}
              onDeleteCompany={handleDeleteCompany}
            />
          )}

          {activeTab === 'users' && (
            <UserManagement
              users={users}
              companies={companies}
              currentUser={currentUser}
              onAddUser={handleAddUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
              onAddCompany={handleAddCompany}
            />
          )}

          {activeTab === 'equipment' && (
            <EquipmentManagement
              equipment={visibleEquipment}
              companies={companies}
              tyres={visibleTyres}
              mountings={visibleMountings}
              wearLimits={wearLimits}
              onAddEquipment={handleAddEquipment}
              onUpdateEquipment={handleUpdateEquipment}
              currentUser={currentUser}
              currentSiteId={selectedSiteId}
              onAddMounting={handleAddMounting}
              onAddInspection={handleAddInspection}
              onAddDemounting={handleAddDemounting}
              onUpdateTyres={handleUpdateTyres}
              onUpdateMountings={handleUpdateMountings}
              workOrders={visibleWorkOrders}
              onUpdateWorkOrder={handleUpdateWorkOrder}
              initialSearchQuery={globalSearchQuery}
              dualPairHistory={dualPairHistory}
              onUpdateDualPairHistory={(nextHistory: DualPairIssue[]) => {
                setDualPairHistory(nextHistory);
                saveAllToDB('dualPairHistory', nextHistory);
              }}
            />
          )}

          {activeTab === 'tyres' && (
            <TyreManagement
              tyres={visibleTyres}
              companies={companies}
              wearLimits={wearLimits}
              onAddTyre={handleAddTyre}
              onAddWearLimit={handleAddWearLimit}
              onUpdateWearLimits={handleUpdateWearLimits}
              onUpdateTyres={handleUpdateTyres}
              currentUser={currentUser}
              currentSiteId={selectedSiteId}
              sizes={sizes}
              brands={brands}
              patterns={patterns}
              onUpdateSizes={handleUpdateSizes}
              onUpdateBrands={handleUpdateBrands}
              onUpdatePatterns={handleUpdatePatterns}
              repairs={visibleRepairs}
              inspections={visibleInspections}
              scrapAnalyses={visibleScrapAnalyses}
              workOrders={visibleWorkOrders}
              equipment={visibleEquipment}
              mountings={visibleMountings}
              priceList={priceList}
              onUpdatePriceList={handleUpdatePriceList}
              initialSearchQuery={globalSearchQuery}
              onRevertScrap={handleRevertScrap}
            />
          )}

          {activeTab === 'transactions' && (
            <TransactionManagement
              tyres={visibleTyres}
              equipment={visibleEquipment}
              mountings={visibleMountings}
              inspections={visibleInspections}
              repairs={visibleRepairs}
              scrapAnalyses={visibleScrapAnalyses}
              scrapGuides={scrapGuides}
              onAddMounting={handleAddMounting}
              onAddInspection={handleAddInspection}
              onAddDemounting={handleAddDemounting}
              onAddRepair={handleAddRepair}
              onUpdateRepair={handleUpdateRepair}
              onAddScrap={handleAddScrap}
              onUpdateScrap={handleUpdateScrap}
              onRevertScrap={handleRevertScrap}
              currentUser={currentUser}
              currentSiteId={selectedSiteId}
              workOrders={visibleWorkOrders}
              onAddWorkOrder={handleAddWorkOrder}
              onUpdateWorkOrder={handleUpdateWorkOrder}
              onDeleteWorkOrder={handleDeleteWorkOrder}
              companies={companies}
              initialSearchQuery={globalSearchQuery}
              priceList={priceList}
              woAttributes={woAttributes}
              onUpdateWoAttributes={(newAttrs: WOAttribute[]) => {
                setWoAttributes(newAttrs);
                saveAllToDB('woAttributes', newAttrs);
              }}
            />
          )}

          {activeTab === 'trailers' && (
            <TrailerSwapManagement
              equipment={visibleEquipment}
              tyres={visibleTyres}
              mountings={visibleMountings}
              companies={companies}
              currentUser={currentUser!}
              currentSiteId={selectedSiteId}
              onUpdateEquipment={handleUpdateEquipment}
              onUpdateTyres={handleUpdateTyres}
              onCommitAudit={commitAuditTrail}
            />
          )}

          {activeTab === 'migration' && (
            <AssetMigration
              equipment={visibleEquipment}
              companies={companies}
              tyres={visibleTyres}
              mountings={visibleMountings}
              currentUser={currentUser}
              onMigrateAsset={handleAssetMigration}
            />
          )}

          {activeTab === 'history' && (
            <TyreHistory
              tyres={visibleTyres}
              mountings={visibleMountings}
              inspections={visibleInspections}
              repairs={visibleRepairs}
              scrapAnalyses={visibleScrapAnalyses}
              companies={companies}
              equipment={visibleEquipment}
              currentSiteId={selectedSiteId}
              auditLogs={auditLogs}
              priceList={priceList}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'inspection_monitoring' && (
            <InspectionMonitoring
              currentSiteId={selectedSiteId}
              equipment={visibleEquipment}
              tyres={visibleTyres}
              mountings={visibleMountings}
              inspections={visibleInspections}
            />
          )}

          {activeTab === 'budget' && (
            <BudgetMonitoring
              currentSiteId={selectedSiteId}
              equipment={visibleEquipment}
              tyres={visibleTyres}
              mountings={visibleMountings}
              budgets={budgets}
              budgetLogs={budgetLogs}
              onUpdateBudgetsAndLogs={handleUpdateBudgetsAndLogs}
              priceList={priceList}
            />
          )}

          {activeTab === 'forecast' && (
            <TyreForecast
              tyres={visibleTyres}
              equipment={visibleEquipment}
              wearLimits={wearLimits}
              mountings={visibleMountings}
              companies={companies}
              currentSiteId={selectedSiteId}
            />
          )}

          {activeTab === 'costs' && (
            <CostReport
              tyres={visibleTyres}
              repairs={visibleRepairs}
              companies={companies}
              currentUser={currentUser}
              currentSiteId={selectedSiteId}
              mountings={visibleMountings}
            />
          )}

          {activeTab === 'perform' && (
            <TyrePerformance
              tyres={visibleTyres}
              scrapAnalyses={visibleScrapAnalyses}
              companies={companies}
              equipment={visibleEquipment}
              currentUser={currentUser!}
              currentSiteId={selectedSiteId}
              mountings={visibleMountings}
              inspections={visibleInspections}
              repairs={visibleRepairs}
            />
          )}

          {activeTab === 'production' && (
            <ProductionTonKm
              equipment={visibleEquipment}
              tyres={visibleTyres}
              mountings={visibleMountings}
              inspections={visibleInspections}
              companies={companies}
              currentUser={currentUser}
              currentSiteId={selectedSiteId}
              onUpdateEquipment={handleUpdateEquipment}
              onUpdateTyres={handleUpdateTyres}
              onCommitAudit={commitAuditTrail}
              productionLogs={visibleProductionLogs}
              onUpdateProductionLogs={handleUpdateProductionLogs}
            />
          )}

          {activeTab === 'tkph' && (
            <TkphManagement
              equipment={visibleEquipment}
              tyres={visibleTyres}
              mountings={visibleMountings}
              companies={companies}
              currentUser={currentUser}
              currentSiteId={selectedSiteId}
              onCommitAudit={commitAuditTrail}
              tkphLogs={visibleTkphLogs}
              onUpdateTkphLogs={handleUpdateTkphLogs}
            />
          )}

          {activeTab === 'scrap_guide' && (
            <ScrapGuideManagement
              companies={companies}
              currentUser={currentUser!}
              scrapGuides={scrapGuides}
              onUpdateGuides={(guides) => {
                setScrapGuides(guides);
                saveAllToDB('scrapGuides', guides);
                commitAuditTrail('MANAGE_SCRAP_GUIDE', 'scrapGuides', 'System', { next: guides });
              }}
            />
          )}

          {activeTab === 'prod_cost_dashboard' && (
            <ProductionDashboard
              equipment={visibleEquipment}
              tyres={visibleTyres}
              mountings={visibleMountings}
              inspections={visibleInspections}
              companies={companies}
              currentUser={currentUser}
              currentSiteId={selectedSiteId}
              productionLogs={visibleProductionLogs}
            />
          )}

          {activeTab === 'scrap_dashboard' && (
            <ScrapDashboard
              scrapAnalyses={visibleScrapAnalyses}
              tyres={visibleTyres}
              companies={companies}
              currentUser={currentUser}
              currentSiteId={selectedSiteId}
              priceList={priceList}
              repairs={visibleRepairs}
            />
          )}

          {activeTab === 'audit' && (
            <AuditLogAndSecurity
              auditLogs={auditLogs}
              companies={companies}
              currentSiteId={selectedSiteId}
              currentUser={currentUser}
              mountings={mountings}
              inspections={inspections}
              repairs={repairs}
              scrapAnalyses={scrapAnalyses}
              tyres={tyres}
              equipment={equipment}
              workOrders={workOrders}
              tkphLogs={tkphLogs}
              productionLogs={productionLogs}
              onArchive={handleArchiveRecord}
            />
          )}

          {activeTab === 'user_kpi' && (
            <UserKpiActivity
              auditLogs={auditLogs}
              users={users}
              companies={companies}
              currentUser={currentUser}
              currentSiteId={selectedSiteId}
            />
          )}

          {activeTab === 'archive' && (
            <ArchiveManagement
              mountings={mountings}
              inspections={inspections}
              repairs={repairs}
              scrapAnalyses={scrapAnalyses}
              tyres={tyres}
              equipment={equipment}
              companies={companies}
              currentUser={currentUser}
              currentSiteId={selectedSiteId}
              onRestore={handleRestoreRecord}
              workOrders={workOrders}
              tkphLogs={tkphLogs}
              productionLogs={productionLogs}
            />
          )}

          {activeTab === 'prd' && currentUser?.role === 'super_admin' && (
            <PRDDocManagement />
          )}

          {activeTab === 'erd' && currentUser?.role === 'super_admin' && (
            <ERDViewer />
          )}

          {activeTab === 'notes' && currentUser?.role === 'super_admin' && (
            <NotesDocumentation />
          )}
          </Suspense>
        </main>
      </div>
    </div>
  );
}
