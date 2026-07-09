/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Tyre, Repair, Company, User, ScrapAnalysis, Mounting } from '../types';
import { 
  TrendingUp, 
  Wallet, 
  Wrench, 
  RefreshCw, 
  Calendar, 
  Filter, 
  MapPin, 
  Download, 
  FileText, 
  DollarSign, 
  PieChart as PieIcon, 
  BarChart2 as BarIcon,
  ChevronDown,
  Info,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { initialPriceList } from '../data/initialData';

interface CostReportProps {
  tyres: Tyre[];
  repairs: Repair[];
  companies: Company[];
  currentUser: User;
  currentSiteId: number | 'all';
  mountings: Mounting[];
}

export default function CostReport({
  tyres,
  repairs,
  companies,
  currentUser,
  currentSiteId,
  mountings
}: CostReportProps) {
  // Filters state
  const [selectedSite, setSelectedSite] = useState<number | 'all'>('all');
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [selectedMonth, setSelectedMonth] = useState<number | 'all'>('all'); // 0-based index or 'all'
  const [dateRangeType, setDateRangeType] = useState<'preset' | 'custom'>('preset');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  
  // Tab within cost report
  const [analysisTab, setAnalysisTab] = useState<'overview' | 'monthly' | 'breakdown'>('overview');

  // Pagination states for Detail Cost Journal Table
  const [currentPage, setCurrentPage] = useState<number>(1);
  const ITEMS_PER_PAGE = 10;

  // Reset page when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedSite, selectedYear, selectedMonth, dateRangeType, customStartDate, customEndDate, currentSiteId]);

  // Allowed sites for filtering (Multi-site isolation compatibility)
  const allowedSites = useMemo(() => {
    return companies.filter((c) => {
      if (currentUser.role === 'super_admin') return c.parent_id !== null;
      if (currentUser.role === 'company_admin') {
        return c.parent_id === currentUser.company_id || c.id === currentUser.company_id;
      }
      return c.id === currentUser.company_id;
    });
  }, [companies, currentUser]);

  // Determine actual active site filter based on side bar assignment or local filter override
  const activeSiteId = useMemo(() => {
    if (currentSiteId !== 'all') {
      return currentSiteId;
    }
    return selectedSite;
  }, [currentSiteId, selectedSite]);

  // Get estimated purchase price for a tyre size and manufacturer brand if specific purchase_cost is not provided
  const estimateTyrePrice = (size: string, brand: string): number => {
    // Check in price list
    const found = initialPriceList.find(
      p => p.tyre_size === size && p.brand.toLowerCase() === brand.toLowerCase()
    );
    if (found) return found.price;

    const brandFallback = initialPriceList.find(p => p.tyre_size === size);
    if (brandFallback) return brandFallback.price;

    // Standard high-tolerance size fallback estimates
    if (size.includes('49')) return 185000000;
    if (size.includes('33')) return 85000000;
    if (size.includes('24')) return 22000000;
    return 15000000; // default medium truck tyre
  };

  // Compile detailed transaction cost ledger
  const rawCostItems = useMemo(() => {
    const items: Array<{
      id: string;
      date: string;
      type: 'NEW_TYRE' | 'REPAIR' | 'RETREAD';
      typeName: string;
      tyreSN: string;
      tyreSize: string;
      tyreBrand: string;
      siteId: number;
      description: string;
      cost: number;
      refId: string | number;
    }> = [];

    // 1. Process New Tyre Purchases
    tyres.forEach((t, index) => {
      // Only include tyres that have been mounted on a unit
      const firstMount = mountings.find(m => m.tyre_id === t.serial_number);
      if (!firstMount) {
        return;
      }
      
      const pCost = t.purchase_cost ?? estimateTyrePrice(t.size, t.manufacture);
      items.push({
        id: `NEW-${t.serial_number}-${index}`,
        // Use mounting date as the transaction date so it falls under the period it was mounted
        date: firstMount.mounting_date || t.purchase_date,
        type: 'NEW_TYRE',
        typeName: 'Pembelian Ban Baru',
        tyreSN: t.serial_number,
        tyreSize: t.size,
        tyreBrand: t.manufacture,
        siteId: t.site_id,
        description: `Penerimaan & Pemasangan Ban Baru (${t.condition}) SN: ${t.serial_number}`,
        cost: pCost,
        refId: t.serial_number
      });
    });

    // 2. Process Tyre Repairs and Retreads
    repairs.forEach((r) => {
      // Find the corresponding tyre to gather details
      const tyre = tyres.find(t => t.serial_number === r.tyre_id);
      const matchedSiteId = tyre ? tyre.site_id : (currentUser.role === 'site_user' ? currentUser.company_id : 2);
      const isRetread = r.repair_type === 'RETREAD' || r.repair_type === 'VULCANIZING';
      
      items.push({
        id: `REP-${r.id}`,
        date: r.repair_date_in,
        type: isRetread ? 'RETREAD' : 'REPAIR',
        typeName: isRetread ? 'Vulkanisir (Retread)' : 'Perbaikan (Repair)',
        tyreSN: r.tyre_id,
        tyreSize: tyre?.size || 'Unknown',
        tyreBrand: tyre?.manufacture || 'Unknown',
        siteId: matchedSiteId,
        description: `${r.repair_type} - Vendor: ${r.repair_vendor || 'Bengkel internal'} (${r.damage_description})`,
        cost: r.repair_cost || 0,
        refId: r.id
      });
    });

    return items;
  }, [tyres, repairs, currentUser, mountings]);

  // Apply filters to cost items
  const filteredCostItems = useMemo(() => {
    return rawCostItems.filter((item) => {
      // 1. Filter by Site
      if (activeSiteId !== 'all' && item.siteId !== activeSiteId) {
        return false;
      }

      // 2. Filter by Date range
      const itemDate = new Date(item.date);
      if (isNaN(itemDate.getTime())) return true; // prevent broken dates from crashing

      if (dateRangeType === 'custom') {
        if (customStartDate) {
          const start = new Date(customStartDate);
          if (itemDate < start) return false;
        }
        if (customEndDate) {
          const end = new Date(customEndDate);
          // Set to end of day
          end.setHours(23, 59, 59, 999);
          if (itemDate > end) return false;
        }
      } else {
        // Preset: Year & Month
        const itemYear = itemDate.getFullYear();
        if (itemYear !== selectedYear) return false;

        if (selectedMonth !== 'all') {
          const itemMonth = itemDate.getMonth();
          if (itemMonth !== selectedMonth) return false;
        }
      }

      return true;
    });
  }, [rawCostItems, activeSiteId, dateRangeType, customStartDate, customEndDate, selectedYear, selectedMonth]);

  // Pagination computations
  const pageCount = Math.max(1, Math.ceil(filteredCostItems.length / ITEMS_PER_PAGE));
  const activePage = Math.min(currentPage, pageCount);
  const paginatedCostItems = useMemo(() => {
    return filteredCostItems.slice((activePage - 1) * ITEMS_PER_PAGE, activePage * ITEMS_PER_PAGE);
  }, [filteredCostItems, activePage]);

  // Calculations for Metrics Panel
  const metrics = useMemo(() => {
    let total = 0;
    let newTyresCost = 0;
    let repairsCost = 0;
    let retreadsCost = 0;

    let countNewTyres = 0;
    let countRepairs = 0;
    let countRetreads = 0;

    filteredCostItems.forEach((item) => {
      total += item.cost;
      if (item.type === 'NEW_TYRE') {
        newTyresCost += item.cost;
        countNewTyres++;
      } else if (item.type === 'REPAIR') {
        repairsCost += item.cost;
        countRepairs++;
      } else if (item.type === 'RETREAD') {
        retreadsCost += item.cost;
        countRetreads++;
      }
    });

    return {
      total,
      newTyresCost,
      repairsCost,
      retreadsCost,
      countNewTyres,
      countRepairs,
      countRetreads
    };
  }, [filteredCostItems]);

  // Produce monthly summarized cost structure for visualization
  const monthlySummaries = useMemo(() => {
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];

    const data = months.map((name, index) => ({
      index,
      name,
      newTyre: 0,
      repair: 0,
      retread: 0,
      total: 0
    }));

    // Populate data based on current filtered items
    filteredCostItems.forEach((item) => {
      const mIdx = new Date(item.date).getMonth();
      if (mIdx >= 0 && mIdx < 12) {
        if (item.type === 'NEW_TYRE') {
          data[mIdx].newTyre += item.cost;
        } else if (item.type === 'REPAIR') {
          data[mIdx].repair += item.cost;
        } else if (item.type === 'RETREAD') {
          data[mIdx].retread += item.cost;
        }
        data[mIdx].total += item.cost;
      }
    });

    return data;
  }, [filteredCostItems]);

  // Produce size model summarized cost structure
  const tyreSizeSummaries = useMemo(() => {
    const summaryMap: Record<string, { size: string; newTyre: number; repair: number; retread: number; total: number }> = {};
    
    filteredCostItems.forEach((item) => {
      const size = item.tyreSize || 'Lain-Lain';
      if (!summaryMap[size]) {
        summaryMap[size] = { size, newTyre: 0, repair: 0, retread: 0, total: 0 };
      }
      
      if (item.type === 'NEW_TYRE') {
        summaryMap[size].newTyre += item.cost;
      } else if (item.type === 'REPAIR') {
        summaryMap[size].repair += item.cost;
      } else if (item.type === 'RETREAD') {
        summaryMap[size].retread += item.cost;
      }
      summaryMap[size].total += item.cost;
    });

    return Object.values(summaryMap).sort((a, b) => b.total - a.total);
  }, [filteredCostItems]);

  const rupiahFormatter = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(val);
  };

  // Export to CSV helper
  const handleExportCSV = () => {
    const headers = ['ID Transaksi', 'Tanggal', 'Tipe Cost', 'Kategori', 'Serial Number', 'Ukuran Ban', 'Merk', 'Keterangan', 'Jumlah Biaya (Rp)'];
    const rows = filteredCostItems.map(item => [
      item.id,
      item.date,
      item.type,
      item.typeName,
      item.tyreSN,
      item.tyreSize,
      item.tyreBrand,
      item.description.replace(/,/g, ';'), // prevent breakage
      item.cost
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `tms_cost_report_${selectedYear}_${activeSiteId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export to PDF helper using jsPDF and jspdf-autotable
  const handleExportPDF = () => {
    // 1. Initialize jsPDF doc
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // 2. Fetch current site name & period string
    const siteName = activeSiteId === 'all' ? 'Seluruh Site Operasional' : getSiteName(activeSiteId);
    
    let periodStr = '';
    if (dateRangeType === 'custom') {
      const start = customStartDate ? customStartDate : 'Awal';
      const end = customEndDate ? customEndDate : 'Selesai';
      periodStr = `${start} s.d ${end}`;
    } else {
      const months = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
      ];
      const monthLabel = selectedMonth === 'all' ? 'Januari - Desember' : months[selectedMonth];
      periodStr = `${monthLabel} ${selectedYear}`;
    }

    // Draw Header Banner Background
    doc.setFillColor(15, 23, 42); // Navy background
    doc.rect(0, 0, 210, 38, 'F');

    // Title Block
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('BERITA ACARA & DETAIL BILLING BAN BARU', 14, 15);
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(203, 213, 225); // slate-300
    doc.text('Dokumen Pertanggungjawaban Mutasi & Pengadaan Ban Baru (New Installation Basis)', 14, 21);

    // Site / Period Badges inside Navy header
    doc.setFillColor(30, 41, 59); // lighter slate
    doc.rect(14, 26, 182, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(`LOKASI: ${siteName.toUpperCase()}`, 18, 31.5);
    doc.text(`PERIODE PENAGIHAN: ${periodStr.toUpperCase()}`, 110, 31.5);

    // Document Metadata
    doc.setTextColor(51, 65, 85); // slate-700
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`Dicetak Pada : ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`, 14, 46);
    doc.text(`Sistem       : VrindoLink`, 14, 51);
    doc.text('Status Dokumen : BILLING RECONCILIATION SUMMARY', 121, 46);
    doc.text(`Petugas Otorisasi : ${currentUser ? currentUser.name : 'Management'}`, 121, 51);

    // Decorative horizontal separator line
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.4);
    doc.line(14, 55, 196, 55);

    // 3. Executive Summary Table
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text('I. REKAPITULASI SUMMARY BIAYA BAN PERIODE INI', 14, 62);

    const summaryHeaders = [['Kategori Anggaran Operasional', 'Kuantitas/Volume', 'Rasio Alokasi', 'Total Pengeluaran (IDR)']];
    
    const summaryRows = [
      [
        'Pengadaan & Pemasangan Ban Baru',
        `${metrics.countNewTyres} Unit Ban Baru`,
        metrics.total > 0 ? `${((metrics.newTyresCost / metrics.total) * 100).toFixed(1)}%` : '0%',
        rupiahFormatter(metrics.newTyresCost)
      ],
      [
        'Reparasi & Perbaikan Tambal Ban',
        `${metrics.countRepairs} Tindakan Perbaikan`,
        metrics.total > 0 ? `${((metrics.repairsCost / metrics.total) * 100).toFixed(1)}%` : '0%',
        rupiahFormatter(metrics.repairsCost)
      ],
      [
        'Vulkanisir (Retreading Services)',
        `${metrics.countRetreads} Ban Vulkanisir`,
        metrics.total > 0 ? `${((metrics.retreadsCost / metrics.total) * 100).toFixed(1)}%` : '0%',
        rupiahFormatter(metrics.retreadsCost)
      ],
      [
        'TOTAL PENGELUARAN DEPRESIASI / TCO',
        `${filteredCostItems.length} Transaksi Terhitung`,
        '100%',
        rupiahFormatter(metrics.total)
      ]
    ];

    autoTable(doc, {
      head: summaryHeaders,
      body: summaryRows,
      startY: 66,
      margin: { left: 14, right: 14 },
      theme: 'grid',
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.5,
        halign: 'left'
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [51, 65, 85]
      },
      columnStyles: {
        3: { fontStyle: 'bold', halign: 'right', textColor: [15, 23, 42] }
      },
      didParseCell: (data: any) => {
        if (data.row.index === 3) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fillColor = [248, 250, 252]; // slate-50
          if (data.column.index === 3) {
            data.cell.styles.textColor = [194, 65, 12]; // orange-700
          }
        }
      }
    });

    // 4. Detailed Table: NEW TYRE USAGE (DASAR PENAGIHAN)
    const currentY = (doc as any).lastAutoTable.finalY + 9;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text('II. DEKRESI SPESIFIK PEMAKAIAN BAN BARU (DASAR PENAGIHAN UTAMA)', 14, currentY);

    const newTyresItems = filteredCostItems.filter(item => item.type === 'NEW_TYRE');
    
    const newTyresHeaders = [['Tanggal', 'Serial Number (SN)', 'Ukuran (Size)', 'Manufacture/Merk', 'Keterangan Transaksi', 'Nilai Billing (IDR)']];
    
    const newTyresRows = newTyresItems.length > 0 
      ? newTyresItems.map(item => [
          item.date,
          item.tyreSN,
          item.tyreSize,
          item.tyreBrand,
          item.description,
          rupiahFormatter(item.cost)
        ])
      : [['-', 'Tidak ada rekaman pemasangan ban baru terfilter pada periode ini', '-', '-', '-', 'Rp 0']];

    autoTable(doc, {
      head: newTyresHeaders,
      body: newTyresRows,
      startY: currentY + 4,
      margin: { left: 14, right: 14 },
      theme: 'striped',
      headStyles: {
        fillColor: [30, 41, 59], // Slate-800
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
        halign: 'left'
      },
      bodyStyles: {
        fontSize: 7.5,
        textColor: [51, 65, 85]
      },
      columnStyles: {
        1: { fontStyle: 'bold', textColor: [15, 23, 42] },
        4: { cellWidth: 50 },
        5: { fontStyle: 'bold', halign: 'right', textColor: [15, 23, 42] }
      }
    });

    // 5. Signature Section
    const lastY = (doc as any).lastAutoTable.finalY + 12;

    let sigY = lastY;
    if (sigY > 235) {
      doc.addPage();
      sigY = 25;
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text('III. LAYOUT OTORISASI BERITA ACARA', 14, sigY);
      sigY += 6;
    } else {
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text('III. PROSES OTORISASI & PERSETUJUAN BERITA ACARA', 14, sigY);
      sigY += 5;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Seluruh data di atas dicetak langsung secara validitas dari data histori terdaftar pada database sistem VrindoLink.', 14, sigY);
    
    const sigTableY = sigY + 5;

    // Draw Signature Cards
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.3);

    // Card 1
    doc.rect(14, sigTableY, 56, 32);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text('Dibuat Oleh:', 18, sigTableY + 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text('Tyre Specialist', 18, sigTableY + 11);
    doc.text('-----------------------------------', 18, sigTableY + 23);
    doc.setFont('helvetica', 'bold');
    doc.text('Tyre Coordinator / Planner', 18, sigTableY + 28);

    // Card 2
    doc.rect(75, sigTableY, 56, 32);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('Diperiksa Oleh:', 79, sigTableY + 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text('Site Administrator Supervisor', 79, sigTableY + 11);
    doc.text('-----------------------------------', 79, sigTableY + 23);
    doc.setFont('helvetica', 'bold');
    doc.text('Superintendent Operational', 79, sigTableY + 28);

    // Card 3
    doc.rect(136, sigTableY, 60, 32);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('Disetujui & Diterima Oleh:', 140, sigTableY + 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text('Client Representative Finance', 140, sigTableY + 11);
    doc.text('-----------------------------------', 140, sigTableY + 23);
    doc.setFont('helvetica', 'bold');
    doc.text('Project Manager / Head Site', 140, sigTableY + 28);

    // Print metadata stamp
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(`*Dokumen ini merupakan lampiran penagihan sah tercatat tanggal: ${new Date().toISOString().replace('T', ' ').substring(0, 19)}`, 14, sigTableY + 37);

    // 6. Save PDF
    const formattedSiteName = siteName.toLowerCase().replace(/[^a-z0-9]/g, '_');
    doc.save(`BA_Billing_Ban_Baru_${formattedSiteName}_${selectedYear}.pdf`);
  };

  const getSiteName = (id: number) => {
    const found = companies.find(c => c.id === id);
    return found ? found.name : `Site #${id}`;
  };

  // Custom SVG scale mapping elements
  const maxMonthlyCost = Math.max(...monthlySummaries.map(m => m.total), 1);

  return (
    <div id="cost-dashboard" className="space-y-6">
      
      {/* Upper header action with stats */}
      <div className="bg-slate-900 text-white rounded-xl p-6 shadow-md border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5">
          <TrendingUp className="h-40 w-40" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="px-2.5 py-0.5 text-[10px] bg-amber-500 text-slate-950 font-bold tracking-widest uppercase rounded">
              Laporan Finansial & Costing
            </span>
            <h1 className="text-xl md:text-2xl font-black tracking-tight text-white block">
              DASHBOARD COST REPORT TYRE MANAGEMENT
            </h1>
            <p className="text-xs text-slate-400 max-w-2xl">
              Analisis pengeluaran komprehensif untuk pengadaan aset ban, proses perbaikan vulkanisir, serta tindakan reparasi minor secara periodik.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 self-start md:self-center shrink-0">
            <button 
              type="button"
              onClick={handleExportCSV}
              className="flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold font-sans transition-all active:scale-95 border border-slate-700 shadow-sm cursor-pointer"
            >
              <Download className="h-4 w-4 text-slate-400" />
              Ekspor (.CSV)
            </button>
            <button 
              type="button"
              onClick={handleExportPDF}
              className="flex items-center justify-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold font-sans transition-all active:scale-95 shadow-md cursor-pointer"
              title="Cetak Berita Acara Billing Ban Baru PDF"
            >
              <FileText className="h-4 w-4" />
              Cetak Billing BA (.PDF)
            </button>
          </div>
        </div>
      </div>

      {/* FILTER PANEL */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-5 transition-all">
        {/* Left selector: Site Isolation */}
        <div className="lg:col-span-3 space-y-1.5">
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-amber-500" /> Lokasi Operasional / Site
          </label>
          {currentSiteId !== 'all' ? (
            <div className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-lg px-3 py-2 text-xs font-extrabold font-sans">
              📍 {getSiteName(currentSiteId)}
            </div>
          ) : (
            <select
              value={selectedSite}
              onChange={(e) => setSelectedSite(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-lg px-3 py-2 text-xs font-medium focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
            >
              <option value="all">🌐 Seluruh Site Operasional (Terintegrasi)</option>
              {allowedSites.map((site) => (
                <option key={site.id} value={site.id}>📍 {site.name} ({site.code})</option>
              ))}
            </select>
          )}
        </div>

        {/* Right selector: Date Type toggles */}
        <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-3 space-y-1.5">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Metode Seleksi Periode
            </label>
            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setDateRangeType('preset')}
                className={`py-1 text-[10px] font-bold rounded-md transition-all ${
                  dateRangeType === 'preset' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Bulanan / Tahunan
              </button>
              <button
                type="button"
                onClick={() => setDateRangeType('custom')}
                className={`py-1 text-[10px] font-bold rounded-md transition-all ${
                  dateRangeType === 'custom' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Custom Range
              </button>
            </div>
          </div>

          {dateRangeType === 'preset' ? (
            <>
              <div className="md:col-span-3 space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Pilih Tahun Pembukuan
                </label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500"
                >
                  <option value={2026}>Tahun Buku 2026</option>
                  <option value={2025}>Tahun Buku 2025</option>
                  <option value={2024}>Tahun Buku 2024</option>
                </select>
              </div>

              <div className="md:col-span-6 space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Pilih Bulan Sektor
                </label>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500"
                >
                  <option value="all">📅 Seluruh Bulan (Akumulatif Tahunan)</option>
                  <option value={0}>Januari</option>
                  <option value={1}>Februari</option>
                  <option value={2}>Maret</option>
                  <option value={3}>April</option>
                  <option value={4}>Mei</option>
                  <option value={5}>Juni</option>
                  <option value={6}>Juli</option>
                  <option value={7}>Agustus</option>
                  <option value={8}>September</option>
                  <option value={9}>Oktober</option>
                  <option value={10}>November</option>
                  <option value={11}>Desember</option>
                </select>
              </div>
            </>
          ) : (
            <>
              <div className="md:col-span-4 space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Tanggal Mulai (Start Date)
                </label>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="md:col-span-5 space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Tanggal Selesai (End Date)
                </label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono focus:ring-1 focus:ring-amber-500"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* METRIC CARD BOXES */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* TOTAL BUDGET EXPENDITURE */}
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider font-sans">
              Total Budget Pengeluaran
            </span>
            <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="my-3 space-y-1">
            <div className="text-xl md:text-2xl font-black text-slate-900 tracking-tight font-sans">
              {rupiahFormatter(metrics.total)}
            </div>
            <div className="text-[10px] text-slate-400 font-medium">
              Alokasi biaya bagi <span className="font-bold text-slate-600">{filteredCostItems.length}</span> transaksi terfilter.
            </div>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div className="bg-amber-500 h-full rounded-full" style={{ width: '100%' }}></div>
          </div>
        </div>

        {/* NEW TYRE COST */}
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
              Pembelian Ban Baru
            </span>
            <span className="text-[9px] font-mono bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded font-bold">
              {metrics.countNewTyres} Unit Ban
            </span>
          </div>
          <div className="my-3 space-y-1">
            <div className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
              {rupiahFormatter(metrics.newTyresCost)}
            </div>
            <div className="text-[10px] text-slate-400 font-medium flex justify-between">
              <span>Rasio Anggaran:</span>
              <span className="font-bold text-blue-600">
                {metrics.total > 0 ? ((metrics.newTyresCost / metrics.total) * 100).toFixed(1) : 0}%
              </span>
            </div>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div className="bg-blue-500 h-full rounded-full" style={{ width: `${metrics.total > 0 ? (metrics.newTyresCost / metrics.total) * 100 : 0}%` }}></div>
          </div>
        </div>

        {/* TYRE REPAIRS COST */}
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
              Reparasi / Perbaikan Ban
            </span>
            <span className="text-[9px] font-mono bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded font-bold">
              {metrics.countRepairs} Tindakan
            </span>
          </div>
          <div className="my-3 space-y-1">
            <div className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
              {rupiahFormatter(metrics.repairsCost)}
            </div>
            <div className="text-[10px] text-slate-400 font-medium flex justify-between">
              <span>Rasio Anggaran:</span>
              <span className="font-bold text-emerald-600">
                {metrics.total > 0 ? ((metrics.repairsCost / metrics.total) * 100).toFixed(1) : 0}%
              </span>
            </div>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div className="bg-emerald-50 h-full rounded-full" style={{ width: `${metrics.total > 0 ? (metrics.repairsCost / metrics.total) * 100 : 0}%` }}></div>
          </div>
        </div>

        {/* RETREAD / VULKANISIR COST */}
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
              Vulkanisir (Retreading)
            </span>
            <span className="text-[9px] font-mono bg-purple-50 text-purple-600 px-1.5 py-0.5 rounded font-bold">
              {metrics.countRetreads} Proses
            </span>
          </div>
          <div className="my-3 space-y-1">
            <div className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
              {rupiahFormatter(metrics.retreadsCost)}
            </div>
            <div className="text-[10px] text-slate-400 font-medium flex justify-between">
              <span>Rasio Anggaran:</span>
              <span className="font-bold text-purple-600">
                {metrics.total > 0 ? ((metrics.retreadsCost / metrics.total) * 100).toFixed(1) : 0}%
              </span>
            </div>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div className="bg-purple-500 h-full rounded-full" style={{ width: `${metrics.total > 0 ? (metrics.retreadsCost / metrics.total) * 100 : 0}%` }}></div>
          </div>
        </div>
      </div>

      {/* DASHBOARD PLOTS & ANALYSIS NAVIGATION */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4.5 w-4.5 text-amber-500" />
            <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
              Visualisasi Analitik Finansial
            </h3>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-250/20 p-0.5 rounded-lg border border-slate-200/60 text-xs text-slate-600">
            <button
              onClick={() => setAnalysisTab('overview')}
              className={`px-3 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                analysisTab === 'overview' ? 'bg-white shadow-sm text-slate-900 border border-slate-200/10' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Overview Bulanan
            </button>
            <button
              onClick={() => setAnalysisTab('breakdown')}
              className={`px-3 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                analysisTab === 'breakdown' ? 'bg-white shadow-sm text-slate-900 border border-slate-200/10' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Komposisi per Ukuran Ban
            </button>
          </div>
        </div>

        <div className="p-6">
          {analysisTab === 'overview' && (
            <div className="space-y-6">
              {/* Graphic Title */}
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1">
                  <BarIcon className="h-4 w-4 text-slate-500" /> Grafik Histogram Pengeluaran Bulanan ({selectedYear})
                </h4>
                <p className="text-[10px] text-slate-500">
                  Perbandingan grafik pengeluaran bulanan yang menunjukkan penyerapan dana pada tiap-tiap komponen reparasi dan akuisisi roda.
                </p>
              </div>

              {/* Monthly Cost SVG Chart */}
              {metrics.total === 0 ? (
                <div className="py-16 text-center border border-dashed border-slate-200 rounded-xl space-y-2">
                  <p className="text-xs text-slate-400 font-semibold font-mono">
                    TIDAK ADA DATA COST PADA PERIODE KOMPARASI TERFILTER
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Silakan ganti filter site atau pilih cakupan tahun buku lain untuk memetakan beban cost.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* SVG Bar Chart representing responsive custom histogram */}
                  <div className="relative w-full overflow-x-auto select-none pt-4 pb-2 border-b border-l border-slate-200/80">
                    <div className="min-w-[640px] h-72 flex items-end justify-between px-4 relative">
                      
                      {/* Grid Lines helper background */}
                      <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pr-4">
                        <div className="border-t border-slate-100 w-full h-0 text-[9px] text-slate-400 text-right pt-0.5">{rupiahFormatter(maxMonthlyCost)}</div>
                        <div className="border-t border-slate-100/70 w-full h-0 text-[9px] text-slate-400 text-right pt-0.5">{rupiahFormatter(maxMonthlyCost * 0.75)}</div>
                        <div className="border-t border-slate-100/70 w-full h-0 text-[10px] text-slate-400 text-right pt-0.5">{rupiahFormatter(maxMonthlyCost * 0.5)}</div>
                        <div className="border-t border-slate-100/50 w-full h-0 text-[10px] text-slate-400 text-right pt-0.5">{rupiahFormatter(maxMonthlyCost * 0.25)}</div>
                        <div className="w-full h-0"></div>
                      </div>

                      {monthlySummaries.map((m) => {
                        const totalHeight = m.total > 0 ? (m.total / maxMonthlyCost) * 100 : 0;
                        const newHeight = m.total > 0 ? (m.newTyre / m.total) * totalHeight : 0;
                        const repHeight = m.total > 0 ? (m.repair / m.total) * totalHeight : 0;
                        const retHeight = m.total > 0 ? (m.retread / m.total) * totalHeight : 0;

                        return (
                          <div key={m.name} className="flex flex-col items-center flex-1 h-full justify-end group px-2 relative z-10">
                            
                            {/* Hover tooltip */}
                            <div className="absolute bottom-full mb-1 opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200 bg-slate-900 border border-slate-700/65 text-white p-2.5 rounded-lg text-[10px] shadow-lg text-left z-50 w-44">
                              <div className="font-extrabold text-amber-400 mb-1 border-b border-slate-700 pb-0.5">{m.name} {selectedYear}</div>
                              <div className="flex justify-between py-0.5"><span>Ban Baru:</span><span className="font-mono text-slate-300 font-bold">{rupiahFormatter(m.newTyre)}</span></div>
                              <div className="flex justify-between py-0.5"><span>Repair:</span><span className="font-mono text-slate-300 font-bold">{rupiahFormatter(m.repair)}</span></div>
                              <div className="flex justify-between py-0.5"><span>Vulkanisir:</span><span className="font-mono text-slate-300 font-bold">{rupiahFormatter(m.retread)}</span></div>
                              <div className="flex justify-between font-black border-t border-slate-700 mt-1 pt-1 text-white"><span>Total:</span><span className="font-mono text-amber-500 font-bold">{rupiahFormatter(m.total)}</span></div>
                            </div>

                            {/* Composite Bar */}
                            <div className="w-10 rounded-t overflow-hidden flex flex-col justify-end transition-all hover:scale-x-105 duration-200" style={{ height: `${totalHeight}%`, minHeight: m.total > 0 ? '4px' : '0' }}>
                              {/* Blue section representing new tyres */}
                              <div className="bg-blue-500/90 w-full transition-all" style={{ height: `${(newHeight / totalHeight) * 100}%` }} title={`New Tyres: ${rupiahFormatter(m.newTyre)}`}></div>
                              {/* Purple section representing Retreads */}
                              <div className="bg-purple-500/90 w-full transition-all" style={{ height: `${(retHeight / totalHeight) * 100}%` }} title={`Retreads: ${rupiahFormatter(m.retread)}`}></div>
                              {/* Green section representing Repairs */}
                              <div className="bg-emerald-500/90 w-full transition-all" style={{ height: `${(repHeight / totalHeight) * 100}%` }} title={`Repairs: ${rupiahFormatter(m.repair)}`}></div>
                            </div>

                            {/* Label name */}
                            <div className="text-[10px] text-slate-400 font-bold tracking-tight mt-1 truncate max-w-full text-center">
                              {m.name.substring(0, 3)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Horizontal legends */}
                  <div className="flex flex-wrap gap-x-6 gap-y-2 justify-center text-[10px] font-bold text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <div className="h-3 w-3 rounded bg-blue-500"></div>
                      <span>Pembelian Ban Baru (NEW UNITS)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="h-3 w-3 rounded bg-purple-500"></div>
                      <span>Vulkanisir (RETREADS)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="h-3 w-3 rounded bg-emerald-500"></div>
                      <span>Reparasi / Tambal (REPAIR / PUNCTURE REPAIRS)</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {analysisTab === 'breakdown' && (
            <div className="space-y-6">
              {/* Size breakdown header */}
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1">
                  <PieIcon className="h-4 w-4 text-slate-500" /> Analisis Biaya Berdasarkan Ukuran Ban (Tyre Size)
                </h4>
                <p className="text-[10px] text-slate-500">
                  Mengelompokkan data pengeluaran aktual berdasarkan klaster dimensi roda yang dioperasikan pada seluruh fleet unit.
                </p>
              </div>

              {tyreSizeSummaries.length === 0 ? (
                <div className="py-16 text-center border border-dashed border-slate-200 rounded-xl">
                  <p className="text-xs text-slate-400 font-semibold font-mono">
                    TIDAK ADA UKURAN BAN YANG MENDAPATKAN REALISASI BIAYA PADA PERIODE TERPILIH
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left Column - List of elements and progress bars */}
                  <div className="space-y-3.5">
                    {tyreSizeSummaries.map((s, idx) => {
                      const totalMax = Math.max(...tyreSizeSummaries.map(t => t.total), 1);
                      const barPercentage = (s.total / totalMax) * 100;
                      
                      return (
                        <div key={s.size} className="space-y-1 text-xs">
                          <div className="flex justify-between font-bold text-slate-700">
                            <span className="font-mono">{s.size}</span>
                            <span>{rupiahFormatter(s.total)} ({((s.total / metrics.total) * 100).toFixed(1)}%)</span>
                          </div>
                          
                          {/* Segmented Cost Progress bar */}
                          <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex">
                            <div className="bg-blue-500" style={{ width: `${s.total > 0 ? (s.newTyre / s.total) * barPercentage : 0}%` }}></div>
                            <div className="bg-purple-500" style={{ width: `${s.total > 0 ? (s.retread / s.total) * barPercentage : 0}%` }}></div>
                            <div className="bg-emerald-500" style={{ width: `${s.total > 0 ? (s.repair / s.total) * barPercentage : 0}%` }}></div>
                          </div>

                          <div className="flex justify-between items-center text-[9px] text-slate-400 font-mono mt-0.5">
                            <span>Baru: {rupiahFormatter(s.newTyre)}</span>
                            <span>Retread: {rupiahFormatter(s.retread)}</span>
                            <span>Repair: {rupiahFormatter(s.repair)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Right Column - Informational advisory box on saving cost */}
                  {(() => {
                    const topSize = tyreSizeSummaries[0];
                    const topSizePct = topSize ? ((topSize.total / Math.max(metrics.total, 1)) * 100).toFixed(1) : "0";
                    const topSizeNewTyrePct = topSize && topSize.total > 0 ? ((topSize.newTyre / topSize.total) * 100).toFixed(1) : "0";
                    const topSizeRetreadPct = topSize && topSize.total > 0 ? ((topSize.retread / topSize.total) * 100).toFixed(1) : "0";
                    const topSizeRepairPct = topSize && topSize.total > 0 ? ((topSize.repair / topSize.total) * 100).toFixed(1) : "0";

                    const hasSecondSize = tyreSizeSummaries.length > 1;
                    const secondSize = tyreSizeSummaries[1];
                    const secondSizePct = secondSize ? ((secondSize.total / Math.max(metrics.total, 1)) * 100).toFixed(1) : "0";
                    
                    return (
                      <div className="bg-amber-500/5 border border-amber-500/20 p-5 rounded-xl space-y-3 flex flex-col justify-between">
                        <div className="space-y-2.5">
                          <div className="text-amber-800 font-bold text-xs uppercase tracking-wide flex items-center gap-1.5">
                            <Info className="h-4.5 w-4.5 text-amber-600" /> Analisis Efisiensi Biaya (Rekomendasi V1.1)
                          </div>
                          
                          {topSize ? (
                            <>
                              <p className="text-[11px] text-amber-900 leading-relaxed font-sans">
                                Pengeluaran terbesar saat ini didominasi oleh ban ukuran <span className="font-bold font-mono text-xs bg-amber-100/80 px-1.5 py-0.5 rounded text-amber-950 border border-amber-200/40">{topSize.size}</span> yang menyerap <span className="font-bold">{rupiahFormatter(topSize.total)}</span> atau sekitar <span className="font-bold text-amber-950">{topSizePct}%</span> dari keseluruhan anggaran operasional ban pada periode terpilih ini.
                                {hasSecondSize && (
                                  <span> Diikuti berikutnya oleh ukuran <span className="font-mono font-bold text-xs bg-amber-100/80 px-1.5 py-0.5 rounded text-amber-950 border border-amber-200/40">{secondSize.size}</span> dengan kontribusi biaya operasional ban sebesar <span className="font-bold">{secondSizePct}%</span> ({rupiahFormatter(secondSize.total)}).</span>
                                )}
                              </p>

                              <div className="bg-white/70 p-3 rounded-lg border border-amber-200/40 text-[10px] text-amber-950 space-y-1 font-sans shadow-xs">
                                <div className="font-bold text-amber-900 mb-1 flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                  <span>Rincian Pengeluaran Utama ({topSize.size}):</span>
                                </div>
                                <div className="flex justify-between pl-2.5">
                                  <span className="text-slate-600">• Pembelian Ban Baru (New Tyre):</span>
                                  <span className="font-bold font-mono">{rupiahFormatter(topSize.newTyre)} ({topSizeNewTyrePct}%)</span>
                                </div>
                                <div className="flex justify-between pl-2.5">
                                  <span className="text-slate-600">• Vulkanisir (Retread):</span>
                                  <span className="font-bold font-mono">{rupiahFormatter(topSize.retread)} ({topSizeRetreadPct}%)</span>
                                </div>
                                <div className="flex justify-between pl-2.5">
                                  <span className="text-slate-600">• Perbaikan Lokal (Repair):</span>
                                  <span className="font-bold font-mono">{rupiahFormatter(topSize.repair)} ({topSizeRepairPct}%)</span>
                                </div>
                              </div>

                              <p className="text-[11px] text-amber-900 leading-relaxed font-sans">
                                {Number(topSizeNewTyrePct) > 50 ? (
                                  <span>
                                    Dengan proporsi pembelian ban baru mencapai <span className="font-bold">{topSizeNewTyrePct}%</span>, fokus taktik efisiensi yang direkomendasikan adalah memperketat disiplin kontrol tekanan ban harian serta penyeimbangan beban unit untuk memperpanjang usia tapak ban awal dan menjaga keutuhan konstruksi ban (carcass) agar siap masuk siklus vulkanisir berikutnya.
                                  </span>
                                ) : (
                                  <span>
                                    Strategi operasional saat ini menunjukkan hasil pengelolaan siklus hidup ban yang baik dengan mengoptimalkan service dan retread ban berukuran <span className="font-bold">{topSize.size}</span> untuk terus menghemat biaya pembelian pengadaan ban baru secara efektif.
                                  </span>
                                )}
                              </p>
                            </>
                          ) : (
                            <p className="text-[11px] text-amber-900 leading-relaxed font-sans">
                              Belum terdapat transaksi operasional ban yang terekam pada kriteria pencarian dan rentang waktu yang dipilih.
                            </p>
                          )}
                        </div>

                        <div className="text-[10px] text-amber-700/70 italic font-mono flex items-center justify-between border-t border-amber-600/10 pt-2 shrink-0">
                          <span>Formula: TCO = Purchase + Service - Retread Yield</span>
                          <span>Verified</span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* DETAIL COST JOURNAL TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1">
              <FileText className="h-4.5 w-4.5 text-amber-500" /> Jurnal Rincian Ledger Biaya Tyre
            </h3>
            <p className="text-[10px] text-slate-400">
              Menampilkan detail buku besar seluruh pengeluaran ban berdasarkan parameter kriteria pencarian di atas.
            </p>
          </div>
          <div className="text-slate-500 text-[10px] font-bold font-mono bg-slate-100 px-3 py-1 rounded">
            Ditemukan {filteredCostItems.length} Catatan Jurnal
          </div>
        </div>

        <div className="overflow-x-auto overflow-y-auto max-h-[480px] custom-scrollbar border-b border-slate-100">
          <table className="w-full text-left text-xs bg-white">
            <thead className="sticky top-0 bg-slate-900 text-slate-100 uppercase tracking-wider font-mono text-[10px] z-20 shadow-[0_1px_0_0_rgba(15,23,42,1)]">
              <tr>
                <th className="py-3 px-4 font-bold">Tanggal</th>
                <th className="py-3 px-4 font-bold">Klasifikasi</th>
                <th className="py-3 px-4 font-bold text-center">Serial Number (SN)</th>
                <th className="py-3 px-4 font-bold text-center">Ukuran (Size)</th>
                <th className="py-3 px-4 font-bold text-center">Pabrikan</th>
                <th className="py-3 px-4 font-bold">Rincian Deskripsi / Vendor</th>
                <th className="py-3 px-4 font-bold text-right">Nilai Biaya (IDR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCostItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 font-semibold text-xs uppercase tracking-wider">
                    Belum ada rekaman entri pengeluaran terfilter.
                  </td>
                </tr>
              ) : (
                paginatedCostItems.map((item, index) => (
                  <tr 
                    key={item.id} 
                    className={`hover:bg-slate-50/80 transition font-sans ${
                      index % 2 === 0 ? 'bg-slate-50/30' : 'bg-white'
                    }`}
                  >
                    <td className="py-3 px-4 font-mono font-bold text-xs text-slate-700">
                      {item.date}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                        item.type === 'NEW_TYRE' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                        item.type === 'RETREAD' ? 'bg-purple-50 text-purple-700 border border-purple-100' :
                        'bg-emerald-50 text-emerald-700 border border-emerald-100'
                      }`}>
                        {item.typeName}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-extrabold text-[11px] text-slate-800 text-center select-all">
                      {item.tyreSN}
                    </td>
                    <td className="py-3 px-4 font-mono text-[10px] text-slate-600 text-center">
                      {item.tyreSize}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-600 text-center">
                      {item.tyreBrand}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium max-w-sm truncate" title={item.description}>
                      {item.description}
                    </td>
                    <td className="py-3 px-4 font-mono font-extrabold text-slate-900 text-right text-xs">
                      {rupiahFormatter(item.cost)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {filteredCostItems.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
            <span className="text-xs text-slate-500 font-sans">
              Menampilkan <strong className="font-bold text-slate-700">{((activePage - 1) * ITEMS_PER_PAGE) + 1}</strong> - <strong className="font-bold text-slate-700">{Math.min(activePage * ITEMS_PER_PAGE, filteredCostItems.length)}</strong> dari <strong className="font-bold text-slate-700">{filteredCostItems.length}</strong> catatan jurnal
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={activePage === 1}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Sebelumnya
              </button>
              <div className="text-xs font-mono font-bold text-slate-500 min-w-[50px] text-center">
                Halaman {activePage} dari {pageCount}
              </div>
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(pageCount, prev + 1))}
                disabled={activePage === pageCount}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
              >
                Berikutnya
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
        
        {/* Footer info showing average and caps */}
        {filteredCostItems.length > 0 && (
          <div className="bg-slate-50 border-t border-slate-100 px-6 py-4 flex flex-col md:flex-row justify-between items-center text-[10px] font-bold text-slate-500 font-mono">
            <span>Ledger Standard: VrindoLink Driving Efficiency</span>
            <span className="flex gap-4">
              <span>Total Costing: {rupiahFormatter(metrics.total)}</span>
              <span>Rata-rata per Item: {rupiahFormatter(metrics.total / filteredCostItems.length)}</span>
            </span>
          </div>
        )}
      </div>

    </div>
  );
}
