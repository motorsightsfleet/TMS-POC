/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Trash2,
  Calendar,
  Layers,
  TrendingDown,
  BarChart3,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Filter,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Percent,
  FileText,
  Clock,
  Compass,
  Download,
  Info
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  LineChart,
  Line
} from 'recharts';
import { ScrapAnalysis, Tyre, Company, User, PriceListItem, Repair } from '../types';

const ensureHttps = (url: string | undefined | null): string => {
  if (!url) return '';
  if (typeof url === 'string' && url.startsWith('http://') && window.location.protocol === 'https:') {
    return url.replace(/^http:\/\//i, 'https://');
  }
  return url;
};

interface ScrapDashboardProps {
  scrapAnalyses: ScrapAnalysis[];
  tyres: Tyre[];
  companies: Company[];
  currentUser: any;
  currentSiteId: number | 'all';
  priceList?: PriceListItem[];
  repairs?: Repair[];
}

export default function ScrapDashboard({
  scrapAnalyses,
  tyres,
  companies,
  currentUser,
  currentSiteId,
  priceList = [],
  repairs = []
}: ScrapDashboardProps) {
  // 1. Interactive Date Range Filters (Default to full calendar year 2026)
  const [startDate, setStartDate] = useState<string>('2026-01-01');
  const [endDate, setEndDate] = useState<string>('2026-12-31');

  // Search keyword inside table
  const [searchQuery, setSearchQuery] = useState<string>('');

  // New filters and dimensions
  const [selectedSizeFilter, setSelectedSizeFilter] = useState<string>('all');
  const [freqDimension, setFreqDimension] = useState<'size' | 'manufacture'>('size');

  // 2. Active comparison category for charts: 'size' | 'manufacture' | 'pattern' | 'category'
  const [activeTabMetric, setActiveTabMetric] = useState<'size' | 'manufacture' | 'pattern' | 'category'>('category');

  // Pagination for Detailed Scrap logs
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Helper to calculate exact average RTD (Consistent with transaction list)
  const calculateAverageRtd = (v1: number, v2: number, v3: number): string => {
    const vals = [v1];
    if (v2 !== undefined && v2 > 0) vals.push(v2);
    if (v3 !== undefined && v3 > 0) vals.push(v3);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    return avg.toFixed(1);
  };
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  // Selected details modal context
  const [selectedScrap, setSelectedScrap] = useState<ScrapAnalysis | null>(null);

  // Quick Preset Helper
  const applyPresetDates = (preset: 'all_year' | 'first_half' | 'second_half') => {
    if (preset === 'all_year') {
      setStartDate('2026-01-01');
      setEndDate('2026-12-31');
    } else if (preset === 'first_half') {
      setStartDate('2026-01-01');
      setEndDate('2026-06-30');
    } else if (preset === 'second_half') {
      setStartDate('2026-07-01');
      setEndDate('2026-12-31');
    }
    setCurrentPage(1);
  };

  // 3. Resolve and combine scrap analyses rows with their core tyre specifications and cost calculations
  const enrichedScrapData = useMemo(() => {
    return scrapAnalyses.map((scrap) => {
      const matchTyre = tyres.find((t) => t.serial_number === scrap.tyre_id);
      
      const size = matchTyre ? matchTyre.size : 'N/A';
      const manufacture = matchTyre ? matchTyre.manufacture : 'N/A';
      const pattern = matchTyre ? matchTyre.pattern : 'N/A';
      const originalTread = matchTyre && matchTyre.otd > 0 ? matchTyre.otd : 60; // default standard OTD
      const siteId = matchTyre ? matchTyre.site_id : 1;

      // Calculate exact wear percentage when scrapped using OTD and rtd Avg
      const rtdAvgStr = calculateAverageRtd(scrap.rtd_1_final, scrap.rtd_2_final ?? 0, scrap.rtd_3_final ?? 0);
      const rtdAvgNum = parseFloat(rtdAvgStr);
      const wearPercent = originalTread > 0 ? Math.min(100, Math.max(0, ((originalTread - rtdAvgNum) / originalTread) * 100)) : 0;

      // Cost calculations using priceList
      const pl = priceList && priceList.length > 0 ? priceList : [];
      const getTyreInitialCost = (tUnit: Tyre | undefined) => {
        if (!tUnit) return 0;
        const match = pl.find(p => p.tyre_size === tUnit.size && p.brand === tUnit.manufacture && p.type === tUnit.type);
        if (match) return match.price;
        const fallback = pl.find(p => p.tyre_size === tUnit.size && p.brand === tUnit.manufacture);
        return fallback?.price || 0;
      };
      const initialCost = getTyreInitialCost(matchTyre);
      
      const tyreRepairs = repairs.filter(r => r.tyre_id === scrap.tyre_id);
      const totalRepCost = tyreRepairs.reduce((sum, r) => sum + (r.repair_cost || 0), 0);
      const totalCost = initialCost + totalRepCost;

      const cpk = scrap.total_lifetime_km > 0 ? (totalCost / scrap.total_lifetime_km) : 0;
      const cph = scrap.total_lifetime_hm > 0 ? (totalCost / scrap.total_lifetime_hm) : 0;

      return {
        ...scrap,
        size,
        manufacture,
        pattern,
        originalTread,
        siteId,
        wearPercent,
        rtdAvgNum,
        initialCost,
        totalRepCost,
        totalCost,
        cpk,
        cph
      };
    });
  }, [scrapAnalyses, tyres, priceList, repairs]);

  // Unique tyre sizes for filtering (User Request)
  const uniqueSizes = useMemo(() => {
    const list = new Set<string>();
    enrichedScrapData.forEach(row => {
      if (row.size && row.size !== 'N/A') {
        list.add(row.size);
      }
    });
    return Array.from(list).sort();
  }, [enrichedScrapData]);

  // 4. Perform filter actions based on Date Scope, Site assignment, Size Constraint, and Search Keyword
  const filteredRows = useMemo(() => {
    return enrichedScrapData.filter((row) => {
      // Site Isolation
      if (currentSiteId !== 'all' && row.siteId !== currentSiteId) return false;
      
      // Date Constraints
      if (startDate && row.scrap_date < startDate) return false;
      if (endDate && row.scrap_date > endDate) return false;

      // Tyre Size Constraint (User Request)
      if (selectedSizeFilter !== 'all' && row.size !== selectedSizeFilter) return false;

      // Search Query
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const snMatches = row.tyre_id.toLowerCase().includes(query);
        const reasonMatches = row.scrap_reason.toLowerCase().includes(query);
        const categoryMatches = (row.damage_category || '').toLowerCase().includes(query);
        const causeMatches = (row.damage_cause || '').toLowerCase().includes(query);
        const sizeMatches = row.size.toLowerCase().includes(query);
        const brandMatches = row.manufacture.toLowerCase().includes(query);
        const patternMatches = row.pattern.toLowerCase().includes(query);

        return (
          snMatches ||
          reasonMatches ||
          categoryMatches ||
          causeMatches ||
          sizeMatches ||
          brandMatches ||
          patternMatches
        );
      }

      return true;
    });
  }, [enrichedScrapData, currentSiteId, startDate, endDate, selectedSizeFilter, searchQuery]);

  const handleExportCSV = () => {
    // CSV headers matching the detailed inspection table
    const headers = [
      'Tanggal Scrap',
      'Serial Number',
      'Ukuran',
      'Merek',
      'Pattern',
      'OTD (mm)',
      'Avg RTD (mm)',
      'RTD 1 (mm)',
      'RTD 2 (mm)',
      'RTD 3 (mm)',
      'Wear (%)',
      'Lifetime KM',
      'Lifetime HM',
      'Harga Perolehan (Rp)',
      'Biaya Reparasi (Rp)',
      'Total Cost (Rp)',
      'CPK (Rp/KM)',
      'CPH (Rp/H)',
      'Kategori Kerusakan',
      'Penyebab Kerusakan',
      'Status Klaim'
    ];

    const rows = filteredRows.map((row) => [
      row.scrap_date,
      row.tyre_id,
      row.size,
      row.manufacture,
      row.pattern,
      row.originalTread,
      row.rtdAvgNum.toFixed(1),
      row.rtd_1_final,
      row.rtd_2_final ?? 0,
      row.rtd_3_final ?? 0,
      Math.round(row.wearPercent),
      row.total_lifetime_km,
      row.total_lifetime_hm,
      row.initialCost,
      row.totalRepCost,
      row.totalCost,
      Math.round(row.cpk),
      Math.round(row.cph),
      row.damage_category || '',
      row.scrap_reason || row.damage_cause || '',
      row.claim_eligible ? 'Layak Klaim' : 'Tidak Layak'
    ]);

    // Build standard CSV content
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => {
        const strVal = cell === null || cell === undefined ? '' : String(cell);
        const cleanVal = strVal.replace(/"/g, '""');
        return `"${cleanVal}"`;
      }).join(','))
    ].join('\r\n');

    // Generate CSV UTF-8 Blob and simulate user download
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Daftar_Scrap_Ban_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 5. Aggregate KPI Summary values (KM & HM averages, CPK / CPH, and Cost)
  const kpiStats = useMemo(() => {
    const totalCount = filteredRows.length;
    if (totalCount === 0) {
      return {
        totalScrap: 0,
        avgWearPercent: 0,
        avgLifetimeKm: 0,
        avgLifetimeHm: 0,
        avgCpk: 0,
        avgCph: 0,
        totalCost: 0,
        eligibleClaims: 0,
        eligibleClaimsPct: 0,
        mostCommonCategory: 'N/A'
      };
    }

    const sumWear = filteredRows.reduce((sum, r) => sum + r.wearPercent, 0);
    const avgWear = Math.round(sumWear / totalCount);

    const sumKm = filteredRows.reduce((sum, r) => sum + (r.total_lifetime_km || 0), 0);
    const avgKm = Math.round(sumKm / totalCount);

    const sumHm = filteredRows.reduce((sum, r) => sum + (r.total_lifetime_hm || 0), 0);
    const avgHm = Math.round(sumHm / totalCount);

    const totalCostSum = filteredRows.reduce((sum, r) => sum + r.totalCost, 0);

    // Filter calculations for positive values to get true averages
    const validKmRows = filteredRows.filter(r => r.total_lifetime_km > 0);
    const avgCpk = validKmRows.length > 0
      ? validKmRows.reduce((sum, r) => sum + r.cpk, 0) / validKmRows.length
      : 0;

    const validHmRows = filteredRows.filter(r => r.total_lifetime_hm > 0);
    const avgCph = validHmRows.length > 0
      ? validHmRows.reduce((sum, r) => sum + r.cph, 0) / validHmRows.length
      : 0;

    const eligibleClaims = filteredRows.filter((r) => r.claim_eligible).length;
    const eligibleClaimsPct = Math.round((eligibleClaims / totalCount) * 100);

    // Finding top damage category
    const catFrequencies: Record<string, number> = {};
    filteredRows.forEach((r) => {
      const cat = r.damage_category || 'Other';
      catFrequencies[cat] = (catFrequencies[cat] || 0) + 1;
    });

    let topCategory = 'N/A';
    let maxFreq = 0;
    Object.entries(catFrequencies).forEach(([cat, freq]) => {
      if (freq > maxFreq) {
        maxFreq = freq;
        topCategory = cat;
      }
    });

    return {
      totalScrap: totalCount,
      avgWearPercent: avgWear,
      avgLifetimeKm: avgKm,
      avgLifetimeHm: avgHm,
      avgCpk,
      avgCph,
      totalCost: totalCostSum,
      eligibleClaims,
      eligibleClaimsPct,
      mostCommonCategory: topCategory
    };
  }, [filteredRows]);

  // 6. Generate Month-by-month Chronology Timeline (Quantity trend by Month)
  const timelineChartData = useMemo(() => {
    const months = [
      { key: '01', name: 'Jan' },
      { key: '02', name: 'Feb' },
      { key: '03', name: 'Mar' },
      { key: '04', name: 'Apr' },
      { key: '05', name: 'Mei' },
      { key: '06', name: 'Jun' },
      { key: '07', name: 'Jul' },
      { key: '08', name: 'Ags' },
      { key: '09', name: 'Sep' },
      { key: '10', name: 'Okt' },
      { key: '11', name: 'Nov' },
      { key: '12', name: 'Des' }
    ];

    const activeYear = endDate ? endDate.substring(0, 4) : '2026';

    const countMap: Record<string, number> = {};
    months.forEach((m) => {
      countMap[m.key] = 0;
    });

    filteredRows.forEach((row) => {
      const year = row.scrap_date.substring(0, 4);
      if (year === activeYear) {
        const monthKey = row.scrap_date.substring(5, 7);
        if (countMap[monthKey] !== undefined) {
          countMap[monthKey]++;
        }
      }
    });

    return months.map((m) => ({
      name: `${m.name} ${activeYear}`,
      'Jumlah Scrap': countMap[m.key]
    }));
  }, [filteredRows, endDate]);

  // 7. Aggregate metric breakdowns (grouped bar chart data)
  const groupedMetricsChartData = useMemo(() => {
    const counts: Record<string, { count: number; totalWear: number; tyres: string[] }> = {};

    filteredRows.forEach((r) => {
      let key = 'Other';
      if (activeTabMetric === 'size') key = r.size;
      else if (activeTabMetric === 'manufacture') key = r.manufacture;
      else if (activeTabMetric === 'pattern') key = r.pattern;
      else if (activeTabMetric === 'category') key = r.damage_category || 'Other';

      if (!counts[key]) {
        counts[key] = { count: 0, totalWear: 0, tyres: [] };
      }
      counts[key].count++;
      counts[key].totalWear += r.wearPercent;
      counts[key].tyres.push(r.tyre_id);
    });

    return Object.entries(counts)
      .map(([name, data]) => ({
        name,
        'Unit Terbuang (Scrap)': data.count,
        'Rata-rata Wear (%)': Math.round(data.totalWear / data.count)
      }))
      .sort((a, b) => b['Unit Terbuang (Scrap)'] - a['Unit Terbuang (Scrap)']);
  }, [filteredRows, activeTabMetric]);

  // 8. Matrix data for Month vs Dimension (Size or Brand) - satisfying the dynamic frequency request
  const frequencyMatrix = useMemo(() => {
    const months = [
      { key: '01', name: 'Jan' },
      { key: '02', name: 'Feb' },
      { key: '03', name: 'Mar' },
      { key: '04', name: 'Apr' },
      { key: '05', name: 'Mei' },
      { key: '06', name: 'Jun' },
      { key: '07', name: 'Jul' },
      { key: '08', name: 'Ags' },
      { key: '09', name: 'Sep' },
      { key: '10', name: 'Okt' },
      { key: '11', name: 'Nov' },
      { key: '12', name: 'Des' }
    ];

    const dimensionKeys = new Set<string>();
    filteredRows.forEach((row) => {
      const dKey = freqDimension === 'size' ? row.size : row.manufacture;
      if (dKey && dKey !== 'N/A') {
        dimensionKeys.add(dKey);
      }
    });

    const rows = Array.from(dimensionKeys).sort();
    const activeYear = endDate ? endDate.substring(0, 4) : '2026';
    
    const matrixData = rows.map((rKey) => {
      const monthCounts: Record<string, number> = {};
      months.forEach((m) => {
        monthCounts[m.key] = 0;
      });

      let rowTotal = 0;
      filteredRows.forEach((row) => {
        const itemKey = freqDimension === 'size' ? row.size : row.manufacture;
        const year = row.scrap_date.substring(0, 4);

        if (itemKey === rKey && year === activeYear) {
          const monthKey = row.scrap_date.substring(5, 7);
          if (monthCounts[monthKey] !== undefined) {
            monthCounts[monthKey]++;
            rowTotal++;
          }
        }
      });

      return {
        dimensionValue: rKey,
        monthCounts,
        rowTotal
      };
    });

    return matrixData.sort((a, b) => b.rowTotal - a.rowTotal);
  }, [filteredRows, freqDimension, endDate]);

  // Paginate list
  const totalPages = Math.ceil(filteredRows.length / itemsPerPage);
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredRows.slice(start, start + itemsPerPage);
  }, [filteredRows, currentPage, itemsPerPage]);

  const siteLabel = useMemo(() => {
    if (currentSiteId === 'all') return 'Seluruh Sektor Site';
    const site = companies.find((c) => c.id === currentSiteId);
    return site ? site.name : `Site #${currentSiteId}`;
  }, [companies, currentSiteId]);

  return (
    <div id="tms-scrap-dashboard" className="space-y-6">
      
      {/* 1. Header Banner */}
      <div className="bg-slate-900 border border-slate-950 p-6 rounded-2xl text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 p-8 opacity-10 pointer-events-none">
          <Trash2 className="h-44 w-44 text-white" />
        </div>
        <div className="relative z-10 space-y-2">
          <span className="bg-amber-500/20 text-amber-300 font-mono font-bold text-[9px] uppercase tracking-widest px-2.5 py-1 rounded border border-amber-500/30">
            Internal Scrap Analytics
          </span>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Trash2 className="h-6 w-6 text-amber-500" />
            Dashboard Analisis Kerusakan & Ban Scrap
          </h1>
          <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
            Pusat monitoring dan autopsi kegagalan ban operasional. Analisis pola kerusakan berdasarkan ukuran dimensi, merek produsen, tapak pattern, korelasi persentase sisa ketebalan tapak (wear%), serta evaluasi kelayakan pengajuan garansi/claim klaim kriteria di sektor site Anda.
          </p>
        </div>
      </div>

      {/* 2. Controls Hub */}
      <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        
        {/* Dates selection */}
        <div className="md:col-span-4 grid grid-cols-2 gap-3 text-xs font-sans">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1 font-mono uppercase tracking-wider">Mulai Periode Scrap</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => { setStartDate(e.target.value); setCurrentPage(1); }}
                className="w-full text-xs text-slate-700 border border-slate-200 pl-9 pr-3 py-2 rounded-lg font-sans focus:outline-none focus:border-indigo-500 bg-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1 font-mono uppercase tracking-wider">Selesai Periode Scrap</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="date"
                value={endDate}
                onChange={(e) => { setEndDate(e.target.value); setCurrentPage(1); }}
                className="w-full text-xs text-slate-700 border border-slate-200 pl-9 pr-3 py-2 rounded-lg font-sans focus:outline-none focus:border-indigo-500 bg-white"
              />
            </div>
          </div>
        </div>

        {/* Tyre Size Filter Dropdown */}
        <div className="md:col-span-2 text-xs font-sans">
          <label className="block text-[10px] font-bold text-slate-500 mb-1 font-mono uppercase tracking-wider">Ukuran Dimensi Ban</label>
          <div className="relative">
            <select
              value={selectedSizeFilter}
              onChange={(e) => { setSelectedSizeFilter(e.target.value); setCurrentPage(1); }}
              className="w-full text-xs text-slate-700 border border-slate-200 px-3 py-2 rounded-lg font-sans focus:outline-none focus:border-indigo-500 bg-white"
            >
              <option value="all">Semua Ukuran (All)</option>
              {uniqueSizes.map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Preset quick buttons */}
        <div className="md:col-span-3 flex items-center gap-1.5 self-end text-xs font-semibold">
          <button
            type="button"
            onClick={() => applyPresetDates('first_half')}
            className={`px-3 py-2 text-[11px] rounded-lg border transition cursor-pointer ${
              startDate === '2026-01-01' && endDate === '2026-06-30'
                ? 'bg-slate-900 border-slate-950 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            Smt I (Jan-Jun)
          </button>
          <button
            type="button"
            onClick={() => applyPresetDates('all_year')}
            className={`px-3 py-2 text-[11px] rounded-lg border transition cursor-pointer ${
              startDate === '2026-01-01' && endDate === '2026-12-31'
                ? 'bg-slate-900 border-slate-950 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            Tahun 2026
          </button>
          <button
            type="button"
            onClick={() => { setStartDate('2026-01-01'); setEndDate('2026-12-31'); setSelectedSizeFilter('all'); setSearchQuery(''); setCurrentPage(1); }}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-lg transition cursor-pointer"
            title="Reset Filters"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Selected target Site identifier */}
        <div className="md:col-span-3 text-right self-end p-2.5 bg-slate-50 border border-slate-100 rounded-xl">
          <span className="text-[10px] font-bold text-slate-400 block uppercase font-mono tracking-wider">Cakupan Site Wilayah</span>
          <div className="flex items-center justify-end gap-1.5 text-xs font-bold text-amber-700 mt-0.5">
            <Compass className="h-4 w-4" />
            <span className="truncate">{siteLabel}</span>
          </div>
        </div>

      </div>

      {/* 3. Dynamic KPIs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        
        {/* Total Scrap */}
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-1 transition hover:border-amber-200 flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black text-slate-400 font-mono uppercase tracking-wider block">Total Ban Scrap</span>
            <p className="text-2xl font-extrabold text-slate-800 font-mono mt-0.5">{kpiStats.totalScrap} Unit</p>
          </div>
          <p className="text-[9.5px] text-slate-400 font-sans mt-2">Dinyatakan tidak layak pakai dalam rentang kriteria.</p>
        </div>

        {/* Avg Wear */}
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-1 transition hover:border-amber-200 flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black text-slate-400 font-mono uppercase tracking-wider block">Rerata Wear (%)</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <p className="text-2xl font-extrabold text-amber-600 font-mono">{kpiStats.avgWearPercent}%</p>
              <span className="text-[10px] font-bold font-mono text-slate-400">Loss</span>
            </div>
          </div>
          <p className="text-[9.5px] text-slate-400 font-sans mt-2">
            {kpiStats.avgWearPercent < 70 
              ? '⚠️ Kegagalan prematur tinggi.' 
              : '✅ Aus optimal mendekat limit.'}
          </p>
        </div>

        {/* Avg Lifetime (KM/HM) */}
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-1 transition hover:border-amber-200 flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black text-slate-400 font-mono uppercase tracking-wider block">Rerata Lifetime</span>
            <div className="space-y-0.5 mt-1 font-mono">
              <div className="flex justify-between text-xs font-bold text-slate-700">
                <span>Distance:</span>
                <span className="text-indigo-600">{kpiStats.avgLifetimeKm.toLocaleString('id-ID')} KM</span>
              </div>
              <div className="flex justify-between text-xs font-bold text-slate-700">
                <span>Working:</span>
                <span className="text-emerald-600">{kpiStats.avgLifetimeHm.toLocaleString('id-ID')} HM</span>
              </div>
            </div>
          </div>
          <p className="text-[9.5px] text-slate-400 font-sans mt-2">Akumulasi umur ban operasional saat scrap.</p>
        </div>

        {/* Cost Effectiveness CPK/CPH */}
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-1 transition hover:border-amber-200 flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black text-slate-400 font-mono uppercase tracking-wider block">Rerata Cost Ratio</span>
            <div className="space-y-0.5 mt-1 font-mono">
              <div className="flex justify-between text-[11px] font-bold text-slate-700">
                <span>CPK:</span>
                <span className="text-rose-600">Rp {Math.round(kpiStats.avgCpk).toLocaleString('id-ID')}/KM</span>
              </div>
              <div className="flex justify-between text-[11px] font-bold text-slate-700">
                <span>CPH:</span>
                <span className="text-orange-600">Rp {Math.round(kpiStats.avgCph).toLocaleString('id-ID')}/H</span>
              </div>
            </div>
          </div>
          <p className="text-[9.5px] text-slate-400 font-sans mt-2">Biaya terbuang per KM / jam pakai.</p>
        </div>

        {/* Total Waste (Total Cost Sum) */}
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-1 transition hover:border-amber-200 flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black text-slate-400 font-mono uppercase tracking-wider block">Nilai Scrap Terbuang</span>
            <p className="text-md font-black text-rose-700 mt-1 font-mono">
              Rp {kpiStats.totalCost.toLocaleString('id-ID')}
            </p>
          </div>
          <p className="text-[9.5px] text-slate-400 font-sans mt-2">Akumulasi modal unit + biaya perbaikan.</p>
        </div>

        {/* Warranty claims eligibility */}
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-1 transition hover:border-amber-200 flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black text-slate-400 font-mono uppercase tracking-wider block">Kelayakan Klaim</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <p className="text-2xl font-extrabold text-emerald-700 font-mono">{kpiStats.eligibleClaims}</p>
              <span className="text-[10.5px] font-bold text-slate-400">({kpiStats.eligibleClaimsPct}%)</span>
            </div>
          </div>
          <p className="text-[9.5px] text-slate-400 font-sans mt-2">Status eligible garansi defect pabrikan.</p>
        </div>

      </div>

      {/* 4. Chart Section Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Chart: Monthly Scrap Volume Over a 1-year period */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div>
            <span className="text-[10px] font-black text-amber-600 font-mono uppercase tracking-wider block">Siklus Linier Periode</span>
            <h3 className="text-sm font-bold text-slate-800">Tren Volume Ban Terbuan per Bulan</h3>
            <p className="text-[11px] text-slate-400">Total akumulasi ban masuk status SCRAP sepanjang siklus bulanan di tahun {endDate ? endDate.substring(0, 4) : '2026'}.</p>
          </div>

          <div className="h-64 w-full text-xs font-mono">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timelineChartData} margin={{ top: 10, right: 15, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" />
                <YAxis allowDecimals={false} stroke="#64748b" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '10px', color: '#fff' }}
                  labelStyle={{ fontWeight: 'black', color: '#f59e0b', fontSize: '11px' }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="Jumlah Scrap"
                  stroke="#ef4444"
                  strokeWidth={3}
                  activeDot={{ r: 8 }}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Chart: Attribute-based scrap count breakdown */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-black text-indigo-600 font-mono uppercase tracking-wider block">Kerusakan Terklasifikasi</span>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <h3 className="text-sm font-bold text-slate-800">Distribusi Kerusakan Ban</h3>
              
              {/* Dropdown filter metric type */}
              <select
                value={activeTabMetric}
                onChange={(e) => setActiveTabMetric(e.target.value as any)}
                className="text-[10.5px] font-bold text-slate-700 bg-slate-50 border border-slate-200 px-2 py-1.5 rounded-lg focus:outline-none"
              >
                <option value="category">Sebab Utama (Kategori)</option>
                <option value="manufacture">Merek (Brand/Manufacture)</option>
                <option value="size">Dimensi (Size Ban)</option>
                <option value="pattern">Tread Tapak (Pattern)</option>
              </select>
            </div>
            <p className="text-[11px] text-slate-400">Hubungan sebaran kuantitatif ban cacat dengan rata-rata tingkat keausan tread.</p>
          </div>

          {groupedMetricsChartData.length > 0 ? (
            <div className="space-y-4">
              <div className="h-52 w-full text-xs font-mono">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={groupedMetricsChartData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#f8fafc" horizontal={false} />
                    <XAxis type="number" stroke="#64748b" allowDecimals={false} />
                    <YAxis dataKey="name" type="category" stroke="#64748b" width={90} tickFormatter={(v) => v.length > 12 ? `${v.substring(0, 10)}..` : v} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '10px', color: '#fff' }}
                      formatter={(value: any, name: string) => [value, name]}
                    />
                    <Bar dataKey="Unit Terbuang (Scrap)" fill="#f59e0b" radius={[0, 4, 4, 0]} maxBarSize={20}>
                      {groupedMetricsChartData.map((entry, index) => {
                        const colors = ['#f43f5e', '#ef4444', '#f97316', '#3b82f6', '#10b981'];
                        return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Progress listing for high details */}
              <div className="space-y-2 text-[11px] max-h-36 overflow-y-auto custom-scrollbar pr-1">
                {groupedMetricsChartData.slice(0, 4).map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center bg-slate-50 border border-slate-100 p-2 rounded-lg">
                    <span className="font-bold text-slate-700 truncate max-w-[140px] font-sans">{item.name}</span>
                    <div className="flex gap-4 font-mono">
                      <span>{item['Unit Terbuang (Scrap)']} Unit</span>
                      <span className={item['Rata-rata Wear (%)'] < 60 ? 'text-rose-600 font-bold' : 'text-slate-400'}>
                        {item['Rata-rata Wear (%)']}% Wear
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-16 text-center text-slate-400 font-medium text-xs">
              Tidak ada data yang tersedia dalam rentang tanggal terfilter.
            </div>
          )}

        </div>

      </div>

      {/* 4.5. Dynamic Monthly Scrap Frequency Matrix Table (User Request) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <span className="text-[10px] font-black text-rose-500 font-mono uppercase tracking-wider block">Heatmap Bulanan</span>
            <h3 className="text-sm font-bold text-slate-800">Matrik Frekuensi Scrap Ban Bulanan</h3>
            <p className="text-[11px] text-slate-400">Distribusi jumlah kejadian bannya afkir per bulan sepanjang tahun berjalan terpilih.</p>
          </div>
          
          <div className="inline-flex rounded-lg border border-slate-200 p-1 bg-slate-50 gap-1 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setFreqDimension('size')}
              className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
                freqDimension === 'size'
                  ? 'bg-white shadow text-slate-800'
                  : 'text-slate-500 hover:text-slate-800 text-[11px]'
              }`}
            >
              Per Ukuran (Size)
            </button>
            <button
              type="button"
              onClick={() => setFreqDimension('manufacture')}
              className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
                freqDimension === 'manufacture'
                  ? 'bg-white shadow text-slate-800'
                  : 'text-slate-500 hover:text-slate-800 text-[11px]'
              }`}
            >
              Per Merk (Brand)
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-150 rounded-xl">
          <table className="w-full text-left text-[11px] font-sans border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-150 text-slate-500 font-black tracking-wider uppercase text-[9px] font-mono">
                <th className="px-4 py-3 min-w-[140px]">
                  {freqDimension === 'size' ? 'Ukuran Dimensi Ban' : 'Merek Produsen'}
                </th>
                <th className="px-2.5 py-3 text-center">Jan</th>
                <th className="px-2.5 py-3 text-center">Feb</th>
                <th className="px-2.5 py-3 text-center">Mar</th>
                <th className="px-2.5 py-3 text-center">Apr</th>
                <th className="px-2.5 py-3 text-center">Mei</th>
                <th className="px-2.5 py-3 text-center">Jun</th>
                <th className="px-2.5 py-3 text-center">Jul</th>
                <th className="px-2.5 py-3 text-center">Ags</th>
                <th className="px-2.5 py-3 text-center">Sep</th>
                <th className="px-2.5 py-3 text-center">Okt</th>
                <th className="px-2.5 py-3 text-center">Nov</th>
                <th className="px-2.5 py-3 text-center">Des</th>
                <th className="px-4 py-3 text-right bg-amber-500/5 text-amber-800 font-bold">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {frequencyMatrix.length === 0 ? (
                <tr>
                  <td colSpan={14} className="px-4 py-8 text-center text-slate-400 font-bold italic">
                    Belum ada data distribusi frekuensi scrap untuk tahun berjalan terpilihan.
                  </td>
                </tr>
              ) : (
                frequencyMatrix.map((matrixRow) => (
                  <tr key={matrixRow.dimensionValue} className="hover:bg-slate-50/50 transition">
                    <td className="px-4 py-3 font-semibold text-slate-800 border-r border-slate-100">
                      {matrixRow.dimensionValue}
                    </td>
                    {[
                      '01', '02', '03', '04', '05', '06',
                      '07', '08', '09', '10', '11', '12'
                    ].map((mKey) => {
                      const qty = matrixRow.monthCounts[mKey] || 0;
                      return (
                        <td key={mKey} className={`px-2.5 py-3 text-center font-mono font-bold ${
                          qty > 0 
                            ? 'text-rose-600 bg-rose-500/5' 
                            : 'text-slate-300'
                        }`}>
                          {qty > 0 ? `${qty}x` : '—'}
                        </td>
                      );
                    })}
                    <td className="px-4 py-3 text-right font-mono font-black text-rose-800 bg-rose-50/70 border-l border-slate-100">
                      {matrixRow.rowTotal} Unit
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Scrap Journal Listing (Detailed report with wear percentage validation) */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden font-sans">
        
        {/* Table Title and local search input */}
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-tight">Daftar Jurnal detail Autopsi Kerusakan</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Penelitian fisik berkas autopsi visual kembangan, nilai wear, kelayakan klaim dan histori pemicu.</p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
            {currentUser?.role !== 'site_user' && (
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors shadow-xs hover:shadow-sm cursor-pointer whitespace-nowrap"
                title="Unduh Data Jurnal Scrap ke Format CSV (Excel)"
              >
                <Download className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Export CSV/Excel</span>
              </button>
            )}

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                placeholder="Cari SN, Merek, Cacat..."
                className="w-full text-xs text-slate-700 border border-slate-200 pl-9 pr-3 py-2 rounded-lg focus:outline-none focus:border-indigo-500 bg-white shadow-xs"
              />
            </div>
          </div>
        </div>

        {/* Dense visual layout list */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase text-[9.5px] font-black tracking-wider">
                <th className="px-5 py-4">Tgl Scrap</th>
                <th className="px-5 py-4">Serial Number (OTD)</th>
                <th className="px-5 py-4">Spesifikasi (Size / Brand)</th>
                <th className="px-5 py-4">Sebab Utama Scrap</th>
                <th className="px-5 py-4">Sisa Kembangan</th>
                <th className="px-5 py-4">Umur Pakai</th>
                <th className="px-5 py-4">Biaya Pakai (CPK/CPH)</th>
                <th className="px-5 py-4 text-center">Tingkat Wear %</th>
                <th className="px-5 py-4">Status Klaim</th>
                <th className="px-5 py-4 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-6 py-12 text-center text-slate-400 font-medium font-sans">
                    Tidak ditemukan data ban scrap yang sesuai dengan filter pencarian Anda.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row) => {
                  const isPremature = row.wearPercent < 70;
                  
                  // Construct detailed RTD string
                  const rtdDetails = `${row.rtd_1_final} / ${row.rtd_2_final ?? 0} / ${row.rtd_3_final ?? 0} mm`;
                  
                  return (
                    <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-4 whitespace-nowrap font-mono text-slate-500">{row.scrap_date}</td>
                      <td className="px-5 py-4 whitespace-nowrap font-sans">
                        <div className="font-mono font-black text-slate-800">{row.tyre_id}</div>
                        <div className="text-[10px] text-slate-500 font-mono">OTD: {row.originalTread} mm</div>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="font-sans font-bold text-slate-800">{row.size}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{row.manufacture} &bull; {row.pattern}</div>
                      </td>
                      <td className="px-5 py-4 max-w-xs truncate">
                        <div className="font-bold text-slate-700 flex items-center gap-1">
                          {isPremature && <AlertTriangle className="h-3.5 w-3.5 text-rose-500 shrink-0" />}
                          {row.damage_category}
                        </div>
                        <div className="text-[10.5px] text-slate-400 truncate">{row.scrap_reason || row.damage_cause}</div>
                      </td>
                      <td className="px-5 py-4 font-mono text-slate-600">
                        <div className="font-bold text-slate-700">{row.rtdAvgNum.toFixed(1)} mm <span className="font-normal text-slate-400 text-[10px]">(avg)</span></div>
                        <div className="text-[10px] text-slate-400">{rtdDetails}</div>
                      </td>
                      <td className="px-5 py-4 font-mono text-slate-600 whitespace-nowrap">
                        <div className="font-bold text-slate-800">{row.total_lifetime_km.toLocaleString('id-ID')} KM</div>
                        <div className="text-[10px] text-emerald-600 font-bold">{row.total_lifetime_hm.toLocaleString('id-ID')} HM</div>
                      </td>
                      <td className="px-5 py-4 font-mono whitespace-nowrap">
                        <div className="text-rose-700 font-bold">Rp {Math.round(row.cpk).toLocaleString('id-ID')}/KM</div>
                        <div className="text-[10px] text-amber-600 font-bold">Rp {Math.round(row.cph).toLocaleString('id-ID')}/H</div>
                      </td>
                      <td className="px-5 py-4 text-center whitespace-nowrap">
                        <span className={`inline-block font-mono font-extrabold px-2 py-0.5 rounded text-[11px] ${
                          isPremature 
                            ? 'bg-rose-50 text-rose-700 border border-rose-100' 
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-100'
                        }`}>
                          {Math.round(row.wearPercent)}%
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        {row.claim_eligible ? (
                          <span className="inline-flex items-center gap-1 text-[10.5px] bg-emerald-100/70 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                            <CheckCircle className="h-3 w-3" /> Layak Garansi
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10.5px] bg-slate-100 text-slate-500 font-bold px-2 py-0.5 rounded-full">
                            <XCircle className="h-3 w-3" /> Non-Claim
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedScrap(row)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 font-bold rounded-lg text-[11px] transition-all cursor-pointer"
                        >
                          Lihat Detail
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination Controls */}
        {filteredRows.length > 0 && (
          <div className="flex flex-col md:flex-row items-center justify-between px-6 py-4 border-t border-slate-100 bg-white gap-4 font-sans">
            <div className="flex flex-col sm:flex-row items-center gap-4 text-xs text-slate-500 font-semibold w-full md:w-auto justify-between md:justify-start">
              <span>
                Menampilkan <span className="font-bold text-slate-700">{(currentPage - 1) * itemsPerPage + 1}</span> sampai{' '}
                <span className="font-bold text-slate-700">{Math.min(filteredRows.length, currentPage * itemsPerPage)}</span> dari{' '}
                <span className="font-bold text-slate-700">{filteredRows.length}</span> rekam scrap.
              </span>
              
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400 font-mono uppercase tracking-wider">Tampilkan:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="text-xs text-slate-700 border border-slate-200 px-2.5 py-1.5 rounded-lg font-sans focus:outline-none focus:border-indigo-500 bg-white cursor-pointer shadow-xs"
                >
                  <option value={5}>5 Baris</option>
                  <option value={10}>10 Baris</option>
                  <option value={20}>20 Baris</option>
                  <option value={50}>50 Baris</option>
                  <option value={100}>100 Baris</option>
                </select>
              </div>
            </div>
            
            {totalPages > 1 && (
              <div className="flex items-center gap-1.5 self-center">
                <button
                  type="button"
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="p-1 px-2.5 h-8 rounded-lg border border-slate-200 hover:bg-slate-50 transition text-xs font-semibold text-slate-600 disabled:opacity-40 disabled:hover:bg-transparent flex items-center justify-center cursor-pointer"
                >
                  Prev
                </button>
                
                <div className="flex items-center gap-1">
                  {(() => {
                    const pages: (number | string)[] = [];
                    const pageLimit = 5;
                    if (totalPages <= pageLimit) {
                      for (let i = 1; i <= totalPages; i++) {
                        pages.push(i);
                      }
                    } else {
                      pages.push(1);
                      let start = Math.max(2, currentPage - 1);
                      let end = Math.min(totalPages - 1, currentPage + 1);
                      if (currentPage <= 2) {
                        end = 4;
                      } else if (currentPage >= totalPages - 1) {
                        start = totalPages - 3;
                      }
                      if (start > 2) {
                        pages.push('...');
                      }
                      for (let i = start; i <= end; i++) {
                        pages.push(i);
                      }
                      if (end < totalPages - 1) {
                        pages.push('...');
                      }
                      pages.push(totalPages);
                    }

                    return pages.map((p, idx) => {
                      if (typeof p === 'string') {
                        return (
                          <span key={`dots-${idx}`} className="px-1 text-xs text-slate-400 font-bold">
                            {p}
                          </span>
                        );
                      }
                      return (
                        <button
                          key={`page-${p}`}
                          type="button"
                          onClick={() => setCurrentPage(p)}
                          className={`w-8 h-8 flex items-center justify-center text-xs font-bold rounded-lg transition-all ${
                            currentPage === p
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer'
                          }`}
                        >
                          {p}
                        </button>
                      );
                    });
                  })()}
                </div>

                <button
                  type="button"
                  onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="p-1 px-2.5 h-8 rounded-lg border border-slate-200 hover:bg-slate-50 transition text-xs font-semibold text-slate-600 disabled:opacity-40 disabled:hover:bg-transparent flex items-center justify-center cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}

      </div>

      {/* 6. Scrap Autopsi Detail Modal (Visual analysis review) */}
      {selectedScrap && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 font-sans">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            
            {/* Header */}
            <div className="bg-slate-900 text-white px-6 py-4 flex justify-between items-center">
              <div>
                <span className="text-[10px] bg-red-500 text-white font-extrabold uppercase px-1.5 py-0.5 rounded tracking-wider font-mono">
                  Laporan Autopsi Ban Scrap
                </span>
                <h3 className="text-sm font-bold mt-1">Detail Dokumen Autopsi: <span className="font-mono underline text-amber-400">{selectedScrap.tyre_id}</span></h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedScrap(null)}
                className="h-8 w-8 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg flex items-center justify-center cursor-pointer font-bold text-lg"
              >
                &times;
              </button>
            </div>

            {/* Scrollable Container Content */}
            <div className="p-6 overflow-y-auto space-y-6">
              
              {/* Photo & Damage Diagnosis */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                
                {/* Photo showcase */}
                <div className="space-y-2">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Foto Dokumentasi Kerusakan</span>
                  {selectedScrap.photo_1 ? (
                    <div className="aspect-video bg-slate-100 rounded-xl border border-slate-200 overflow-hidden relative group">
                      <img
                        src={ensureHttps(selectedScrap.photo_1)}
                        alt={`Scrap visual ${selectedScrap.tyre_id}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-all duration-300"
                        width="800"
                        height="450"
                      />
                    </div>
                  ) : (
                    <div className="aspect-video bg-slate-50 rounded-xl border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400">
                      <Info className="h-8 w-8 text-slate-300 mb-1" />
                      <span className="text-[10.5px]">Dokumentasi Foto Tidak Tersedia</span>
                    </div>
                  )}
                  {selectedScrap.wearPercent < 70 && (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-[10px] leading-normal font-sans">
                      ⚠️ <strong>PERINGATAN PREMATUR:</strong> Ban ini diasingkan (Scrap) saat sisa karet kembangan masih tebal (wear hanya {selectedScrap.wearPercent}%), menunjukkan adanya kegagalan prematur serius.
                    </div>
                  )}
                </div>

                {/* Core failure diagnosis details */}
                <div className="space-y-4">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono block">Merek & Ukuran Ban</span>
                    <p className="text-sm font-bold text-slate-800">{selectedScrap.size}</p>
                    <p className="text-xs text-slate-500 font-mono">{selectedScrap.manufacture} &bull; {selectedScrap.pattern}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono block">Persentase Wear</span>
                      <p className="text-sm font-black text-rose-700 font-mono mt-0.5">{selectedScrap.wearPercent}%</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono block">Status Garansi</span>
                      <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded mt-0.5 ${
                        selectedScrap.claim_eligible 
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}>
                        {selectedScrap.claim_eligible ? 'Eligible Clause' : 'Reject / Non-Claim'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono block">Kategori Kerusakan</span>
                    <p className="text-xs font-bold text-slate-700 mt-0.5">{selectedScrap.damage_category}</p>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono block">Sebab Utama Scrap</span>
                    <p className="text-xs text-slate-600">{selectedScrap.damage_cause || 'Tidak terekam dalam log.'}</p>
                  </div>
                </div>

              </div>

              {/* Physical details & Note blocks */}
              <div className="border-t border-slate-150 pt-5 space-y-4 text-xs font-sans">
                
                <div className="grid grid-cols-3 gap-4 text-slate-700 font-mono bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase tracking-wider block">Jarak KM Akhir</span>
                    <p className="font-extrabold text-slate-800">{selectedScrap.total_lifetime_km.toLocaleString('id-ID')} KM</p>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase tracking-wider block">Jam Kerja HM</span>
                    <p className="font-extrabold text-slate-800">{selectedScrap.total_lifetime_hm.toLocaleString('id-ID')} HM</p>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase tracking-wider block">Remaining Tread</span>
                    <p className="font-extrabold text-slate-800">{selectedScrap.rtd_1_final} mm</p>
                  </div>
                </div>

                {/* Financial breakdown details (User Request) */}
                {(() => {
                  const enrichedSelected = enrichedScrapData.find(e => e.id === selectedScrap.id);
                  if (!enrichedSelected) return null;
                  return (
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3 font-sans">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono block">Rincian Finansial & Rasio Biaya Pakai</span>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
                        <div>
                          <span className="text-[9px] text-slate-400 uppercase block">Harga Perolehan Ban</span>
                          <span className="font-bold text-slate-800">Rp {(enrichedSelected.initialCost || 0).toLocaleString('id-ID')}</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 uppercase block">Total Cost Reparasi</span>
                          <span className="font-bold text-slate-800">Rp {(enrichedSelected.totalRepCost || 0).toLocaleString('id-ID')}</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 uppercase block font-bold text-rose-700">Total Biaya Unit (TC)</span>
                          <span className="font-extrabold text-rose-700">Rp {Math.round(enrichedSelected.totalCost).toLocaleString('id-ID')}</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 uppercase block">Cost Per Kilometer (CPK)</span>
                          <span className="font-extrabold text-slate-800">Rp {Math.round(enrichedSelected.cpk).toLocaleString('id-ID')} / KM</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 uppercase block">Cost Per Hour (CPH)</span>
                          <span className="font-extrabold text-slate-800">Rp {Math.round(enrichedSelected.cph).toLocaleString('id-ID')} / Jam</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 uppercase block text-emerald-800 font-bold">Rtd Rata-rata</span>
                          <span className="font-extrabold text-emerald-800">{enrichedSelected.rtdAvgNum.toFixed(1)} mm</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="space-y-1 bg-amber-500/5 p-4 rounded-xl border border-amber-500/10">
                  <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider font-mono block">Catatan Pemeriksaan Tambahan:</span>
                  <p className="text-slate-700 leading-relaxed font-sans text-xs italic">
                    "{selectedScrap.notes || 'Foreman tidak memasukkan catatan tambahan untuk unit ban scrap ini.'}"
                  </p>
                </div>

              </div>

            </div>

            {/* Actions Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex justify-between items-center">
              <span className="text-[10px] text-slate-400 font-mono">
                Autopsi Checker ID: #{selectedScrap.scrapped_by}
              </span>
              <button
                type="button"
                onClick={() => setSelectedScrap(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition-all active:scale-95 cursor-pointer"
              >
                Tutup Dokumen
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
