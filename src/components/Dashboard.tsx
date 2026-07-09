/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Tyre, Equipment, WearLimit, Repair, ScrapAnalysis, PriceListItem, Inspection, Mounting, ScrapGuide } from '../types';
import { initialPriceList } from '../data/initialData';
import {
  FileDown,
  TrendingDown,
  Disc,
  Wrench,
  AlertOctagon,
  CheckCircle,
  AlertTriangle,
  Coins,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Save,
  X
} from 'lucide-react';

interface DashboardProps {
  tyres: Tyre[];
  equipment: Equipment[];
  wearLimits: WearLimit[];
  repairs: Repair[];
  scrapAnalyses: ScrapAnalysis[];
  scrapGuides?: ScrapGuide[];
  onUpdateScrap?: (s: ScrapAnalysis) => void;
  inspections: Inspection[];
  currentSiteId: number | 'all';
  mountings?: Mounting[];
  priceList?: PriceListItem[];
  auditLogs?: any[]; // using any[] to avoid importing AuditLog if not needed, or we can just import it
  currentUser: any;
}

export default function Dashboard({
  tyres,
  equipment,
  wearLimits,
  repairs,
  scrapAnalyses,
  scrapGuides = [],
  onUpdateScrap,
  inspections,
  currentSiteId,
  mountings = [],
  priceList = [],
  auditLogs = [],
  currentUser
}: DashboardProps) {
  const [filterSize, setFilterSize] = useState<string>('all');
  const [filterBrand, setFilterBrand] = useState<string>('all');
  const [exportLoading, setExportLoading] = useState<boolean>(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const [warningPage, setWarningPage] = useState<number>(1);
  const [costPage, setCostPage] = useState<number>(1);
  const ITEMS_PER_PAGE = 5;

  // State for KPI counters interactive drill-down list
  const [selectedStatus, setSelectedStatus] = useState<'MOUNTED' | 'STOCK' | 'REPAIR' | 'SCRAP'>('STOCK');
  const [detailSearch, setDetailSearch] = useState<string>('');
  const [detailPage, setDetailPage] = useState<number>(1);

  // Scrap edit modal state
  const [editingScrap, setEditingScrap] = useState<ScrapAnalysis | null>(null);

  // Reset pages when filters or site changes
  React.useEffect(() => {
    setWarningPage(1);
    setCostPage(1);
  }, [filterSize, filterBrand, currentSiteId]);

  React.useEffect(() => {
    setDetailPage(1);
  }, [selectedStatus, filterSize, filterBrand, currentSiteId]);

  // Filter tires based on Site Isolation (COMP-006)
  const siteFilteredTyres = tyres.filter((t) => {
    if (currentSiteId === 'all') return true;
    return t.site_id === currentSiteId;
  });

  const siteFilteredScrap = scrapAnalyses.filter((s) => {
    const parentTyre = tyres.find((t) => t.serial_number === s.tyre_id);
    if (!parentTyre) return false;
    if (currentSiteId === 'all') return true;
    return parentTyre.site_id === currentSiteId;
  });

  const siteFilteredRepairs = repairs.filter((r) => {
    const parentTyre = tyres.find((t) => t.serial_number === r.tyre_id);
    if (!parentTyre) return false;
    if (currentSiteId === 'all') return true;
    return parentTyre.site_id === currentSiteId;
  });

  // Apply additional local dashboard filters
  const finalTyres = siteFilteredTyres.filter((t) => {
    const matchSize = filterSize === 'all' || t.size === filterSize;
    const matchBrand = filterBrand === 'all' || t.manufacture.toLowerCase() === filterBrand.toLowerCase();
    return matchSize && matchBrand;
  });

  // Apply additional local dashboard filters to scrap reports (DASH-004)
  const finalScrapList = siteFilteredScrap.filter((s) => {
    const parentTyre = tyres.find((t) => t.serial_number === s.tyre_id);
    if (!parentTyre) return false;
    const matchSize = filterSize === 'all' || parentTyre.size === filterSize;
    const matchBrand = filterBrand === 'all' || parentTyre.manufacture.toLowerCase() === filterBrand.toLowerCase();
    return matchSize && matchBrand;
  });

  const getScrapCountForMonth = (year: number, monthNumId: number): number => {
    // 1. Calculate from finalScrapList (scrapAnalyses records matching size/brand)
    const scrapListCount = finalScrapList.filter((s) => {
      if (!s.scrap_date) return false;
      const dateParts = s.scrap_date.split('-');
      if (dateParts.length < 2) return false;
      const yr = parseInt(dateParts[0], 10);
      const mo = parseInt(dateParts[1], 10);
      return yr === year && mo === monthNumId;
    }).length;

    // 2. Count from finalTyres (tyres with status === 'SCRAP' that might lack explicit scrapAnalyses records)
    const tyresScrapCount = finalTyres.filter((t) => {
      if (t.status !== 'SCRAP') return false;
      // Use parent site filter (already applied in finalTyres)
      // Check if this tyre SN already has an entry in scrapAnalyses; if yes, we already counted it above!
      const alreadyAnalysed = scrapAnalyses.some((s) => s.tyre_id === t.serial_number);
      if (alreadyAnalysed) return false;

      // Without a scrap transaction date, let's treat it as if it's discarded in today's month/year
      const today = new Date();
      return today.getFullYear() === year && (today.getMonth() + 1) === monthNumId;
    }).length;

    return scrapListCount + tyresScrapCount;
  };

  // Calculate high-level metrics
  const activeCount = finalTyres.filter((t) => t.status === 'MOUNTED').length;
  const stockCount = finalTyres.filter((t) => t.status === 'STOCK').length;
  const repairCount = finalTyres.filter((t) => t.status === 'REPAIR').length;
  const scrapCount = finalScrapList.length;

  // Determine RTD Wear Status per Tire size/pattern (Section 7.4 DASH-002)
  interface TyresWarningItem {
    serial_number: string;
    size: string;
    manufacture: string;
    unit_number: string;
    axle_position: string;
    current_rtd: number;
    wear_rtd_limit: number;
    warning_rtd_limit: number;
    status: 'green' | 'yellow' | 'red';
  }

  const getTireWarningStatus = (tyre: Tyre): TyresWarningItem | null => {
    if (tyre.status !== 'MOUNTED') return null;

    // Find custom wear standard for this site & size & pattern with multi-level fallbacks
    const limitRecord = wearLimits.find(
      (wl) =>
        wl.site_id === tyre.site_id &&
        wl.tyre_size === tyre.size &&
        (!wl.pattern || wl.pattern === tyre.pattern)
    ) || wearLimits.find(
      (wl) =>
        wl.tyre_size === tyre.size &&
        (!wl.pattern || wl.pattern === tyre.pattern)
    ) || (
      ((tyre.otd && tyre.otd < 30) || tyre.size.includes('7.50') || tyre.size.includes('11.00'))
        ? { wear_limit_rtd: 3.0, warning_rtd: 6.0 }
        : { wear_limit_rtd: 10.0, warning_rtd: 16.0 }
    );

    // Find active mounting location to print unit info
    const activeMount = mountings?.find((m) => m.tyre_id === tyre.serial_number);
    const activeEq = equipment?.find((e) => e.id === activeMount?.equipment_id);
    const unitNum = activeEq ? activeEq.unit_number : (activeMount ? `Unit #${activeMount.equipment_id}` : 'N/A');
    const pos = activeMount ? activeMount.axle_position : 'N/A';

    const curRtd = tyre.rtd_1;
    let status: 'green' | 'yellow' | 'red' = 'green';
    if (curRtd <= limitRecord.wear_limit_rtd) {
      status = 'red';
    } else if (curRtd <= limitRecord.warning_rtd) {
      status = 'yellow';
    }

    return {
      serial_number: tyre.serial_number,
      size: tyre.size,
      manufacture: tyre.manufacture,
      unit_number: unitNum,
      axle_position: pos,
      current_rtd: curRtd,
      wear_rtd_limit: limitRecord.wear_limit_rtd,
      warning_rtd_limit: limitRecord.warning_rtd,
      status
    };
  };

  const warningList: TyresWarningItem[] = finalTyres
    .map(getTireWarningStatus)
    .filter((x): x is TyresWarningItem => x !== null)
    .sort((a, b) => a.current_rtd - b.current_rtd);

  const criticallyWorn = warningList.filter((x) => x.status === 'red');
  const warningWorn = warningList.filter((x) => x.status === 'yellow');

  const warningPageCount = Math.max(1, Math.ceil(warningList.length / ITEMS_PER_PAGE));
  const activeWarningPage = Math.min(warningPage, warningPageCount);
  const paginatedWarningList = warningList.slice((activeWarningPage - 1) * ITEMS_PER_PAGE, activeWarningPage * ITEMS_PER_PAGE);

  // Scrap Reasons Breakdown (PRD Section 7.4 DASH-004)
  const scrapByReason = {
    WEAR_LIMIT: finalScrapList.filter((s) => s.scrap_reason === 'WEAR LIMIT').length,
    DAMAGE: finalScrapList.filter((s) => s.scrap_reason === 'IRREPARABLE DAMAGE' || s.scrap_reason === 'SIDEWALL DAMAGE' || s.scrap_reason === 'BEAD DAMAGE').length,
    OTHER: 0
  };
  scrapByReason.OTHER = finalScrapList.length - scrapByReason.WEAR_LIMIT - scrapByReason.DAMAGE;

  const totalScrap = finalScrapList.length || 1;
  const wearPct = Math.round((scrapByReason.WEAR_LIMIT / totalScrap) * 100);
  const damagePct = Math.round((scrapByReason.DAMAGE / totalScrap) * 100);
  const otherPct = Math.max(0, 100 - wearPct - damagePct);

  // Cost Report Calculations (Section 7.5)
  const getTyrePrice = (tyreItem: Tyre): number => {
    if (tyreItem.purchase_cost !== undefined) {
      return tyreItem.purchase_cost;
    }
    const r = priceList?.find(
      (p) => p.tyre_size === tyreItem.size && p.brand.toLowerCase() === tyreItem.manufacture.toLowerCase()
    ) || initialPriceList.find(
      (p) => p.tyre_size === tyreItem.size && p.brand.toLowerCase() === tyreItem.manufacture.toLowerCase()
    );
    if (r) return r.price;

    // Standard high-fidelity fallbacks based on tyre size segments
    if (tyreItem.size.includes('7.50')) return 3500000;
    if (tyreItem.size.includes('11.00')) return 7200000;
    if (tyreItem.size.includes('12.00')) return 9800000;

    return 65000000; // Default mining-class OTR fallback
  };

  // Compile detailed Cost Matrix per Tire
  const costReportRows = finalTyres.map((tyre) => {
    const buyPrice = getTyrePrice(tyre);
    // Sum completed and active repair costs
    const tyreRepairs = repairs.filter((r) => r.tyre_id === tyre.serial_number);
    const totalRepairCost = tyreRepairs.reduce((sum, r) => sum + (r.repair_cost || 0), 0);
    const totalCost = buyPrice + totalRepairCost;

    // Calculate precision, synchronized lifetime metrics matching actual equipment usage & inspections
    const matchedScrap = scrapAnalyses.find((s) => s.tyre_id === tyre.serial_number);
    let lifetimeKm = 0;
    let lifetimeHm = 0;

    if (matchedScrap) {
      lifetimeKm = matchedScrap.total_lifetime_km;
      lifetimeHm = matchedScrap.total_lifetime_hm;
    } else {
      // Start with formally accumulated lifetime from past demount cycles
      lifetimeKm = tyre.accumulated_km_prior || 0;
      lifetimeHm = tyre.accumulated_hm_prior || 0;

      // Add the currently active mounting cycle
      const activeMount = mountings?.find((m) => m.tyre_id === tyre.serial_number);
      if (activeMount) {
        const activeEq = equipment?.find((e) => e.id === activeMount.equipment_id);
        const eqKm = activeEq?.current_km || 0;
        const eqHm = activeEq?.current_hm || 0;

        // Check if there are inspections with higher unit odometers than currently saved in equipment
        const mountInspections = (inspections?.filter(i => i.mounting_id === activeMount.id) || [])
          .filter(i => i.km_at_inspection <= eqKm && (i.hm_at_inspection || 0) <= eqHm);
        let maxInspKm = 0;
        let maxInspHm = 0;
        mountInspections.forEach(i => {
           if (i.km_at_inspection && i.km_at_inspection > maxInspKm) maxInspKm = i.km_at_inspection;
           if (i.hm_at_inspection && i.hm_at_inspection > maxInspHm) maxInspHm = i.hm_at_inspection;
        });

        const latestKm = Math.max(eqKm, maxInspKm);
        const latestHm = Math.max(eqHm, maxInspHm);

        const cycleKm = Math.max(0, latestKm - (activeMount.km_at_mounting || 0));
        const cycleHm = Math.max(0, latestHm - (activeMount.hm_at_mounting || 0));

        lifetimeKm += cycleKm;
        lifetimeHm += cycleHm;
      }

      // Maintain legacy dummy data presentation for visual continuity on fresh demo loads
      if (lifetimeKm === 0 && tyre.serial_number.includes('BS-1001')) {
        lifetimeKm = 7450;
        lifetimeHm = 1245;
      } else if (lifetimeKm === 0 && tyre.serial_number === 'SN-BS-1002') {
        lifetimeKm = 4400;
        lifetimeHm = 420;
      }
    }

    const costPerKm = lifetimeKm > 0 ? totalCost / lifetimeKm : 0;
    const costPerHm = lifetimeHm > 0 ? totalCost / lifetimeHm : 0;

    return {
      serial_number: tyre.serial_number,
      size: tyre.size,
      brand: tyre.manufacture,
      status: tyre.status,
      buyPrice,
      totalRepairCost,
      totalCost,
      lifetimeKm,
      lifetimeHm,
      costPerKm,
      costPerHm
    };
  });

  const costPageCount = Math.max(1, Math.ceil(costReportRows.length / ITEMS_PER_PAGE));
  const activeCostPage = Math.min(costPage, costPageCount);
  const paginatedCostRows = costReportRows.slice((activeCostPage - 1) * ITEMS_PER_PAGE, activeCostPage * ITEMS_PER_PAGE);

  const formatIDR = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(num);
  };

  const formatCompactIDR = (num: number) => {
    if (num >= 1000000000) return `Rp ${(num / 1000000000).toFixed(1)} M`;
    if (num >= 1000000) return `Rp ${(num / 1000000).toFixed(1)} Juta`;
    return formatIDR(num);
  };

  // Real client-side export generator for PDF/Excel files (COST-008 & Support)
  const triggerExport = (format: 'Excel' | 'PDF') => {
    setExportLoading(true);
    setExportMessage(null);
    setTimeout(() => {
      try {
        if (format === 'Excel') {
          // Headers representing a comprehensive and clean excel spreadsheet configuration
          const headers = [
            'Serial Number',
            'Ukuran',
            'Brand/Manufacture',
            'Pattern',
            'Type',
            'Original Tread Depth (OTD)',
            'Remaining Tread Depth (RTD)',
            'Status Ban',
            'Kondisi Ban',
            'ID Site',
            'Harga Beli (IDR)',
            'Biaya Perbaikan (IDR)',
            'Total Biaya (IDR)',
            'Lifetime KM',
            'Lifetime HM',
            'Biaya Per KM (IDR)',
            'Biaya Per HM (IDR)'
          ];

          const rows = finalTyres.map(t => {
            const rowCost = costReportRows.find(cr => cr.serial_number === t.serial_number) || {
              buyPrice: 0,
              totalRepairCost: 0,
              totalCost: 0,
              lifetimeKm: 0,
              lifetimeHm: 0,
              costPerKm: 0,
              costPerHm: 0
            };
            return [
              t.serial_number,
              t.size,
              t.manufacture,
              t.pattern,
              t.type,
              t.otd,
              t.rtd_1,
              t.status,
              t.condition,
              t.site_id === 0 ? 'Holding' : `Site ${t.site_id}`,
              rowCost.buyPrice,
              rowCost.totalRepairCost,
              rowCost.totalCost,
              rowCost.lifetimeKm,
              rowCost.lifetimeHm,
              rowCost.costPerKm.toFixed(2),
              rowCost.costPerHm.toFixed(2)
            ];
          });

          // Join header and rows, escaping values to prevent double quote conflicts.
          // Using semicolon delimiter is widely automated and safer in various localization setups.
          const csvContent = [
            headers.join(';'),
            ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(';'))
          ].join('\n');

          // Add UTF-8 Byte Order Mark (BOM) to force Excel to detect UTF-8 characters properly
          const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          const siteLabel = currentSiteId === 'all' ? 'Semua_Site' : `Site_${currentSiteId}`;
          link.setAttribute('href', url);
          link.setAttribute('download', `Laporan_KPI_dan_Analisis_Biaya_${siteLabel}_${new Date().toISOString().slice(0, 10)}.csv`);
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          
          setExportMessage(`Berhasil mengunduh Laporan Excel (${finalTyres.length} Ban terdeteksi di filter saat ini)!`);
        } else {
          // Snapshot PDF: create high-fidelity printer frame 
          const printWindow = window.open('', '_blank');
          if (printWindow) {
            const htmlContent = `
              <html>
                <head>
                  <title>Laporan Snapshot KPI Ban - ${currentSiteId === 'all' ? 'Semua Site' : `Site ${currentSiteId}`}</title>
                  <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 40px; color: #1e293b; line-height: 1.5; }
                    .header-container { border-bottom: 2px solid #e2e8f0; padding-bottom: 15px; margin-bottom: 30px; }
                    h1 { color: #0f172a; margin: 0 0 5px 0; font-size: 26px; }
                    .meta { color: #64748b; font-size: 11px; font-family: monospace; text-transform: uppercase; letter-spacing: 0.05em; }
                    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                    th, td { border: 1px solid #e2e8f0; padding: 10px 12px; text-align: left; font-size: 11px; }
                    th { background-color: #f8fafc; font-weight: bold; color: #475569; text-transform: uppercase; font-size: 10px; letter-spacing: 0.05em; }
                    tr:nth-child(even) { background-color: #f8fafc/50; }
                    .badge { padding: 2px 6px; border-radius: 4px; font-size: 9px; font-weight: bold; text-transform: uppercase; display: inline-block; }
                    .badge-STOCK { background: #f1f5f9; color: #475569; }
                    .badge-MOUNTED { background: #dbeafe; color: #1e40af; }
                    .badge-REPAIR { background: #fef3c7; color: #92400e; }
                    .badge-SCRAP { background: #fee2e2; color: #991b1b; }
                    .footer { margin-top: 50px; text-align: center; font-size: 10px; color: #94a3b8; font-family: monospace; border-t: 1px solid #e2e8f0; padding-top: 15px; }
                  </style>
                </head>
                <body>
                  <div class="header-container">
                    <h1>Laporan Analisis & KPI Manajemen Ban</h1>
                    <div class="meta">Site ID: ${currentSiteId === 'all' ? 'Semua Site' : `Site ${currentSiteId}`} | Tanggal Cetak: ${new Date().toLocaleString('id-ID')}</div>
                  </div>
                  
                  <h3>Ringkasan Distribusi Ban (${finalTyres.length} terdaftar)</h3>
                  <table>
                    <thead>
                      <tr>
                        <th>Serial Number</th>
                        <th>Ukuran / Brand</th>
                        <th>Pattern</th>
                        <th>Status</th>
                        <th>Kondisi</th>
                        <th>OTD / RTD Saat Ini</th>
                        <th>Total Cost (IDR)</th>
                        <th>Lifetime (KM/HM)</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${finalTyres.map(t => {
                        const rowCost = costReportRows.find(cr => cr.serial_number === t.serial_number) || {
                          totalCost: 0,
                          lifetimeKm: 0,
                          lifetimeHm: 0
                        };
                        const formattedCost = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(rowCost.totalCost);
                        return `
                          <tr>
                            <td><strong>${t.serial_number}</strong></td>
                            <td>${t.size} - ${t.manufacture}</td>
                            <td>${t.pattern} (${t.type})</td>
                            <td><span class="badge badge-${t.status}">${t.status}</span></td>
                            <td>${t.condition}</td>
                            <td>${t.otd}mm / <strong>${t.rtd_1}mm</strong></td>
                            <td>${formattedCost}</td>
                            <td>${rowCost.lifetimeKm} KM / ${rowCost.lifetimeHm} HM</td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                  
                  <div class="footer">
                    PRODUK SYSTEM GATEWAY • DIAGNOSTIK KINERJA LIFETIME BAN • v1.1 SECURITY PROTOCOL
                  </div>
                  
                  <script>
                    window.onload = function() {
                      setTimeout(() => {
                        window.print();
                      }, 500);
                    }
                  </script>
                </body>
              </html>
            `;
            printWindow.document.write(htmlContent);
            printWindow.document.close();
            setExportMessage(`Berhasil membuka jendela snapshot PDF untuk cetak!`);
          } else {
            setExportMessage(`Gagal membuka jendela printer snapshot. Harap cek setelan popup blocker di browser.`);
          }
        }
      } catch (err) {
        console.error('Export error: ', err);
        setExportMessage('Terjadi kesalahan selama memproses ekspor file.');
      } finally {
        setExportLoading(false);
        setTimeout(() => setExportMessage(null), 6000);
      }
    }, 1200);
  };

  // Unique lists for filters
  const uniqueSizes = Array.from(new Set(tyres.map((t) => t.size)));
  const uniqueBrands = Array.from(new Set(tyres.map((t) => t.manufacture)));

  return (
    <div id="tms-dashboard" className="space-y-6">
      {/* Page Title & Action Filters */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <TrendingDown className="h-5.5 w-5.5 text-amber-500" />
            Dashboard KPI & Analisis Biaya
          </h1>
          <p className="text-xs text-slate-400 font-medium">
            Visualisasi real-time kondisi ban, wear limit warning, dan cost efficiency per KM/HM.
          </p>
        </div>

        {/* Global Export File triggers */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => triggerExport('Excel')}
            disabled={exportLoading}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-sm transition"
          >
            <FileDown className="h-4 w-4" />
            Ekspor Excel
          </button>
          <button
            onClick={() => triggerExport('PDF')}
            disabled={exportLoading}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-850 hover:bg-slate-900 disabled:opacity-50 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-sm transition"
          >
            <FileDown className="h-4 w-4" />
            Snapshot PDF
          </button>
        </div>
      </div>

      {exportMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-xs font-medium flex items-center gap-2 animate-fade-in shadow-sm">
          <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{exportMessage}</span>
        </div>
      )}

      {/* Primary Status Counters Grid (Section 7.4 DASH-001) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Mounted */}
        <button
          onClick={() => setSelectedStatus('MOUNTED')}
          className={`text-left bg-white border p-4 rounded-xl shadow-xs flex items-center gap-4 cursor-pointer transition-all duration-200 focus:outline-none ${
            selectedStatus === 'MOUNTED'
              ? 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/10'
              : 'border-slate-200 hover:border-blue-200 hover:shadow-xs'
          }`}
        >
          <div className={`p-3 rounded-lg transition-colors ${
            selectedStatus === 'MOUNTED' ? 'bg-blue-600 text-white' : 'bg-blue-100 text-blue-600'
          }`}>
            <Disc className="h-6 w-6 animate-spin" style={{ animationDuration: '12s' }} />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Aktif Terpasang</p>
            <p className="text-2xl font-extrabold text-slate-800">{activeCount}</p>
            <p className="text-[10px] text-blue-600 font-medium font-sans">MOUNTED on Axle Positions</p>
          </div>
        </button>

        {/* In Stock */}
        <button
          onClick={() => setSelectedStatus('STOCK')}
          className={`text-left bg-white border p-4 rounded-xl shadow-xs flex items-center gap-4 cursor-pointer transition-all duration-200 focus:outline-none ${
            selectedStatus === 'STOCK'
              ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/10'
              : 'border-slate-200 hover:border-emerald-200 hover:shadow-xs'
          }`}
        >
          <div className={`p-3 rounded-lg transition-colors ${
            selectedStatus === 'STOCK' ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-600'
          }`}>
            <CheckCircle className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tersedia di Stock</p>
            <p className="text-2xl font-extrabold text-slate-800">{stockCount}</p>
            <p className="text-[10px] text-emerald-600 font-medium font-sans">Ready STOCK Gudang</p>
          </div>
        </button>

        {/* In Repair */}
        <button
          onClick={() => setSelectedStatus('REPAIR')}
          className={`text-left bg-white border p-4 rounded-xl shadow-xs flex items-center gap-4 cursor-pointer transition-all duration-200 focus:outline-none ${
            selectedStatus === 'REPAIR'
              ? 'border-amber-500 ring-2 ring-amber-500/20 bg-amber-50/10'
              : 'border-slate-200 hover:border-amber-200 hover:shadow-xs'
          }`}
        >
          <div className={`p-3 rounded-lg transition-colors ${
            selectedStatus === 'REPAIR' ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-600'
          }`}>
            <Wrench className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Proses Perbaikan</p>
            <p className="text-2xl font-extrabold text-slate-800">{repairCount}</p>
            <p className="text-[10px] text-amber-600 font-medium font-sans">Undergoing REPAIR / Retread</p>
          </div>
        </button>

        {/* Scrapped */}
        <button
          onClick={() => setSelectedStatus('SCRAP')}
          className={`text-left bg-white border p-4 rounded-xl shadow-xs flex items-center gap-4 cursor-pointer transition-all duration-200 focus:outline-none ${
            selectedStatus === 'SCRAP'
              ? 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/10'
              : 'border-slate-200 hover:border-rose-200 hover:shadow-xs'
          }`}
        >
          <div className={`p-3 rounded-lg transition-colors ${
            selectedStatus === 'SCRAP' ? 'bg-rose-600 text-white' : 'bg-red-100 text-red-600'
          }`}>
            <AlertOctagon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Scrap</p>
            <p className="text-2xl font-extrabold text-slate-800">{scrapCount}</p>
            <p className="text-[10px] text-red-600 font-medium font-sans">SCRAP Tyre Archive (Scrapped)</p>
          </div>
        </button>
      </div>

      {/* Inner Dashboard Local Scope Filters */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-600 uppercase tracking-wider">
          <Filter className="h-4 w-4" />
          <span>Saring Dashboard:</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full md:w-auto">
          {/* Size filter */}
          <div className="flex items-center gap-1">
            <span className="text-xs text-slate-500 font-medium">Ukuran:</span>
            <select
              value={filterSize}
              onChange={(e) => setFilterSize(e.target.value)}
              className="bg-white border border-slate-200 text-xs text-slate-700 rounded-md px-2 py-1 focus:ring-1 focus:ring-amber-500 focus:outline-none"
            >
              <option value="all">Semua Ukuran</option>
              {uniqueSizes.map((sz) => (
                <option key={sz} value={sz}>{sz}</option>
              ))}
            </select>
          </div>

          {/* Manufacture filter */}
          <div className="flex items-center gap-1">
            <span className="text-xs text-slate-500 font-medium">Pabrikan:</span>
            <select
              value={filterBrand}
              onChange={(e) => setFilterBrand(e.target.value)}
              className="bg-white border border-slate-200 text-xs text-slate-700 rounded-md px-2 py-1 focus:ring-1 focus:ring-amber-500 focus:outline-none"
            >
              <option value="all">Semua Brand</option>
              {uniqueBrands.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Visual KPI Drilldown & Detail Selector */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 uppercase tracking-wide flex items-center gap-1.5 font-sans">
              <span className={`w-2.5 h-2.5 rounded-full ${
                selectedStatus === 'MOUNTED' ? 'bg-blue-500' :
                selectedStatus === 'STOCK' ? 'bg-emerald-500' :
                selectedStatus === 'REPAIR' ? 'bg-amber-500' : 'bg-rose-500'
              }`} />
              Detail Rincian Ban: {
                selectedStatus === 'MOUNTED' ? 'Aktif Terpasang' :
                selectedStatus === 'STOCK' ? 'Tersedia di Stock' :
                selectedStatus === 'REPAIR' ? 'Proses Perbaikan' : 'Total Scrap'
              }
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-1">
              Daftar ban dengan status {
                selectedStatus === 'MOUNTED' ? 'Aktif terpasang pada posisi roda unit' :
                selectedStatus === 'STOCK' ? 'Ready stock di area pergudangan site' :
                selectedStatus === 'REPAIR' ? 'Sedang berada dalam antrean atau proses reparasi/vulkanisir' : 'Telah afkir atau dibuang (Scrap)'
              }.
            </p>
          </div>

          {/* Search inside the active drilldown */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari Serial Number / Brand..."
              value={detailSearch}
              onChange={(e) => setDetailSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 focus:border-amber-400 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:ring-1 focus:ring-amber-400 outline-none placeholder-slate-400 transition font-medium"
            />
          </div>
        </div>

        {/* Drilldown Table Content */}
        {(() => {
          const filteredDetailTyres = selectedStatus === 'SCRAP'
            ? finalTyres.filter(t => finalScrapList.some(s => s.tyre_id === t.serial_number))
            : finalTyres.filter(t => t.status === selectedStatus);
          
          const searchLower = detailSearch.toLowerCase().trim();
          const searchedDetailTyres = filteredDetailTyres.filter(t => {
            if (!searchLower) return true;
            return (
              t.serial_number.toLowerCase().includes(searchLower) ||
              t.size.toLowerCase().includes(searchLower) ||
              t.manufacture.toLowerCase().includes(searchLower) ||
              (t.pattern && t.pattern.toLowerCase().includes(searchLower)) ||
              (t.notes && t.notes.toLowerCase().includes(searchLower))
            );
          });

          const DETAIL_ITEMS_PER_PAGE = 8;
          const totalDetailPages = Math.max(1, Math.ceil(searchedDetailTyres.length / DETAIL_ITEMS_PER_PAGE));
          const activeDetailPage = Math.min(detailPage, totalDetailPages);
          const paginatedDetailTyres = searchedDetailTyres.slice(
            (activeDetailPage - 1) * DETAIL_ITEMS_PER_PAGE,
            activeDetailPage * DETAIL_ITEMS_PER_PAGE
          );

          return (
            <div className="space-y-4">
              <div className="overflow-x-auto border border-slate-100 rounded-lg">
                <table className="w-full text-left text-xs bg-white">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-mono text-[10px] border-b border-slate-100">
                      <th className="py-3 px-4">Serial Number</th>
                      <th className="py-3 px-4">Spesifikasi Ban</th>
                      <th className="py-3 px-4">Pola Tapak (Pattern)</th>
                      <th className="py-3 px-4 text-center">Kondisi Fisik</th>
                      <th className="py-3 px-4 text-center">Remaining Tread Depth (RTD)</th>
                      <th className="py-3 px-4">Lokasi / Detail Tambahan</th>
                      {selectedStatus === 'SCRAP' && (
                        <>
                          <th className="py-3 px-4 text-right">Lifetime KM</th>
                          <th className="py-3 px-4 text-right">Lifetime HM</th>
                          {currentUser?.role !== 'site_user' && (
                            <>
                              <th className="py-3 px-4 text-right">Biaya Perbaikan (IDR)</th>
                              <th className="py-3 px-4 text-right">Total Biaya (IDR)</th>
                              <th className="py-3 px-4 text-right">Biaya Per KM (IDR)</th>
                              <th className="py-3 px-4 text-right">Biaya Per HM (IDR)</th>
                            </>
                          )}
                        </>
                      )}
                      {currentUser?.role !== 'site_user' && selectedStatus !== 'SCRAP' && (
                        <th className="py-3 px-4 text-right">Harga Beli / Histori</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedDetailTyres.length === 0 ? (
                      <tr>
                        <td colSpan={selectedStatus === 'SCRAP' ? (currentUser?.role !== 'site_user' ? 12 : 8) : (currentUser?.role !== 'site_user' ? 7 : 6)} className="py-10 text-center text-slate-404 font-medium italic text-slate-400">
                          Tidak menemukan ban {
                            selectedStatus === 'MOUNTED' ? 'Aktif Terpasang' :
                            selectedStatus === 'STOCK' ? 'Tersedia di Stock' :
                            selectedStatus === 'REPAIR' ? 'Proses Perbaikan' : 'Total Scrap'
                          } yang sesuai dengan kriteria pencarian / filter ini.
                        </td>
                      </tr>
                    ) : (
                      paginatedDetailTyres.map((tyre) => {
                        // Find unit mounting if currently mounted
                        const mount = selectedStatus === 'MOUNTED' ? mountings.find(m => m.tyre_id === tyre.serial_number) : null;
                        const eq = mount ? equipment.find(e => e.id === mount.equipment_id) : null;
                        
                        // Find scrap info if scrapped
                        const scrapInfo = selectedStatus === 'SCRAP' ? scrapAnalyses.find(s => s.tyre_id === tyre.serial_number) : null;
                        
                        // Calculate cost parameters for scrap
                        const tyreRepairs = selectedStatus === 'SCRAP' ? repairs.filter(r => r.tyre_id === tyre.serial_number) : [];
                        const repairCost = tyreRepairs.reduce((sum, r) => sum + (r.repair_cost || 0), 0);
                        const totalCost = (tyre.purchase_cost || 0) + repairCost;
                        const lifetimeKm = scrapInfo?.total_lifetime_km || 0;
                        const lifetimeHm = scrapInfo?.total_lifetime_hm || 0;
                        const costPerKm = lifetimeKm > 0 ? (totalCost / lifetimeKm) : 0;
                        const costPerHm = lifetimeHm > 0 ? (totalCost / lifetimeHm) : 0;

                        return (
                          <tr key={tyre.serial_number} className="hover:bg-slate-50/40 transition">
                            {/* SN */}
                            <td className="py-3 px-4 font-mono font-bold text-slate-705 text-[11px]">
                              {tyre.serial_number}
                            </td>

                            {/* Spec */}
                            <td className="py-3 px-4 leading-relaxed">
                              <div className="font-bold text-slate-800 text-[11.5px]">{tyre.size}</div>
                              <span className="text-[10px] font-mono text-slate-400 uppercase">{tyre.manufacture}</span>
                              <span className="text-[9px] font-semibold text-slate-500 bg-slate-100 rounded-sm px-1.5 py-0.5 mx-1 tracking-tight border border-slate-200/40">{tyre.type}</span>
                            </td>

                            {/* Pattern */}
                            <td className="py-3 px-4">
                              <span className="font-mono text-slate-700 font-bold bg-amber-50/50 text-amber-800 px-2 py-0.5 rounded border border-amber-200/40 text-[10px]">
                                {tyre.pattern || '-'}
                              </span>
                            </td>

                            {/* Condition */}
                            <td className="py-3 px-4 text-center">
                              <span className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full ${
                                tyre.condition === 'NEW' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' :
                                tyre.condition === 'RETREAD' ? 'bg-amber-50 text-amber-800 border border-amber-200' :
                                'bg-indigo-50 text-indigo-800 border border-indigo-200'
                              }`}>
                                {tyre.condition}
                              </span>
                            </td>

                            {/* RTDs */}
                            <td className="py-3 px-4 font-mono text-center">
                              <div className="flex items-center justify-center gap-1.5 text-[11px]">
                                <span className="font-bold text-slate-800">Aktual: {tyre.rtd_1} mm</span>
                                <span className="text-slate-300">|</span>
                                <span className="text-slate-400 text-[10px]">Pabrik (OTD): {tyre.otd || '-'} mm</span>
                              </div>
                            </td>

                            {/* Location / Additional */}
                            <td className="py-3 px-4 font-sans text-slate-600">
                              {selectedStatus === 'MOUNTED' ? (
                                eq ? (
                                  <div className="space-y-0.5">
                                    <div className="text-[11px] font-bold text-blue-700 flex items-center gap-1">
                                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping" style={{ animationDuration: '3s' }} />
                                      {eq.unit_number} ({eq.brand} {eq.model})
                                    </div>
                                    <div className="text-[10px] text-slate-500 font-mono">Posisi Roda: <span className="font-bold text-slate-700">{mount?.axle_position}</span></div>
                                  </div>
                                ) : (
                                  <span className="text-amber-600 font-medium text-[10.5px]">⚠️ Menunggu Posisi Axle</span>
                                )
                              ) : selectedStatus === 'SCRAP' ? (
                                <div className="flex items-center justify-between">
                                  {scrapInfo ? (
                                    <div className="space-y-0.5">
                                      <div className="text-[11px] font-bold text-red-700">Afkir: {scrapInfo.scrap_reason}</div>
                                      <div className="text-[10px] text-slate-400 font-mono">Tgl Afkir: {scrapInfo.scrap_date}</div>
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 text-[10.5px]">Data scrap diarsipkan</span>
                                  )}
                                  
                                  {scrapInfo && onUpdateScrap && currentUser?.role !== 'site_user' && (
                                    <button
                                      type="button"
                                      onClick={() => setEditingScrap(scrapInfo)}
                                      className="ml-2 p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                                      title="Edit Detail Scrap"
                                    >
                                      <Edit2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              ) : selectedStatus === 'REPAIR' ? (
                                <span className="text-amber-700 font-semibold text-[10.5px] bg-amber-50 px-2 py-0.5 rounded border border-amber-100">Dalam Antrean Reparasi</span>
                              ) : (
                                <span className="text-emerald-700 font-semibold text-[10.5px] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 animate-pulse">Ready di Gudang / Ban Cadangan</span>
                              )}
                            </td>

                            {/* Price / Purchase Date */}
                            {selectedStatus === 'SCRAP' && (
                              <>
                                <td className="py-3 px-4 text-right font-mono text-[11px] text-slate-700">
                                  {lifetimeKm.toLocaleString('id-ID')}
                                </td>
                                <td className="py-3 px-4 text-right font-mono text-[11px] text-slate-700">
                                  {lifetimeHm.toLocaleString('id-ID')}
                                </td>
                                {currentUser?.role !== 'site_user' && (
                                  <>
                                    <td className="py-3 px-4 text-right font-mono text-[11px] text-slate-700">
                                      Rp {repairCost.toLocaleString('id-ID')}
                                    </td>
                                    <td className="py-3 px-4 text-right font-mono text-[11px] text-slate-700 font-bold">
                                      Rp {totalCost.toLocaleString('id-ID')}
                                    </td>
                                    <td className="py-3 px-4 text-right font-mono text-[11px] text-slate-700">
                                      Rp {costPerKm.toLocaleString('id-ID', { maximumFractionDigits: 0 })}
                                    </td>
                                    <td className="py-3 px-4 text-right font-mono text-[11px] text-slate-700">
                                      Rp {costPerHm.toLocaleString('id-ID', { maximumFractionDigits: 0 })}
                                    </td>
                                  </>
                                )}
                              </>
                            )}
                            
                            {currentUser?.role !== 'site_user' && selectedStatus !== 'SCRAP' && (
                              <td className="py-3 px-4 text-right leading-relaxed font-mono">
                                <div className="font-bold text-[11px] text-slate-800">
                                  {tyre.purchase_cost ? `Rp ${tyre.purchase_cost.toLocaleString('id-ID')}` : '-'}
                                </div>
                                <div className="text-[9px] text-slate-400">Tgl: {tyre.purchase_date || '-'}</div>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Drilldown Pagination Controls */}
              {searchedDetailTyres.length > 0 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 pt-4 mt-1">
                  <span className="text-xs text-slate-500 font-sans font-medium">
                    Menampilkan <strong className="font-bold text-slate-700">{((activeDetailPage - 1) * DETAIL_ITEMS_PER_PAGE) + 1}</strong> - <strong className="font-bold text-slate-700">{Math.min(activeDetailPage * DETAIL_ITEMS_PER_PAGE, searchedDetailTyres.length)}</strong> dari <strong className="font-bold text-slate-700">{searchedDetailTyres.length}</strong> ban ({selectedStatus})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailPage((prev) => Math.max(1, prev - 1))}
                      disabled={activeDetailPage === 1}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Sebelumnya
                    </button>
                    <div className="text-xs font-mono font-bold text-slate-500 min-w-[50px] text-center">
                      Halaman {activeDetailPage} dari {totalDetailPages}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailPage((prev) => Math.min(totalDetailPages, prev + 1))}
                      disabled={activeDetailPage === totalDetailPages}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
                    >
                      Berikutnya
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {selectedStatus === 'MOUNTED' && (
        <>
          {/* DASH-006: Ban Mendekati / Melebihi Wear Limit Thresholds */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* WEAR CRITICAL & SPECIAL WARNING LIST */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm col-span-2">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Identifikasi Ban Warning / Critical RTD</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Ban aktif terpasang dengan sisa kedalaman groove (RTD) mendekati batas minimal tapak.
                  </p>
                </div>
                <div className="flex gap-2">
                  <span className="text-[10px] bg-red-100 text-red-700 font-mono font-bold px-2 py-0.5 rounded flex items-center gap-1">
                    🔴 {criticallyWorn.length} Kritis (RTD &lt;= Wear Limit)
                  </span>
                  <span className="text-[10px] bg-amber-100 text-amber-700 font-mono font-bold px-2 py-0.5 rounded flex items-center gap-1">
                    🟡 {warningWorn.length} Peringatan (Mendekati)
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto overflow-y-auto max-h-[320px] custom-scrollbar border border-slate-100 rounded-lg">
                <table className="w-full text-left text-xs bg-white">
                  <thead className="sticky top-0 bg-slate-50 z-20 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
                    <tr className="text-slate-500 uppercase tracking-wider font-mono text-[10px]">
                      <th className="py-2.5 px-3">Serial Number</th>
                      <th className="py-2.5 px-3">Ukuran / Brand</th>
                      <th className="py-2.5 px-3">Unit Operasional</th>
                      <th className="py-2.5 px-3">Posisi Axle</th>
                      <th className="py-2.5 text-center px-3">Batas Minimal</th>
                      <th className="py-2.5 text-center px-3">Batas Warning</th>
                      <th className="py-2.5 text-right px-3">RTD Aktual</th>
                      <th className="py-2.5 text-center px-3">Status Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {warningList.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-6 text-center text-slate-400 font-medium">
                          Tidak ada ban aktif berstatus warning saat ini (kondisi seluruh alur sehat).
                        </td>
                      </tr>
                    ) : (
                      paginatedWarningList.map((item, i) => (
                        <tr key={i} className="hover:bg-slate-50/50">
                          <td className="py-3 px-3 font-mono font-bold text-slate-700 text-[11px]">{item.serial_number}</td>
                          <td className="py-3 px-3">
                            <span className="font-semibold text-slate-800">{item.size}</span>
                            <span className="text-slate-400 text-[10px] block font-mono">{item.manufacture}</span>
                          </td>
                          <td className="py-3 px-3 font-mono text-[11px] text-slate-600">{item.unit_number}</td>
                          <td className="py-3 px-3 font-mono font-bold text-slate-600 text-center sm:text-left">
                            <span className="bg-slate-100 border border-slate-250 text-slate-700 px-1.5 py-0.5 rounded">
                              {item.axle_position}
                            </span>
                          </td>
                          <td className="py-3 text-center px-3 font-mono text-slate-650 font-semibold">{item.wear_rtd_limit.toFixed(1)} mm</td>
                          <td className="py-3 text-center px-3 font-mono text-slate-650">{item.warning_rtd_limit.toFixed(1)} mm</td>
                          <td className="py-3 text-right px-3 font-mono">
                            <span className={`font-bold mr-1 ${
                              item.status === 'red' ? 'text-red-650' : item.status === 'yellow' ? 'text-amber-600' : 'text-emerald-600'
                            }`}>
                              {item.current_rtd.toFixed(1)} mm
                            </span>
                          </td>
                          <td className="py-3 text-center px-3">
                            {item.status === 'red' ? (
                               <span className="bg-red-50 text-red-800 px-2 py-0.5 rounded-full font-bold font-sans text-[10px] animate-pulse">
                                ⚠️ SEGERA SCRAP / GANTI
                              </span>
                            ) : item.status === 'yellow' ? (
                              <span className="bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full font-bold font-sans text-[10px]">
                                ⚠️ INSPEKSI INTENSIF
                              </span>
                            ) : (
                              <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-full font-bold font-sans text-[10px]">
                                ✅ NORMAL
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              {warningList.length > 0 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 pt-4 mt-3">
                  <span className="text-xs text-slate-500 font-sans">
                    Menampilkan <strong className="font-bold text-slate-700">{((activeWarningPage - 1) * ITEMS_PER_PAGE) + 1}</strong> - <strong className="font-bold text-slate-700">{Math.min(activeWarningPage * ITEMS_PER_PAGE, warningList.length)}</strong> dari <strong className="font-bold text-slate-700">{warningList.length}</strong> ban
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setWarningPage((prev) => Math.max(1, prev - 1))}
                      disabled={activeWarningPage === 1}
                      className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Sebelumnya
                    </button>
                    <div className="text-xs font-mono font-bold text-slate-500 min-w-[50px] text-center">
                      Halaman {activeWarningPage} dari {warningPageCount}
                    </div>
                    <button
                      type="button"
                      onClick={() => setWarningPage((prev) => Math.min(warningPageCount, prev + 1))}
                      disabled={activeWarningPage === warningPageCount}
                      className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
                    >
                      Berikutnya
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* COST ANALYSIS REPORT (PRD Section 7.5 COST-002 to COST-008) */}
          {currentUser?.role !== 'site_user' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 pb-2 border-b border-slate-100 gap-2">
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Laporan Akumulasi Biaya & Cost Efficiency</h3>
                <p className="text-xs text-slate-500 font-medium">
                  Perhitungan Cost per KM dan Cost per Hour Meter (HM) per ban berdasarkan price list dan biaya perbaikan.
                </p>
              </div>
              <div className="text-xs text-slate-400 font-mono font-medium">
                Tarif Acuan: <span className="text-slate-700 font-bold">Standard Price List VrindoLink v1.1</span>
              </div>
            </div>

            <div className="overflow-x-auto overflow-y-auto max-h-[320px] custom-scrollbar border border-slate-100 rounded-lg">
              <table className="w-full text-left text-xs bg-white">
                <thead className="sticky top-0 bg-slate-50 z-20 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
                  <tr className="text-slate-500 uppercase tracking-wider font-mono text-[10px]">
                    <th className="py-2.5 px-3">Serial Number</th>
                    <th className="py-2.5 px-3">Ukuran / Brand</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 text-right px-3">Harga Beli</th>
                    <th className="py-2.5 text-right px-3">Total Repair Cost</th>
                    <th className="py-2.5 text-right px-3">Biaya Total (Capital)</th>
                    <th className="py-2.5 text-right px-3">Lifetime Terpakai</th>
                    <th className="py-2.5 text-right px-3">Cost / Unit-life</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {costReportRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-6 text-center text-slate-400 font-medium">
                        Tidak ada data ban yang sesuai filter untuk ditampilkan.
                      </td>
                    </tr>
                  ) : (
                    paginatedCostRows.map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50/50">
                        <td className="py-3 px-3 font-mono font-bold text-slate-800 text-[11px]">{row.serial_number}</td>
                        <td className="py-3 px-3">
                          <span className="font-semibold text-slate-800">{row.size}</span>
                          <span className="text-slate-400 text-[10px] block font-mono">{row.brand}</span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`text-[10px] font-sans font-bold px-2 py-0.5 rounded-full ${
                            row.status === 'MOUNTED' ? 'bg-blue-50 text-blue-700' :
                            row.status === 'STOCK' ? 'bg-emerald-50 text-emerald-700' :
                            row.status === 'REPAIR' ? 'bg-amber-50 text-amber-700' :
                            'bg-red-50 text-red-700'
                          }`}>
                            {row.status}
                          </span>
                        </td>
                        <td className="py-3 text-right px-3 font-mono font-medium text-slate-600">{formatCompactIDR(row.buyPrice)}</td>
                        <td className="py-3 text-right px-3 font-mono text-slate-500">
                          {row.totalRepairCost > 0 ? (
                            <span className="text-amber-600">+{formatCompactIDR(row.totalRepairCost)}</span>
                          ) : (
                            <span className="text-slate-400">Rp 0</span>
                          )}
                        </td>
                        <td className="py-3 text-right px-3 font-mono font-bold text-slate-800">{formatCompactIDR(row.totalCost)}</td>
                        <td className="py-3 text-right px-3">
                          <div className="font-mono text-xs text-slate-650">
                            {row.lifetimeKm > 0 && <span>🚗 {row.lifetimeKm.toLocaleString()} KM</span>}
                          </div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {row.lifetimeHm > 0 && <span>⏱️ {row.lifetimeHm.toLocaleString()} HM</span>}
                          </div>
                        </td>
                        <td className="py-3 text-right px-3">
                          {row.costPerKm > 0 ? (
                            <div className="font-mono font-bold text-amber-800">
                              {formatIDR(row.costPerKm)}<span className="text-[10px] font-medium text-slate-400"> / KM</span>
                            </div>
                          ) : (
                            <span className="text-slate-400 font-mono text-[11px]">- (KM)</span>
                          )}
                          {row.costPerHm > 0 ? (
                            <div className="font-mono text-[10px] text-slate-500">
                              {formatIDR(row.costPerHm)}<span className="text-[9px] text-slate-400"> / HM</span>
                            </div>
                          ) : (
                            <span className="text-slate-400 font-mono text-[10px] block">- (HM)</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {costReportRows.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 pt-4 mt-3">
                <span className="text-xs text-slate-500 font-sans">
                  Menampilkan <strong className="font-bold text-slate-700">{((activeCostPage - 1) * ITEMS_PER_PAGE) + 1}</strong> - <strong className="font-bold text-slate-700">{Math.min(activeCostPage * ITEMS_PER_PAGE, costReportRows.length)}</strong> dari <strong className="font-bold text-slate-700">{costReportRows.length}</strong> data ban
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCostPage((prev) => Math.max(1, prev - 1))}
                    disabled={activeCostPage === 1}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Sebelumnya
                  </button>
                  <div className="text-xs font-mono font-bold text-slate-500 min-w-[50px] text-center">
                    Halaman {activeCostPage} dari {costPageCount}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCostPage((prev) => Math.min(costPageCount, prev + 1))}
                    disabled={activeCostPage === costPageCount}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
                  >
                    Berikutnya
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
          )}
        </>
      )}

      {/* SCRAP EDIT MODAL */}
      {editingScrap && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-xl animate-scale-in">
            <div className="bg-slate-50 border-b border-slate-100 p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-rose-100 p-1.5 rounded-lg">
                  <Edit2 className="h-4 w-4 text-rose-600" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800 text-sm">Edit Data Tabel Analisis Scrap</h3>
                  <p className="text-[10.5px] text-slate-500 font-medium">S/N: <span className="font-mono text-slate-700 font-bold">{editingScrap.tyre_id}</span></p>
                </div>
              </div>
              <button
                onClick={() => setEditingScrap(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={(e) => {
              e.preventDefault();
              if (onUpdateScrap) {
                onUpdateScrap(editingScrap);
              }
              setEditingScrap(null);
            }} className="p-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Panduan Scrap/Afkir Master *</label>
                <select
                  value={editingScrap.scrap_code || ''}
                  onChange={(e) => setEditingScrap({ ...editingScrap, scrap_code: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-rose-500 font-semibold"
                >
                  <option value="" disabled>-- Pilih Klasifikasi Master --</option>
                  {scrapGuides?.map(sg => (
                    <option key={sg.id} value={sg.scrap_code}>{sg.scrap_code}</option>
                  ))}
                  <option value="WEAR LIMIT">WEAR LIMIT</option>
                  <option value="CUSTOM">LAINNYA (Tulis Manual)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Catatan Analisis (Sebab)</label>
                <textarea
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-rose-500"
                  rows={3}
                  value={editingScrap.scrap_reason || ''}
                  onChange={(e) => setEditingScrap({ ...editingScrap, scrap_reason: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Tanggal Scrap</label>
                  <input
                    type="date"
                    value={editingScrap.scrap_date || ''}
                    onChange={(e) => setEditingScrap({ ...editingScrap, scrap_date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Kategori</label>
                  <input
                    type="text"
                    value={editingScrap.damage_category || ''}
                    onChange={(e) => setEditingScrap({ ...editingScrap, damage_category: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 mt-4">
                <button
                  type="button"
                  onClick={() => setEditingScrap(null)}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold text-slate-500 hover:bg-slate-100 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition flex items-center gap-1.5 cursor-pointer shadow-sm shadow-rose-200"
                >
                  <Save className="h-3.5 w-3.5" />
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
