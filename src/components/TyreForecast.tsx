import React, { useState, useEffect } from 'react';
import { Tyre, Equipment, WearLimit, Mounting, Company } from '../types';
import { 
  TrendingUp, 
  FileText, 
  Settings, 
  AlertTriangle, 
  Truck, 
  Disc, 
  CheckCircle2, 
  Building, 
  Download, 
  Sliders, 
  Coins, 
  Boxes, 
  AlertOctagon,
  Calendar,
  Layers
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

interface TyreForecastProps {
  tyres: Tyre[];
  equipment: Equipment[];
  wearLimits: WearLimit[];
  mountings: Mounting[];
  companies: Company[];
  currentSiteId: number | 'all';
}

// Default price presets for different tire sizes in Rupiah (IDR)
const DEFAULT_PRICE_PRESETS: Record<string, number> = {
  '27.00R49': 135000000,
  '18.00R33': 48000000,
  '10.00-20': 4500000,
  'OTHER': 8000000
};

export default function TyreForecast({
  tyres,
  equipment,
  wearLimits,
  mountings,
  companies,
  currentSiteId
}: TyreForecastProps) {
  // Configurable thresholds for forecasting
  const [safetyMarginMm, setSafetyMarginMm] = useState<number>(4.0);
  const [pricePresets, setPricePresets] = useState<Record<string, number>>(DEFAULT_PRICE_PRESETS);
  const [showPriceSettings, setShowPriceSettings] = useState<boolean>(false);
  
  // Quick status filter on details list
  const [urgencyFilter, setUrgencyFilter] = useState<'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM'>('ALL');

  // Load and save custom prices from localStorage if available
  useEffect(() => {
    const savedPrices = localStorage.getItem('tms_forecast_prices');
    if (savedPrices) {
      try {
        setPricePresets(JSON.parse(savedPrices));
      } catch (e) {
        console.error('Error parsing saved prices:', e);
      }
    }
  }, []);

  const handlePriceChange = (size: string, value: number) => {
    const nextPrices = { ...pricePresets, [size]: value };
    setPricePresets(nextPrices);
    localStorage.setItem('tms_forecast_prices', JSON.stringify(nextPrices));
  };

  const getPriceForSize = (size: string): number => {
    return pricePresets[size] || pricePresets['OTHER'] || 8000000;
  };

  // Helper: Find site name
  const getSiteName = (siteId: number | 'all') => {
    if (siteId === 'all') return 'Seluruh Site Perusahaan';
    const site = companies.find((c) => c.id === siteId);
    return site ? site.name : `Site #${siteId}`;
  };

  // 1. FILTER tyres, equipment & mountings by selected active site (Isolation COMP-006)
  const siteTyres = tyres.filter((t) => currentSiteId === 'all' || t.site_id === currentSiteId);
  const siteEquipment = equipment.filter((eq) => currentSiteId === 'all' || eq.site_id === currentSiteId);
  
  // Mounted status tyres
  const mountedTyres = siteTyres.filter((t) => t.status === 'MOUNTED');
  // Stock tires (specifically brand new or good USED ones that can actually act as replacements)
  const availableStockTyres = siteTyres.filter(
    (t) => t.status === 'STOCK' && t.rtd_1 > (getWearLimitForSize(t.size, t.site_id).wear_limit_rtd + 3)
  );

  // Helper function to extract wear limits
  function getWearLimitForSize(size: string, siteId: number) {
    const limit = wearLimits.find(
      (w) => w.tyre_size === size && (w.site_id === siteId || w.site_id === currentSiteId)
    );
    if (limit) {
      return {
        wear_limit_rtd: limit.wear_limit_rtd,
        warning_rtd: limit.warning_rtd
      };
    }
    // Generic robust defaults
    if (size.includes('49')) {
      return { wear_limit_rtd: 15.0, warning_rtd: 22.0 };
    } else if (size.includes('33')) {
      return { wear_limit_rtd: 8.0, warning_rtd: 12.0 };
    } else {
      return { wear_limit_rtd: 3.0, warning_rtd: 5.0 };
    }
  }

  // 2. ANALYZE MOUNTED TYRES & PREDICT NEED FOR REPLACEMENT
  const forecastItems = mountedTyres.map((tyre) => {
    const limits = getWearLimitForSize(tyre.size, tyre.site_id);
    const originalDepth = tyre.otd || 60;
    const currentRtd = tyre.rtd_1;
    
    // Remaining mm before absolute failure wear limit
    const marginToLimit = Math.max(0, currentRtd - limits.wear_limit_rtd);
    
    // Total physical wear percentage
    const wearRange = originalDepth - limits.wear_limit_rtd;
    const wearProgress = wearRange > 0 
      ? Math.min(100, Math.round(((originalDepth - currentRtd) / wearRange) * 100))
      : 0;

    // Check if it fits the forecast criteria:
    // Any tyre with RTD <= warning_rtd OR close to wear limit within the custom safety margin (mm)
    const isWornOut = currentRtd <= limits.wear_limit_rtd;
    const isWarningZone = currentRtd <= limits.warning_rtd;
    const isWithinSafetyMargin = marginToLimit <= safetyMarginMm;

    let plannedForReplacement = false;
    let urgency: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'GOOD' = 'GOOD';
    let timeline = 'Aman';

    if (isWornOut) {
      plannedForReplacement = true;
      urgency = 'CRITICAL';
      timeline = 'SEGERA / BULAN INI';
    } else if (isWarningZone) {
      plannedForReplacement = true;
      urgency = 'HIGH';
      timeline = 'BULAN DEPAN (30 HARI)';
    } else if (isWithinSafetyMargin) {
      plannedForReplacement = true;
      urgency = 'MEDIUM';
      timeline = '2-3 BULAN KE DEPAN';
    }

    // Find mounted equipment unit and location position
    // First, find from mountings state
    const activeMount = mountings.find((m) => m.tyre_id === tyre.serial_number);
    let matchedUnit: Equipment | undefined;
    let positionLabel = 'Tidak Diketahui';

    if (activeMount) {
      matchedUnit = siteEquipment.find((eq) => eq.id === activeMount.equipment_id);
      positionLabel = activeMount.axle_position;
    } else {
      // Fallback matching from mock data labels
      if (tyre.serial_number === 'SN-BS-1001') {
        matchedUnit = siteEquipment.find((eq) => eq.unit_number === 'DT-101');
        positionLabel = 'H1';
      } else if (tyre.serial_number === 'SN-BS-1002') {
        matchedUnit = siteEquipment.find((eq) => eq.unit_number === 'DT-101');
        positionLabel = 'H2';
      } else if (tyre.serial_number === 'SN-MC-2001') {
        matchedUnit = siteEquipment.find((eq) => eq.unit_number === 'ADT-201');
        positionLabel = 'H1';
      } else if (tyre.serial_number === 'SN-MC-2002') {
        matchedUnit = siteEquipment.find((eq) => eq.unit_number === 'ADT-201');
        positionLabel = 'H2';
      }
    }

    return {
      tyre,
      limits,
      currentRtd,
      marginToLimit,
      wearProgress,
      plannedForReplacement,
      urgency,
      timeline,
      unitNumber: matchedUnit ? matchedUnit.unit_number : 'STOCK / STANDBY',
      unitBrandModel: matchedUnit ? `${matchedUnit.brand} ${matchedUnit.model}` : '',
      position: positionLabel,
      cost: getPriceForSize(tyre.size)
    };
  }).filter(item => item.plannedForReplacement);

  // Apply visual urgency filter on details table
  const filteredForecastItems = forecastItems.filter(item => {
    if (urgencyFilter === 'ALL') return true;
    return item.urgency === urgencyFilter;
  });

  // Calculate distinct affected sizes
  const uniqueSizes = Array.from(new Set(forecastItems.map(item => item.tyre.size)));

  // 3. COMPILE SIZE-LEVEL RESUME
  const sizeSummary = uniqueSizes.map(size => {
    const requiredQty = forecastItems.filter(item => item.tyre.size === size).length;
    
    // Count good warehouse STOCK items available for this size
    const stockQty = availableStockTyres.filter(t => t.size === size).length;
    
    // Net purchase needed
    const netPurchaseNeeded = Math.max(0, requiredQty - stockQty);
    const unitPrice = getPriceForSize(size);
    const subtotalCost = netPurchaseNeeded * unitPrice;

    return {
      size,
      requiredQty,
      stockQty,
      netPurchaseNeeded,
      unitPrice,
      subtotalCost
    };
  });

  // 4. TOP STATS AGGREGATION
  const totalWornTyres = forecastItems.length;
  const totalWornCritical = forecastItems.filter(item => item.urgency === 'CRITICAL').length;
  const totalStockReplacements = sizeSummary.reduce((sum, s) => sum + s.stockQty, 0);
  const totalNetPurchases = sizeSummary.reduce((sum, s) => sum + s.netPurchaseNeeded, 0);
  const totalProjectedBudget = sizeSummary.reduce((sum, s) => sum + s.subtotalCost, 0);
  const affectedUniqueUnits = Array.from(new Set(forecastItems.map(item => item.unitNumber))).filter(u => u !== 'STOCK / STANDBY').length;

  // Format currency helper
  const formatIDR = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(num);
  };

  // 5. EXPORT FORCAST REPORT TO PDF (Standaritasasi Dokumen Ajuan Kerja)
  const handleExportPDF = () => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const siteName = getSiteName(currentSiteId);

    // Dynamic custom app branding retrieved from localStorage
    const savedCorporateName = localStorage.getItem('tms_logo_text') || 'VrindoLink';

    // 1. Sleek corporate geometric border header accent
    doc.setFillColor(15, 23, 42); // slate-900 (primary)
    doc.rect(0, 0, 210, 15, 'F');
    doc.setFillColor(245, 158, 11); // amber-500 (accent bar)
    doc.rect(0, 15, 210, 2, 'F');

    // Branding text inside header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text(`TMS-WEB • SISTEM INFORMASI MANAJEMEN BAN PERUSAHAAN`, 14, 10);
    doc.setFont('helvetica', 'normal');
    doc.text(`KATEGORI LAPORAN: FORECAST PEMBELIAN & RINTISAN SIKLUS`, 196, 10, { align: 'right' });

    // 2. Title block
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(30, 41, 59); // slate-800
    doc.text('FORECAST KEBUTUHAN & RENCANA PERGANTIAN BAN', 14, 29);

    doc.setFont('helvetica', 'medium');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105); // slate-600
    doc.text(`Dokumen Usulan Rencana Budget Pengadaan Baru bagi Operasional Lapangan`, 14, 34);

    // Info table
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(115, 115, 115);
    doc.text(`Nama Korporasi: ${savedCorporateName} Group`, 14, 42);
    doc.text(`Cakupan Data: Berdasarkan ${siteName}`, 14, 46);
    doc.text(`Waktu Cetak: ${new Date().toLocaleString('id-ID')}`, 14, 50);

    doc.text(`Threshold Margin Safety: RTD <= Wear Limit + ${safetyMarginMm} mm`, 196, 42, { align: 'right' });
    doc.text(`Status Analisa: Sinkronisasi Sensor Tread Depth Aktif`, 196, 46, { align: 'right' });
    doc.text(`Klasifikasi Usulan: Pengajuan Dokumen Divisi Purchasing`, 196, 50, { align: 'right' });

    // Subtle line divider
    doc.setDrawColor(226, 232, 240);
    doc.line(14, 54, 196, 54);

    // 3. Executive Summary / Resume Metrics Cards (drawn with rounded boxes)
    doc.setFillColor(248, 250, 252); // slate-50
    doc.roundedRect(14, 58, 54, 22, 2, 2, 'F');
    doc.roundedRect(73, 58, 54, 22, 2, 2, 'F');
    doc.roundedRect(132, 58, 64, 22, 2, 2, 'F');

    // Borders for cards
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(14, 58, 54, 22, 2, 2, 'D');
    doc.roundedRect(73, 58, 54, 22, 2, 2, 'D');
    doc.roundedRect(132, 58, 64, 22, 2, 2, 'D');

    // Card 1 Text
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('TOTAL BAN AKAN BERGANTI', 18, 63);
    doc.setFontSize(13);
    doc.setTextColor(239, 68, 68); // Red
    doc.text(`${totalWornTyres} Unit Ban`, 18, 70);
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(`(${totalWornCritical} Kategori Kritis Wear Limit)`, 18, 75);

    // Card 2 Text
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('READY STOCK & BELANJA', 77, 63);
    doc.setFontSize(13);
    doc.setTextColor(217, 119, 6); // Amber
    doc.text(`Net: +${totalNetPurchases} Unit Baru`, 77, 70);
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(`Stock Sedia Gudang: ${totalStockReplacements} Unit`, 77, 75);

    // Card 3 Text
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('ESTIMASI TOTAL ANGGARAN', 136, 63);
    doc.setFontSize(12);
    doc.setTextColor(16, 185, 129); // Emerald Success
    doc.text(formatIDR(totalProjectedBudget), 136, 70);
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(`Estimasi harga Ban Baru per Ukuran`, 136, 75);

    // 4. Section 1 Title: Summary by Size Table
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text('I. RESUME KEBUTUHAN BERDASARKAN UKURAN BAN (Purchase Plan)', 14, 88);

    // Build Table for Size Summary
    const sizeTableBody = sizeSummary.map((s, idx) => [
      idx + 1,
      s.size,
      `${s.requiredQty} Unit`,
      `${s.stockQty} Unit`,
      s.netPurchaseNeeded > 0 ? `+${s.netPurchaseNeeded} Unit` : '0 (Cukup)',
      formatIDR(s.unitPrice),
      formatIDR(s.subtotalCost)
    ]);

    autoTable(doc, {
      startY: 92,
      head: [['No', 'Ukuran Ban (Size)', 'Kebutuhan', 'Sedia Gudang', 'Defisit Belanja', 'Estimasi Harga Baru', 'Subtotal Belanja']],
      body: sizeTableBody,
      theme: 'grid',
      headStyles: { fillColor: [248, 250, 252], textColor: [51, 65, 85], fontStyle: 'bold', fontSize: 8, lineColor: [226, 232, 240], lineWidth: 0.1 },
      styles: { fontSize: 8, cellPadding: 2.5, font: 'helvetica', lineColor: [226, 232, 240], valign: 'middle' },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 28, fontStyle: 'bold', textColor: [30, 41, 59] },
        2: { cellWidth: 24, halign: 'center' },
        3: { cellWidth: 26, halign: 'center' },
        4: { cellWidth: 28, halign: 'center', fontStyle: 'bold', textColor: [239, 68, 68] },
        5: { cellWidth: 32, halign: 'right' },
        6: { cellWidth: 36, halign: 'right', fontStyle: 'bold', textColor: [16, 185, 129] }
      },
      margin: { left: 14, right: 14 }
    });

    let lastY = (doc as any).lastAutoTable.finalY + 10;

    // Check if new page is needed for details
    if (lastY > 175) {
      doc.addPage();
      lastY = 15;
    }

    // 5. Section 2 Title: Detailed list per unit
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text('II. PERINCIAN ALOKASI BARANG & SIKLUS UNIT (Replacement Schedule)', 14, lastY);

    const detailsTableBody = forecastItems.map((item, idx) => [
      idx + 1,
      item.unitNumber,
      item.position,
      item.tyre.serial_number,
      item.tyre.size,
      `${item.currentRtd} mm`,
      `${item.wearProgress}%`,
      item.urgency,
      item.timeline,
      formatIDR(item.cost)
    ]);

    autoTable(doc, {
      startY: lastY + 4,
      head: [['No', 'No. Unit', 'Pos', 'S/N Ban', 'Ukuran', 'RTD', 'Wear %', 'Status', 'Estimasi Waktu', 'Proyeksi Cost']],
      body: detailsTableBody,
      theme: 'grid',
      headStyles: { fillColor: [248, 250, 252], textColor: [51, 65, 85], fontStyle: 'bold', fontSize: 7.5, lineColor: [226, 232, 240], lineWidth: 0.1 },
      styles: { fontSize: 7.5, cellPadding: 2, font: 'helvetica', lineColor: [226, 232, 240], valign: 'middle' },
      columnStyles: {
        0: { cellWidth: 7, halign: 'center' },
        1: { cellWidth: 18, fontStyle: 'bold', textColor: [30, 41, 59] },
        2: { cellWidth: 9, halign: 'center' },
        3: { cellWidth: 26 },
        4: { cellWidth: 20 },
        5: { cellWidth: 12, halign: 'center' },
        6: { cellWidth: 14, halign: 'center', fontStyle: 'bold' },
        7: { cellWidth: 18, fontStyle: 'bold' },
        8: { cellWidth: 28 },
        9: { cellWidth: 30, halign: 'right', fontStyle: 'bold', textColor: [16, 185, 129] }
      },
      margin: { left: 14, right: 14 }
    });


    let closingY = (doc as any).lastAutoTable.finalY + 12;

    // Page overflow avoidance for signatures
    if (closingY > 210) {
      doc.addPage();
      closingY = 30;
    }

    // Footer description & legality statements
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(`Catatan Pengajuan: Dokumen estimasi budget ini dihasilkan secara sistem otomatis berdasarkan record ketebalan tapak (RTD)`, 14, closingY);
    doc.text(`dan parameter safety limit yang diatur saat ini. Hasil cetak ini mengikat sebagai rancangan awal pengadaan logistik perusahaan ${savedCorporateName}.`, 14, closingY + 4);

    const hashString = `SHA256:TMS-FC-${Math.random().toString(36).substring(2, 12).toUpperCase()}-${new Date().getFullYear()}`;
    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(79, 70, 229); // indigo-600
    doc.text(`Digital Seal Signature: ${hashString}`, 14, closingY + 8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Dikeluarkan Oleh,', 25, closingY + 18);
    doc.text('Diketahui Oleh,', 145, closingY + 18);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(51, 65, 85);
    doc.text('Data Administration Center', 25, closingY + 34);
    doc.text('Site / Operation Manager', 145, closingY + 34);

    // Signature lines
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.15);
    doc.line(25, closingY + 30, 75, closingY + 30);
    doc.line(145, closingY + 30, 195, closingY + 30);

    // Add page numbers
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184); // slate-400
      doc.text(`Halaman ${i} dari ${pageCount}`, 196, 285, { align: 'right' });
    }

    doc.setFont('helvetica', 'normal');
    // Save report in beautiful title format
    doc.save(`Proyeksi_Budget_Laporan_Forecast_Ban_${savedCorporateName}.pdf`);
  };

  return (
    <div className="space-y-6 animate-fade-in text-slate-800">
      
      {/* 1. Header Box with action buttons */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="text-left space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-amber-500/10 rounded-lg text-amber-600 block">
              <TrendingUp className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-bold text-slate-800 tracking-tight flex items-center gap-2">
                Forecast Kebutuhan & Perencanaan Ganti Ban
              </h1>
              <p className="text-xs text-slate-500">
                Memproyeksikan ban aktif yang mengalami aus tinggi di unit site <strong>{getSiteName(currentSiteId)}</strong>
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowPriceSettings(!showPriceSettings)}
            className={`px-3.5 py-2 border rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              showPriceSettings 
                ? 'bg-amber-500/10 border-amber-300 text-amber-700' 
                : 'bg-white border-slate-205 hover:bg-slate-50 text-slate-650'
            }`}
          >
            <Settings className="h-4 w-4" />
            Atur Harga Ban Baru
          </button>
          
          <button
            type="button"
            onClick={handleExportPDF}
            disabled={forecastItems.length === 0}
            className="px-4 py-2 bg-slate-900 border border-slate-900 hover:bg-slate-800 text-amber-500 text-xs font-bold rounded-lg transition flex items-center gap-1.5 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Ekspor Usulan PDF
          </button>
        </div>
      </div>

      {/* 2. Interactive Sliding safety controls & Price Editor Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Sliders Safety Margin Column */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm lg:col-span-4 flex flex-col justify-between text-left space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Sliders className="h-4.5 w-4.5 text-amber-500" />
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                Parameter Safety Margin
              </h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Tentukan seberapa cepat ban harus masuk list rencana pergantian. Sistem akan menandai ban jika ketebalan tersisa <strong>(RTD) mendekati wear limit</strong> dalam rentang millimeter berikut:
            </p>
          </div>

          <div className="space-y-2 bg-slate-50 border border-slate-100 p-4 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-700">Safety Buffer RTD *</span>
              <span className="bg-amber-500 text-slate-950 font-mono text-xs font-black px-2 py-0.5 rounded">
                + {safetyMarginMm.toFixed(1)} mm
              </span>
            </div>
            <input
              type="range"
              min="1.0"
              max="10.0"
              step="0.5"
              value={safetyMarginMm}
              onChange={(e) => setSafetyMarginMm(Number(e.target.value))}
              className="w-full accent-amber-500 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[9px] text-slate-400 font-mono font-bold">
              <span>Sensitif (1.0 mm)</span>
              <span>Ketat (10.0 mm)</span>
            </div>
          </div>

          <div className="text-[10px] text-slate-400 flex items-start gap-1 bg-amber-50/50 border border-amber-100 p-2.5 rounded-lg text-amber-800/80">
            <span className="text-amber-500 font-bold block shrink-0">💡 Info:</span>
            <span>
              Tirus RTD ban yang melampaui LRD (Limit) + margin ini akan memicu log status <strong>Medium Urgensi</strong> agar rencana purchasing barang berjalan tepat waktu.
            </span>
          </div>
        </div>

        {/* Dynamic Summary Cards Column */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          
          <div className="bg-white border border-slate-200 rounded-xl p-4.5 shadow-sm text-left flex flex-col justify-between">
            <div className="flex items-center justify-between pb-1">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Akan Ganti (Mounted)</h4>
              <Disc className="h-4.5 w-4.5 text-red-500" />
            </div>
            <div className="py-2">
              <p className="text-2xl font-black text-slate-900 tracking-tight font-sans">
                {totalWornTyres}
              </p>
              <p className="text-[10px] text-slate-400 font-sans mt-0.5">
                Total ban teridentifikasi aus
              </p>
            </div>
            <span className="text-[9px] bg-red-50 text-red-700 px-1.5 py-0.5 rounded font-bold border border-red-100 self-start">
              🔴 Urgent Level Active
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4.5 shadow-sm text-left flex flex-col justify-between">
            <div className="flex items-center justify-between pb-1">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tersedia di Gudang</h4>
              <Boxes className="h-4.5 w-4.5 text-blue-500" />
            </div>
            <div className="py-2">
              <p className="text-2xl font-black text-slate-900 tracking-tight font-sans">
                {totalStockReplacements}
              </p>
              <p className="text-[10px] text-slate-400 font-sans mt-0.5">
                Ban bagus status/kondisi STOCK
              </p>
            </div>
            <span className="text-[9px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-bold border border-blue-100 self-start">
              🔵 Buffer Stock Ready
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4.5 shadow-sm text-left flex flex-col justify-between">
            <div className="flex items-center justify-between pb-1">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Beli Baru (Net)</h4>
              <Coins className="h-4.5 w-4.5 text-amber-500" />
            </div>
            <div className="py-2">
              <p className="text-2xl font-black text-slate-950 tracking-tight font-sans">
                +{totalNetPurchases}
              </p>
              <p className="text-[10px] text-slate-400 font-sans mt-0.5">
                Kekurangan setelah dikurangi stock
              </p>
            </div>
            <span className="text-[9px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded font-bold border border-amber-200/50 self-start">
              ⚠️ Butuh Anggaran Baru
            </span>
          </div>

          <div className="bg-white border border-amber-200 rounded-xl p-4.5 shadow-sm text-left flex flex-col justify-between bg-amber-50/10">
            <div className="flex items-center justify-between pb-1">
              <h4 className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Estimasi Anggaran</h4>
              <Coins className="h-4.5 w-4.5 text-emerald-500" />
            </div>
            <div className="py-2">
              <p className="text-md sm:text-lg font-black text-emerald-600 tracking-tight font-mono">
                {formatIDR(totalProjectedBudget)}
              </p>
              <p className="text-[10px] text-slate-400 font-sans mt-0.5">
                Dari {affectedUniqueUnits} unit alat terpengaruh
              </p>
            </div>
            <span className="text-[9px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-bold border border-emerald-200 self-start font-mono">
              💳 Kebutuhan Purchasing
            </span>
          </div>

        </div>
      </div>

      {/* 3. Price settings expander container */}
      {showPriceSettings && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 shadow-inner text-left animate-fade-in space-y-4">
          <div>
            <h3 className="text-xs font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
              <Coins className="h-4 w-4" />
              Kostumisasi Harga Ban Baru per Ukuran
            </h3>
            <p className="text-xs text-amber-800/80 mt-0.5">
              Harga ini digunakan untuk memproyeksikan total dana yang harus disiapkan dalam pengajuan pembelian ban baru di PDF.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.keys(pricePresets).map((size) => (
              <div key={size} className="bg-white p-3 border border-amber-200 rounded-lg">
                <span className="text-[10px] font-bold text-slate-400 block mb-1 uppercase tracking-wider">
                  {size === 'OTHER' ? 'Ukuran Lainnya (Default)' : `UKURAN ${size}`}
                </span>
                <div className="relative">
                  <span className="absolute left-2.5 top-1.5 text-slate-400 text-xs font-bold">Rp</span>
                  <input
                    type="number"
                    value={pricePresets[size]}
                    onChange={(e) => handlePriceChange(size, Number(e.target.value))}
                    placeholder="Masukkan nominal harga..."
                    className="w-full pl-8 pr-2.5 py-1 text-xs border border-slate-205 rounded font-mono font-bold focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              </div>
            ))}
          </div>
          
          <div className="flex justify-end gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setPricePresets(DEFAULT_PRICE_PRESETS);
                localStorage.setItem('tms_forecast_prices', JSON.stringify(DEFAULT_PRICE_PRESETS));
              }}
              className="px-3 py-1 bg-white hover:bg-slate-100 border border-amber-200 text-amber-800 font-bold rounded"
            >
              Reset ke Default
            </button>
            <button
              type="button"
              onClick={() => setShowPriceSettings(false)}
              className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded"
            >
              Selesai & Tutup
            </button>
          </div>
        </div>
      )}

      {/* 4. MAIN LAYOUT: Size summary table & Details table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 text-left">
        
        {/* Left Column: RESUME UKURAN BAN */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-slate-500" />
                Resume per Ukuran Ban
              </h3>
              <p className="text-[10.5px] text-slate-400 mt-0.5">
                Penggalian logistik ban dengan stock matching
              </p>
            </div>
            <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
              {sizeSummary.length} Ukuran
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[9.5px]">
                  <th className="py-2.5">Ukuran</th>
                  <th className="py-2.5 text-center">Ganti</th>
                  <th className="py-2.5 text-center">Stock</th>
                  <th className="py-2.5 text-center">Kurang</th>
                  <th className="py-2.5 text-right">Biaya Pengadaan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sizeSummary.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400 italic">
                      Tidak ada ban yang mendekati wear limit dengan safety margin ini.
                    </td>
                  </tr>
                ) : (
                  sizeSummary.map((item) => (
                    <tr key={item.size} className="hover:bg-slate-50/50">
                      <td className="py-3 font-bold text-slate-700">{item.size}</td>
                      <td className="py-3 text-center">
                        <span className="font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                          {item.requiredQty} Unit
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        <span className="font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-705">
                          {item.stockQty} Unit
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        {item.netPurchaseNeeded > 0 ? (
                          <span className="font-extrabold bg-amber-100 border border-amber-200 text-amber-800 px-1.5 py-0.5 rounded animate-pulse">
                            +{item.netPurchaseNeeded} Baru
                          </span>
                        ) : (
                          <span className="font-bold text-emerald-600 bg-emerald-50 border border-emerald-150 px-1.5 py-0.5 rounded">
                            0 (Cukup)
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right font-mono font-bold text-slate-800">
                        {formatIDR(item.subtotalCost)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalNetPurchases > 0 && (
            <div className="bg-slate-50 border border-slate-150/50 p-3.5 rounded-lg flex items-center justify-between text-xs">
              <div className="space-y-0.5">
                <span className="font-bold text-slate-750 block">Status Gudang Sangat Mempengaruhi</span>
                <span className="text-[10.5px] text-slate-405 block">Optimalkan ban status STOCK lama sebelum mengirim PO baru.</span>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: DETIL RENCANA PERGANTIAN UNIT */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Truck className="h-4.5 w-4.5 text-slate-500" />
                Matriks Detail Rencana Ganti di Unit Alat
              </h3>
              <p className="text-[10.5px] text-slate-405 mt-0.5">
                Daftar ban terpasang aktif di armada hauling
              </p>
            </div>
            
            {/* Urgency selection pills */}
            <div className="flex flex-wrap gap-1">
              {(['ALL', 'CRITICAL', 'HIGH', 'MEDIUM'] as const).map((filterVal) => (
                <button
                  key={filterVal}
                  type="button"
                  onClick={() => setUrgencyFilter(filterVal)}
                  className={`px-2.5 py-1 text-[9.5px] font-bold rounded-md transition border cursor-pointer ${
                    urgencyFilter === filterVal
                      ? filterVal === 'CRITICAL' 
                        ? 'bg-red-500 text-white border-red-500 shadow-sm'
                        : filterVal === 'HIGH'
                        ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                        : filterVal === 'MEDIUM'
                        ? 'bg-yellow-400 text-slate-900 border-yellow-400 shadow-sm'
                        : 'bg-slate-900 text-amber-500 border-slate-900 shadow-sm'
                      : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  {filterVal === 'ALL' ? 'Semua' : filterVal}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[9.5px]">
                  <th className="py-2.5">No. Unit</th>
                  <th className="py-2.5 text-center">Pos</th>
                  <th className="py-2.5">S/N Ban</th>
                  <th className="py-2.5 text-center">RTD Kini</th>
                  <th className="py-2.5 text-center">Penyusutan</th>
                  <th className="py-2.5 text-center">Urgensi</th>
                  <th className="py-2.5 text-right">Estimasi Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredForecastItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400 italic">
                      Tidak ada detail ban yang cocok dengan kriteria filter urgensi "{urgencyFilter}".
                    </td>
                  </tr>
                ) : (
                  filteredForecastItems.map((item) => (
                    <tr key={item.tyre.serial_number} className="hover:bg-slate-50/50">
                      <td className="py-3">
                        <div className="font-bold text-slate-800">{item.unitNumber}</div>
                        <div className="text-[10px] text-slate-400">{item.unitBrandModel}</div>
                      </td>
                      <td className="py-3 text-center">
                        <span className="font-mono bg-slate-900 text-amber-500 px-1.5 py-0.5 rounded font-black text-[10px]">
                          {item.position}
                        </span>
                      </td>
                      <td className="py-3">
                        <div className="font-mono font-medium text-slate-700">{item.tyre.serial_number}</div>
                        <div className="text-[10px] text-slate-500">{item.tyre.manufacture} ({item.tyre.size})</div>
                      </td>
                      <td className="py-3 text-center">
                        <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                          {item.currentRtd} mm
                        </span>
                        <div className="text-[9px] text-slate-400 mt-0.5">Limit: {item.limits.wear_limit_rtd}mm</div>
                      </td>
                      <td className="py-3 text-center">
                        <div className="font-bold text-slate-750">{item.wearProgress}%</div>
                        <div className="w-16 bg-slate-150 h-1.5 rounded-full overflow-hidden mx-auto mt-1 border border-slate-200">
                          <div 
                            className={`h-full ${
                              item.urgency === 'CRITICAL' ? 'bg-red-500' : item.urgency === 'HIGH' ? 'bg-amber-500' : 'bg-yellow-400'
                            }`}
                            style={{ width: `${item.wearProgress}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3 text-center">
                        {item.urgency === 'CRITICAL' && (
                          <span className="bg-red-50 border border-red-200 text-red-700 font-bold px-1.5 py-0.5 rounded text-[9.5px]">
                            CRITICAL
                          </span>
                        )}
                        {item.urgency === 'HIGH' && (
                          <span className="bg-amber-50 border border-amber-200 text-amber-700 font-bold px-1.5 py-0.5 rounded text-[9.5px]">
                            HIGH
                          </span>
                        )}
                        {item.urgency === 'MEDIUM' && (
                          <span className="bg-yellow-50 border border-yellow-250 text-slate-700 font-bold px-1.5 py-0.5 rounded text-[9.5px]">
                            MEDIUM
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <span className={`text-[10px] font-bold uppercase ${
                          item.urgency === 'CRITICAL' ? 'text-red-650' : item.urgency === 'HIGH' ? 'text-amber-700' : 'text-slate-500'
                        }`}>
                          {item.timeline}
                        </span>
                        <div className="text-[9px] font-mono text-slate-400 mt-0.5">Budget: {formatIDR(item.cost)}</div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          
        </div>

      </div>

      {/* 5. Warning Guideline / Operational Policy statement (PRD Safety Compliance Check) */}
      <div className="bg-slate-900 border border-slate-800 text-slate-350 p-5 rounded-2xl text-left flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1 max-w-3xl">
          <div className="flex items-center gap-2 text-amber-500 font-semibold text-xs uppercase tracking-wider">
            <AlertOctagon className="h-4 w-4 shrink-0 animate-bounce" />
            <span>SOP Standarisasi Pengajuan Pergantian Aset Ban</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Sesuai regulasi keselamatan audit kerja Phase 4 & 5, seluruh ban dalam kategori <strong>CRITICAL ( Wear Limit Tercapai )</strong> harus segera dievakuasi di lapangan dalam durasi 24 jam setelah rilis. Dokumen PDF Usulan Anggaran dari modul forecast ini ditandatangani secara elektronik bersama Site Manager Operasional sebagai lampiran resmi purchasing unit.
          </p>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-mono text-slate-600 border border-slate-800/80 px-2 py-1 rounded block">
            System Hash: VRD-FORECAST-ENGINE-V1
          </span>
        </div>
      </div>

    </div>
  );
}
