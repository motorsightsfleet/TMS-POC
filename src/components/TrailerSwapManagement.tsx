/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Equipment, Tyre, Mounting, Company, User } from '../types';
import { 
  RefreshCw, 
  Truck, 
  ArrowRight, 
  Layers, 
  Clock, 
  Gauge, 
  Check, 
  AlertTriangle, 
  FileText, 
  Link2, 
  Link2Off, 
  Plus, 
  Search, 
  Calendar,
  History
} from 'lucide-react';

interface TrailerSwapProps {
  equipment: Equipment[];
  tyres: Tyre[];
  mountings: Mounting[];
  companies: Company[];
  currentUser: User;
  currentSiteId: number | 'all';
  onUpdateEquipment: (updated: Equipment[]) => void;
  onUpdateTyres: (updated: Tyre[]) => void;
  onCommitAudit: (action: string, targetType: string, targetId: string | number, values?: { old?: any, next?: any }) => void;
}

// Local storage helper for swap history logs
interface SwapHistoryLog {
  id: string;
  trailerId: number;
  trailerUnitNumber: string;
  oldHeadId: number | null;
  oldHeadUnitNumber: string;
  newHeadId: number | null;
  newHeadUnitNumber: string;
  date: string;
  oldHeadFinalKm: number;
  oldHeadFinalHm: number;
  newHeadStartKm: number;
  newHeadStartHm: number;
  tyresCount: number;
  tyresAffected: string[];
  site_id?: number;
}

export default function TrailerSwapManagement({
  equipment,
  tyres,
  mountings,
  companies,
  currentUser,
  currentSiteId,
  onUpdateEquipment,
  onUpdateTyres,
  onCommitAudit
}: TrailerSwapProps) {
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  
  // Selection/Modals state
  const [selectedTrailer, setSelectedTrailer] = useState<Equipment | null>(null);
  const [targetHeadId, setTargetHeadId] = useState<string>('');
  
  // Odometer readings inputs during swap
  const [oldHeadKmInput, setOldHeadKmInput] = useState<number>(0);
  const [oldHeadHmInput, setOldHeadHmInput] = useState<number>(0);
  const [newHeadKmInput, setNewHeadKmInput] = useState<number>(0);
  const [newHeadHmInput, setNewHeadHmInput] = useState<number>(0);
  const [swapDate, setSwapDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [swapNotes, setSwapNotes] = useState<string>('');

  // Local state for swap transaction history logs
  const [swapLogs, setSwapLogs] = useState<SwapHistoryLog[]>(() => {
    const cached = localStorage.getItem('vbs_trailer_swap_logs');
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (e) {
        return [];
      }
    }
    // Seed sample initial log for realistic demonstration
    return [
      {
        id: 'swap_seed_1',
        trailerId: 99, // dummy
        trailerUnitNumber: 'TL-001',
        oldHeadId: 1,
        oldHeadUnitNumber: 'DT-101',
        newHeadId: 3,
        newHeadUnitNumber: 'DT-302',
        date: '2026-05-20',
        oldHeadFinalKm: 11200,
        oldHeadFinalHm: 1680,
        newHeadStartKm: 22400,
        newHeadStartHm: 3100,
        tyresCount: 8,
        tyresAffected: ['SN-TR-3001', 'SN-TR-3002', 'SN-TR-3003', 'SN-TR-3004'],
        notes: 'Rotasi ekor rutin awal musim tambang Samboja'
      } as any
    ];
  });

  const saveSwapLogs = (newLogs: SwapHistoryLog[]) => {
    setSwapLogs(newLogs);
    localStorage.setItem('vbs_trailer_swap_logs', JSON.stringify(newLogs));
  };

  // Helper to resolve site_id from log or related equipment
  const getLogSiteId = (log: SwapHistoryLog): number | null => {
    if (log.site_id !== undefined && log.site_id !== null) {
      return log.site_id;
    }
    const logTrailer = equipment.find(eq => eq.id === log.trailerId || eq.unit_number === log.trailerUnitNumber);
    if (logTrailer) {
      return logTrailer.site_id;
    }
    // Fallback on head units
    if (log.oldHeadId) {
      const h = equipment.find(eq => eq.id === log.oldHeadId);
      if (h) return h.site_id;
    }
    if (log.newHeadId) {
      const h = equipment.find(eq => eq.id === log.newHeadId);
      if (h) return h.site_id;
    }
    return null;
  };

  // Determine allowed site IDs for the logged-in user based on Role-Based Access boundaries
  const allowedSiteIds = useMemo(() => {
    if (currentUser.role === 'super_admin') {
      return companies.filter(c => c.parent_id !== null).map(c => c.id);
    }
    if (currentUser.role === 'company_admin') {
      return companies
        .filter(c => c.parent_id === currentUser.company_id || c.id === currentUser.company_id)
        .map(c => c.id);
    }
    // site_user
    return [currentUser.company_id];
  }, [currentUser, companies]);

  // Filter swap history logs based on user's site clearance and the active scope selector
  const visibleSwapLogs = useMemo(() => {
    return swapLogs.filter((log) => {
      const logSiteId = getLogSiteId(log);
      
      if (logSiteId === null) {
        // Fallback for logs with untraceable site: hide from site_user, visible to admins
        return currentUser.role !== 'site_user';
      }

      // Check if this log belongs to a site permitted by the user's role/company
      if (!allowedSiteIds.includes(logSiteId)) {
        return false;
      }

      // Filter by custom selected site from the general site dropdown
      if (currentSiteId === 'all') {
        return true;
      }
      return logSiteId === currentSiteId;
    });
  }, [swapLogs, allowedSiteIds, currentSiteId, currentUser, equipment]);

  // Filter equipments by currentSiteId
  const finalEquipment = useMemo(() => {
    return equipment.filter((eq) => {
      if (currentSiteId === 'all') return true;
      return eq.site_id === currentSiteId;
    });
  }, [equipment, currentSiteId]);

  // Trailers are equipments with position_prefix === 'T' OR unit_type === 'Other' (or we interpret them based on prefix)
  const trailers = useMemo(() => {
    return finalEquipment.filter((eq) => 
      eq.position_prefix === 'T' || 
      eq.unit_number.startsWith('TL') || 
      eq.unit_type.toLowerCase().includes('trailer')
    );
  }, [finalEquipment]);

  // Head units are equipments with position_prefix === 'H'
  const headUnits = useMemo(() => {
    return finalEquipment.filter((eq) => 
      eq.position_prefix === 'H' && 
      !eq.unit_number.startsWith('TL') &&
      eq.status === 'ACTIVE'
    );
  }, [finalEquipment]);

  // Get mapped site names for site-relative display
  const getSiteName = (id: number) => {
    const s = companies.find((c) => c.id === id);
    return s ? s.name : `Site #${id}`;
  };

  // Open swap dialog launcher
  const initiateSwap = (trailer: Equipment) => {
    setSelectedTrailer(trailer);
    setSwapNotes('');
    setSwapDate(new Date().toISOString().split('T')[0]);

    // Track original head info
    const currentHead = equipment.find((eq) => eq.id === trailer.active_head_id);
    if (currentHead) {
      setOldHeadKmInput(currentHead.current_km);
      setOldHeadHmInput(currentHead.current_hm);
    } else {
      setOldHeadKmInput(0);
      setOldHeadHmInput(0);
    }

    // Default to first available head in selection
    const firstAvailableHead = headUnits.find(h => h.id !== trailer.active_head_id);
    if (firstAvailableHead) {
      setTargetHeadId(String(firstAvailableHead.id));
      setNewHeadKmInput(firstAvailableHead.current_km);
      setNewHeadHmInput(firstAvailableHead.current_hm);
    } else {
      setTargetHeadId('');
      setNewHeadKmInput(0);
      setNewHeadHmInput(0);
    }
  };

  // When selected target head alters, preset odometer defaults
  const handleTargetHeadChange = (headIdStr: string) => {
    setTargetHeadId(headIdStr);
    const targetHead = headUnits.find((h) => String(h.id) === headIdStr);
    if (targetHead) {
      setNewHeadKmInput(targetHead.current_km);
      setNewHeadHmInput(targetHead.current_hm);
    } else {
      setNewHeadKmInput(0);
      setNewHeadHmInput(0);
    }
  };

  // Perform Swap Core Transaction logic (Instant dynamic bulk preservation!)
  const executeTrailerSwap = () => {
    if (!selectedTrailer) return;

    const trailerId = selectedTrailer.id;
    const oldHeadId = selectedTrailer.active_head_id || null;
    const targetHeadIdParsed = targetHeadId ? Number(targetHeadId) : null;

    if (oldHeadId === targetHeadIdParsed) {
      alert("Tipe penempatan tidak berubah. Kepala baru harus berbeda dari kepala saat ini!");
      return;
    }

    const oldHead = equipment.find(eq => eq.id === oldHeadId);
    const newHead = equipment.find(eq => eq.id === targetHeadIdParsed);

    if (oldHeadId && oldHead) {
      if (oldHeadKmInput < oldHead.current_km) {
        alert(`Odometer KM Kepala Lama (${oldHead.unit_number}) tidak boleh kurang dari data saat ini (${oldHead.current_km.toLocaleString()} KM)`);
        return;
      }
      if (oldHeadHmInput < oldHead.current_hm) {
        alert(`Hour meter HM Kepala Lama (${oldHead.unit_number}) tidak boleh kurang dari data saat ini (${oldHead.current_hm.toLocaleString()} HM)`);
        return;
      }
    }

    if (newHead && targetHeadIdParsed) {
      if (newHeadKmInput < newHead.current_km) {
        alert(`Odometer KM Kepala Baru (${newHead.unit_number}) tidak boleh kurang dari data saat ini (${newHead.current_km.toLocaleString()} KM)`);
        return;
      }
      if (newHeadHmInput < newHead.current_hm) {
        alert(`Hour meter HM Kepala Baru (${newHead.unit_number}) tidak boleh kurang dari data saat ini (${newHead.current_hm.toLocaleString()} HM)`);
        return;
      }
    }

    // 1. Find all tyres currently mounted on this trailer
    const trailerMountings = mountings.filter((m) => m.equipment_id === trailerId);
    const tyresAffectedSNs = trailerMountings.map((m) => m.tyre_id);

    // Calculate work deltas
    let deltaKM = 0;
    let deltaHM = 0;

    if (oldHead && selectedTrailer.paired_head_km !== undefined && selectedTrailer.paired_head_hm !== undefined) {
      // Delta represents how much this head ran while pulling the trailer
      deltaKM = Math.max(0, oldHeadKmInput - selectedTrailer.paired_head_km);
      deltaHM = Math.max(0, oldHeadHmInput - selectedTrailer.paired_head_hm);
    }

    // 2. Update Tyre master records to log accumulated lifetime metrics correctly
    const updatedTyres = tyres.map((t) => {
      if (tyresAffectedSNs.includes(t.serial_number)) {
        const prevKM = t.accumulated_km_prior || 0;
        const prevHM = t.accumulated_hm_prior || 0;
        return {
          ...t,
          accumulated_km_prior: prevKM + deltaKM,
          accumulated_hm_prior: prevHM + deltaHM
        };
      }
      return t;
    });

    // 3. Update Equipments: 
    // - Update old head parameters
    // - Update new head parameters
    // - Update trailer associations
    const updatedEquipments = equipment.map((eq) => {
      // Edit Old Head's latest odometers 
      if (oldHeadId && eq.id === oldHeadId) {
        return {
          ...eq,
          current_km: oldHeadKmInput,
          current_hm: oldHeadHmInput
        };
      }
      
      // Edit New Head's odometers
      if (targetHeadIdParsed && eq.id === targetHeadIdParsed) {
        return {
          ...eq,
          current_km: newHeadKmInput,
          current_hm: newHeadHmInput
        };
      }

      // Edit Trailer active head references and base counters
      if (eq.id === trailerId) {
        return {
          ...eq,
          active_head_id: targetHeadIdParsed,
          paired_head_km: targetHeadIdParsed ? newHeadKmInput : undefined,
          paired_head_hm: targetHeadIdParsed ? newHeadHmInput : undefined
        };
      }

      return eq;
    });

    // Save states
    onUpdateEquipment(updatedEquipments);
    onUpdateTyres(updatedTyres);

    // 4. Create History Log entry
    const newHistoryLog: SwapHistoryLog = {
      id: 'swap_log_' + Date.now(),
      trailerId,
      trailerUnitNumber: selectedTrailer.unit_number,
      oldHeadId,
      oldHeadUnitNumber: oldHead ? oldHead.unit_number : 'STANDALONE',
      newHeadId: targetHeadIdParsed,
      newHeadUnitNumber: newHead ? newHead.unit_number : 'DI AREA GUDANG (RELEASED)',
      date: swapDate,
      oldHeadFinalKm: oldHeadKmInput,
      oldHeadFinalHm: oldHeadHmInput,
      newHeadStartKm: newHeadKmInput,
      newHeadStartHm: newHeadHmInput,
      tyresCount: tyresAffectedSNs.length,
      tyresAffected: tyresAffectedSNs,
      site_id: selectedTrailer.site_id,
      notes: swapNotes || `Perpindahan unit ekor ${selectedTrailer.unit_number} ke kepala baru`
    } as any;

    saveSwapLogs([newHistoryLog, ...swapLogs]);

    // Commit dynamic audit log
    onCommitAudit(
      'TRAILER_SWAP_BULK', 
      'equipment', 
      selectedTrailer.unit_number, 
      {
        old: oldHead ? oldHead.unit_number : 'STANDALONE',
        next: newHead ? newHead.unit_number : 'RELEASED_STOCK'
      }
    );

    alert(`Sukses memindahkan Ekor ${selectedTrailer.unit_number} ke ${newHead ? newHead.unit_number : 'Gudang'} secara serah-terima serentak! ${tyresAffectedSNs.length} Ban ekor berhasil diamankan lifetimenya.`);
    
    // Reset modal
    setSelectedTrailer(null);
  };

  // Perform "Detempt / Release" from Head without attaching a new one
  const executeReleaseTrailer = (trailer: Equipment) => {
    if (!trailer.active_head_id) return;
    const oldHead = equipment.find(eq => eq.id === trailer.active_head_id);
    if (!oldHead) return;

    const confirmRelease = window.confirm(
      `Apakah Anda yakin ingin melepas Ekor ${trailer.unit_number} dari Kepala Truk ${oldHead.unit_number} ke Area Gudang / Standalone? Ini akan melock lifetime traksi sementara.`
    );
    if (!confirmRelease) return;

    // We can simulate updating old head up to its current stats
    const trailerMountings = mountings.filter((m) => m.equipment_id === trailer.id);
    const tyresAffectedSNs = trailerMountings.map((m) => m.tyre_id);

    let deltaKM = 0;
    let deltaHM = 0;

    if (trailer.paired_head_km !== undefined && trailer.paired_head_hm !== undefined) {
      deltaKM = Math.max(0, oldHead.current_km - trailer.paired_head_km);
      deltaHM = Math.max(0, oldHead.current_hm - trailer.paired_head_hm);
    }

    // Add prior work to tyres
    const updatedTyres = tyres.map((t) => {
      if (tyresAffectedSNs.includes(t.serial_number)) {
        return {
          ...t,
          accumulated_km_prior: (t.accumulated_km_prior || 0) + deltaKM,
          accumulated_hm_prior: (t.accumulated_hm_prior || 0) + deltaHM
        };
      }
      return t;
    });

    const updatedEquipments = equipment.map((eq) => {
      if (eq.id === trailer.id) {
        return {
          ...eq,
          active_head_id: null,
          paired_head_km: undefined,
          paired_head_hm: undefined
        };
      }
      return eq;
    });

    onUpdateEquipment(updatedEquipments);
    onUpdateTyres(updatedTyres);

    // Save swap log with released context
    const releasedLog: SwapHistoryLog = {
      id: 'swap_log_' + Date.now(),
      trailerId: trailer.id,
      trailerUnitNumber: trailer.unit_number,
      oldHeadId: oldHead.id,
      oldHeadUnitNumber: oldHead.unit_number,
      newHeadId: null,
      newHeadUnitNumber: 'RELEASED (STANDALONE)',
      date: new Date().toISOString().split('T')[0],
      oldHeadFinalKm: oldHead.current_km,
      oldHeadFinalHm: oldHead.current_hm,
      newHeadStartKm: 0,
      newHeadStartHm: 0,
      tyresCount: tyresAffectedSNs.length,
      tyresAffected: tyresAffectedSNs,
      site_id: trailer.site_id,
      notes: 'Pelepasan unit gandengan ke area workshop / pool'
    } as any;

    saveSwapLogs([releasedLog, ...swapLogs]);

    onCommitAudit(
      'TRAILER_HEAD_DISCONNECT', 
      'equipment', 
      trailer.unit_number, 
      {
        old: oldHead.unit_number,
        next: 'STANDALONE'
      }
    );

    alert(`Ekor ${trailer.unit_number} berhasil dilepas dari Kepala Truk ${oldHead.unit_number}.`);
  };

  // Render a mini visual schema drawing wheels for the Trailer Unit
  const renderMiniTrailerAxles = (trailer: Equipment) => {
    // Collect tyres currently mounted on this trailer
    const trailerTyreSNs = mountings
      .filter((m) => m.equipment_id === trailer.id)
      .map((m) => m.tyre_id);

    // Draw little slots representing trailer wheels
    return (
      <div className="flex items-center gap-1.5 p-2 bg-slate-900 rounded-lg border border-slate-950 inline-flex mt-1">
        <span className="text-[10px] font-mono font-bold text-slate-500 uppercase px-1 pb-0.5 mr-1 border-r border-slate-800">
          Ban:
        </span>
        {trailerTyreSNs.length === 0 ? (
          <span className="text-[10px] font-mono text-amber-500 font-semibold uppercase animate-pulse">
            Belum Ada Ban Terpasang Ekor
          </span>
        ) : (
          <div className="flex gap-1">
            {trailerTyreSNs.map((sn, idx) => (
              <div 
                key={sn} 
                className="w-4 h-6 border bg-amber-500/90 border-amber-600 rounded-sm hover:-translate-y-0.5 transition flex items-center justify-center cursor-help shadow"
                title={`Ban #${idx + 1}: ${sn}`}
              >
                <div className="w-0.5 h-4 bg-slate-950/40 rounded-full" />
              </div>
            ))}
            <span className="text-[10px] font-mono font-black text-amber-300 ml-1.5">
              ({trailerTyreSNs.length} Pcs)
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Banner Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <RefreshCw className="h-5.5 w-5.5 text-amber-500 animate-spin-slow" />
            Manajemen Perpindahan Trailer secara Serentak
          </h1>
          <p className="text-xs text-slate-400 font-medium font-sans">
            Ganti kepala tractor (prime mover) gandengan / ekor secara bulk. Lifetime ban terpantau rapi dengan integrasi akumulasi otomatis.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Col & Centre: LIST OF TRAILER UNITS (2/3 width) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-widest flex items-center gap-1.5 font-mono">
                <Layers className="h-4 w-4 text-amber-500" />
                Daftar Gandengan & Trailer Aktif ({trailers.length} Unit)
              </span>
              
              {/* Search input */}
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari kode ekor / model..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-3 py-1 text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500 font-sans"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {trailers
                .filter(t => t.unit_number.toLowerCase().includes(searchQuery.toLowerCase()) || t.brand.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((trailer) => {
                  const associatedHead = equipment.find(eq => eq.id === trailer.active_head_id);
                  const isPaired = !!associatedHead;
                  
                  return (
                    <div key={trailer.id} className="p-5 hover:bg-slate-50/40 transition">
                      
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        
                        {/* Trailer info */}
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 text-sm font-black font-mono bg-slate-900 text-slate-100 rounded-lg tracking-wider border-b-2 border-slate-950">
                              🚚 {trailer.unit_number}
                            </span>
                            <span className="text-xs font-bold text-slate-600 bg-slate-100 border border-slate-200 rounded-full px-2.5 py-0.5">
                              {trailer.brand} {trailer.model}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400 uppercase font-mono">
                              {getSiteName(trailer.site_id)}
                            </span>
                          </div>

                          <div className="text-xs text-slate-500 font-sans">
                            Kompilasi Sumbu Roda Bawaan: <span className="font-semibold text-slate-700 font-mono">{trailer.tyre_count} Roda</span>
                          </div>

                          {/* Render Mini Trailer Tires representation */}
                          {renderMiniTrailerAxles(trailer)}
                        </div>

                        {/* Actions & Connections */}
                        <div className="flex flex-col sm:items-end gap-2.5 w-full sm:w-auto">
                          
                          {/* Connection Status Badger */}
                          {isPaired ? (
                            <div className="flex items-center gap-2">
                              <div className="bg-emerald-50 border border-emerald-250 text-emerald-700 px-3 py-1 rounded-lg text-xs font-semibold font-sans flex items-center gap-1">
                                <Link2 className="h-3.5 w-3.5" />
                                Terhubung dengan: <span className="font-black text-emerald-900 underline font-mono">{associatedHead.unit_number}</span>
                              </div>
                              
                              <button
                                type="button"
                                onClick={() => executeReleaseTrailer(trailer)}
                                className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded transition"
                                title="Putuskan dan Lepas dari Kepala Truk"
                              >
                                <Link2Off className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <div className="bg-amber-50 border border-amber-200 text-amber-700 px-3 py-1 rounded-lg text-xs font-semibold font-sans flex items-center gap-1">
                              <Link2Off className="h-3.5 w-3.5" />
                              Area Pool / Standalone
                            </div>
                          )}

                          {/* Pairing metadata context stats */}
                          {isPaired && trailer.paired_head_km !== undefined && (
                            <div className="text-[10px] text-slate-400 font-mono font-medium text-right">
                              Pairing di: <span className="text-slate-600 font-bold">{trailer.paired_head_km.toLocaleString()} KM</span> | <span className="text-slate-600 font-bold">{trailer.paired_head_hm?.toLocaleString()} HM</span>
                            </div>
                          )}

                          {/* Immediate swap trigger */}
                          <button
                            type="button"
                            onClick={() => initiateSwap(trailer)}
                            className="w-full sm:w-auto px-3.5 py-1.5 bg-slate-800 text-white font-bold text-xs rounded-lg hover:bg-slate-900 transition flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <RefreshCw className="h-3.5 w-3.5 text-amber-400" />
                            {isPaired ? 'Ganti Kepala Truk' : 'Sambungkan Kepala Truk'}
                          </button>

                        </div>

                      </div>

                    </div>
                  );
                })}

              {trailers.length === 0 && (
                <div className="py-12 p-6 text-center text-slate-400 font-bold font-mono">
                  TIDAK ADA UNIT TRAILER / GANDENGAN TERDAFTAR DI SITE INI.
                </div>
              )}
            </div>

          </div>

          {/* HISTORICAL BULK SWAP LOG PANEL (Chronological log) */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center gap-2">
              <History className="h-4 w-4 text-indigo-500" />
              <span className="text-xs font-bold text-slate-700 uppercase tracking-widest font-mono">
                Log Historis Pertukaran Trailer Serentak (Bulk)
              </span>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              {visibleSwapLogs.map((log) => (
                <div key={log.id} className="p-4 hover:bg-slate-50/40 transition">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-indigo-700 font-mono">BULK_SWAP</span>
                      <span className="px-1.5 py-0.5 text-[10px] font-black font-mono bg-slate-800 text-slate-200 rounded">
                        Ekor: {log.trailerUnitNumber}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-300" />
                      {log.date}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 py-1.5 font-sans">
                    <div className="flex items-center gap-1">
                      <span className="font-black text-slate-700 font-mono bg-slate-100 px-1.5 py-0.5 rounded border">
                        {log.oldHeadUnitNumber}
                      </span>
                      {log.oldHeadId && (
                        <span className="text-[10px] font-mono text-slate-400">
                          ({log.oldHeadFinalKm ? log.oldHeadFinalKm.toLocaleString() : '0'} KM)
                        </span>
                      )}
                    </div>
                    
                    <ArrowRight className="h-4 w-4 text-amber-500 stroke-[3]" />
                    
                    <div className="flex items-center gap-1">
                      <span className="font-black text-slate-800 font-mono bg-amber-100 text-slate-900 border border-amber-300 px-1.5 py-0.5 rounded">
                        {log.newHeadUnitNumber}
                      </span>
                      {log.newHeadId && (
                        <span className="text-[10px] font-mono text-indigo-600 font-semibold">
                          (Mulai: {log.newHeadStartKm ? log.newHeadStartKm.toLocaleString() : '0'} KM)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-1.5 text-slate-500 font-medium font-sans flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-500 stroke-[3]" />
                    <span>Sebanyak <span className="font-bold text-slate-700">{log.tyresCount} ban ekor</span> berhasil terpreservasi lifetimenya.</span>
                  </div>

                  {log.notes && (
                    <div className="mt-1 bg-slate-50 border border-slate-100 p-2 rounded text-[11px] font-mono italic text-slate-400 text-left">
                      Ket: {log.notes}
                    </div>
                  )}

                </div>
              ))}
              
              {visibleSwapLogs.length === 0 && (
                <div className="py-6 text-center text-slate-400 font-medium font-mono">
                  Belum ada log pertukaran yang tercatat.
                </div>
              )}
            </div>

          </div>

        </div>

        {/* Right Col: SWAPPING FORM INTERACTIVE CONTROL (1/3 width) */}
        <div className="lg:col-span-1">
          {selectedTrailer ? (
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 animate-fade-in relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500" />
              
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-mono">
                  Form Ganti Kepala Truk
                </h3>
                <button
                  onClick={() => setSelectedTrailer(null)}
                  className="text-xs text-slate-400 hover:text-slate-600 font-bold font-sans cursor-pointer px-1.5 py-0.5 bg-slate-100 rounded"
                >
                  Batal
                </button>
              </div>

              <div className="space-y-4">
                
                {/* Visual Trailer Display in Swap Form */}
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-950 text-center relative">
                  <div className="text-[11px] font-black font-mono text-amber-500 uppercase tracking-widest">
                    Penerima: Ekor {selectedTrailer.unit_number}
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                    ({selectedTrailer.brand} {selectedTrailer.model} - {selectedTrailer.tyre_count} Roda)
                  </div>
                  
                  {/* Cabin representation to show hookup */}
                  <div className="flex justify-center items-center gap-1.5 mt-3">
                    <div className="p-1 px-2 font-mono text-[9px] bg-slate-800 text-slate-300 rounded border border-slate-700">
                      🚚 CABIN
                    </div>
                    <div className="w-8 border-t border-dashed border-amber-500/80" />
                    <div className="p-1 px-2 font-mono text-[9px] bg-amber-500 text-slate-950 rounded font-black">
                      🛞 GANDENGAN
                    </div>
                  </div>
                </div>

                {/* Old Head Metadata update */}
                {selectedTrailer.active_head_id ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-3">
                    <span className="text-[10px] font-mono font-black text-rose-600 uppercase tracking-wider block">
                      1. Finalisasi Odometer Kepala Lama
                    </span>
                    
                    {(() => {
                      const oldH = equipment.find(e => e.id === selectedTrailer.active_head_id);
                      if (!oldH) return null;
                      return (
                        <div className="space-y-2">
                          <div className="text-xs font-semibold text-slate-700 font-mono">
                            Unit Lama: <span className="font-bold text-slate-900">{oldH.unit_number}</span> ({oldH.brand} {oldH.model})
                          </div>
                          
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <label className="text-[10px] font-bold text-slate-500 block mb-1">Final KM *</label>
                              <input
                                type="number"
                                value={oldHeadKmInput}
                                onChange={(e) => setOldHeadKmInput(Number(e.target.value))}
                                className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                              />
                              <span className="text-[9px] text-slate-400 italic">Min: {oldH.current_km.toLocaleString()} KM</span>
                            </div>
                            
                            <div>
                              <label className="text-[10px] font-bold text-slate-500 block mb-1">Final HM (Hour) *</label>
                              <input
                                type="number"
                                value={oldHeadHmInput}
                                onChange={(e) => setOldHeadHmInput(Number(e.target.value))}
                                className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                              />
                              <span className="text-[9px] text-slate-400 italic">Min: {oldH.current_hm.toLocaleString()} HM</span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-500 text-center font-medium font-sans">
                    Saat ini ekor standalone (tanpa kepala). Siap dikoneksikan ke kepala pertama.
                  </div>
                )}

                {/* New Head assignment block */}
                <div className="bg-amber-50/50 border border-amber-200 rounded-lg p-3 space-y-3">
                  <span className="text-[10px] font-mono font-black text-amber-700 uppercase tracking-wider block">
                    2. Posisikan Kepala (Tractor) Baru
                  </span>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block mb-1">Pilih Kepala Truk Baru *</label>
                    <select
                      value={targetHeadId}
                      onChange={(e) => handleTargetHeadChange(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs font-bold font-sans text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    >
                      <option value="">-- Area Workshop / Standalone --</option>
                      {headUnits
                        .filter(h => h.id !== selectedTrailer.active_head_id)
                        .map((head) => (
                          <option key={head.id} value={head.id}>
                            🚚 {head.unit_number} ({head.brand} {head.model})
                          </option>
                        ))}
                    </select>
                  </div>

                  {targetHeadId && (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 block mb-1">Mulai KM Baru *</label>
                        <input
                          type="number"
                          value={newHeadKmInput}
                          onChange={(e) => setNewHeadKmInput(Number(e.target.value))}
                          className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                      
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 block mb-1">Mulai HM Baru *</label>
                        <input
                          type="number"
                          value={newHeadHmInput}
                          onChange={(e) => setNewHeadHmInput(Number(e.target.value))}
                          className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Additional parameters */}
                <div className="space-y-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Tanggal Serah Terima *</label>
                    <input
                      type="date"
                      value={swapDate}
                      onChange={(e) => setSwapDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-bold font-mono text-slate-800 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Catatan Pemindahan (Memo)</label>
                    <textarea
                      placeholder="cth: Rotasi berkala karena kepala lama masuk maintenance..."
                      value={swapNotes}
                      onChange={(e) => setSwapNotes(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-sans placeholder-slate-400 focus:outline-none min-h-[50px]"
                    />
                  </div>
                </div>

                {/* Warning message about bulk tyres lifetime conservation */}
                <div className="bg-slate-50 border border-slate-250 p-2.5 rounded-lg flex items-start gap-2 text-[10px] text-slate-500 leading-normal">
                  <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>PENTING:</strong> Sistem akan mengukur interval odometer antara pemasangan (pairing) kepala lama terakhir dengan odometer final Anda saat ini, lalu menyuntikkan delta lifetime ini ke riwayat ban ekor sekaligus secara serentak.
                  </span>
                </div>

                {/* Action button */}
                <button
                  type="button"
                  onClick={executeTrailerSwap}
                  className="w-full py-2 bg-amber-500 text-slate-950 font-black text-xs rounded-lg hover:bg-amber-600 transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm border-b-2 border-amber-600"
                >
                  <Check className="h-4 w-4 stroke-[3]" />
                  Eksekusi Swap Gandengan
                </button>

              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm text-center space-y-3">
              <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-400/80 border border-slate-100">
                <Truck className="h-5 w-5" />
              </div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest font-mono">
                Pilih Trailer Terlebih Dahulu
              </h4>
              <p className="text-[11px] text-slate-400 font-sans leading-normal">
                Klik tombol <strong>"Ganti Kepala Truk"</strong> pada salah satu unit trailer di daftar sebelah kiri untuk memulai penataan traksi serentak dan melacak lifetime roda.
              </p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
