/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Archive,
  RefreshCw,
  Search,
  RotateCcw,
  ShieldAlert,
  Calendar,
  Grid,
  TrendingUp,
  Settings,
  Database,
  Tag,
  Wrench,
  AlertOctagon,
  Award,
  CheckCircle2,
  Trash2
} from 'lucide-react';
import { Mounting, Inspection, Repair, ScrapAnalysis, Tyre, Equipment, Company, User, WorkOrder, TkphLog, ProductionLog } from '../types';

interface ArchiveManagementProps {
  mountings: Mounting[];
  inspections: Inspection[];
  repairs: Repair[];
  scrapAnalyses: ScrapAnalysis[];
  tyres: Tyre[];
  equipment: Equipment[];
  companies: Company[];
  currentUser: User | null;
  currentSiteId: number | 'all';
  onRestore: (
    type: 'mountings' | 'inspections' | 'repairs' | 'scrapAnalyses' | 'equipment' | 'tyres' | 'workOrders' | 'tkphLogs' | 'productionLogs',
    id: number | string
  ) => void;
  workOrders: WorkOrder[];
  tkphLogs: TkphLog[];
  productionLogs: ProductionLog[];
}

type ArchiveTab = 'mountings' | 'inspections' | 'repairs' | 'scrapAnalyses' | 'equipment' | 'tyres' | 'workOrders' | 'tkphLogs' | 'productionLogs';

export default function ArchiveManagement({
  mountings,
  inspections,
  repairs,
  scrapAnalyses,
  tyres,
  equipment,
  companies,
  currentUser,
  currentSiteId,
  onRestore,
  workOrders,
  tkphLogs,
  productionLogs
}: ArchiveManagementProps) {
  const [activeTab, setActiveTab] = useState<ArchiveTab>('inspections');
  const [searchQuery, setSearchQuery] = useState('');
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Tenant Filters Helper
  const getTyreSite = (serialNumber: string): number | null => {
    const t = tyres.find(ty => ty.serial_number === serialNumber);
    return t ? t.site_id : null;
  };

  const getEquipmentSite = (eqId: number): number | null => {
    const eq = equipment.find(e => e.id === eqId);
    return eq ? eq.site_id : null;
  };

  const isSiteVisible = (siteId: number | null): boolean => {
    if (currentSiteId === 'all') return true;
    return siteId === currentSiteId;
  };

  // 1. Mountings calculations
  const archivedMountings = mountings
    .filter(m => m.is_archived === true)
    .filter(m => {
      const siteId = getTyreSite(m.tyre_id);
      return isSiteVisible(siteId);
    })
    .filter(m => {
      if (!searchQuery) return true;
      const term = searchQuery.toLowerCase();
      const eq = equipment.find(e => e.id === m.equipment_id);
      return (
        m.tyre_id.toLowerCase().includes(term) ||
        m.axle_position.toLowerCase().includes(term) ||
        (eq?.unit_number || '').toLowerCase().includes(term)
      );
    });

  // 2. Inspections calculations
  const archivedInspections = inspections
    .filter(i => i.is_archived === true)
    .filter(i => {
      const siteId = getTyreSite(i.tyre_id);
      return isSiteVisible(siteId);
    })
    .filter(i => {
      if (!searchQuery) return true;
      const term = searchQuery.toLowerCase();
      return (
        i.tyre_id.toLowerCase().includes(term) ||
        (i.damage_type || '').toLowerCase().includes(term) ||
        (i.visual_condition || '').toLowerCase().includes(term)
      );
    });

  // 3. Repairs calculations
  const archivedRepairs = repairs
    .filter(r => r.is_archived === true)
    .filter(r => {
      const siteId = getTyreSite(r.tyre_id);
      return isSiteVisible(siteId);
    })
    .filter(r => {
      if (!searchQuery) return true;
      const term = searchQuery.toLowerCase();
      return (
        r.tyre_id.toLowerCase().includes(term) ||
        r.repair_type.toLowerCase().includes(term) ||
        r.damage_description.toLowerCase().includes(term) ||
        (r.repair_vendor || '').toLowerCase().includes(term)
      );
    });

  // 4. Scrap calculations
  const archivedScrap = scrapAnalyses
    .filter(s => s.is_archived === true)
    .filter(s => {
      const siteId = getTyreSite(s.tyre_id);
      return isSiteVisible(siteId);
    })
    .filter(s => {
      if (!searchQuery) return true;
      const term = searchQuery.toLowerCase();
      return (
        s.tyre_id.toLowerCase().includes(term) ||
        s.scrap_reason.toLowerCase().includes(term) ||
        s.damage_category.toLowerCase().includes(term) ||
        s.damage_cause.toLowerCase().includes(term)
      );
    });

  // 5. Equipment calculations
  const archivedEquipment = equipment
    .filter(e => e.is_archived === true)
    .filter(e => isSiteVisible(e.site_id))
    .filter(e => {
      if (!searchQuery) return true;
      const term = searchQuery.toLowerCase();
      return (
        e.unit_number.toLowerCase().includes(term) ||
        e.brand.toLowerCase().includes(term) ||
        e.model.toLowerCase().includes(term) ||
        (e.notes || '').toLowerCase().includes(term)
      );
    });

  // 6. Tyres calculations
  const archivedTyres = tyres
    .filter(t => t.is_archived === true)
    .filter(t => isSiteVisible(t.site_id))
    .filter(t => {
      if (!searchQuery) return true;
      const term = searchQuery.toLowerCase();
      return (
        t.serial_number.toLowerCase().includes(term) ||
        t.size.toLowerCase().includes(term) ||
        t.manufacture.toLowerCase().includes(term) ||
        (t.notes || '').toLowerCase().includes(term)
      );
    });

  // 7. Work Orders calculations
  const archivedWorkOrders = workOrders
    .filter(w => w.is_archived === true)
    .filter(w => isSiteVisible(w.site_id))
    .filter(w => {
      if (!searchQuery) return true;
      const term = searchQuery.toLowerCase();
      return (
        w.id.toLowerCase().includes(term) ||
        w.planner_name.toLowerCase().includes(term) ||
        w.tyreman_name.toLowerCase().includes(term) ||
        (w.driver_name || '').toLowerCase().includes(term)
      );
    });

  // 8. TKPH log calculations
  const archivedTkphLogs = tkphLogs
    .filter(tk => tk.is_archived === true)
    .filter(tk => isSiteVisible(tk.site_id))
    .filter(tk => {
      if (!searchQuery) return true;
      const term = searchQuery.toLowerCase();
      return (
        tk.unit_number.toLowerCase().includes(term) ||
        tk.status.toLowerCase().includes(term)
      );
    });

  // 9. Production calculations
  const archivedProductionLogs = productionLogs
    .filter(p => p.is_archived === true)
    .filter(p => isSiteVisible(p.site_id))
    .filter(p => {
      if (!searchQuery) return true;
      const term = searchQuery.toLowerCase();
      return (
        p.unit_number.toLowerCase().includes(term) ||
        p.date.includes(term)
      );
    });

  const handleRestoreClick = (type: ArchiveTab, id: number | string, serial: string) => {
    setRestoringId(typeof id === 'number' ? id : 999999);
    try {
      onRestore(type, id);
      const label = 
        type === 'inspections' ? 'Inspeksi' : 
        type === 'mountings' ? 'Pemasangan' : 
        type === 'repairs' ? 'Perbaikan' : 
        type === 'scrapAnalyses' ? 'Scrap' : 
        type === 'equipment' ? 'Master Unit/Alat' : 
        type === 'tyres' ? 'Registrasi Ban' : 
        type === 'workOrders' ? 'Pembuatan SPK' : 
        type === 'tkphLogs' ? 'Ledger Journal Analisis TKPH Harian' : 
        'Log Pencatatan Produksi';
      setMessage({
        text: `Data '${label}' dengan ID/Serial: ${serial} berhasil dipulihkan secara normal.`,
        type: 'success'
      });
      setTimeout(() => setMessage(null), 6000);
    } catch (err: any) {
      setMessage({
        text: `Gagal memulihkan data: ${err?.message || 'Unknown error'}`,
        type: 'error'
      });
    } finally {
      setRestoringId(null);
    }
  };

  const activeCountAndLabel = () => {
    switch (activeTab) {
      case 'inspections':
        return { count: archivedInspections.length, label: 'Inspeksi Terarsip' };
      case 'mountings':
        return { count: archivedMountings.length, label: 'Pemasangan Terarsip' };
      case 'repairs':
        return { count: archivedRepairs.length, label: 'Perbaikan Terarsip' };
      case 'scrapAnalyses':
        return { count: archivedScrap.length, label: 'Scrap Terarsip' };
      case 'equipment':
        return { count: archivedEquipment.length, label: 'Master Unit Terarsip' };
      case 'tyres':
        return { count: archivedTyres.length, label: 'Registrasi Ban Terarsip' };
      case 'workOrders':
        return { count: archivedWorkOrders.length, label: 'Pembuatan SPK Terarsip' };
      case 'tkphLogs':
        return { count: archivedTkphLogs.length, label: 'Ledger TKPH Terarsip' };
      case 'productionLogs':
        return { count: archivedProductionLogs.length, label: 'Log Produksi Terarsip' };
    }
  };

  const getSiteName = (siteId: number | null): string => {
    if (!siteId) return '-';
    const c = companies.find(comp => comp.id === siteId);
    return c ? c.name : `Site ID: ${siteId}`;
  };

  return (
    <div id="archive-control-deck" className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-800 flex items-center gap-2">
            <Archive className="h-6 w-6 text-indigo-500" />
            Pusat Data Arsip &amp; Pulihkan (ARCHIVED)
          </h1>
          <p className="text-xs text-slate-500 font-medium font-sans mt-0.5">
            Manajemen Soft-Delete multi-tenant terisolasi untuk data transaksi pemasangan, inspeksi, perbaikan, dan scrap ban.
          </p>
        </div>

        {/* Tab Selection */}
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/50 flex-wrap gap-1.5 max-w-full">
          <button
            type="button"
            onClick={() => { setActiveTab('inspections'); setSearchQuery(''); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
              activeTab === 'inspections'
                ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/40'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            Inspeksi ({archivedInspections.length})
          </button>
          
          <button
            type="button"
            onClick={() => { setActiveTab('mountings'); setSearchQuery(''); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
              activeTab === 'mountings'
                ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/40'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            Pemasangan ({archivedMountings.length})
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('repairs'); setSearchQuery(''); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
              activeTab === 'repairs'
                ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/40'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            Perbaikan ({archivedRepairs.length})
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('scrapAnalyses'); setSearchQuery(''); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
              activeTab === 'scrapAnalyses'
                ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/40'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <AlertOctagon className="h-3.5 w-3.5" />
            Scrap ({archivedScrap.length})
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('equipment'); setSearchQuery(''); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
              activeTab === 'equipment'
                ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/40'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            Master Unit ({archivedEquipment.length})
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('tyres'); setSearchQuery(''); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
              activeTab === 'tyres'
                ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/40'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            Registrasi Ban ({archivedTyres.length})
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('workOrders'); setSearchQuery(''); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
              activeTab === 'workOrders'
                ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/40'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Wrench className="h-3.5 w-3.5 text-indigo-500" />
            SPK ({archivedWorkOrders.length})
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('tkphLogs'); setSearchQuery(''); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
              activeTab === 'tkphLogs'
                ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/40'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            TKPH ({archivedTkphLogs.length})
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('productionLogs'); setSearchQuery(''); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
              activeTab === 'productionLogs'
                ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/40'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Grid className="h-3.5 w-3.5" />
            Produksi ({archivedProductionLogs.length})
          </button>
        </div>
      </div>

      {/* Success/Error Toast Message */}
      {message && (
        <div className={`p-4 rounded-xl border font-sans text-xs flex items-center gap-2.5 shadow-sm animate-fade-in ${
          message.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          <CheckCircle2 className={`h-5 w-5 ${message.type === 'success' ? 'text-emerald-500' : 'text-rose-500'}`} />
          <span className="font-semibold">{message.text}</span>
        </div>
      )}

      {/* Primary List Table Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="font-semibold text-xs text-slate-600 uppercase tracking-widest flex items-center gap-1.5">
            <Archive className="h-4 w-4 text-slate-400" />
            <span>{activeCountAndLabel().label} ({activeCountAndLabel().count} Item Terfilter)</span>
          </div>

          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari Serial Number Ban atau kata kunci..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 w-full bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 placeholder-slate-400 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition font-sans"
            />
          </div>
        </div>

        {/* Inspections Tab Render */}
        {activeTab === 'inspections' && (
          <div className="overflow-x-auto">
            {archivedInspections.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-sans font-medium">
                Tidak ada data transaksi Inspeksi yang terarsip (Soft-Deleted) saat ini.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                    <th className="py-3 px-4 w-36">Tanggal Inspeksi</th>
                    <th className="py-3 px-4">Serial Number Ban</th>
                    <th className="py-3 px-4">Remaining Tread Depth</th>
                    <th className="py-3 px-4">Tekanan &amp; Visual</th>
                    <th className="py-3 px-4">Site Operasional</th>
                    <th className="py-3 text-right px-4 w-32">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {archivedInspections.map((i) => {
                    const tyre = tyres.find(t => t.serial_number === i.tyre_id);
                    return (
                      <tr key={i.id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-mono text-slate-400 text-[10px] flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {i.inspection_date.substring(0, 10)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-800">{i.tyre_id}</div>
                          <div className="text-[10px] text-slate-400 font-medium font-sans">
                            {tyre ? `${tyre.size} | ${tyre.manufacture} (${tyre.pattern})` : '-'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-600">
                          {i.rtd_1} mm {i.rtd_2 !== undefined && `| ${i.rtd_2} mm`} {i.rtd_3 !== undefined && `| ${i.rtd_3} mm`}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-700">{i.inflation_pressure} PSI</div>
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                            i.visual_condition === 'GOOD' ? 'bg-emerald-55 text-emerald-700' :
                            i.visual_condition === 'MINOR DAMAGE' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                            'bg-red-50 text-red-700 border border-red-200'
                          }`}>
                            {i.visual_condition}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-500">
                          {getSiteName(getTyreSite(i.tyre_id))}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            disabled={restoringId === i.id}
                            onClick={() => handleRestoreClick('inspections', i.id, i.tyre_id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 border border-indigo-100 hover:bg-indigo-500 hover:text-white rounded-lg text-[10px] font-extrabold text-indigo-700 shadow-xs transition disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Pulihkan
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Mountings Tab Render */}
        {activeTab === 'mountings' && (
          <div className="overflow-x-auto">
            {archivedMountings.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-sans font-medium">
                Tidak ada data transaksi Pemasangan yang terarsip (Soft-Deleted) saat ini.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                    <th className="py-3 px-4 w-36">Tanggal Pemasangan</th>
                    <th className="py-3 px-4">Serial Number Ban</th>
                    <th className="py-3 px-4">Unit Alat &amp; Posisi Axle</th>
                    <th className="py-3 px-4">Meter (HM/KM) Saat Pasang</th>
                    <th className="py-3 px-4">Site Operasional</th>
                    <th className="py-3 text-right px-4 w-32">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {archivedMountings.map((m) => {
                    const tyre = tyres.find(t => t.serial_number === m.tyre_id);
                    const eq = equipment.find(e => e.id === m.equipment_id);
                    return (
                      <tr key={m.id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-mono text-slate-400 text-[10px] flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {m.mounting_date.substring(0, 10)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-800">{m.tyre_id}</div>
                          <div className="text-[10px] text-slate-400 font-medium font-sans">
                            {tyre ? `${tyre.size} | ${tyre.manufacture} (${tyre.pattern})` : '-'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-700">{eq?.unit_number || `ID: ${m.equipment_id}`}</div>
                          <span className="text-[9px] font-mono text-slate-400 font-bold uppercase">Posisi: {m.axle_position}</span>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-600">
                          <div>KM: {m.km_at_mounting ?? '-'}</div>
                          <div>HM: {m.hm_at_mounting ?? '-'}</div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-500">
                          {getSiteName(getTyreSite(m.tyre_id))}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            disabled={restoringId === m.id}
                            onClick={() => handleRestoreClick('mountings', m.id, m.tyre_id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 border border-indigo-100 hover:bg-indigo-500 hover:text-white rounded-lg text-[10px] font-extrabold text-indigo-700 shadow-xs transition disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Pulihkan
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Repairs Tab Render */}
        {activeTab === 'repairs' && (
          <div className="overflow-x-auto">
            {archivedRepairs.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-sans font-medium">
                Tidak ada data transaksi Perbaikan yang terarsip (Soft-Deleted) saat ini.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                    <th className="py-3 px-4 w-36">Tanggal Mulai</th>
                    <th className="py-3 px-4">Serial Number Ban</th>
                    <th className="py-3 px-4">Tipe &amp; Deskripsi Perbaikan</th>
                    <th className="py-3 px-4">Vendor &amp; Biaya</th>
                    <th className="py-3 px-4">Site Operasional</th>
                    <th className="py-3 text-right px-4 w-32">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {archivedRepairs.map((r) => {
                    const tyre = tyres.find(t => t.serial_number === r.tyre_id);
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-mono text-slate-400 text-[10px] flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {r.repair_date_in.substring(0, 10)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-800">{r.tyre_id}</div>
                          <div className="text-[10px] text-slate-400 font-medium font-sans">
                            {tyre ? `${tyre.size} | ${tyre.manufacture}` : '-'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-indigo-700 text-[11px] font-mono">{r.repair_type}</div>
                          <p className="text-[10px] text-slate-500 truncate max-w-xs">{r.damage_description}</p>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-600">
                          <div>Vendor: {r.repair_vendor || '-'}</div>
                          <div>Cost: Rp {r.repair_cost ? r.repair_cost.toLocaleString() : '0'}</div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-500">
                          {getSiteName(getTyreSite(r.tyre_id))}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            disabled={restoringId === r.id}
                            onClick={() => handleRestoreClick('repairs', r.id, r.tyre_id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 border border-indigo-100 hover:bg-indigo-500 hover:text-white rounded-lg text-[10px] font-extrabold text-indigo-700 shadow-xs transition disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Pulihkan
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Scrap Tab Render */}
        {activeTab === 'scrapAnalyses' && (
          <div className="overflow-x-auto">
            {archivedScrap.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-sans font-medium">
                Tidak ada data transaksi Scrap yang terarsip (Soft-Deleted) saat ini.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                    <th className="py-3 px-4 w-36">Tanggal Scrap</th>
                    <th className="py-3 px-4">Serial Number Ban</th>
                    <th className="py-3 px-4">Alasan &amp; Kategori Kerusakan</th>
                    <th className="py-3 px-4">Sisa Tread Depth Final</th>
                    <th className="py-3 px-4">Site Operasional</th>
                    <th className="py-3 text-right px-4 w-32">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {archivedScrap.map((s) => {
                    const tyre = tyres.find(t => t.serial_number === s.tyre_id);
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-mono text-slate-400 text-[10px] flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {s.scrap_date.substring(0, 10)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-800">{s.tyre_id}</div>
                          <div className="text-[10px] text-slate-400 font-medium font-sans">
                            {tyre ? `${tyre.size} | ${tyre.manufacture}` : '-'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-rose-750 text-[11px] font-mono">{s.damage_category}</div>
                          <p className="text-[10px] text-slate-500 truncate max-w-xs">{s.scrap_reason}</p>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-600">
                          {s.rtd_1_final} mm {s.rtd_2_final !== undefined && `| ${s.rtd_2_final} mm`} {s.rtd_3_final !== undefined && `| ${s.rtd_3_final} mm`}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-500">
                          {getSiteName(getTyreSite(s.tyre_id))}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            disabled={restoringId === s.id}
                            onClick={() => handleRestoreClick('scrapAnalyses', s.id, s.tyre_id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 border border-indigo-100 hover:bg-indigo-500 hover:text-white rounded-lg text-[10px] font-extrabold text-indigo-700 shadow-xs transition disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Pulihkan
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Equipment Tab Render */}
        {activeTab === 'equipment' && (
          <div className="overflow-x-auto">
            {archivedEquipment.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-sans font-medium">
                Tidak ada data Master Unit yang terarsip (Soft-Deleted) saat ini.
              </div>
            ) : (
              <table className="w-full text-left text-xs bg-white">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                    <th className="py-3 px-4 w-36">Unit Number</th>
                    <th className="py-3 px-4">Tipe &amp; Model</th>
                    <th className="py-3 px-4">Brand</th>
                    <th className="py-3 px-4">Lifetime Meter (HM/KM)</th>
                    <th className="py-3 px-4">Site Operasional</th>
                    <th className="py-3 text-right px-4 w-32">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {archivedEquipment.map((e) => {
                    return (
                      <tr key={e.id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-bold text-slate-800">
                          {e.unit_number}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-700">{e.unit_type}</div>
                          <div className="text-[10px] text-slate-400">{e.model}</div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-600">
                          {e.brand}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-600">
                          <div>HM: {e.current_hm}</div>
                          <div>KM: {e.current_km}</div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-500">
                          {getSiteName(e.site_id)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            disabled={restoringId === e.id}
                            onClick={() => handleRestoreClick('equipment', e.id, e.unit_number)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 border border-indigo-100 hover:bg-indigo-500 hover:text-white rounded-lg text-[10px] font-extrabold text-indigo-700 shadow-xs transition disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Pulihkan
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Tyres Tab Render */}
        {activeTab === 'tyres' && (
          <div className="overflow-x-auto">
            {archivedTyres.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-sans font-medium">
                Tidak ada data Registrasi Ban yang terarsip (Soft-Deleted) saat ini.
              </div>
            ) : (
              <table className="w-full text-left text-xs bg-white">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                    <th className="py-3 px-4 w-36">Serial Number</th>
                    <th className="py-3 px-4">Size &amp; Manufacture</th>
                    <th className="py-3 px-4">Pattern &amp; Type</th>
                    <th className="py-3 px-4">OTD &amp; RTD</th>
                    <th className="py-3 px-4">Site Operasional</th>
                    <th className="py-3 text-right px-4 w-32">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {archivedTyres.map((t) => {
                    return (
                      <tr key={t.serial_number} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-bold text-slate-800">
                          {t.serial_number}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-700">{t.manufacture}</div>
                          <div className="text-[10px] text-slate-400">{t.size}</div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-600">
                          <div>{t.pattern}</div>
                          <div className="text-[10px] text-slate-400">{t.type}</div>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-600">
                          <div>OTD: {t.otd} mm</div>
                          <div>RTD: {t.rtd_1} mm</div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-500">
                          {getSiteName(t.site_id)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            disabled={restoringId === 999999}
                            onClick={() => handleRestoreClick('tyres', t.serial_number, t.serial_number)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 border border-indigo-100 hover:bg-indigo-500 hover:text-white rounded-lg text-[10px] font-extrabold text-indigo-700 shadow-xs transition disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Pulihkan
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Work Orders (SPK) Tab Render */}
        {activeTab === 'workOrders' && (
          <div className="overflow-x-auto">
            {archivedWorkOrders.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-sans font-medium">
                Tidak ada data Pembuatan SPK yang terarsip (Soft-Deleted) saat ini.
              </div>
            ) : (
              <table className="w-full text-left text-xs bg-white">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                    <th className="py-3 px-4 w-36">WO Number / Tanggal</th>
                    <th className="py-3 px-4">Nama Planner</th>
                    <th className="py-3 px-4">Tyreman &amp; Supir</th>
                    <th className="py-3 px-4">Status / Items</th>
                    <th className="py-3 px-4">Site Operasional</th>
                    <th className="py-3 text-right px-4 w-32">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {archivedWorkOrders.map((w) => {
                    return (
                      <tr key={w.id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-800">{w.id}</div>
                          <div className="text-[10px] text-slate-400">{w.date}</div>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-700">
                          {w.planner_name}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-600">T: {w.tyreman_name}</div>
                          <div className="text-[10px] text-slate-400">D: {w.driver_name}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 uppercase">
                            {w.status}
                          </span>
                          <div className="text-[10px] text-slate-400 mt-1">{w.items.length} Item Tindakan</div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-500">
                          {getSiteName(w.site_id)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            disabled={restoringId === 999999}
                            onClick={() => handleRestoreClick('workOrders', w.id, w.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 border border-indigo-100 hover:bg-indigo-500 hover:text-white rounded-lg text-[10px] font-extrabold text-indigo-700 shadow-xs transition disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Pulihkan
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* TKPH Tab Render */}
        {activeTab === 'tkphLogs' && (
          <div className="overflow-x-auto">
            {archivedTkphLogs.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-sans font-medium">
                Tidak ada data Ledger TKPH Harian yang terarsip (Soft-Deleted) saat ini.
              </div>
            ) : (
              <table className="w-full text-left text-xs bg-white">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                    <th className="py-3 px-4 w-36">Tanggal</th>
                    <th className="py-3 px-4">Unit Alat</th>
                    <th className="py-3 px-4">TKPH Harian</th>
                    <th className="py-3 px-4">Kecepatan &amp; Siklus</th>
                    <th className="py-3 px-4">Site Operasional</th>
                    <th className="py-3 text-right px-4 w-32">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {archivedTkphLogs.map((tk) => {
                    return (
                      <tr key={tk.id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-mono text-slate-400 text-[10px]">
                          {tk.date}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-800">
                          {tk.unit_number}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-extrabold text-indigo-700">{tk.result_tkph.toFixed(1)} Real</div>
                          <div className="text-[10px] text-slate-400 font-medium">Limit: {tk.max_tyre_tkph_rating} TKPH</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-600">{tk.avg_speed_kmh} KMH Avg</div>
                          <div className="text-[10px] text-slate-400">{tk.cycles_per_shift} Siklus/Shift</div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-500">
                          {getSiteName(tk.site_id)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            disabled={restoringId === tk.id}
                            onClick={() => handleRestoreClick('tkphLogs', tk.id, tk.unit_number)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 border border-indigo-100 hover:bg-indigo-500 hover:text-white rounded-lg text-[10px] font-extrabold text-indigo-700 shadow-xs transition disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Pulihkan
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Production Logs Tab Render */}
        {activeTab === 'productionLogs' && (
          <div className="overflow-x-auto">
            {archivedProductionLogs.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-sans font-medium">
                Tidak ada data Log Produksi yang terarsip (Soft-Deleted) saat ini.
              </div>
            ) : (
              <table className="w-full text-left text-xs bg-white">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                    <th className="py-3 px-4 w-36">Tanggal</th>
                    <th className="py-3 px-4">Unit Alat</th>
                    <th className="py-3 px-4">Tonase &amp; Jarak</th>
                    <th className="py-3 px-4">Hasil Produksi</th>
                    <th className="py-3 px-4">Site Operasional</th>
                    <th className="py-3 text-right px-4 w-32">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {archivedProductionLogs.map((p) => {
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-mono text-slate-400 text-[10px]">
                          {p.date}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-800">
                          {p.unit_number}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-700">{p.load_ton} Ton Load</div>
                          <div className="text-[10px] text-slate-400">PP Jarak: {p.distance_pp_km} KM</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-extrabold text-emerald-700">{p.total_production_ton.toLocaleString()} Ton</div>
                          <div className="text-[10px] text-slate-400">Total KM: {p.total_distance_km} KM</div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-500">
                          {getSiteName(p.site_id)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            disabled={restoringId === p.id}
                            onClick={() => handleRestoreClick('productionLogs', p.id, p.unit_number)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 border border-indigo-100 hover:bg-indigo-500 hover:text-white rounded-lg text-[10px] font-extrabold text-indigo-700 shadow-xs transition disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Pulihkan
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
