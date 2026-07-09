/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Tyre, Company, WearLimit, User, Repair, Equipment, Mounting, PriceListItem, Inspection, ScrapAnalysis, WorkOrder } from '../types';
import { Disc, Plus, Search, Filter, AlertTriangle, ShieldCheck, ChevronRight, ChevronLeft, ChevronsLeft, ChevronsRight, Settings, Maximize2, Minimize2, Trash2, RefreshCcw } from 'lucide-react';
import { Database } from '../data/initialData';
import SafetyConfirmModal from './SafetyConfirmModal';
import { Html5QrcodeScanner } from 'html5-qrcode';

interface TyreManagementProps {
  tyres: Tyre[];
  companies: Company[];
  wearLimits: WearLimit[];
  equipment?: Equipment[];
  mountings?: Mounting[];
  onAddTyre: (t: Tyre) => void;
  onAddWearLimit: (wl: Omit<WearLimit, 'id'>) => void;
  onUpdateWearLimits?: (wls: WearLimit[]) => void;
  onUpdateTyres?: (tyres: Tyre[]) => void;
  currentUser: User;
  currentSiteId: number | 'all';
  sizes?: string[];
  brands?: string[];
  patterns?: string[];
  onUpdateSizes?: (updated: string[]) => void;
  onUpdateBrands?: (updated: string[]) => void;
  onUpdatePatterns?: (updated: string[]) => void;
  repairs?: Repair[];
  inspections?: Inspection[];
  scrapAnalyses?: ScrapAnalysis[];
  workOrders?: WorkOrder[];
  priceList?: PriceListItem[];
  onUpdatePriceList?: (p: PriceListItem[]) => void;
  initialSearchQuery?: string;
  onRevertScrap?: (scrapId: number | null, tyreId: string) => void;
}

export default function TyreManagement({
  tyres,
  companies,
  wearLimits,
  onAddTyre,
  onAddWearLimit,
  onUpdateWearLimits,
  onUpdateTyres,
  currentUser,
  currentSiteId,
  sizes = ['27.00R49', '18.00R33', '14.00R24'],
  brands = ['Bridgestone', 'Michelin', 'Goodyear', 'Yokohama'],
  patterns = ['VLTS', 'X-TRAUD', 'ROCK-G5', 'L5S', 'XRSD'],
  onUpdateSizes = () => {},
  onUpdateBrands = () => {},
  onUpdatePatterns = () => {},
  repairs = [],
  inspections = [],
  scrapAnalyses = [],
  workOrders = [],
  equipment = [],
  mountings = [],
  priceList = [],
  onUpdatePriceList = () => {},
  initialSearchQuery,
  onRevertScrap
}: TyreManagementProps) {
  const [activeSubTab, setActiveSubTab] = useState<'inventory' | 'wear-limits' | 'master-attributes' | 'price-list'>('inventory');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showLimitForm, setShowLimitForm] = useState(false);
  const [editingLimitId, setEditingLimitId] = useState<number | null>(null);
  const [isTableFullscreen, setIsTableFullscreen] = useState(false);
  const [selectedTyreDetail, setSelectedTyreDetail] = useState<Tyre | null>(null);
  const [showScanner, setShowScanner] = useState(false);

  const setSizes = (updated: string[]) => {
    onUpdateSizes(updated);
  };
  const setBrands = (updated: string[]) => {
    onUpdateBrands(updated);
  };
  const setPatterns = (updated: string[]) => {
    onUpdatePatterns(updated);
  };

  // Tyre Form fields
  const [sn, setSn] = useState('');
  const [size, setSize] = useState(() => {
    const list = Database.get<string[]>('sizes', ['27.00R49', '18.00R33', '14.00R24']);
    return list[0] || '27.00R49';
  });
  const [brand, setBrand] = useState(() => {
    const list = Database.get<string[]>('brands', ['Bridgestone', 'Michelin', 'Goodyear', 'Yokohama']);
    return list[0] || 'Bridgestone';
  });
  const [pattern, setPattern] = useState(() => {
    const list = Database.get<string[]>('patterns', ['VLTS', 'X-TRAUD', 'ROCK-G5', 'L5S', 'XRSD']);
    return list[0] || 'VLTS';
  });
  const [type, setType] = useState('Radial');
  const [otd, setOtd] = useState<number>(65.0);
  const [condition, setCondition] = useState<Tyre['condition']>('NEW');
  const [siteId, setSiteId] = useState('');
  const [notes, setNotes] = useState('');
  const [purchaseCost, setPurchaseCost] = useState<number | ''>('');
  const [selectedPriceListId, setSelectedPriceListId] = useState<string>('');
  const [manualDate, setManualDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  // Master Price List Management States
  const [plSiteId, setPlSiteId] = useState<string>('');
  const [plSize, setPlSize] = useState('27.00R49');
  const [plBrand, setPlBrand] = useState('Bridgestone');
  const [plPattern, setPlPattern] = useState('VLTS');
  const [plType, setPlType] = useState('Radial');
  const [plPrice, setPlPrice] = useState<number>(100000000);
  const [plOtd, setPlOtd] = useState<number>(50.0);
  const [editingPriceId, setEditingPriceId] = useState<number | null>(null);
  const [isAddingPriceItem, setIsAddingPriceItem] = useState(false);

  // Wear Limit standard fields
  const [limitSize, setLimitSize] = useState(() => {
    const list = Database.get<string[]>('sizes', ['27.00R49', '18.00R33', '14.00R24']);
    return list[0] || '27.00R49';
  });
  const [limitPattern, setLimitPattern] = useState(() => {
    const list = Database.get<string[]>('patterns', ['VLTS', 'X-TRAUD', 'ROCK-G5', 'L5S', 'XRSD']);
    return list[0] || 'VLTS';
  });
  const [limitWear, setLimitWear] = useState<number>(10.0);
  const [limitWarn, setLimitWarn] = useState<number>(16.0);
  const [limitSiteId, setLimitSiteId] = useState('');
  const [limitNotes, setLimitNotes] = useState('');

  // Sync state drop downs to loaded master lists
  useEffect(() => {
    if (sizes.length > 0 && !sizes.includes(size)) {
      setSize(sizes[0]);
    }
  }, [sizes]);

  useEffect(() => {
    if (brands.length > 0 && !brands.includes(brand)) {
      setBrand(brands[0]);
    }
  }, [brands]);

  useEffect(() => {
    if (patterns.length > 0 && !patterns.includes(pattern)) {
      setPattern(patterns[0]);
    }
  }, [patterns]);

  useEffect(() => {
    if (sizes.length > 0 && !sizes.includes(limitSize)) {
      setLimitSize(sizes[0]);
    }
  }, [sizes]);

  // Local query searches
  const [searchQuery, setSearchQuery] = useState('');
  const [filterState, setFilterState] = useState<string>('all');

  // Sync with Global Search if provided
  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setSearchQuery(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  useEffect(() => {
    if (showScanner) {
      const scanner = new Html5QrcodeScanner("reader", {
        fps: 30, // Ditingkatkan dari 10 ke 30 agar lebih responsif menangkap gambar
        qrbox: (viewfinderWidth, viewfinderHeight) => {
          // Membuat ukuran kotak pemindai dinamis menyesuaikan ukuran layar HP/Perangkat
          const minEdgePercentage = 0.8;
          const width = Math.floor(viewfinderWidth * minEdgePercentage);
          return { width: width, height: 150 }; // Cocok untuk barcode panjang
        },
        aspectRatio: 1.0, // Optimal untuk kamera HP
      }, false);

      scanner.render((decodedText: string) => {
        setSn(decodedText);
        setShowScanner(false);
        scanner.clear();
      }, (errorMessage: string) => {
        // Abaikan error saat proses pemindaian berjalan terus
      });

      return () => {
        scanner.clear();
      };
    }
  }, [showScanner]);
  const [safetyModal, setSafetyModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    actionText?: string;
    severity?: 'warning' | 'danger' | 'info';
    requireSlider?: boolean;
    requireTypedWord?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  // Pagination State for registered tyres list
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Reset page to 1 when filters or size changes
  useEffect(() => {
    setCurrentPage(1);
  }, [currentSiteId, searchQuery, filterState, pageSize, tyres.length]);

  // Filter based on Site Isolation (COMP-006)
  const siteFilteredTyres = tyres.filter((t) => {
    if (currentSiteId === 'all') return true;
    return t.site_id === currentSiteId;
  });

  const finalTyres = siteFilteredTyres.filter((t) => {
    const matchSearch =
      t.serial_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.manufacture.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.size.includes(searchQuery);

    const matchStatus = filterState === 'all' || t.status === filterState;
    return matchSearch && matchStatus;
  });

  const totalPages = Math.ceil(finalTyres.length / pageSize) || 1;
  const startIdx = (currentPage - 1) * pageSize;
  const paginatedTyres = finalTyres.slice(startIdx, startIdx + pageSize);

  const startRecord = finalTyres.length > 0 ? startIdx + 1 : 0;
  const endRecord = Math.min(currentPage * pageSize, finalTyres.length);

  // Generate page numbers range for clean navigation
  const pageNumbers = [];
  const maxVisibleOffset = 2; // Show currentPage - 2 to currentPage + 2
  let startPage = Math.max(1, currentPage - maxVisibleOffset);
  let endPage = Math.min(totalPages, currentPage + maxVisibleOffset);

  // Balance out if we are at edge of pagination boundary
  if (currentPage <= maxVisibleOffset) {
    endPage = Math.min(totalPages, 1 + maxVisibleOffset * 2);
  } else if (currentPage + maxVisibleOffset >= totalPages) {
    startPage = Math.max(1, totalPages - maxVisibleOffset * 2);
  }

  for (let i = startPage; i <= endPage; i++) {
    pageNumbers.push(i);
  }

  // Allowed sites list for selection matching user role
  const allowedSites = companies.filter((c) => {
    if (currentUser.role === 'super_admin') return c.parent_id !== null;
    if (currentUser.role === 'company_admin') {
      return c.parent_id === currentUser.company_id || c.id === currentUser.company_id;
    }
    return c.id === currentUser.company_id;
  });

  const finalWearLimits = wearLimits.filter((wl) => {
    if (currentSiteId === 'all') {
      return allowedSites.some((s) => s.id === wl.site_id);
    }
    return wl.site_id === currentSiteId;
  });

  const finalPriceList = priceList.filter((pl) => {
    if (currentSiteId === 'all') {
      return allowedSites.some((s) => s.id === pl.site_id);
    }
    return pl.site_id === currentSiteId;
  });

  const handleCreateTyre = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sn || !size || !brand || !pattern || !otd || !siteId) {
      alert('Tolong lengkapi atribut ban yang bertanda bintang (*)');
      return;
    }

    // Check Duplicate Serial Number
    const exists = tyres.some((t) => t.serial_number.toLowerCase() === sn.toLowerCase());
    if (exists) {
      alert(`Ban dengan Serial Number (SN) '${sn}' sudah terdaftar dalam gudang!`);
      return;
    }

    onAddTyre({
      serial_number: sn.toUpperCase(),
      size,
      manufacture: brand,
      pattern: pattern.toUpperCase(),
      type,
      otd: Number(otd),
      rtd_1: Number(otd), // initially dynamic RTD equals OTD
      rtd_2: Number(otd),
      rtd_3: Number(otd),
      purchase_date: manualDate,
      condition,
      company_id: currentUser.role === 'super_admin' ? 1 : currentUser.company_id,
      site_id: Number(siteId),
      status: 'STOCK',
      notes,
      created_by: currentUser.id,
      created_at: new Date(manualDate).toISOString(),
      purchase_cost: purchaseCost !== '' ? Number(purchaseCost) : undefined
    });

    // Reset Form
    setSn('');
    setNotes('');
    setPurchaseCost('');
    setSelectedPriceListId('');
    setManualDate(new Date().toISOString().split('T')[0]);
    setShowAddForm(false);
  };

  const handleCreateWearLimit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!limitSize || !limitWear || !limitWarn || !limitSiteId) {
      alert('Mohon lengkapi seluruh isian formulir wear limit!');
      return;
    }

    if (editingLimitId !== null && onUpdateWearLimits) {
      const updatedLimits = wearLimits.map(wl => 
        wl.id === editingLimitId 
          ? {
              ...wl,
              site_id: Number(limitSiteId),
              tyre_size: limitSize,
              pattern: limitPattern.toUpperCase() || undefined,
              wear_limit_rtd: Number(limitWear),
              warning_rtd: Number(limitWarn),
              notes: limitNotes || undefined
            }
          : wl
      );
      onUpdateWearLimits(updatedLimits);
    } else {
      onAddWearLimit({
        site_id: Number(limitSiteId),
        tyre_size: limitSize,
        pattern: limitPattern.toUpperCase() || undefined,
        wear_limit_rtd: Number(limitWear),
        warning_rtd: Number(limitWarn),
        effective_date: new Date().toISOString().split('T')[0],
        notes: limitNotes || undefined
      });
    }

    setLimitSiteId('');
    setLimitPattern('');
    setLimitNotes('');
    setShowLimitForm(false);
    setEditingLimitId(null);
  };

  const handleEditWearLimit = (wl: WearLimit) => {
    setLimitSiteId(String(wl.site_id));
    setLimitSize(wl.tyre_size);
    setLimitPattern(wl.pattern || '');
    setLimitWear(wl.wear_limit_rtd);
    setLimitWarn(wl.warning_rtd);
    setLimitNotes(wl.notes || '');
    setEditingLimitId(wl.id);
    setShowLimitForm(true);
  };

  const handleDeleteWearLimit = (id: number) => {
    if (window.confirm("Apakah Anda yakin ingin menghapus konfigurasi wear limit ini?")) {
      if (onUpdateWearLimits) {
        onUpdateWearLimits(wearLimits.filter(wl => wl.id !== id));
      }
    }
  };

  const getSiteName = (id: number) => {
    const s = companies.find((c) => c.id === id);
    return s ? `${s.name} (${s.code})` : `Site #${id}`;
  };

  return (
    <div id="tyre-mgmt" className="space-y-6">
      {/* Upper Navigation Toggle tab */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveSubTab('inventory')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider relative -mb-px border-b-2 transition ${
            activeSubTab === 'inventory'
              ? 'border-amber-500 text-amber-600 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          📦 Registrasi & Gudang Ban
        </button>
        <button
          onClick={() => setActiveSubTab('wear-limits')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider relative -mb-px border-b-2 transition ${
            activeSubTab === 'wear-limits'
              ? 'border-amber-500 text-amber-600 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          ⚙️ Aturan Wear Limit RTD
        </button>
        <button
          onClick={() => setActiveSubTab('master-attributes')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider relative -mb-px border-b-2 transition ${
            activeSubTab === 'master-attributes'
              ? 'border-amber-500 text-amber-600 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          🗃️ Atribut Master Ban
        </button>
        <button
          onClick={() => setActiveSubTab('price-list')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider relative -mb-px border-b-2 transition ${
            activeSubTab === 'price-list'
              ? 'border-amber-400 text-amber-655 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          💰 Master Price List Tyre
        </button>
      </div>

      {activeSubTab === 'inventory' && (
        <div className="space-y-6">
          {/* Form and Header Title */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div>
              <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <Disc className="h-5.5 w-5.5 text-amber-500" />
                Registrasi & Manajemen Gudang Ban
              </h1>
              <p className="text-xs text-slate-400 font-medium font-sans">
                Registrasikan serial number (SN), catat sisa tread depth (groove depth), ketebalan awal ban fabrikasi.
              </p>
            </div>

            <button
              onClick={() => {
                if (allowedSites.length > 0) {
                  setSiteId(String(allowedSites[0].id));
                }
                setShowAddForm(!showAddForm);
              }}
              className="flex items-center gap-1.5 px-3 py-2 bg-amber-500 hover:bg-amber-600 font-semibold text-slate-950 rounded-lg text-xs shadow-sm transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Registrasi Ban Baru
            </button>
          </div>

          {/* New Tyre creation Form form */}
          {showAddForm && (
            <form onSubmit={handleCreateTyre} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm animate-fade-in space-y-4">
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-widest border-b border-slate-100 pb-2 flex justify-between items-center">
                <span>Registrasikan Tyre Baru ke Sistem (Status: STOCK)</span>
                <span className="text-[10px] bg-amber-105 text-amber-800 px-2 py-0.5 rounded font-mono font-bold">INTEGRATED WITH PRICE LIST</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div className="md:col-span-3 bg-amber-50/50 p-3.5 rounded-xl border border-amber-250 shadow-sm space-y-2">
                  <label className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">
                    📋 PILIH SPESIFIKASI DARI MASTER PRICE LIST TYRE (AUTOFILL SEKALIGUS)
                  </label>
                  <select
                    value={selectedPriceListId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedPriceListId(val);
                      if (val) {
                        const item = priceList.find(p => String(p.id) === val);
                        if (item) {
                          setSize(item.tyre_size || '');
                          setBrand(item.brand || '');
                          setPattern(item.pattern || '');
                          setType(item.type || 'Radial');
                          setOtd(item.otd !== undefined && item.otd !== null ? item.otd : 0);
                          if (condition !== 'NEW') {
                            setPurchaseCost(0);
                          } else {
                            setPurchaseCost(item.price !== undefined && item.price !== null ? item.price : 0);
                          }
                        }
                      }
                    }}
                    className="w-full bg-white border border-amber-300 focus:border-amber-550 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 focus:ring-1 focus:ring-amber-500 outline-none"
                  >
                    <option value="">-- Registrasi Manual (Ketik Manual & Tanpa Autofill Price List) --</option>
                    {finalPriceList.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.brand} {item.tyre_size} {item.pattern ? `[${item.pattern}]` : ''} - OTD {item.otd || '-'} mm {currentUser.role !== 'site_user' && `- Harga Default: Rp ${item.price.toLocaleString('id-ID')}`}
                      </option>
                    ))}
                  </select>
                  <p className="text-[10px] text-amber-700 font-medium font-sans">
                    💡 Pilih item di atas untuk mengisikan otomatis data **Ukuran Penampang (Size)**, **Merek Pabrikan**, **Pola Tapak (Pattern)**, **Konstruksi**, **OTD**{currentUser.role !== 'site_user' && ', dan **Harga Pembelian** penawaran terbaru. Anda tetap bebas menyesuaikan harganya apabila dibeli dengan diskon/harga khusus!'}.
                  </p>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-slate-600 block">Serial Number (SN Bawaan)* </label>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setShowScanner(!showScanner)} className="text-[10px] text-amber-600 hover:text-amber-700 font-bold flex items-center gap-0.5 cursor-pointer">
                        {showScanner ? 'Tutup Scanner' : 'Scan Barcode'}
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={sn}
                    onChange={(e) => setSn(e.target.value)}
                    placeholder="cth: SN-BS-90234"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  />
                  {showScanner && <div id="reader" className="mt-2 w-full"></div>}
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-slate-600">Ukuran Penampang (Size) *</label>
                    {!selectedPriceListId && (
                      <button
                        type="button"
                        onClick={() => {
                          const newS = prompt("Masukkan Ukuran Penampang (Size) Baru (cth: 29.5R25):");
                          if (newS && newS.trim()) {
                            const val = newS.trim().toUpperCase();
                            if (sizes.includes(val)) {
                              alert("Ukuran ini sudah terdaftar.");
                              setSize(val);
                            } else {
                              const updated = [...sizes, val];
                              setSizes(updated);
                              Database.save('sizes', updated);
                              setSize(val);
                            }
                          }
                        }}
                        className="text-[10px] text-amber-600 hover:text-amber-700 font-bold flex items-center gap-0.5 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" /> Tambah Baru
                      </button>
                    )}
                  </div>
                  {selectedPriceListId ? (
                    <input
                      type="text"
                      value={size || '-'}
                      readOnly
                      disabled
                      className="w-full border border-amber-200 bg-amber-50/60 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none cursor-not-allowed"
                    />
                  ) : (
                    <select
                      value={size}
                      onChange={(e) => setSize(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    >
                      {sizes.map((sz) => (
                        <option key={sz} value={sz}>{sz}</option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-slate-600">Merek Pabrikan (Manufacture) *</label>
                    {!selectedPriceListId && (
                      <button
                        type="button"
                        onClick={() => {
                          const newB = prompt("Masukkan Merek Pabrikan Baru (cth: Toyo):");
                          if (newB && newB.trim()) {
                            const val = newB.trim();
                            const capitalized = val.charAt(0).toUpperCase() + val.slice(1);
                            if (brands.includes(capitalized)) {
                              alert("Merek ini sudah terdaftar.");
                              setBrand(capitalized);
                            } else {
                              const updated = [...brands, capitalized];
                              setBrands(updated);
                              Database.save('brands', updated);
                              setBrand(capitalized);
                            }
                          }
                        }}
                        className="text-[10px] text-amber-600 hover:text-amber-700 font-bold flex items-center gap-0.5 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" /> Tambah Baru
                      </button>
                    )}
                  </div>
                  {selectedPriceListId ? (
                    <input
                      type="text"
                      value={brand || '-'}
                      readOnly
                      disabled
                      className="w-full border border-amber-200 bg-amber-50/60 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none cursor-not-allowed"
                    />
                  ) : (
                    <select
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    >
                      {brands.map((br) => (
                        <option key={br} value={br}>{br}</option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-slate-600 font-sans">Pola Tapak (Pattern) *</label>
                    {!selectedPriceListId && (
                      <button
                        type="button"
                        onClick={() => {
                          const newP = prompt("Masukkan Pola Tapak (Pattern) Baru (cth: E3):");
                          if (newP && newP.trim()) {
                            const val = newP.trim().toUpperCase();
                            if (patterns.includes(val)) {
                              alert("Pola tapak ini sudah terdaftar.");
                              setPattern(val);
                            } else {
                              const updated = [...patterns, val];
                              setPatterns(updated);
                              Database.save('patterns', updated);
                              setPattern(val);
                            }
                          }
                        }}
                        className="text-[10px] text-amber-600 hover:text-amber-700 font-bold flex items-center gap-0.5 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" /> Tambah Baru
                      </button>
                    )}
                  </div>
                  {selectedPriceListId ? (
                    <input
                      type="text"
                      value={pattern || '-'}
                      readOnly
                      disabled
                      className="w-full border border-amber-200 bg-amber-50/60 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none cursor-not-allowed"
                    />
                  ) : (
                    <select
                      value={pattern}
                      onChange={(e) => setPattern(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    >
                      {patterns.map((pt) => (
                        <option key={pt} value={pt}>{pt}</option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Tipe Konstruksi Roda *</label>
                  {selectedPriceListId ? (
                    <input
                      type="text"
                      value={type === 'Radial' ? 'Radial (Kawat Baja)' : type === 'Bias' ? 'Bias (Nylon / Benang)' : (type || '-')}
                      readOnly
                      disabled
                      className="w-full border border-amber-200 bg-amber-50/60 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none cursor-not-allowed"
                    />
                  ) : (
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    >
                      <option value="Radial">Radial (Kawat Baja)</option>
                      <option value="Bias">Bias (Nylon / Benang)</option>
                    </select>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Original Tread Depth (OTD) * (mm)</label>
                  {selectedPriceListId ? (
                    <input
                      type="text"
                      value={otd !== undefined && otd !== null ? `${otd} mm` : '-'}
                      readOnly
                      disabled
                      className="w-full border border-amber-200 bg-amber-50/60 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none cursor-not-allowed"
                    />
                  ) : (
                    <input
                      type="number"
                      step="0.1"
                      value={otd}
                      onChange={(e) => setOtd(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                      required
                    />
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Kondisi Awal Penerimaan *</label>
                  <div className="flex gap-4 mt-2">
                    <label className="text-xs flex items-center gap-1 cursor-pointer font-medium text-slate-600">
                      <input type="radio" checked={condition === 'NEW'} onChange={() => { setCondition('NEW'); }} className="accent-amber-500" /> Ban Baru (NEW)
                    </label>
                    <label className="text-xs flex items-center gap-1 cursor-pointer font-medium text-slate-600">
                      <input type="radio" checked={condition === 'USED'} onChange={() => { setCondition('USED'); setPurchaseCost(0); }} className="accent-amber-500" /> Bekas (USED)
                    </label>
                    <label className="text-xs flex items-center gap-1 cursor-pointer font-medium text-slate-600">
                      <input type="radio" checked={condition === 'RETREAD'} onChange={() => { setCondition('RETREAD'); setPurchaseCost(0); }} className="accent-amber-500" /> Masakan (RETREAD)
                    </label>
                  </div>
                </div>

                {currentUser.role !== 'site_user' && (
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1 font-sans">Harga Pembelian (IDR)</label>
                    <input
                      type="number"
                      value={purchaseCost}
                      onChange={(e) => setPurchaseCost(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="Kosongkan jika ingin memakai estimasi otomatis"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none font-mono"
                    />
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1 font-sans">Lokasi Penerimaan Gudang *</label>
                  <select
                    value={siteId}
                    onChange={(e) => setSiteId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  >
                    <option value="">-- Lokasi Penempatan --</option>
                    {allowedSites.map((site) => (
                      <option key={site.id} value={site.id}>{site.name} ({site.code})</option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Tanggal Data (Penerimaan) *</label>
                  <input
                    type="date"
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  />
                  <p className="text-[9px] text-slate-500 mt-0.5">Dapat diubah untuk keperluan backdate data historis.</p>
                </div>

                <div className="md:col-span-2">
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Latar Belakang / Catatan Penerimaan</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Sebutkan vendor atau purchase invoice..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs transition"
                >
                  Batalkan
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 font-bold text-slate-950 rounded-lg text-xs transition"
                >
                  Simpan Penerimaan Ban
                </button>
              </div>
            </form>
          )}

          <div className={isTableFullscreen ? "fixed inset-0 z-[150] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 md:p-8" : "w-full"}>
            <div className={isTableFullscreen ? "bg-slate-100 border border-slate-300 rounded-2xl shadow-2xl overflow-hidden w-full max-w-7xl h-[92vh] flex flex-col p-6 space-y-4 font-sans animate-fade-in" : "space-y-6"}>
              {isTableFullscreen && (
                <div className="flex justify-between items-center bg-white border border-slate-200 rounded-xl p-4 shadow-sm shrink-0">
                  <div>
                    <h2 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                      <Disc className="h-5 w-5 text-amber-500 animate-spin" style={{ animationDuration: '6s' }} />
                      Layar Penuh: Monitoring Persediaan Ban ({currentSiteId === 'all' ? 'Semua Gudang' : getSiteName(Number(currentSiteId))})
                    </h2>
                    <p className="text-[10px] text-slate-500 font-bold font-mono">
                      Menyajikan pandangan penuh satu layar laptop untuk kenyamanan pengecekan data tapak alur groove.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsTableFullscreen(false)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-lg text-xs transition uppercase cursor-pointer shadow-sm shrink-0"
                  >
                    <Minimize2 className="h-4 w-4" /> Keluar Layar Penuh
                  </button>
                </div>
              )}

              {/* Sifter filters */}
              <div className="bg-slate-50 border border-slate-205 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between shadow-sm shrink-0">
            {/* Search query input */}
            <div className="relative w-full md:w-72">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-slate-400" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari Serial Number atau merek..."
                className="w-full bg-white border border-slate-200 text-xs rounded-lg pl-9 pr-4 py-1.5 focus:ring-1 focus:ring-amber-500 focus:outline-none"
              />
            </div>

            {/* Sifter buttons & Fullscreen trigger */}
            <div className="flex flex-wrap gap-2 w-full md:w-auto shrink-0 justify-end items-center">
              {[
                { id: 'all', label: 'Semua Status' },
                { id: 'STOCK', label: '📦 di Gudang (STOCK)' },
                { id: 'MOUNTED', label: '⚡ Terpasang (MOUNTED)' },
                { id: 'REPAIR', label: '🛠️ Perbaikan (REPAIR)' },
                { id: 'SCRAP', label: '🔴 Afkir (SCRAP)' }
              ].map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setFilterState(btn.id)}
                  className={`px-3 py-1 text-xs rounded font-bold transition border cursor-pointer ${
                    filterState === btn.id
                      ? 'bg-amber-500 border-amber-500 text-slate-950'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {btn.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setIsTableFullscreen(!isTableFullscreen)}
                className="flex items-center gap-1.5 px-3 py-1 text-xs bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-700 font-bold rounded shadow-sm transition cursor-pointer font-sans"
                title={isTableFullscreen ? "Keluar Layar Penuh (Mengecil)" : "Tampilan Layar Penuh (Fullscreen)"}
              >
                {isTableFullscreen ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" />
                    Keluar Layar Penuh
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5" />
                    Layar Penuh
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Tyre Table list */}
          <div className={`bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden ${isTableFullscreen ? 'flex-1 min-h-0 flex flex-col' : ''}`}>
            <div className={`overflow-x-auto ${isTableFullscreen ? 'flex-1 overflow-y-auto' : ''}`}>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-mono text-[9px]">
                    <th className="py-2.5 px-4">Serial Number (SN)</th>
                    <th className="py-2.5 px-4">Brand / Dimensi</th>
                    <th className="py-2.5 px-4">Pola Tapak</th>
                    <th className="py-2.5 text-center px-4">Kondisi</th>
                    <th className="py-2.5 px-4">Gudang / Site Kerja</th>
                    <th className="py-2.5 text-right px-4">Tread Depth (Groove)</th>
                    <th className="py-2.5 text-center px-4">Histori Repair</th>
                    <th className="py-2.5 text-center px-4">Status Ban</th>
                    <th className="py-2.5 text-right px-4 w-24">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {finalTyres.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400 font-medium">
                        Tidak ada ban terdaftar yang berstatus demikian pada site ini.
                      </td>
                    </tr>
                  ) : (
                    paginatedTyres.map((tyre) => (
                      <tr key={tyre.serial_number} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-800 text-sm">
                          <button 
                            onClick={() => setSelectedTyreDetail(tyre)}
                            className="text-amber-600 hover:text-amber-700 underline underline-offset-2 cursor-pointer transition"
                          >
                            {tyre.serial_number}
                          </button>
                        </td>
                        <td className="py-3.5 px-4">
                           <span className="font-bold text-slate-800 text-xs">{tyre.size}</span>
                           <span className="text-[10px] text-slate-400 font-mono block">{tyre.manufacture} ({tyre.type})</span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-600">{tyre.pattern}</td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded ${
                            tyre.condition === 'NEW' ? 'bg-blue-50 text-blue-700' :
                            tyre.condition === 'USED' ? 'bg-amber-50 text-amber-700' :
                            'bg-indigo-50 text-indigo-700'
                          }`}>
                            {tyre.condition}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 font-medium font-sans">
                          {getSiteName(tyre.site_id)}
                        </td>
                        <td className="py-3.5 text-right px-4 font-mono space-y-0.5">
                          <div className="text-slate-800 font-bold">Aktual: <span className="text-slate-900">{tyre.rtd_1} mm</span></div>
                          <div className="text-[10px] text-slate-400">Pabrik (OTD): {tyre.otd} mm</div>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full ${
                            repairs.filter(r => r.tyre_id === tyre.serial_number).length > 0
                              ? 'bg-purple-100 text-purple-800 font-extrabold border border-purple-200'
                              : 'bg-slate-100 text-slate-450'
                          }`}>
                            {repairs.filter(r => r.tyre_id === tyre.serial_number).length}x
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`text-[10px] font-sans font-extrabold px-3 py-1 rounded-full ${
                            tyre.status === 'MOUNTED' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                            tyre.status === 'STOCK' ? 'bg-emerald-55 text-emerald-700 border border-emerald-200' :
                            tyre.status === 'REPAIR' ? 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse' :
                            'bg-red-50 text-red-700 border border-red-200'
                          }`}>
                            {tyre.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              // Relational validation check
                              const relM = mountings.filter(m => m.tyre_id === tyre.serial_number);
                              const relI = inspections.filter(i => i.tyre_id === tyre.serial_number);
                              const relR = repairs.filter(r => r.tyre_id === tyre.serial_number);
                              const relS = scrapAnalyses.filter(s => s.tyre_id === tyre.serial_number);
                              const relWo = workOrders?.filter(wo =>
                                wo.items?.some(item => item.tyre_id === tyre.serial_number)
                              ) || [];

                              const totalTrans = relM.length + relI.length + relR.length + relS.length + relWo.length;

                              if (totalTrans > 0) {
                                let explanation = `Ban dengan Serial Number: ${tyre.serial_number} tidak dapat dihapus/diarsipkan karena sudah memiliki riwayat transaksi aktif berikut:\n`;
                                if (relM.length > 0) explanation += `- ${relM.length}x Transaksi Pemasangan (Mounting)\n`;
                                if (relI.length > 0) explanation += `- ${relI.length}x Transaksi Inspeksi (Inspection)\n`;
                                if (relR.length > 0) explanation += `- ${relR.length}x Transaksi Perbaikan (Repair)\n`;
                                if (relS.length > 0) explanation += `- ${relS.length}x Transaksi Scrap / Afkir\n`;
                                if (relWo.length > 0) explanation += `- ${relWo.length}x Surat Perintah Kerja (SPK)\n`;

                                explanation += `\nMenghapus ban ini sekarang akan merusak keutuhan riwayat / historikal sistem. Silakan hapus transaksi pendukung terlebih dahulu jika ingin menghapus registrasi ban ini secara total.`;
                                alert(explanation);
                                return;
                              }

                              setSafetyModal({
                                isOpen: true,
                                title: 'ARSIPKAN BAN (SOFT-DELETE)',
                                message: `Apakah Anda yakin ingin menghapus / mengarsipkan Ban dengan Serial Number: ${tyre.serial_number}? Ban ini akan dipindahkan ke menu 'Data Arsip (ARCHIVED)' dan histori sasisnya akan disembunyikan sementara dari layar utama.`,
                                actionText: 'Arsip Ban',
                                severity: 'danger',
                                requireSlider: true,
                                requireTypedWord: 'HAPUS',
                                onConfirm: () => {
                                  if (onUpdateTyres) {
                                    onUpdateTyres(tyres.map(t => t.serial_number === tyre.serial_number ? { ...t, is_archived: true } : t));
                                  } else {
                                    alert("Layanan pembaruan ban tidak ditemukan.");
                                  }
                                }
                              });
                            }}
                            className="px-2 py-1 border border-rose-100 hover:border-rose-300 bg-rose-50 text-rose-600 hover:text-white hover:bg-rose-500 rounded transition font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer"
                            title="Soft-Delete / Arsipkan Ban"
                          >
                            <Trash2 className="h-3 w-3" />
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINATION TOOLBAR FOR REGISTERED TYRES */}
            <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500 font-sans">
              
              {/* Left: Metrics info */}
              <div className="font-medium text-slate-600">
                Menampilkan <span className="font-bold text-slate-800">{startRecord}</span> – <span className="font-bold text-slate-800">{endRecord}</span> dari <span className="font-bold text-slate-800">{finalTyres.length}</span> unit ban
              </div>

              {/* Middle: Page Controls */}
              {totalPages > 1 && (
                <div className="flex items-center gap-1.5">
                  {/* First page */}
                  <button
                    type="button"
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white text-slate-600 transition cursor-pointer"
                    title="Halaman Pertama"
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </button>

                  {/* Previous page */}
                  <button
                    type="button"
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white text-slate-600 transition cursor-pointer"
                    title="Halaman Sebelumnya"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div className="flex items-center gap-1">
                    {pageNumbers[0] > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setCurrentPage(1)}
                          className={`h-8 w-8 text-xs font-bold rounded-lg transition cursor-pointer ${
                            currentPage === 1 ? 'bg-amber-500 text-slate-955 font-black shrink-0' : 'hover:bg-slate-200/60 text-slate-600 shrink-0'
                          }`}
                        >
                          1
                        </button>
                        {pageNumbers[0] > 2 && <span className="text-slate-400 px-1 font-mono">...</span>}
                      </>
                    )}

                    {pageNumbers.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setCurrentPage(p)}
                        className={`h-8 w-8 text-xs font-bold rounded-lg transition cursor-pointer ${
                          currentPage === p ? 'bg-amber-500 text-slate-955 font-black shrink-0' : 'hover:bg-slate-200/60 text-slate-600 shrink-0'
                        }`}
                      >
                        {p}
                      </button>
                    ))}

                    {pageNumbers[pageNumbers.length - 1] < totalPages && (
                      <>
                        {pageNumbers[pageNumbers.length - 1] < totalPages - 1 && <span className="text-slate-400 px-1 font-mono">...</span>}
                        <button
                          type="button"
                          onClick={() => setCurrentPage(totalPages)}
                          className={`h-8 w-8 text-xs font-bold rounded-lg transition cursor-pointer ${
                            currentPage === totalPages ? 'bg-amber-500 text-slate-955 font-black shrink-0' : 'hover:bg-slate-200/60 text-slate-600 shrink-0'
                          }`}
                        >
                          {totalPages}
                        </button>
                      </>
                    )}
                  </div>

                  {/* Next page */}
                  <button
                    type="button"
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white text-slate-600 transition cursor-pointer"
                    title="Halaman Selanjutnya"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>

                  {/* Last page */}
                  <button
                    type="button"
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white text-slate-600 transition cursor-pointer"
                    title="Halaman Terakhir"
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Right: Items Per Page select dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">Baris per halaman:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="bg-white border border-slate-200 text-slate-700 text-xs font-bold font-mono rounded-lg px-2.5 py-1 focus:ring-1 focus:ring-amber-500 focus:outline-none transition cursor-pointer"
                >
                  <option value={10}>10 Baris</option>
                  <option value={20}>20 Baris</option>
                  <option value={50}>50 Baris</option>
                  <option value={100}>100 Baris</option>
                </select>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
      )}
      
      {activeSubTab === 'wear-limits' && (
        /* Sub Tab 2: Wear limits management (PRD Section 6.2) */
        <div className="space-y-6">
          {/* Form and Header Title */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div>
              <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <Settings className="h-5.5 w-5.5 text-amber-500 animate-spin" style={{ animationDuration: '10s' }} />
                Konfigurasi Aturan Wear Limit Fleksibel
              </h1>
              <p className="text-xs text-slate-400 font-medium font-sans">
                Set standar wear limit & warning sisa kedalaman groove tapak alur ban fleksibel per kombinasi site.
              </p>
            </div>

            <button
              onClick={() => {
                if (!showLimitForm) {
                  setEditingLimitId(null);
                  if (allowedSites.length > 0) {
                    setLimitSiteId(String(allowedSites[0].id));
                  }
                  setLimitSize(sizes[0] || '');
                  setLimitPattern('');
                  setLimitWear(0);
                  setLimitWarn(0);
                  setLimitNotes('');
                }
                setShowLimitForm(!showLimitForm);
              }}
              className="flex items-center gap-1.5 px-3 py-2 bg-amber-500 hover:bg-amber-600 font-semibold text-slate-950 rounded-lg text-xs shadow-sm transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Tambah Limit Baru
            </button>
          </div>

          {/* New Wear limit modal form */}
          {showLimitForm && (
            <form onSubmit={handleCreateWearLimit} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm animate-fade-in space-y-4">
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-widest border-b border-slate-100 pb-2">
                {editingLimitId ? 'Edit Ambang Batas Wear Limit (Spesifik Site)' : 'Atur Ambang Batas Wear Limit Baru (Spesifik Site)'}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Site Tambang *</label>
                  <select
                    value={limitSiteId}
                    onChange={(e) => setLimitSiteId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  >
                    <option value="">-- Pilih Site Yang Berlaku --</option>
                    {allowedSites.map((site) => (
                      <option key={site.id} value={site.id}>{site.name} ({site.code})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Ukuran Ring Ban *</label>
                  <select
                    value={limitSize}
                    onChange={(e) => setLimitSize(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                  >
                    {sizes.map((sz) => (
                      <option key={sz} value={sz}>{sz}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Ambang Batas Pola (Pattern) (Opsional)</label>
                  <select
                    value={limitPattern}
                    onChange={(e) => setLimitPattern(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                  >
                    <option value="">Semua Pola Alur (Pattern)</option>
                    {patterns.map((pt) => (
                      <option key={pt} value={pt}>{pt}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Wear Limit Minimum RTD * (mm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={limitWear}
                    onChange={(e) => setLimitWear(Number(e.target.value))}
                    placeholder="cth: 10.0"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Warning RTD Threshold * (mm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={limitWarn}
                    onChange={(e) => setLimitWarn(Number(e.target.value))}
                    placeholder="cth: 16.0"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Keterangan / Referensi Standar</label>
                  <input
                    type="text"
                    value={limitNotes}
                    onChange={(e) => setLimitNotes(e.target.value)}
                    placeholder="cth: Dasar dari manual book Bridgestone OTR page 24"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowLimitForm(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs transition"
                >
                  Batalkan
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 font-bold text-slate-950 rounded-lg text-xs transition"
                >
                  {editingLimitId ? 'Simpan Perubahan' : 'Terapkan Wear Limit'}
                </button>
              </div>
            </form>
          )}

          {/* Wear Limit Standards Board */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                  <th className="py-2.5 px-4">Site Pembuat</th>
                  <th className="py-2.5 px-4">Ukuran Penampang</th>
                  <th className="py-2.5 px-4">Groove Pattern Scope</th>
                  <th className="py-2.5 text-center px-4">Wear Limit Kritis (Red)</th>
                  <th className="py-2.5 text-center px-4">Sisa Warning (Yellow)</th>
                  <th className="py-2.5 px-4">Keterangan Latar Belakang</th>
                  <th className="py-2.5 text-center px-4">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-105">
                {finalWearLimits.map((wl) => (
                  <tr key={wl.id} className="hover:bg-slate-55/30">
                    <td className="py-3 px-4 font-semibold text-slate-700">{getSiteName(wl.site_id)}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">{wl.tyre_size}</td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-500">
                      {wl.pattern ? wl.pattern : <span className="text-slate-400 italic">Semua Pola Alur</span>}
                    </td>
                    <td className="py-3 text-center px-4 font-bold text-red-650 font-mono">{wl.wear_limit_rtd.toFixed(1)} mm</td>
                    <td className="py-3 text-center px-4 font-bold text-amber-600 font-mono">{wl.warning_rtd.toFixed(1)} mm</td>
                    <td className="py-3 px-4 text-slate-500 italic">{wl.notes || '-'}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => handleEditWearLimit(wl)}
                          className="px-2 py-1 bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-700 rounded transition"
                          title="Edit Aturan"
                        >
                          <Settings className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteWearLimit(wl.id)}
                          className="px-2 py-1 bg-slate-100 hover:bg-red-100 text-slate-600 hover:text-red-600 rounded transition"
                          title="Hapus Aturan"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeSubTab === 'master-attributes' && (
        <div className="space-y-6 animate-fade-in">
          {/* Header Info */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <Disc className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">Database Atribut Master Ban</h2>
              <p className="text-xs text-slate-400">
                Kelola master data Ukuran, Merek Pabrikan (Manufacture), dan Pola Tapak (Pattern). Data di sini akan otomatis muncul sebagai opsi pilihan dropdown di menu registrasi ban baru serta konfigurasi wear limit.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* 1. SIZES COLUMN */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">
                  📏 Ukuran Penampang (Size) ({sizes.length})
                </h3>
              </div>

              {/* Add form */}
              <div className="flex gap-1.5">
                <input
                  id="new-size-input"
                  type="text"
                  placeholder="cth: 33.00R51"
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none placeholder-slate-300"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const input = e.currentTarget;
                      const val = input.value.trim().toUpperCase();
                      if (val) {
                        if (sizes.includes(val)) {
                          alert('Ukuran ini sudah terdaftar!');
                        } else {
                          const updated = [...sizes, val];
                          setSizes(updated);
                          Database.save('sizes', updated);
                          input.value = '';
                        }
                      }
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('new-size-input') as HTMLInputElement;
                    const val = el?.value?.trim().toUpperCase();
                    if (val) {
                      if (sizes.includes(val)) {
                        alert('Ukuran ini sudah terdaftar!');
                      } else {
                        const updated = [...sizes, val];
                        setSizes(updated);
                        Database.save('sizes', updated);
                        el.value = '';
                      }
                    } else {
                      alert('Masukkan nama ukuran yang valid!');
                    }
                  }}
                  className="px-3 py-1 bg-amber-500 hover:bg-amber-600 font-bold text-slate-950 text-xs rounded-lg transition"
                >
                  Tambah
                </button>
              </div>

              {/* Size lists */}
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto pr-1">
                {sizes.map((sz) => (
                  <div key={sz} className="py-2 flex justify-between items-center text-xs">
                    <span className="font-mono font-bold text-slate-700">{sz}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Hapus master ukuran "${sz}"?`)) {
                          const updated = sizes.filter(s => s !== sz);
                          setSizes(updated);
                          Database.save('sizes', updated);
                        }
                      }}
                      className="text-[10px] text-rose-500 hover:text-rose-600 font-semibold cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. MANUFACTURERS / BRANDS COLUMN */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">
                  🏭 Merek Pabrikan (Brand) ({brands.length})
                </h3>
              </div>

              {/* Add form */}
              <div className="flex gap-1.5">
                <input
                  id="new-brand-input"
                  type="text"
                  placeholder="cth: Toyo Tires"
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none placeholder-slate-300"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const input = e.currentTarget;
                      const val = input.value.trim();
                      if (val) {
                        const capitalized = val.charAt(0).toUpperCase() + val.slice(1);
                        if (brands.includes(capitalized)) {
                          alert('Merek ini sudah terdaftar!');
                        } else {
                          const updated = [...brands, capitalized];
                          setBrands(updated);
                          Database.save('brands', updated);
                          input.value = '';
                        }
                      }
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('new-brand-input') as HTMLInputElement;
                    const val = el?.value?.trim();
                    if (val) {
                      const capitalized = val.charAt(0).toUpperCase() + val.slice(1);
                      if (brands.includes(capitalized)) {
                        alert('Merek ini sudah terdaftar!');
                      } else {
                        const updated = [...brands, capitalized];
                        setBrands(updated);
                        Database.save('brands', updated);
                        el.value = '';
                      }
                    } else {
                      alert('Masukkan merek pabrikan yang valid!');
                    }
                  }}
                  className="px-3 py-1 bg-amber-500 hover:bg-amber-600 font-bold text-slate-950 text-xs rounded-lg transition"
                >
                  Tambah
                </button>
              </div>

              {/* Brand list */}
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto pr-1">
                {brands.map((br) => (
                  <div key={br} className="py-2 flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700">{br}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Hapus master merek "${br}"?`)) {
                          const updated = brands.filter(b => b !== br);
                          setBrands(updated);
                          Database.save('brands', updated);
                        }
                      }}
                      className="text-[10px] text-rose-500 hover:text-rose-600 font-semibold cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. PATTERNS COLUMN */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">
                  🌀 Pola Kekuatan Tapak (Pattern) ({patterns.length})
                </h3>
              </div>

              {/* Add form */}
              <div className="flex gap-1.5">
                <input
                  id="new-pattern-input"
                  type="text"
                  placeholder="cth: DM-11"
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none placeholder-slate-300"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const input = e.currentTarget;
                      const val = input.value.trim().toUpperCase();
                      if (val) {
                        if (patterns.includes(val)) {
                          alert('Pola tapak ini sudah terdaftar!');
                        } else {
                          const updated = [...patterns, val];
                          setPatterns(updated);
                          Database.save('patterns', updated);
                          input.value = '';
                        }
                      }
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('new-pattern-input') as HTMLInputElement;
                    const val = el?.value?.trim().toUpperCase();
                    if (val) {
                      if (patterns.includes(val)) {
                        alert('Pola tapak ini sudah terdaftar!');
                      } else {
                        const updated = [...patterns, val];
                        setPatterns(updated);
                        Database.save('patterns', updated);
                        el.value = '';
                      }
                    } else {
                      alert('Masukkan nama pola tapak yang valid!');
                    }
                  }}
                  className="px-3 py-1 bg-amber-500 hover:bg-amber-600 font-bold text-slate-950 text-xs rounded-lg transition"
                >
                  Tambah
                </button>
              </div>

              {/* Pattern list */}
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto pr-1">
                {patterns.map((pt) => (
                  <div key={pt} className="py-2 flex justify-between items-center text-xs">
                    <span className="font-mono font-semibold text-slate-700">{pt}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Hapus master pola tapak "${pt}"?`)) {
                          const updated = patterns.filter(p => p !== pt);
                          setPatterns(updated);
                          Database.save('patterns', updated);
                        }
                      }}
                      className="text-[10px] text-rose-500 hover:text-rose-600 font-semibold cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'price-list' && (
        <div className="space-y-6 animate-fade-in text-slate-800">
          {/* Header Dashboard */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
                <Settings className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-800 font-sans">Daftar Harga & Spesifikasi Master (Price List & OTD)</h2>
                <p className="text-xs text-slate-400 max-w-2xl">
                  Kelola spesifikasi bawaan pabrik ban dan estimasi harga beli referensi. Data di sini digunakan sebagai **master autofill** saat registrasi ban baru serta perhitungan anggaran budget pemakaian ban.
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                setEditingPriceId(null);
                if (allowedSites.length > 0) setPlSiteId(String(allowedSites[0].id));
                if (sizes.length > 0) setPlSize(sizes[0]);
                if (brands.length > 0) setPlBrand(brands[0]);
                if (patterns.length > 0) setPlPattern(patterns[0]);
                setPlType('Radial');
                setPlPrice(100000000);
                setPlOtd(50);
                setIsAddingPriceItem(!isAddingPriceItem);
              }}
              className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-xl shadow-sm transition"
            >
              <Plus className="h-4 w-4" />
              {isAddingPriceItem ? 'Tutup Form' : 'Tambah Master Spesifikasi'}
            </button>
          </div>

          {/* Form to Add or Edit */}
          {(isAddingPriceItem || editingPriceId !== null) && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!plSiteId) {
                  alert('Silakan pilih Site untuk Price List ini!');
                  return;
                }
                
                if (editingPriceId !== null) {
                  // Edit existing
                  const updatedList = priceList.map(item => {
                    if (item.id === editingPriceId) {
                      return {
                        ...item,
                        site_id: Number(plSiteId),
                        tyre_size: plSize,
                        brand: plBrand,
                        pattern: plPattern,
                        type: plType,
                        price: Number(plPrice),
                        otd: Number(plOtd)
                      };
                    }
                    return item;
                  });
                  onUpdatePriceList(updatedList);
                  setEditingPriceId(null);
                  alert('Spesifikasi master berhasil diperbarui!');
                } else {
                  // Add new
                  const newId = priceList.length > 0 ? Math.max(...priceList.map(p => p.id)) + 1 : 1;
                  const newItem: PriceListItem = {
                    id: newId,
                    site_id: Number(plSiteId),
                    tyre_size: plSize,
                    brand: plBrand,
                    pattern: plPattern,
                    type: plType,
                    price: Number(plPrice),
                    otd: Number(plOtd)
                  };
                  const updatedList = [...priceList, newItem];
                  onUpdatePriceList(updatedList);
                  setIsAddingPriceItem(false);
                  alert('Spesifikasi master baru berhasil didaftarkan!');
                }
              }}
              className="bg-white border-2 border-amber-200 p-5 rounded-2xl shadow-md animate-fade-in space-y-4 font-sans"
            >
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-widest border-b border-slate-100 pb-2">
                {editingPriceId !== null ? '✏️ Edit Spesifikasi Master' : '➕ Tambah Spesifikasi & Harga Master Baru'}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                <div className="lg:col-span-6 border-b border-slate-100 pb-2 mb-2">
                  <label className="text-xs font-bold text-slate-600 block mb-1">Penempatan Unit / Site *</label>
                  <select
                    value={plSiteId}
                    onChange={(e) => setPlSiteId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  >
                    <option value="">-- Pilih Site --</option>
                    {allowedSites.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.parent_id === null ? '🏢 [HO] ' : '📍 [Site] '} {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Merek (Brand)</label>
                  <select
                    value={plBrand}
                    onChange={(e) => setPlBrand(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  >
                    {brands.map(b => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Ukuran (Size)</label>
                  <select
                    value={plSize}
                    onChange={(e) => setPlSize(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  >
                    {sizes.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Pola Tapak (Pattern)</label>
                  <select
                    value={plPattern}
                    onChange={(e) => setPlPattern(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  >
                    {patterns.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Tipe Konstruksi</label>
                  <select
                    value={plType}
                    onChange={(e) => setPlType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  >
                    <option value="Radial">Radial</option>
                    <option value="Bias">Bias</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">OTD (Kedalaman Baru - mm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={plOtd}
                    onChange={(e) => setPlOtd(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Standard/Latest IDR Price</label>
                  <input
                    type="number"
                    value={plPrice}
                    onChange={(e) => setPlPrice(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none font-mono"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 text-xs font-semibold pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setEditingPriceId(null);
                    setIsAddingPriceItem(false);
                  }}
                  className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg transition cursor-pointer"
                >
                  Simpan Spesifikasi Master
                </button>
              </div>
            </form>
          )}

          {/* Master Price List Table */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden font-sans">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-450 text-[10px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-4 text-center w-12">No</th>
                  <th className="py-3.5 px-4">Site / Unit</th>
                  <th className="py-3.5 px-4">Merek Pabrikan</th>
                  <th className="py-3.5 px-4 font-mono">Ukuran (Size)</th>
                  <th className="py-3.5 px-4">Pola Tapak (Pattern)</th>
                  <th className="py-3.5 px-4 text-center">Konstruksi</th>
                  <th className="py-3.5 px-4 text-center">OTD Pabrikan</th>
                  <th className="py-3.5 px-4 text-right">Harga Resmi (IDR)</th>
                  <th className="py-3.5 px-4 text-center">Aksi Kontrol</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {finalPriceList.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400 italic">
                      Tidak ada data master price list yang tersedia. Silakan klik tombol Tambah untuk membuat baru.
                    </td>
                  </tr>
                ) : (
                  finalPriceList.map((item, index) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3 px-4 text-center font-bold text-slate-450">{index + 1}</td>
                      <td className="py-3 px-4 font-bold text-slate-600 truncate max-w-[120px]">{getSiteName(item.site_id)}</td>
                      <td className="py-3 px-4 font-bold text-slate-800">{item.brand}</td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-600">{item.tyre_size}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 bg-amber-50 text-amber-700 rounded font-bold font-mono text-[10px]">
                          {item.pattern || '-'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-500">{item.type}</td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-emerald-600">
                        {item.otd !== undefined ? `${item.otd} mm` : <span className="text-slate-300">-</span>}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        Rp {item.price.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex justify-center items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPriceId(item.id);
                              setPlSiteId(String(item.site_id));
                              setPlSize(item.tyre_size);
                              setPlBrand(item.brand);
                              setPlPattern(item.pattern || (patterns[0] || ''));
                              setPlType(item.type);
                              setPlPrice(item.price);
                              setPlOtd(item.otd || 50);
                              setIsAddingPriceItem(false);
                            }}
                            className="px-2.5 py-1 text-slate-600 hover:text-amber-700 bg-slate-100 hover:bg-amber-100 rounded-lg text-[10px] font-bold transition cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Apakah Anda yakin ingin menghapus spesifikasi master ${item.brand} ${item.tyre_size} dari Price List?`)) {
                                const updated = priceList.filter(p => p.id !== item.id);
                                onUpdatePriceList(updated);
                                alert('Item berhasil dihapus dari Price List.');
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition cursor-pointer"
                            title="Hapus Master"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedTyreDetail && (
        <div className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-hidden animate-fade-in flex flex-col">
            <div className="bg-slate-50 border-b border-slate-200 px-5 py-4 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                  <Disc className="h-5 w-5 text-amber-500" />
                  Detail Profil Ban
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">SN: {selectedTyreDetail.serial_number}</p>
              </div>
              <button 
                onClick={() => setSelectedTyreDetail(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-xl cursor-pointer"
              >
                &times;
              </button>
            </div>
            
            <div className="p-5 overflow-y-auto space-y-4 text-sm font-sans">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-500 block mb-1">Merek / Manufacture</span>
                  <span className="font-bold text-slate-800">{selectedTyreDetail.manufacture}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-500 block mb-1">Ukuran / Size</span>
                  <span className="font-bold text-slate-800">{selectedTyreDetail.size}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-500 block mb-1">Pola Tapak / Pattern</span>
                  <span className="font-bold text-slate-800">{selectedTyreDetail.pattern}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-500 block mb-1">Tipe Konstruksi</span>
                  <span className="font-bold text-slate-800">{selectedTyreDetail.type}</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 border border-slate-200 rounded-xl bg-white">
                <div className="text-center w-full border-r border-slate-100">
                  <span className="text-[10px] uppercase text-slate-400 font-bold block mb-1">Status Saat Ini</span>
                  <span className={`text-xs font-black uppercase px-2 py-0.5 rounded ${
                    selectedTyreDetail.status === 'MOUNTED' ? 'bg-blue-100 text-blue-700' :
                    selectedTyreDetail.status === 'STOCK' ? 'bg-emerald-100 text-emerald-700' :
                    selectedTyreDetail.status === 'REPAIR' ? 'bg-amber-100 text-amber-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {selectedTyreDetail.status}
                  </span>
                </div>
                <div className="text-center w-full border-r border-slate-100">
                  <span className="text-[10px] uppercase text-slate-400 font-bold block mb-1">Kondisi Penerimaan</span>
                  <span className="text-xs font-bold text-slate-700">{selectedTyreDetail.condition}</span>
                </div>
                <div className="text-center w-full">
                  <span className="text-[10px] uppercase text-slate-400 font-bold block mb-1">Total Repair</span>
                  <span className="text-xs font-bold text-purple-700">
                    {repairs.filter(r => r.tyre_id === selectedTyreDetail.serial_number).length}x
                  </span>
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">Profil Tread Depth (RTD)</h4>
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-slate-600 text-xs">Pabrik (OTD)</span>
                  <span className="font-mono font-bold text-slate-800">{selectedTyreDetail.otd} mm</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-slate-600 text-xs">Tread Aktual 1 (Outer)</span>
                  <span className="font-mono font-bold text-slate-800">{selectedTyreDetail.rtd_1} mm</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-slate-600 text-xs">Tread Aktual 2 (Center)</span>
                  <span className="font-mono font-bold text-slate-800">{selectedTyreDetail.rtd_2} mm</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 text-xs">Tread Aktual 3 (Inner)</span>
                  <span className="font-mono font-bold text-slate-800">{selectedTyreDetail.rtd_3} mm</span>
                </div>
              </div>

              {selectedTyreDetail.status === 'MOUNTED' && (() => {
                const activeMount = mountings?.find(m => m.tyre_id === selectedTyreDetail.serial_number);
                const activeEq = equipment?.find(e => e.id === activeMount?.equipment_id);
                return activeMount ? (
                  <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                    <h4 className="text-xs font-bold text-blue-800 uppercase mb-2 flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4" /> Informasi Pemasangan (Mounting)
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-blue-600/70 block text-[10px] uppercase font-bold">Terpasang Pada Unit</span>
                        <span className="font-mono font-bold text-blue-900">{activeEq ? activeEq.unit_number : `Unit #${activeMount.equipment_id}`}</span>
                      </div>
                      <div>
                        <span className="text-blue-600/70 block text-[10px] uppercase font-bold">Posisi Axle / Ban</span>
                        <span className="font-bold text-blue-900 text-sm">{activeMount.axle_position}</span>
                      </div>
                      <div className="col-span-2 pt-2 border-t border-blue-100/50 mt-1">
                        <span className="text-blue-600/70 block text-[10px] uppercase font-bold">Tanggal Pemasangan</span>
                        <span className="font-bold text-blue-900">{new Date(activeMount.mounting_date).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Status ban tercatat MOUNTED namun data pemasangan di unit tidak ditemukan / sinkronisasi berjalan.
                  </div>
                );
              })()}

              {(selectedTyreDetail.purchase_date || selectedTyreDetail.notes) && (
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs">
                  <div className="mb-2">
                    <span className="text-slate-500 font-bold block">Tanggal Pembelian</span>
                    <span className="font-medium text-slate-800">{new Date(selectedTyreDetail.purchase_date).toLocaleDateString('id-ID')}</span>
                  </div>
                  {selectedTyreDetail.notes && (
                    <div>
                      <span className="text-slate-500 font-bold block">Catatan Penerimaan</span>
                      <span className="font-medium text-slate-800 block text-balance">{selectedTyreDetail.notes}</span>
                    </div>
                  )}
                  <div className="border-t border-slate-200 mt-2 pt-2 grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-slate-500 font-bold block">Dibuat Pada</span>
                      <span className="font-medium text-slate-800 block font-mono text-[10px]">{new Date(selectedTyreDetail.created_at).toLocaleString('id-ID')}</span>
                    </div>
                    {selectedTyreDetail.updated_at && (
                      <div>
                        <span className="text-slate-500 font-bold block">Terakhir Diedit</span>
                        <span className="font-medium text-slate-800 block font-mono text-[10px]">{new Date(selectedTyreDetail.updated_at).toLocaleString('id-ID')}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              {selectedTyreDetail.status === 'SCRAP' && onRevertScrap && (() => {
                  const targetScrap = scrapAnalyses.find(s => s.tyre_id === selectedTyreDetail.serial_number);
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('Apakah Anda yakin ingin mengembalikan ban ini (batal scrap) ke status STOCK secara manual? Aksi ini akan menghapus data history scrap ban (jika ada).')) {
                          onRevertScrap(targetScrap ? targetScrap.id : null, selectedTyreDetail.serial_number);
                          alert('Status ban berhasil dikembalikan ke STOCK.');
                          setSelectedTyreDetail(null);
                        }
                      }}
                      className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-2 mr-auto"
                    >
                      <RefreshCcw className="w-3.5 h-3.5" />
                      Batal Scrap
                    </button>
                  );
              })()}

              <button
                onClick={() => setSelectedTyreDetail(null)}
                className="px-6 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition cursor-pointer"
              >
                Tutup Detail
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Safety confirmation modal wrapper */}
      <SafetyConfirmModal
        isOpen={safetyModal.isOpen}
        onClose={() => setSafetyModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={safetyModal.onConfirm}
        title={safetyModal.title}
        message={safetyModal.message}
        actionText={safetyModal.actionText}
        severity={safetyModal.severity}
        requireSlider={safetyModal.requireSlider}
        requireTypedWord={safetyModal.requireTypedWord}
      />
    </div>
  );
}
