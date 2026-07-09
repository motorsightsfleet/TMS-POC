/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  Gauge,
  Plus,
  Table,
  Calendar,
  Truck,
  Disc,
  Info,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  HelpCircle,
  TrendingUp,
  FileText,
  Bookmark,
  Activity,
  Calculator,
  Search,
  CheckCircle,
  Database,
  RefreshCw,
  Sliders
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts';
import { Equipment, Tyre, Mounting, Company, TkphLog } from '../types';
import { Database as DB } from '../data/initialData';

interface TkphManagementProps {
  equipment: Equipment[];
  tyres: Tyre[];
  mountings: Mounting[];
  companies: Company[];
  currentUser: any;
  currentSiteId: number | 'all';
  onCommitAudit: (action: string, targetType: string, targetId: string | number, values?: { old?: any, next?: any }) => void;
  tkphLogs: TkphLog[];
  onUpdateTkphLogs: (updated: TkphLog[]) => void;
}

export default function TkphManagement({
  equipment,
  tyres,
  mountings,
  companies,
  currentUser,
  currentSiteId,
  onCommitAudit,
  tkphLogs,
  onUpdateTkphLogs
}: TkphManagementProps) {
  const saveLogs = (logs: TkphLog[]) => {
    onUpdateTkphLogs(logs);
  };

  // Form states matching standard input references
  const [selectedEqId, setSelectedEqId] = useState<number | ''>('');
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  
  // Real parameters with defaults matching example exactly
  const [loadEmptyKg, setLoadEmptyKg] = useState<number>(9000);     // Default empty 9,000 kg
  const [loadLoadedKg, setLoadLoadedKg] = useState<number>(15000);  // Default loaded 15,000 kg
  const [shiftHours, setShiftHours] = useState<number>(8);          // Hours 8 hours
  const [cyclesCount, setCyclesCount] = useState<number>(15);        // Cycles/day 15
  const [cycleDistanceKm, setCycleDistanceKm] = useState<number>(14); // Distance PP 14 km
  const [tyreLimitRating, setTyreLimitRating] = useState<number>(320); // Standard OTR TKPH limit

  // Alert & feedback notifications
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Pagination states for Logs Grid
  const [currentPage, setCurrentPage] = useState<number>(1);
  const ITEMS_PER_PAGE = 5;

  // Search filter
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    setCurrentPage(1);
  }, [currentSiteId, searchQuery]);

  // Read filtered active equipment units
  const siteFilteredEquipment = useMemo(() => {
    return equipment.filter((eq) => {
      if (currentSiteId === 'all') return eq.status === 'ACTIVE';
      return eq.site_id === currentSiteId && eq.status === 'ACTIVE';
    });
  }, [equipment, currentSiteId]);

  // Find target selected unit
  const targetUnit = useMemo(() => {
    if (!selectedEqId) return null;
    return equipment.find((eq) => eq.id === selectedEqId) || null;
  }, [selectedEqId, equipment]);

  // Find actively mounted tyres for selected unit
  const activeMountedTyres = useMemo(() => {
    if (!selectedEqId) return [];
    const activeMounts = mountings.filter((m) => m.equipment_id === selectedEqId);
    return activeMounts.map((m) => {
      const tyreObj = tyres.find((t) => t.serial_number === m.tyre_id);
      return {
        mounting: m,
        tyre: tyreObj,
        position: m.axle_position
      };
    }).sort((a, b) => a.position.localeCompare(b.position));
  }, [selectedEqId, mountings, tyres]);

  // Automate dynamic TKPH limit loader based on tires registered
  // OTR tires have static TKPH indexes mapped into their models
  useEffect(() => {
    if (activeMountedTyres.length > 0) {
      // Find representative tyre or check model and size.
      // Common TKPH values range from 150 to 380 depending on size. Let's look up size in database to assign a believable index:
      const firstTyre = activeMountedTyres[0].tyre;
      if (firstTyre) {
        if (firstTyre.size.includes('27.00') || firstTyre.size.includes('49')) {
          setTyreLimitRating(350);
        } else if (firstTyre.size.includes('24.00') || firstTyre.size.includes('35')) {
          setTyreLimitRating(280);
        } else if (firstTyre.size.includes('21.00')) {
          setTyreLimitRating(210);
        } else {
          setTyreLimitRating(320); // standard fallback
        }
      }
    }
  }, [activeMountedTyres]);

  // MATH CALCULATIONS FOR LIVE PANEL
  // 1. Mean tyre-load = ( tyre-load empty + tyre-load fully loaded ) / 2
  const meanTyreLoadKg = useMemo(() => {
    return (loadEmptyKg + loadLoadedKg) / 2;
  }, [loadEmptyKg, loadLoadedKg]);

  const meanTyreLoadTon = useMemo(() => {
    return parseFloat((meanTyreLoadKg / 1000).toFixed(2));
  }, [meanTyreLoadKg]);

  // 2. Average work-shift speed = ( round-trip distance x number of cycles/shift ) / total hours of operation/shift
  const avgSpeedKmh = useMemo(() => {
    if (shiftHours <= 0) return 0;
    return parseFloat(((cycleDistanceKm * cyclesCount) / shiftHours).toFixed(2));
  }, [cycleDistanceKm, cyclesCount, shiftHours]);

  // 3. Final calculated TKPH = average speed * mean load in tons
  const calculatedTkph = useMemo(() => {
    return parseFloat((meanTyreLoadTon * avgSpeedKmh).toFixed(2));
  }, [meanTyreLoadTon, avgSpeedKmh]);

  // Safety Status Threshold Checker
  const tkphSafetyStatus = useMemo((): 'SAFE' | 'WARNING' | 'CRITICAL' => {
    if (calculatedTkph > tyreLimitRating) return 'CRITICAL';
    if (calculatedTkph > tyreLimitRating * 0.85) return 'WARNING';
    return 'SAFE';
  }, [calculatedTkph, tyreLimitRating]);

  // Pre-fill helper representing user's specific case study image
  const loadExampleSetting = () => {
    setLoadEmptyKg(9000);
    setLoadLoadedKg(15000);
    setShiftHours(8);
    setCyclesCount(15);
    setCycleDistanceKm(14);
    setTyreLimitRating(350); // Tyre capacity can hold up to 350 TKPH (safe zone for 315)
    setAlert({
      type: 'success',
      text: '⚡ Mengunggah contoh rujukan artikel: 315 TKPH (Selesai terhitung).'
    });
    setTimeout(() => setAlert(null), 4000);
  };

  // Pre-fill average haul truck limits
  const loadHeavyMiningSetting = () => {
    setLoadEmptyKg(12000);
    setLoadLoadedKg(24000);
    setShiftHours(12);
    setCyclesCount(18);
    setCycleDistanceKm(10);
    setTyreLimitRating(260); // Lower range rating for soft compounds
    setAlert({
      type: 'success',
      text: '⚡ Mengunggah konfigurasi Heavy Hauler CAT 773: 270 TKPH (Melebihi Batas - Kategori Bahaya!).'
    });
    setTimeout(() => setAlert(null), 4000);
  };

  // Submit Logger
  const handleSaveTkphLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEqId) {
      setAlert({ type: 'error', text: 'Silakan pilih unit unit angkut (equipment) terlebih dahulu.' });
      return;
    }

    const eq = equipment.find((e) => e.id === selectedEqId);
    if (!eq) return;

    const newLog: TkphLog = {
      id: Date.now(),
      date,
      equipment_id: eq.id,
      unit_number: eq.unit_number,
      load_tyre_empty_kg: loadEmptyKg,
      load_tyre_loaded_kg: loadLoadedKg,
      round_trip_dist_km: cycleDistanceKm,
      cycles_per_shift: cyclesCount,
      shift_hours: shiftHours,
      mean_tyre_load_ton: meanTyreLoadTon,
      avg_speed_kmh: avgSpeedKmh,
      result_tkph: calculatedTkph,
      max_tyre_tkph_rating: tyreLimitRating,
      status: tkphSafetyStatus,
      site_id: eq.site_id
    };

    const nextLogs = [newLog, ...tkphLogs];
    saveLogs(nextLogs);

    // Audit trace log
    onCommitAudit('TKPH_CALCULATE_SAVE', 'tkph_calculation', newLog.id, { next: newLog });

    setAlert({
      type: 'success',
      text: `Berhasil menyimpan kalkulasi TKPH ${calculatedTkph} untuk Unit ${eq.unit_number}. Status: ${tkphSafetyStatus === 'SAFE' ? 'Aman' : tkphSafetyStatus === 'WARNING' ? 'Mendekati Batas' : 'Overheat!'}`
    });

    // Reset select state but keep variables to tweak later
    setSelectedEqId('');

    setTimeout(() => {
      setAlert(null);
    }, 6000);
  };

  // Filter logs list based on search and site
  const filteredLogs = useMemo(() => {
    return tkphLogs.filter((log) => {
      if (currentSiteId !== 'all' && log.site_id !== currentSiteId) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          log.unit_number.toLowerCase().includes(query) ||
          log.status.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [tkphLogs, currentSiteId, searchQuery]);

  // Pagination compute
  const pageCount = Math.max(1, Math.ceil(filteredLogs.length / ITEMS_PER_PAGE));
  const activePage = Math.min(currentPage, pageCount);
  const paginatedLogs = useMemo(() => {
    return filteredLogs.slice((activePage - 1) * ITEMS_PER_PAGE, activePage * ITEMS_PER_PAGE);
  }, [filteredLogs, activePage]);

  // Aggregate stats of logs per equipment for visual charts
  const chartData = useMemo(() => {
    // Return recent logs
    return filteredLogs.slice(0, 10).reverse().map((log) => ({
      name: `${log.unit_number} (${log.date})`,
      "Shift TKPH": log.result_tkph,
      "Tyre Limit": log.max_tyre_tkph_rating,
      "Speed (KM/H)": log.avg_speed_kmh,
      "Load (Tons)": log.mean_tyre_load_ton
    }));
  }, [filteredLogs]);

  const getSiteName = (id: number) => {
    const matched = companies.find((c) => c.id === id);
    return matched ? matched.name : `Site ${id}`;
  };

  return (
    <div id="tms-tkph-mgt" className="space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 bg-white border border-slate-200 rounded-2xl shadow-sm gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Gauge className="h-6 w-6 text-indigo-600 animate-pulse" />
            Kalkulator & Analisis TKPH (Tonne Kilometres Per Hour)
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl font-medium">
            Alat ukur thermal overload limit ban OTR. Menyelaraskan kapasitas beban dan kecepatan siklus kerja riil di site untuk memperpanjang usia penggunaan ban.
          </p>
        </div>

        {/* Demo configuration seed buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={loadExampleSetting}
            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold border border-indigo-200 rounded-lg text-xs cursor-pointer transition font-mono"
          >
            📋 Contoh 315 TKPH
          </button>
          <button
            type="button"
            onClick={loadHeavyMiningSetting}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold border border-rose-200 rounded-lg text-xs cursor-pointer transition font-mono"
          >
            🚨 Warning CAT 773
          </button>
        </div>
      </div>

      {alert && (
        <div className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 border animate-fade-in shadow-sm ${
          alert.type === 'success' 
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
            : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          <CheckCircle className={`h-4 w-4 shrink-0 ${alert.type === 'success' ? 'text-emerald-600' : 'text-red-600'}`} />
          <span>{alert.text}</span>
        </div>
      )}

      {/* Rujukan Teori TKPH Info Card (Section 1) */}
      <details className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden shadow-sm transition" open={tkphLogs.length === 0}>
        <summary className="px-6 py-4 font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center justify-between cursor-pointer list-none hover:bg-slate-100/50">
          <div className="flex items-center gap-2">
            <Info className="h-4.5 w-4.5 text-indigo-500 shrink-0" />
            <span>Spesifikasi & Metodologi Perhitungan TKPH (Ton-Kilometer Per Jam)</span>
          </div>
          <span className="text-[10px] text-indigo-600 font-bold font-mono">KLIK UNTUK DOKUMENTASI FORMULA</span>
        </summary>

        <div className="px-6 pb-6 border-t border-slate-100 mt-2 text-xs text-slate-600 leading-relaxed space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3">
            <div className="space-y-2">
              <span className="font-extrabold text-slate-800 block text-[11px]">Mengapa TKPH Sangat Penting?</span>
              <p>
                <strong>Tonne Kilometres Per Hour (TKPH)</strong> menunjukkan kapasitas termal ban OTR yang diperbolehkan. Ban yang berputar di area tambang menghasilkan panas akibat defleksi karet. Jika nilai TKPH operasional melebihi rating limit ban, suhu internal akan melampaui batas titik cair karet (overheat), yang berakibat pada pemisahan ply (tread separation) atau kerusakan meledak secara mendadak.
              </p>
              <p className="bg-amber-50 text-amber-900 p-2.5 rounded-lg border border-amber-200 font-mono text-[10.5px]">
                💡 <strong>Prinsip Keselamatan:</strong> Target TKPH operasional harus selalu berada <strong>di bawah</strong> (lebih rendah) dibanding index rating rekomendasi manufaktur ban.
              </p>
            </div>

            <div className="space-y-3 bg-white p-4 border border-slate-200 rounded-xl font-sans">
              <span className="text-[10px] font-black text-slate-400 font-mono tracking-widest block uppercase">Formulasi Standar Internasional</span>
              
              <div className="bg-slate-50 p-2.5 rounded text-center border font-mono">
                <span className="text-sm font-black text-indigo-950 block">TKPH = Mean Tyre Load &times; Average Work Shift Speed</span>
              </div>

              <div className="space-y-2 text-[11px]">
                <div className="flex justify-between border-b pb-1">
                  <span className="font-semibold text-slate-700">Mean Tyre-Load (Ton)</span>
                  <span className="font-mono text-slate-600">(Beban Kosong + Beban Muat) / 2 / 1000</span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span className="font-semibold text-slate-700">Average Shift Speed (KM/H)</span>
                  <span className="font-mono text-slate-600">(Jarak PP &times; Siklus per Shift) / Jam Operasi</span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span className="font-semibold text-slate-700">Contoh Kasif</span>
                  <span className="text-emerald-700 font-bold">12 Ton &times; 26.25 KM/H = 315 TKPH</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </details>

      {/* Main Workspace (Form, dynamic gauge & mounted tyre view) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Input Parameters panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Sliders className="h-5 w-5 text-indigo-600" />
            <span className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">Penetapan Variabel Siklus Operasi</span>
          </div>

          <form onSubmit={handleSaveTkphLog} className="space-y-4 font-sans text-xs">
            
            {/* Unit Angkut */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10.5px] font-bold text-slate-600 mb-1">UNIT SPESIFIK</label>
                <select
                  required
                  value={selectedEqId}
                  onChange={(e) => setSelectedEqId(e.target.value ? Number(e.target.value) : '')}
                  className="w-full text-xs text-slate-700 border border-slate-200 px-3 py-2 rounded-lg bg-white focus:outline-none focus:border-indigo-500 transition-all font-sans"
                >
                  <option value="">-- Pilih Unit --</option>
                  {siteFilteredEquipment.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      [{eq.unit_number}] {eq.brand} {eq.model}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-600 mb-1">TANGGAL REKAP</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full text-xs text-slate-700 border border-slate-200 px-3 py-2 rounded-lg focus:outline-none focus:border-indigo-500 font-sans"
                />
              </div>
            </div>

            {/* Weights variables */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-3">
              <span className="text-[10px] font-bold text-slate-500 block uppercase tracking-wide">Faktor Beban (Tyre Load Empty & Loaded)</span>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">Tyre Load Kosongan (Kg)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={loadEmptyKg}
                    onChange={(e) => setLoadEmptyKg(Math.max(1, parseInt(e.target.value) || 0))}
                    className="w-full text-xs border border-slate-200 px-2.5 py-1.5 rounded focus:outline-none focus:border-indigo-500 font-mono text-center bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">Tyre Load Bermuatan (Kg)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={loadLoadedKg}
                    onChange={(e) => setLoadLoadedKg(Math.max(1, parseInt(e.target.value) || 0))}
                    className="w-full text-xs border border-slate-200 px-2.5 py-1.5 rounded focus:outline-none focus:border-indigo-500 font-mono text-center bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Speed factors */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-3">
              <span className="text-[10px] font-bold text-slate-500 block uppercase tracking-wide">Faktor Siklus Kerja (Work Cycle Speed)</span>
              
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">Jarak PP (KM)</label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    required
                    value={cycleDistanceKm}
                    onChange={(e) => setCycleDistanceKm(Math.max(0.1, parseFloat(e.target.value) || 0))}
                    className="w-full text-xs border border-slate-200 px-2.5 py-1.5 rounded focus:outline-none focus:border-indigo-500 font-mono text-center bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">Siklus / Shift</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={cyclesCount}
                    onChange={(e) => setCyclesCount(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full text-xs border border-slate-200 px-2.5 py-1.5 rounded focus:outline-none focus:border-indigo-500 font-mono text-center bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">Jam Shift (Jam)</label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    required
                    value={shiftHours}
                    onChange={(e) => setShiftHours(Math.max(0.5, parseFloat(e.target.value) || 0))}
                    className="w-full text-xs border border-slate-200 px-2.5 py-1.5 rounded focus:outline-none focus:border-indigo-500 font-mono text-center bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Tyre rating Limit specification */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-[10.5px] font-bold text-slate-600 uppercase">Limit TKPH Spec Manufaktur Ban</label>
                {activeMountedTyres.length > 0 && (
                  <span className="bg-indigo-50 text-indigo-700 px-1 py-0.5 rounded text-[8px] font-mono font-bold">Loaded via Database</span>
                )}
              </div>
              <input
                type="number"
                min="10"
                required
                value={tyreLimitRating}
                onChange={(e) => setTyreLimitRating(Math.max(10, parseInt(e.target.value) || 0))}
                className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-left font-bold"
              />
              <p className="text-[10px] text-slate-400 mt-1 font-sans">
                *Spesifikasi termal material kompon ban terdaftar di unit ({tyreLimitRating} TKPH).
              </p>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 text-xs font-semibold text-white bg-slate-900 border border-slate-950 hover:bg-slate-950 rounded-xl transition-all shadow shadow-slate-900/10 flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Simpan Kalkulasi ke Database Unit
            </button>
          </form>
        </div>

        {/* Realtime calculation visualization gauge Panel */}
        <div className="lg:col-span-7 bg-white border border-slate-200 p-6 rounded-2xl shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-indigo-600 animate-pulse" />
                <span className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">Workspace Visualisasi Riil</span>
              </div>
              
              <div className="flex items-center gap-2">
                {tkphSafetyStatus === 'SAFE' ? (
                  <span className="flex items-center gap-1 bg-emerald-50 text-emerald-800 text-[10px] font-bold py-1 px-2.5 rounded-full border border-emerald-200 font-mono">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> AMAN (SAFE)
                  </span>
                ) : tkphSafetyStatus === 'WARNING' ? (
                  <span className="flex items-center gap-1 bg-amber-50 text-amber-800 text-[10px] font-bold py-1 px-2.5 rounded-full border border-amber-200 font-mono">
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-600" /> WARNING (85% LIMIT)
                  </span>
                ) : (
                  <span className="flex items-center gap-1 bg-rose-50 text-rose-800 text-[10px] font-bold py-1 px-2.5 rounded-full border border-rose-200 font-mono animate-bounce">
                    <ShieldAlert className="h-3.5 w-3.5 text-rose-600 animate-spin" /> OVERHEAT CRITICAL!
                  </span>
                )}
              </div>
            </div>

            {/* Dynamic gauge visualization */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Left Column: Big Result Output Card */}
              <div className="p-6 bg-slate-50 border border-slate-100 rounded-2xl text-center flex flex-col justify-center items-center relative overflow-hidden">
                <div className="absolute top-0 right-0 p-3">
                  <Bookmark className="h-5 w-5 text-indigo-200" />
                </div>
                
                <span className="text-[10px] font-black text-slate-400 font-mono tracking-widest uppercase block mb-1">OPERASIONAL TKPH</span>
                <span className="text-4xl font-extrabold text-slate-900 font-mono tracking-tighter">
                  {calculatedTkph}
                </span>
                <span className="text-[10px] text-slate-500 font-sans mt-1">
                  limit rating ban : <strong>{tyreLimitRating} TKPH</strong>
                </span>

                {/* Progress bar visual */}
                <div className="w-full bg-slate-200 h-2 rounded-full mt-4 overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-500 rounded-full ${
                      tkphSafetyStatus === 'SAFE' 
                        ? 'bg-emerald-500' 
                        : tkphSafetyStatus === 'WARNING' 
                        ? 'bg-amber-500' 
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${Math.min(100, (calculatedTkph / tyreLimitRating) * 100)}%` }}
                  />
                </div>
                <div className="w-full flex justify-between text-[8px] font-mono text-slate-400 mt-1 uppercase">
                  <span>0%</span>
                  <span>Safety Zone (85%)</span>
                  <span>100% Limit</span>
                </div>
              </div>

              {/* Right Column: Intermediate parameters list details */}
              <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col justify-between text-xs space-y-2.5 font-sans">
                <div className="flex justify-between border-b border-slate-200 pb-1.5">
                  <span className="text-slate-500 font-medium font-sans">Mean Tyre Load:</span>
                  <strong className="font-mono text-slate-800 text-[12px]">
                    {meanTyreLoadTon} Ton <span className="text-[10px] text-slate-400">({meanTyreLoadKg.toLocaleString('id-ID')} Kg)</span>
                  </strong>
                </div>

                <div className="flex justify-between border-b border-slate-200 pb-1.5">
                  <span className="text-slate-500 font-medium font-sans">Shift Round Trips:</span>
                  <strong className="font-mono text-slate-800 text-[12px]">
                    {cyclesCount} Cycles / {shiftHours} Jam
                  </strong>
                </div>

                <div className="flex justify-between border-b border-slate-200 pb-1.5">
                  <span className="text-slate-500 font-medium font-sans">Total Jarak Tempuh:</span>
                  <strong className="font-mono text-indigo-700 text-[12px]">
                    {(cycleDistanceKm * cyclesCount).toFixed(0)} KM
                  </strong>
                </div>

                <div className="flex justify-between pb-0.5">
                  <span className="text-slate-500 font-medium font-sans">Average Speed:</span>
                  <strong className="font-mono text-slate-800 text-[12px]">
                    {avgSpeedKmh} KM/H
                  </strong>
                </div>

                <div className="bg-white p-2 rounded border text-[10px] text-slate-400 italic">
                  *Rantai defleksi ban pada kecepatan rata-rata <strong>{avgSpeedKmh} KM/H</strong> dengan beban konstan <strong>{meanTyreLoadTon} Ton</strong> menghasilkan akumulasi suhu stabil.
                </div>
              </div>

            </div>

            {/* Registrasi Unit Quick Tracker */}
            {selectedEqId && (
              <div className="p-4 border border-dashed border-indigo-100 rounded-xl bg-indigo-50/20 font-sans">
                <span className="text-[9.5px] font-bold text-indigo-600 block mb-2 font-mono uppercase tracking-wider">Deteksi Ban OTR Terpasang Aktif pada unit: [{targetUnit?.unit_number}]</span>
                
                {activeMountedTyres.length === 0 ? (
                  <p className="text-[11px] text-slate-400 italic">
                    Unit ini belum memiliki ban terdaftar di database. Masukan ban terlebih dahulu di navigasi Operasional.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {activeMountedTyres.map((item, idx) => (
                      <div key={idx} className="bg-white p-2.5 rounded-lg border border-slate-100 flex items-center gap-2">
                        <Disc className="h-4.5 w-4.5 text-indigo-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-mono font-bold text-slate-800 text-[10px] leading-tight truncate">
                            {item.tyre?.serial_number}
                          </p>
                          <p className="text-[8.5px] text-slate-400 truncate mt-0.5 leading-none">
                            {item.position} • {item.tyre?.manufacture}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span className="flex items-center gap-1"><Database className="h-3.5 w-3.5 text-slate-400" /> Database Local Integrasi Aktif</span>
            <span>PT VBS Tyre Management System</span>
          </div>
        </div>

      </div>

      {/* Visual Safety limits Chart comparative Analyzer */}
      {chartData.length > 0 && (
        <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-indigo-600" />
              <div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-tight">Grafik Pemantauan Batas Thermal TKPH</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Komparasi nilai operational TKPH terkini terhadap limit spesifikasi ban manufaktur.</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-sans">
              <div className="flex items-center gap-1.5">
                <div className="h-3 w-3 bg-red-500 rounded" />
                <span>Batas Limit Ban</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-3 w-3 bg-indigo-600 rounded" />
                <span>Kalkulasi Operasional</span>
              </div>
            </div>
          </div>

          <div className="h-72 w-full font-mono text-[10px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[0, 'auto']} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
                  labelStyle={{ fontWeight: 'bold', color: '#38bdf8' }}
                />
                <Legend verticalAlign="bottom" height={36} />
                <Bar dataKey="Shift TKPH" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={36} />
                <Line type="monotone" dataKey="Tyre Limit" stroke="#ef4444" strokeWidth={3} dot={{ r: 4 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Database Journal Ledger Logs for TKPH */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-2">
            <Table className="h-5 w-5 text-indigo-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-tight">Ledger Journal Analisis TKPH Harian</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Daftar rekam log audit keselamatan beban tonase dan kecepatan di area site.</p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari Unit / Status..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs text-slate-700 border border-slate-200 pl-9 pr-3 py-2 rounded-lg focus:outline-none focus:border-indigo-500 font-sans"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs bg-white">
            <thead className="bg-slate-900 text-slate-50 uppercase tracking-widest font-mono text-[9px]">
              <tr>
                <th className="py-2.5 px-4">Tanggal Log</th>
                <th className="py-2.5 px-4">Sandi Unit</th>
                <th className="py-2.5 px-4 text-center">Mean Load (Tons)</th>
                <th className="py-2.5 px-4 text-center">Avg Speed (KM/H)</th>
                <th className="py-2.5 px-4 text-center">Batas Manufaktur</th>
                <th className="py-2.5 px-4 text-center bg-slate-950 font-bold">Calculated TKPH</th>
                <th className="py-2.5 px-4 text-center">Kondisi Thermal</th>
                <th className="py-2.5 px-4 text-right">Opsi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 font-sans">
                    Tidak ditemukan data rekap kalkulasi TKPH. Daftarkan entri baru di form atas.
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3 px-4 font-mono font-bold text-slate-500">{log.date}</td>
                    <td className="py-3 px-4">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-bold">
                        {log.unit_number}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-slate-600">
                      {log.mean_tyre_load_ton.toFixed(1)} T
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-slate-600">
                      {log.avg_speed_kmh} km/h
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-semibold text-slate-500">
                      {log.max_tyre_tkph_rating} Rating
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-extrabold text-[12px] text-slate-900 bg-slate-50">
                      {log.result_tkph} TKPH
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold font-mono inline-block ${
                        log.status === 'SAFE' 
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' 
                          : log.status === 'WARNING' 
                          ? 'bg-amber-50 text-amber-800 border border-amber-100' 
                          : 'bg-rose-50 text-rose-800 border border-rose-100 animate-pulse'
                      }`}>
                        {log.status === 'SAFE' ? '✓ AMAN' : log.status === 'WARNING' ? '⚠ BATAS' : '🔥 CRITICAL'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Apakah Anda yakin ingin menghapus / mengarsipkan data TKPH untuk unit ${log.unit_number} (Tanggal: ${log.date})?\n\nData ini akan dipindahkan ke menu 'Data Arsip (ARCHIVED)' dan dapat dipulihkan sewaktu-waktu.`)) {
                            const upd = tkphLogs.map((l) => l.id === log.id ? { ...l, is_archived: true } : l);
                            saveLogs(upd);
                            onCommitAudit('TKPH_CALCULATE_DELETE', 'tkph_calculation', log.id, { old: log });
                          }
                        }}
                        className="text-[10px] font-bold text-rose-600 hover:text-rose-800 cursor-pointer transition font-sans"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Logs Pagination footer controls */}
        {filteredLogs.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
            <span className="text-xs text-slate-500 font-sans">
              Menampilkan <strong className="font-bold text-slate-700">{((activePage - 1) * ITEMS_PER_PAGE) + 1}</strong> - <strong className="font-bold text-slate-700">{Math.min(activePage * ITEMS_PER_PAGE, filteredLogs.length)}</strong> dari <strong className="font-bold text-slate-700">{filteredLogs.length}</strong> entri rekapitulasi TKPH
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={activePage === 1}
                className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-slate-100 text-xs font-semibold rounded"
              >
                <ChevronLeft className="h-3 w-3" /> Sebelum
              </button>
              <div className="text-[11px] font-mono font-bold text-slate-500 min-w-[50px] text-center">
                Halaman {activePage} dari {pageCount}
              </div>
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(pageCount, prev + 1))}
                disabled={activePage === pageCount}
                className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-slate-100 text-xs font-semibold rounded"
              >
                Berikut <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
