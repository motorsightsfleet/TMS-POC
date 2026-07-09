/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { AuditLog, Company, User, Mounting, Inspection, Repair, ScrapAnalysis, Tyre, Equipment, WorkOrder, ProductionLog, TkphLog } from '../types';
import { 
  ShieldCheck, 
  Database, 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight,
  AlertTriangle,
  Trash2,
  RefreshCw,
  CheckCircle2,
  CheckSquare,
  Square,
  Lock,
  Search,
  DatabaseBackup,
  Inbox
} from 'lucide-react';

interface AuditLogAndSecurityProps {
  auditLogs: AuditLog[];
  companies: Company[];
  currentSiteId: number | 'all';
  currentUser?: User | null;
  mountings: Mounting[];
  inspections: Inspection[];
  repairs: Repair[];
  scrapAnalyses: ScrapAnalysis[];
  tyres: Tyre[];
  equipment: Equipment[];
  workOrders?: WorkOrder[];
  tkphLogs?: TkphLog[];
  productionLogs?: ProductionLog[];
  onArchive: (
    type: 'inspections' | 'mountings' | 'repairs' | 'scrapAnalyses' | 'equipment' | 'tyres' | 'workOrders' | 'tkphLogs' | 'productionLogs',
    id: number | string
  ) => void;
}

interface TableStat {
  key: string;
  table: string;
  label: string;
  category: 'transaction' | 'asset' | 'config' | 'org';
}

const TABLE_METADATA: TableStat[] = [
  { key: 'workOrders', table: 'tms_store', label: 'Surat Perintah Kerja (SPK / Work Orders)', category: 'transaction' },
  { key: 'inspections', table: 'inspections', label: 'Inspeksi Ban (Inspections)', category: 'transaction' },
  { key: 'repairs', table: 'repairs', label: 'Perbaikan Ban (Repairs)', category: 'transaction' },
  { key: 'scrapAnalyses', table: 'scrap_analyses', label: 'Ban Afkir (Scrap Analyses)', category: 'transaction' },
  { key: 'productionLogs', table: 'production_logs', label: 'Log Produksi (Production Logs)', category: 'transaction' },
  { key: 'tkphLogs', table: 'tkph_logs', label: 'Log TKPH (TKPH Logs)', category: 'transaction' },
  { key: 'auditLogs', table: 'audit_logs', label: 'Audit Trail Logs', category: 'transaction' },
  { key: 'equipmentMeterResets', table: 'equipment_meter_resets', label: 'Odometer Resets', category: 'transaction' },

  { key: 'tyres', table: 'tyres', label: 'Data Ban (Tyres Master)', category: 'asset' },
  { key: 'mountings', table: 'mountings', label: 'Riwayat Pemasangan (Mountings)', category: 'asset' },
  { key: 'equipment', table: 'equipment', label: 'Data Alat Berat (Equipment)', category: 'asset' },

  { key: 'wearLimits', table: 'wear_limits', label: 'Batas Keausan (Wear Limits)', category: 'config' },
  { key: 'priceList', table: 'price_list', label: 'Daftar Harga (Price List)', category: 'config' },
  { key: 'sizes', table: 'sizes', label: 'Daftar Ukuran Ban (Sizes Lookup)', category: 'config' },
  { key: 'brands', table: 'brands', label: 'Daftar Merek Ban (Brands Lookup)', category: 'config' },
  { key: 'patterns', table: 'patterns', label: 'Pola Kembangan (Patterns Lookup)', category: 'config' },

  { key: 'users', table: 'users', label: 'Data Pengguna (Users Accounts)', category: 'org' },
  { key: 'companies', table: 'companies', label: 'Perusahaan & Site (Companies)', category: 'org' }
];

export default function AuditLogAndSecurity({
  auditLogs,
  companies,
  currentSiteId,
  currentUser,
  mountings,
  inspections,
  repairs,
  scrapAnalyses,
  tyres,
  equipment,
  workOrders = [],
  tkphLogs = [],
  productionLogs = [],
  onArchive
}: AuditLogAndSecurityProps) {
  // Navigation Tab State
  const [activeSubTab, setActiveSubTab] = useState<'logs' | 'db_mgmt'>('logs');

  // Logs Table Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');

  // Database Stats State
  const [dbStats, setDbStats] = useState<Record<string, number>>({});
  const [tmsBackupCount, setTmsBackupCount] = useState<number>(0);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);

  // Database Cleanup Selections
  const [checkedKeys, setCheckedKeys] = useState<Record<string, boolean>>({});
  const [confirmInput, setConfirmInput] = useState('');
  const [isCleaning, setIsCleaning] = useState(false);
  const [cleanedMessage, setCleanedMessage] = useState<string | null>(null);
  const [cleaningError, setCleaningError] = useState<string | null>(null);

  // Soft-Delete Selections & State
  const [deleteCategory, setDeleteCategory] = useState<
    'inspections' | 'mountings' | 'repairs' | 'scrapAnalyses' | 'equipment' | 'tyres' | 'workOrders' | 'tkphLogs' | 'productionLogs'
  >('inspections');
  const [deleteSearch, setDeleteSearch] = useState('');
  const [selectedRowIds, setSelectedRowIds] = useState<Record<string | number, boolean>>({});
  const [softDeleteStatusMesg, setSoftDeleteStatusMesg] = useState<{ text: string, type: 'success' | 'error' } | null>(null);

  const getTyreSiteId = (serialNumber: string): number | null => {
    const t = tyres.find(ty => ty.serial_number === serialNumber);
    return t ? t.site_id : null;
  };

  const isRowInCurrentSite = (siteId: number | null): boolean => {
    if (currentSiteId === 'all') return true;
    return siteId === currentSiteId;
  };

  const matchingActiveRows = useMemo(() => {
    if (deleteCategory === 'inspections') {
      return inspections
        .filter(i => !i.is_archived)
        .filter(i => isRowInCurrentSite(getTyreSiteId(i.tyre_id)))
        .filter(i => {
          if (!deleteSearch.trim()) return true;
          return i.tyre_id.toLowerCase().includes(deleteSearch.toLowerCase());
        });
    } else if (deleteCategory === 'mountings') {
      return mountings
        .filter(m => !m.is_archived)
        .filter(m => isRowInCurrentSite(getTyreSiteId(m.tyre_id)))
        .filter(m => {
          if (!deleteSearch.trim()) return true;
          return m.tyre_id.toLowerCase().includes(deleteSearch.toLowerCase());
        });
    } else if (deleteCategory === 'repairs') {
      return repairs
        .filter(r => !r.is_archived)
        .filter(r => isRowInCurrentSite(getTyreSiteId(r.tyre_id)))
        .filter(r => {
          if (!deleteSearch.trim()) return true;
          return r.tyre_id.toLowerCase().includes(deleteSearch.toLowerCase());
        });
    } else if (deleteCategory === 'scrapAnalyses') {
      return scrapAnalyses
        .filter(s => !s.is_archived)
        .filter(s => isRowInCurrentSite(getTyreSiteId(s.tyre_id)))
        .filter(s => {
          if (!deleteSearch.trim()) return true;
          return s.tyre_id.toLowerCase().includes(deleteSearch.toLowerCase());
        });
    } else if (deleteCategory === 'equipment') {
      return (equipment || [])
        .filter(e => !e.is_archived)
        .filter(e => isRowInCurrentSite(e.site_id))
        .filter(e => {
          if (!deleteSearch.trim()) return true;
          const s = deleteSearch.toLowerCase();
          return e.unit_number.toLowerCase().includes(s) || e.brand.toLowerCase().includes(s) || (e.model || '').toLowerCase().includes(s);
        });
    } else if (deleteCategory === 'tyres') {
      return (tyres || [])
        .filter(t => !t.is_archived)
        .filter(t => isRowInCurrentSite(t.site_id))
        .filter(t => {
          if (!deleteSearch.trim()) return true;
          const s = deleteSearch.toLowerCase();
          return t.serial_number.toLowerCase().includes(s) || t.manufacture.toLowerCase().includes(s) || t.size.toLowerCase().includes(s);
        });
    } else if (deleteCategory === 'workOrders') {
      return (workOrders || [])
        .filter(wo => !wo.is_archived)
        .filter(wo => isRowInCurrentSite(wo.site_id))
        .filter(wo => {
          if (!deleteSearch.trim()) return true;
          const s = deleteSearch.toLowerCase();
          return (
            wo.id.toLowerCase().includes(s) ||
            wo.planner_name.toLowerCase().includes(s) ||
            (wo.equipment_unit_number || '').toLowerCase().includes(s)
          );
        });
    } else if (deleteCategory === 'tkphLogs') {
      return (tkphLogs || [])
        .filter(tk => !tk.is_archived)
        .filter(tk => isRowInCurrentSite(tk.site_id))
        .filter(tk => {
          if (!deleteSearch.trim()) return true;
          const s = deleteSearch.toLowerCase();
          return tk.unit_number.toLowerCase().includes(s) || tk.status.toLowerCase().includes(s);
        });
    } else if (deleteCategory === 'productionLogs') {
      return (productionLogs || [])
        .filter(p => !p.is_archived)
        .filter(p => isRowInCurrentSite(p.site_id))
        .filter(p => {
          if (!deleteSearch.trim()) return true;
          const s = deleteSearch.toLowerCase();
          return p.unit_number.toLowerCase().includes(s);
        });
    }
    return [];
  }, [deleteCategory, deleteSearch, inspections, mountings, repairs, scrapAnalyses, tyres, equipment, workOrders, tkphLogs, productionLogs, currentSiteId]);

  const executeSoftDeleteSelected = () => {
    const isStringId = deleteCategory === 'tyres' || deleteCategory === 'workOrders';
    const selectedIds = Object.keys(selectedRowIds)
      .filter(key => selectedRowIds[key])
      .map(key => isStringId ? key : Number(key));

    if (selectedIds.length === 0) {
      alert("Silakan centang minimal 1 baris data pada tabel.");
      return;
    }

    if (!window.confirm(`Apakah Anda yakin ingin mengarsipkan (Soft-Delete) ${selectedIds.length} data terpilih?\n\nData tersebut akan dipindahkan ke menu 'Data Arsip (ARCHIVED)' dan dihilangkan dari pengawasan operasional, laporan, dan dashboard.`)) {
      return;
    }

    try {
      selectedIds.forEach(id => {
        onArchive(deleteCategory, id);
      });

      setSoftDeleteStatusMesg({
        text: `Berhasil mengarsipkan ${selectedIds.length} baris data secara aman!`,
        type: 'success'
      });
      setSelectedRowIds({});
      // Small delay to trigger database stat check
      setTimeout(() => {
        setSoftDeleteStatusMesg(null);
        loadDbStats();
      }, 5000);
    } catch (err: any) {
      setSoftDeleteStatusMesg({
        text: `Ditemukan galat saat mengarsipkan data: ${err?.message || 'Unknown error'}`,
        type: 'error'
      });
    }
  };

  // Filter logs based on Site Selection & Search Input
  const finalLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      // 1. Site Filter
      if (log.company_id !== null && currentSiteId !== 'all' && log.company_id !== currentSiteId) {
        return false;
      }
      // 2. Search Filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesAction = log.action.toLowerCase().includes(query);
        const matchesUser = log.user_name.toLowerCase().includes(query);
        const matchesTarget = log.target_type.toLowerCase().includes(query);
        const matchesValue = (log.new_value || '').toLowerCase().includes(query) || (log.old_value || '').toLowerCase().includes(query);
        return matchesAction || matchesUser || matchesTarget || matchesValue;
      }
      return true;
    });
  }, [auditLogs, currentSiteId, searchQuery]);

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [currentSiteId, pageSize, auditLogs.length, searchQuery]);

  const totalPages = Math.ceil(finalLogs.length / pageSize) || 1;
  const paginatedLogs = useMemo(() => {
    const startIdx = (currentPage - 1) * pageSize;
    return finalLogs.slice(startIdx, startIdx + pageSize);
  }, [finalLogs, currentPage, pageSize]);

  const startRecord = finalLogs.length > 0 ? (currentPage - 1) * pageSize + 1 : 0;
  const endRecord = Math.min(currentPage * pageSize, finalLogs.length);

  const getSiteName = (id: number | null) => {
    if (!id) return 'Holding HQ';
    const s = companies.find((c) => c.id === id);
    return s ? `${s.name} (${s.code})` : `Site #${id}`;
  };

  // Generate page range
  const pageNumbers = useMemo(() => {
    const range: number[] = [];
    const maxVisibleOffset = 2;
    let startPage = Math.max(1, currentPage - maxVisibleOffset);
    let endPage = Math.min(totalPages, currentPage + maxVisibleOffset);

    if (currentPage <= maxVisibleOffset) {
      endPage = Math.min(totalPages, 1 + maxVisibleOffset * 2);
    } else if (currentPage + maxVisibleOffset >= totalPages) {
      startPage = Math.max(1, totalPages - maxVisibleOffset * 2);
    }

    for (let i = startPage; i <= endPage; i++) {
      range.push(i);
    }
    return range;
  }, [currentPage, totalPages]);

  // Load Real SQL stats
  const loadDbStats = async () => {
    if (currentUser?.role !== 'super_admin' && currentUser?.role !== 'company_admin') return;
    setIsLoadingStats(true);
    setStatsError(null);
    try {
      const res = await fetch("/api/admin/db-stats");
      const json = await res.json();
      if (json.success) {
        setDbStats(json.stats || {});
        setTmsBackupCount(json.tmsStoreCount || 0);
      } else {
        setStatsError(json.error || "Gagal memproses statistik tabel.");
      }
    } catch (e: any) {
      setStatsError(e?.message || "Koneksi jaringan gagal.");
    } finally {
      setIsLoadingStats(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'db_mgmt') {
      loadDbStats();
    }
  }, [activeSubTab]);

  // Bulk selectors
  const selectAllLogsAndTrans = () => {
    const next: Record<string, boolean> = {};
    TABLE_METADATA.forEach((t) => {
      if (t.category === 'transaction') {
        next[t.key] = true;
      }
    });
    setCheckedKeys(next);
  };

  const selectAllAssetsAndTrans = () => {
    const next: Record<string, boolean> = {};
    TABLE_METADATA.forEach((t) => {
      if (t.category === 'transaction' || t.category === 'asset') {
        next[t.key] = true;
      }
    });
    setCheckedKeys(next);
  };

  const selectEverything = () => {
    const next: Record<string, boolean> = {};
    TABLE_METADATA.forEach((t) => {
      next[t.key] = true;
    });
    setCheckedKeys(next);
  };

  const toggleCheck = (key: string) => {
    setCheckedKeys(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const clearSelection = () => {
    setCheckedKeys({});
    setConfirmInput('');
    setCleanedMessage(null);
    setCleaningError(null);
  };

  const handleDbCleanupSubmit = async () => {
    const activeKeys = Object.keys(checkedKeys).filter(k => checkedKeys[k]);
    if (activeKeys.length === 0) {
      alert("Silakan pilih minimal 1 tabel yang ingin dibersihkan.");
      return;
    }

    if (confirmInput.trim().toUpperCase() !== 'BERSIHKAN') {
      alert("Harap ketik kata 'BERSIHKAN' dengan benar untuk membuka kunci eksekusi.");
      return;
    }

    if (!window.confirm("PERINGATAN KRITIS: Tindakan ini bersifat absolut dan tidak dapat diurungkan!\n\nSemua data yang dipilih akan dihapus secara permanen dari server database SQL dan cadangan backup cloud.\n\nApakah Anda benar-benar yakin?")) {
      return;
    }

    setIsCleaning(true);
    setCleaningError(null);
    setCleanedMessage(null);

    try {
      const response = await fetch("/api/admin/db-cleanup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keys: activeKeys,
          superAdminId: currentUser?.id,
          userName: currentUser?.name
        })
      });
      const data = await response.json();

      if (data.success) {
        setCleanedMessage(data.message);
        setCheckedKeys({});
        setConfirmInput('');
        
        // Refresh stats
        await loadDbStats();

        // Reload page to re-build initial interface safely
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      } else {
        setCleaningError(data.error || "Gagal memproses permintaan pembersihan.");
      }
    } catch (err: any) {
      setCleaningError(err?.message || "Kesalahan koneksi jaringan.");
    } finally {
      setIsCleaning(false);
    }
  };

  return (
    <div id="audit-mgmt" className="space-y-6">
      {/* Header Panel */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-800 flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-amber-500" />
            Keamanan & Pusat Database
          </h1>
          <p className="text-xs text-slate-500 font-medium font-sans mt-0.5">
            Laporan rekaman historis aktivitas personel sistem dan portal administrasi database relasional.
          </p>
        </div>

        {/* Tab Selection */}
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/50">
          <button
            type="button"
            onClick={() => setActiveSubTab('logs')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeSubTab === 'logs'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Calendar className="h-4 w-4" />
            Log Aktivitas
          </button>
          
          {(currentUser?.role === 'super_admin' || currentUser?.role === 'company_admin') && (
            <button
              type="button"
              onClick={() => setActiveSubTab('db_mgmt')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                activeSubTab === 'db_mgmt'
                  ? 'bg-white text-slate-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Database className="h-4 w-4" />
              Pembersihan Database
            </button>
          )}
        </div>
      </div>

      {/* RENDER TAB 1: SECURITY AUDIT LOGS */}
      {activeSubTab === 'logs' && (
        <>
          {/* Top Security Widgets */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 p-4 rounded-xl font-sans shadow-sm">
              <div className="font-semibold text-slate-400 text-[10px] uppercase tracking-wider font-mono">Session Token Guard</div>
              <div className="text-xl font-black text-slate-800 mt-1">HttpOnly / CSRF</div>
              <p className="text-[10px] text-emerald-600 font-semibold font-mono mt-1 flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                SSL Encrypted & Secure Cookie Active
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-4 rounded-xl font-sans shadow-sm">
              <div className="font-semibold text-slate-400 text-[10px] uppercase tracking-wider font-mono">Brute Force Prevention</div>
              <div className="text-xl font-black text-slate-800 mt-1">Lockout @ 5 Fails</div>
              <p className="text-[10px] text-slate-400 mt-1">
                Intrusion Lockout Duration: 15 Mins
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-4 rounded-xl font-sans shadow-sm">
              <div className="font-semibold text-slate-400 text-[10px] uppercase tracking-wider font-mono">Enforcement Level</div>
              <div className="text-xl font-black text-slate-800 mt-1">Multi-Tenant Isolation</div>
              <p className="text-[10px] text-indigo-600 font-semibold font-mono mt-1">
                Strict corporate domain isolation active
              </p>
            </div>
          </div>

          {/* Logs Panel with Search filter */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="font-semibold text-xs text-slate-600 uppercase tracking-widest flex items-center gap-1.5">
                <DatabaseBackup className="h-4 w-4 text-slate-500" />
                <span>Riwayat Tindakan Personel ({finalLogs.length} Log Terfilter)</span>
              </div>

              {/* Real-time search */}
              <div className="relative max-w-sm w-full">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari tindakan, operator, modul..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-4 py-2 w-full bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 placeholder-slate-400 focus:ring-1 focus:ring-amber-500 focus:outline-none transition font-sans"
                />
              </div>
            </div>

            {/* Logs Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                    <th className="py-3 px-4 w-40">Timestamp</th>
                    <th className="py-3 px-4">Operator</th>
                    <th className="py-3 px-4">Tindakan Khusus (Action)</th>
                    <th className="py-3 px-4">Modul Target</th>
                    <th className="py-3 px-4">Scope Site Operasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {paginatedLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-mono text-slate-400 text-[10px] flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {log.created_at ? log.created_at.replace('T', ' ').substring(0, 19) : '-'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-800">{log.user_name}</div>
                        <span className="text-[10px] text-slate-400 font-mono">UID: {log.user_id || 'SYSTEM'}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded ${
                          log.action.includes('LOGIN') ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                          log.action.includes('MIGRATE') ? 'bg-purple-50 text-purple-700 border border-purple-200' :
                          log.action.includes('SCRAP') || log.action.includes('DELETE') || log.action.includes('CLEANUP') ? 'bg-red-50 text-red-700 border border-red-200 animate-pulse' :
                          log.action.includes('UPDATE') || log.action.includes('EDIT') ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                          log.action.includes('CREATE') || log.action.includes('ADD') ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          'bg-slate-50 text-slate-700 border border-slate-200'
                        }`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-medium max-w-[250px]">
                        <div className="flex items-center gap-1.5 break-all">
                          {log.target_type.toUpperCase()} ({log.target_id})
                        </div>
                        {(log.old_value || log.new_value) && (
                          <div className="mt-1 text-[9px] font-mono text-slate-400 bg-slate-50 p-1.5 rounded border border-slate-100 overflow-hidden text-ellipsis whitespace-nowrap" title={`Old: ${log.old_value}\nNew: ${log.new_value}`}>
                            <span className="text-amber-600">Old:</span> {log.old_value ? (log.old_value.length > 50 ? log.old_value.substring(0,50)+'...' : log.old_value) : '-'} <br/>
                            <span className="text-emerald-600">New:</span> {log.new_value ? (log.new_value.length > 50 ? log.new_value.substring(0,50)+'...' : log.new_value) : '-'}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-600">
                        {getSiteName(log.company_id)}
                      </td>
                    </tr>
                  ))}
                  {paginatedLogs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400 font-semibold font-mono">
                        TIDAK ADA DATA SECURITY LOGS DITEMUKAN
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500 font-sans">
              <div className="font-medium text-slate-600">
                Menampilkan <span className="font-bold text-slate-800">{startRecord}</span> – <span className="font-bold text-slate-800">{endRecord}</span> dari <span className="font-bold text-slate-800">{finalLogs.length}</span> log keamanan
              </div>

              {totalPages > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white text-slate-600 transition"
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white text-slate-600 transition"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div className="flex items-center gap-1">
                    {pageNumbers.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setCurrentPage(p)}
                        className={`h-8 w-8 text-xs font-bold rounded-lg transition ${
                          currentPage === p ? 'bg-amber-500 text-slate-900 font-black' : 'hover:bg-slate-200/60 text-slate-600'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white text-slate-600 transition"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white text-slate-600 transition"
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Page size dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">Per halaman:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="bg-white border border-slate-200 text-slate-700 text-xs font-bold font-mono rounded-lg px-2.5 py-1 focus:ring-1 focus:ring-amber-500 focus:outline-none transition cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>
          </div>
        </>
      )}

      {/* RENDER TAB 2: ADMINISTRATIVE DATABASE CLEANUP CENTER */}
      {activeSubTab === 'db_mgmt' && (currentUser?.role === 'super_admin' || currentUser?.role === 'company_admin') && (
        <div className="space-y-6">
          
          {/* PANEL 1: SEARCH & GRANULAR CHECKLIST SOFT-DELETE (Multi-Tenant Secure) */}
          <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-6">
            <div>
              <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-1.5 text-indigo-700">
                <Trash2 className="h-5 w-5 text-indigo-500" />
                Arsip Mandiri &amp; Soft-Delete Granular
              </h2>
              <p className="text-xs text-slate-500 font-sans mt-0.5">
                Pilih jenis transaksi kemudian filter dengan serial number ban. Pilih baris data spesifik yang ingin dihapus sementara (Arsip).
              </p>
            </div>

            {softDeleteStatusMesg && (
              <div className={`p-4 rounded-xl border text-xs font-sans font-medium flex items-center gap-2 ${
                softDeleteStatusMesg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                <span>{softDeleteStatusMesg.text}</span>
              </div>
            )}

            {/* Selection Form Filters Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">Pilih Tipe Transaksi / Aset</label>
                <select
                  value={deleteCategory}
                  onChange={(e) => {
                    setDeleteCategory(e.target.value as any);
                    setDeleteSearch('');
                    setSelectedRowIds({});
                  }}
                  className="bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-lg px-3 py-2 w-full focus:ring-1 focus:ring-indigo-505 focus:outline-none cursor-pointer transition font-sans"
                >
                  <option value="inspections">Inspeksi Ban (Inspections)</option>
                  <option value="mountings">Pemasangan Ban (Mountings)</option>
                  <option value="repairs">Perbaikan Ban (Repairs)</option>
                  <option value="scrapAnalyses">Ban Afkir / Scrap (Scrap Analyses)</option>
                  <option value="equipment">Master Unit / Alat (Equipment)</option>
                  <option value="tyres">Registrasi Ban (Tyres Master)</option>
                  <option value="workOrders">Surat Perintah Kerja (Work Orders / SPK)</option>
                  <option value="tkphLogs">Ledger Analisis TKPH Harian (TKPH Logs)</option>
                  <option value="productionLogs">Pencatatan Produksi Harian (Production Logs)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono font-semibold">
                  {deleteCategory === 'equipment' ? 'Cari Unit Number' :
                   deleteCategory === 'workOrders' ? 'Cari ID / Nomor SPK' :
                   deleteCategory === 'tkphLogs' || deleteCategory === 'productionLogs' ? 'Cari Unit Number' :
                   'Cari Serial Number Ban'}
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder={
                      deleteCategory === 'equipment' ? "Masukkan Nomor Lambung Unit..." :
                      deleteCategory === 'workOrders' ? "Masukkan Nomor SPK (contoh: WO-)..." :
                      deleteCategory === 'tkphLogs' || deleteCategory === 'productionLogs' ? "Masukkan Nomor Unit..." :
                      "Masukkan SN Ban untuk cari (contoh: SN-)..."
                    }
                    value={deleteSearch}
                    onChange={(e) => {
                      setDeleteSearch(e.target.value);
                      setSelectedRowIds({});
                    }}
                    className="pl-9 pr-4 py-2 w-full bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 placeholder-slate-400 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition font-sans"
                  />
                </div>
              </div>
            </div>

            {/* Checklist Search Results Grid */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-3 bg-slate-50 border-b border-slate-200 flex justify-between items-center text-xs font-mono font-bold text-slate-600">
                <span>Hasil Pencarian ({matchingActiveRows.length} baris aktif)</span>
                {matchingActiveRows.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const allChecked = matchingActiveRows.every(r => {
                        const key = deleteCategory === 'tyres' ? (r as Tyre).serial_number : (r as any).id;
                        return selectedRowIds[key];
                      });
                      const next: Record<string | number, boolean> = {};
                      matchingActiveRows.forEach(r => {
                        const key = deleteCategory === 'tyres' ? (r as Tyre).serial_number : (r as any).id;
                        next[key] = !allChecked;
                      });
                      setSelectedRowIds(next as any);
                    }}
                    className="text-[10px] text-indigo-600 hover:underline cursor-pointer"
                  >
                    {matchingActiveRows.every(r => {
                      const key = deleteCategory === 'tyres' ? (r as Tyre).serial_number : (r as any).id;
                      return selectedRowIds[key];
                    }) ? 'Batal Pilih Semua' : 'Pilih Semua'}
                  </button>
                )}
              </div>

              <div className="overflow-x-auto max-h-60 overflow-y-auto">
                {matchingActiveRows.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 text-xs font-sans font-medium flex flex-col items-center justify-center gap-1">
                    <Inbox className="h-6 w-6 text-slate-300 mb-1" />
                    <span>Tidak ada data aktif yang cocok untuk pencarian ini atau site Anda.</span>
                  </div>
                ) : (
                  <table className="w-full text-left text-xs font-sans">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                        <th className="py-2.5 px-3 w-10 text-center">Pilih</th>
                        <th className="py-2.5 px-3">Tanggal / Tanggal Beli</th>
                        <th className="py-2.5 px-3">
                          {deleteCategory === 'equipment' ? 'Nomor Unit / Alat' :
                           deleteCategory === 'workOrders' ? 'ID SPK / Work Order' :
                           deleteCategory === 'tkphLogs' || deleteCategory === 'productionLogs' ? 'Unit Pembawa' :
                           'Serial Number Ban'}
                        </th>
                        <th className="py-2.5 px-2">Detail Parameter & Info Lengkap</th>
                        <th className="py-2.5 px-3 font-mono">Kepemilikan Site</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans text-slate-700">
                      {matchingActiveRows.map(row => {
                        let siteId: number | null = null;
                        let displaySnVal = '';
                        let dateStr = '';
                        let detailStr = '';
                        const rowKey = deleteCategory === 'tyres' ? (row as Tyre).serial_number : (row as any).id;

                        if (deleteCategory === 'inspections') {
                          const i = row as Inspection;
                          siteId = getTyreSiteId(i.tyre_id);
                          displaySnVal = i.tyre_id;
                          dateStr = i.inspection_date.substring(0, 10);
                          detailStr = `RTD: ${i.rtd_1} mm | Kondisi: ${i.visual_condition}`;
                        } else if (deleteCategory === 'mountings') {
                          const m = row as Mounting;
                          siteId = getTyreSiteId(m.tyre_id);
                          displaySnVal = m.tyre_id;
                          dateStr = m.mounting_date.substring(0, 10);
                          detailStr = `Posisi: ${m.axle_position} | Tekanan: ${m.cold_inflation_pressure} PSI`;
                        } else if (deleteCategory === 'repairs') {
                          const r = row as Repair;
                          siteId = getTyreSiteId(r.tyre_id);
                          displaySnVal = r.tyre_id;
                          dateStr = r.repair_date_in.substring(0, 10);
                          detailStr = `Tipe: ${r.repair_type} | Vendor: ${r.repair_vendor || '-'}`;
                        } else if (deleteCategory === 'scrapAnalyses') {
                          const s = row as ScrapAnalysis;
                          siteId = getTyreSiteId(s.tyre_id);
                          displaySnVal = s.tyre_id;
                          dateStr = s.scrap_date.substring(0, 10);
                          detailStr = `Sebab: ${s.scrap_reason} | Kategori: ${s.damage_category}`;
                        } else if (deleteCategory === 'equipment') {
                          const eq = row as Equipment;
                          siteId = eq.site_id;
                          displaySnVal = eq.unit_number;
                          dateStr = eq.created_at ? eq.created_at.substring(0, 10) : '-';
                          detailStr = `Tipe: ${eq.unit_type} | Brand: ${eq.brand} | Model: ${eq.model || '-'} | HM: ${eq.current_hm}`;
                        } else if (deleteCategory === 'tyres') {
                          const t = row as Tyre;
                          siteId = t.site_id;
                          displaySnVal = t.serial_number;
                          dateStr = t.purchase_date ? t.purchase_date.substring(0, 10) : '-';
                          detailStr = `Merek: ${t.manufacture} | Ukuran: ${t.size} | Pattern: ${t.pattern} | Status: ${t.status}`;
                        } else if (deleteCategory === 'workOrders') {
                          const wo = row as WorkOrder;
                          siteId = wo.site_id;
                          displaySnVal = wo.id;
                          dateStr = wo.date ? wo.date.substring(0, 10) : '-';
                          detailStr = `Planner: ${wo.planner_name} | Unit: ${wo.equipment_unit_number || '-'} | Status: ${wo.status}`;
                        } else if (deleteCategory === 'tkphLogs') {
                          const tk = row as TkphLog;
                          siteId = tk.site_id;
                          displaySnVal = `${tk.unit_number} (TKPH)`;
                          dateStr = tk.date ? tk.date.substring(0, 10) : '-';
                          detailStr = `Kec. Rata: ${tk.avg_speed_kmh} KMH | Real: ${tk.result_tkph.toFixed(1)} TKPH | Limit: ${tk.max_tyre_tkph_rating}`;
                        } else if (deleteCategory === 'productionLogs') {
                          const p = row as ProductionLog;
                          siteId = p.site_id;
                          displaySnVal = `${p.unit_number} (PROD)`;
                          dateStr = p.date ? p.date.substring(0, 10) : '-';
                          detailStr = `Beban: ${p.load_ton} Ton | PP: ${p.distance_pp_km} KM | Hasil Prod: ${p.total_production_ton} Ton`;
                        }

                        const siteItem = companies.find(c => c.id === siteId);

                        return (
                          <tr key={rowKey} className="hover:bg-slate-50/50">
                            <td className="py-2.5 px-3 text-center">
                              <input
                                type="checkbox"
                                checked={!!selectedRowIds[rowKey]}
                                onChange={(e) => {
                                  setSelectedRowIds(prev => ({
                                    ...prev,
                                    [rowKey]: e.target.checked
                                  }));
                                }}
                                className="h-3.5 w-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                              />
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[10px] text-slate-400">{dateStr}</td>
                            <td className="py-2.5 px-3 font-bold text-slate-800">{displaySnVal}</td>
                            <td className="py-2.5 px-3 font-medium text-slate-600 max-w-xs truncate">{detailStr}</td>
                            <td className="py-2.5 px-3 text-slate-500 text-[11px] font-mono font-medium">{siteItem?.name || 'Holding HQ'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Actions Footer */}
            <div className="flex justify-end pr-1 pb-1">
              <button
                type="button"
                onClick={executeSoftDeleteSelected}
                disabled={Object.values(selectedRowIds).filter(Boolean).length === 0}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 rounded-xl text-xs font-black text-white transition flex items-center gap-1.5 shadow-sm active:scale-95 disabled:pointer-events-none cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                Arsipkan (Soft-Delete) Data Terpilih ({Object.values(selectedRowIds).filter(Boolean).length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
