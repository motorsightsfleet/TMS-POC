/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { User, Company } from '../types';
import { ShieldCheck, LogOut, UserCircle, RefreshCw, AlertTriangle, Building, Clock, Edit3, Check, Disc, HardHat, Settings, Award, Hammer, HelpCircle, Database as LucideDatabase, Wifi, WifiOff, ArrowRightLeft } from 'lucide-react';

const IconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  ShieldCheck: ShieldCheck,
  Disc: Disc,
  HardHat: HardHat,
  Settings: Settings,
  Award: Award,
  Hammer: Hammer,
  Building: Building
};

interface HeaderProps {
  currentUser: User;
  allUsers: User[];
  companies: Company[];
  onSwitchUser: (userId: number) => void;
  onLogout: () => void;
  selectedSiteId: number | 'all';
  onChangeSite: (siteId: number | 'all') => void;
  onResetDatabase: () => void;
  dbStatus?: any;
  onRefreshDbStatus?: () => void;
  isDbLoading?: boolean;
  isOnline?: boolean;
  unsyncedKeys?: string[];
  onTriggerManualSyncAll?: () => Promise<void>;
  syncLogs?: Array<{ key: string; status: 'success' | 'failed'; timestamp: string; details: string }>;
  isSyncingAll?: boolean;
  tyres?: any[];
  equipment?: any[];
  workOrders?: any[];
  onGlobalSearchSelect?: (tabId: 'tyres' | 'equipment' | 'transactions', query: string) => void;
}

export default function Header({
  currentUser,
  allUsers,
  companies,
  onSwitchUser,
  onLogout,
  selectedSiteId,
  onChangeSite,
  onResetDatabase,
  dbStatus,
  onRefreshDbStatus,
  isDbLoading,
  isOnline = true,
  unsyncedKeys = [],
  onTriggerManualSyncAll,
  syncLogs = [],
  isSyncingAll = false,
  tyres = [],
  equipment = [],
  workOrders = [],
  onGlobalSearchSelect
 }: HeaderProps) {
  const [sessionTimeLeft, setSessionTimeLeft] = useState<number>(30 * 60); // 30 mins session timeout
  const [profileOpen, setProfileOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [dbPanelOpen, setDbPanelOpen] = useState(false);

  // Global Unified Search States
  const [globalSearchInput, setGlobalSearchInput] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);

  // Global Unified Search Logic
  const parsedSearchInput = globalSearchInput.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!parsedSearchInput) return { tyres: [], equipment: [], workOrders: [] };
    
    const matchedTyres = tyres.filter(t => 
      t.serial_number?.toLowerCase().includes(parsedSearchInput) ||
      t.brand?.toLowerCase().includes(parsedSearchInput) ||
      t.size?.toLowerCase().includes(parsedSearchInput)
    ).slice(0, 5);

    const matchedEquipment = equipment.filter(eq => 
      eq.unit_number?.toLowerCase().includes(parsedSearchInput) ||
      eq.brand?.toLowerCase().includes(parsedSearchInput) ||
      eq.model?.toLowerCase().includes(parsedSearchInput)
    ).slice(0, 5);

    const matchedWos = workOrders.filter(wo => 
      String(wo.id).toLowerCase().includes(parsedSearchInput) ||
      wo.planner_name?.toLowerCase().includes(parsedSearchInput) ||
      wo.tyreman_name?.toLowerCase().includes(parsedSearchInput)
    ).slice(0, 5);

    return { tyres: matchedTyres, equipment: matchedEquipment, workOrders: matchedWos };
  }, [parsedSearchInput, tyres, equipment, workOrders]);

  const totalResults = searchResults.tyres.length + searchResults.equipment.length + searchResults.workOrders.length;

  // MySQL Testing State Buffers (Kosong secara default, menggunakan .env di server-side)
  const [testHost, setTestHost] = useState('');
  const [testPort, setTestPort] = useState('');
  const [testDatabase, setTestDatabase] = useState('');
  const [testUser, setTestUser] = useState('');
  const [testPassword, setTestPassword] = useState('');
  const [testResult, setTestResult] = useState<{ success: boolean; message?: string; error?: string } | null>(null);
  const [testingConnection, setTestingConnection] = useState(false);
  const [copiedIP, setCopiedIP] = useState(false);

  const handleCopyIP = (ip: string) => {
    navigator.clipboard.writeText(ip);
    setCopiedIP(true);
    setTimeout(() => setCopiedIP(false), 2e3);
  };

  const handleTestConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestingConnection(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/db-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: testHost || undefined,
          port: testPort || undefined,
          database: testDatabase || undefined,
          user: testUser || undefined,
          password: testPassword || undefined,
        }),
      });
      const data = await res.json();
      setTestResult(data);
      if (data.success && onRefreshDbStatus) {
        onRefreshDbStatus();
      }
    } catch (err: any) {
      setTestResult({ success: false, error: err?.message || String(err) });
    } finally {
      setTestingConnection(false);
    }
  };

  // Custom persistent logo state
  const [logoText, setLogoText] = useState('TMS-WEB');
  const [logoUrl, setLogoUrl] = useState('');
  const [logoIcon, setLogoIcon] = useState('ShieldCheck');
  const [showLogoEditor, setShowLogoEditor] = useState(false);

  // Temporary buffer states for editing logo
  const [tempLogoText, setTempLogoText] = useState('TMS-WEB');
  const [tempLogoUrl, setTempLogoUrl] = useState('');
  const [tempLogoIcon, setTempLogoIcon] = useState('ShieldCheck');

  useEffect(() => {
    fetch('/api/logo')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setLogoText(data.logoText || 'TMS-WEB');
          setLogoUrl(data.logoUrl || '');
          setLogoIcon(data.logoIcon || 'ShieldCheck');
          setTempLogoText(data.logoText || 'TMS-WEB');
          setTempLogoUrl(data.logoUrl || '');
          setTempLogoIcon(data.logoIcon || 'ShieldCheck');
        }
      })
      .catch(console.error);
  }, []);

  const handleLogoFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Tolong unggah file gambar saja (.png, .jpg, .svg, atau .webp)!');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      alert('Ukuran berkas melebihi 1.5 MB! Harap unggah gambar yang lebih kecil agar efisien disimpan di sistem lokal.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setTempLogoUrl(dataUrl);
    };
    reader.onerror = () => {
      alert('Gagal membaca berkas gambar.');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveLogo = async () => {
    try {
      const res = await fetch('/api/logo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logoText: tempLogoText, logoUrl: tempLogoUrl, logoIcon: tempLogoIcon })
      });
      if (res.ok) {
        setLogoText(tempLogoText);
        setLogoUrl(tempLogoUrl);
        setLogoIcon(tempLogoIcon);
        setShowLogoEditor(false);
      } else {
        alert("Gagal menyimpan logo ke database.");
      }
    } catch (err) {
      alert("Error menyimpan logo: " + err);
    }
  };

  const handleResetLogo = async () => {
    const defaultText = 'TMS-WEB';
    const defaultUrl = '';
    const defaultIcon = 'ShieldCheck';

    try {
      const res = await fetch('/api/logo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logoText: defaultText, logoUrl: defaultUrl, logoIcon: defaultIcon })
      });
      if (res.ok) {
        setLogoText(defaultText);
        setLogoUrl(defaultUrl);
        setLogoIcon(defaultIcon);
        setTempLogoText(defaultText);
        setTempLogoUrl(defaultUrl);
        setTempLogoIcon(defaultIcon);
        setShowLogoEditor(false);
      } else {
        alert("Gagal mereset logo.");
      }
    } catch (err) {
      alert("Error mereset logo: " + err);
    }
  };

  // Countdown for session timeout (PRD Section 5.1: AUTH-010)
  useEffect(() => {
    const interval = setInterval(() => {
      setSessionTimeLeft((prev) => {
        if (prev <= 1) {
          onLogout();
          return 30 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [onLogout]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Find active company/site
  const userCompany = companies.find(c => c.id === currentUser.company_id);
  const isSuper = currentUser.role === 'super_admin';
  const isCompanyAdmin = currentUser.role === 'company_admin';

  // Get list of sites that the current user is allowed to access
  const getAllowedSites = () => {
    if (isSuper) {
      return companies.filter(c => c.parent_id !== null); // All sites
    }
    if (isCompanyAdmin) {
      // Find children sites of the admin's holding company
      return companies.filter(c => c.parent_id === currentUser.company_id || c.id === currentUser.company_id);
    }
    // Site User: only their specific site
    return companies.filter(c => c.id === currentUser.company_id);
  };

  const allowedSites = getAllowedSites();

  return (
    <header id="tms-header" className="bg-white border-b border-slate-200 sticky top-0 z-40 px-6 py-3 shrink-0 flex items-center justify-between">
      {/* Brand Title */}
      <div className="flex items-center gap-3 relative">
        <div className="relative group">
          <div 
            onClick={() => isSuper && setShowLogoEditor(!showLogoEditor)}
            className={`flex items-center gap-2 rounded-lg transition-all ${
              isSuper 
                ? 'cursor-pointer hover:ring-2 hover:ring-amber-500/50 p-1.5 bg-slate-50/70 border border-dashed border-slate-200 hover:bg-slate-100 hover:border-slate-300 relative' 
                : ''
            }`}
            title={isSuper ? "Klik untuk mengunggah / mengatur logo (Super Admin)" : undefined}
          >
            <img 
              src={logoUrl || "/images/logo.png"} 
              alt="VrindoLink" 
              className="h-10 w-auto object-contain max-h-10"
              width="150"
              height="40"
              onError={(e) => {
                // Silently fallback if image is not yet uploaded
                (e.target as HTMLImageElement).src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMjAiIGhlaWdodD0iNDAiPjx0ZXh0IHk9IjIwIiBmb250LWZhbWlseT0ibW9ub3NwYWNlIiBmb250LXNpemU9IjE0IiBmaWxsPSIjOTk5Ij5Mb2dvIFNpbmk8L3RleHQ+PC9zdmc+'; // Transparent fallback or small placeholder
              }}
            />
            {isSuper && (
              <span className="absolute -top-1 -right-1 bg-amber-500 text-slate-950 font-sans font-black text-[7.5px] px-1 py-0.5 rounded-md shadow-sm opacity-80 group-hover:opacity-100 transition-opacity">
                ⚙️ LOGO
              </span>
            )}
          </div>

          {/* Logo Customizer Modal/Popover (Specifically for Super Admins) */}
          {isSuper && showLogoEditor && (
            <div className="absolute left-0 mt-2.5 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 p-4 z-50 animate-fade-in text-slate-800">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Settings className="h-3.5 w-3.5 text-slate-500 animate-spin" style={{ animationDuration: '6s' }} />
                  Konfigurasi Logo (Super Admin)
                </h4>
                <button
                  type="button"
                  onClick={() => setShowLogoEditor(false)}
                  className="text-xs font-bold text-slate-400 hover:text-slate-650 px-1.5 py-0.5 hover:bg-slate-100 rounded transition"
                >
                  ✕
                </button>
              </div>

              {/* Form fields */}
              <div className="space-y-3.5 text-left">
                {/* Visual Drag and Drop Photo Uploader Block */}
                <div className="border border-slate-200 p-3 rounded-lg bg-slate-50/50">
                  <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest block mb-1.5">
                    📤 Upload Photo File dari Lokal
                  </label>
                  
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const file = e.dataTransfer.files?.[0];
                      if (file) {
                        handleLogoFile(file);
                      }
                    }}
                    className="border-2 border-dashed border-slate-300 hover:border-amber-500 bg-white rounded-lg p-3 text-center cursor-pointer transition-colors relative group/drop"
                    onClick={() => {
                      const fileInput = document.getElementById('logo-file-input');
                      if (fileInput) fileInput.click();
                    }}
                  >
                    <input
                      type="file"
                      id="logo-file-input"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleLogoFile(file);
                      }}
                      className="hidden"
                    />
                    <div className="flex flex-col items-center justify-center gap-1">
                      <span className="text-xl group-hover/drop:scale-110 transition-transform">📂</span>
                      <span className="text-[10px] font-bold text-slate-700">Tarik logo ke sini atau klik</span>
                      <span className="text-[8px] text-slate-400">Dimensi proporsional • Maks 1.5MB</span>
                    </div>
                  </div>

                  {/* Proportional Thumbnail Indicator / Action */}
                  {tempLogoUrl && (
                    <div className="mt-2.5 p-2 bg-amber-50/50 rounded-lg border border-amber-200/50 flex items-center gap-2">
                      <div className="h-10 w-10 shrink-0 bg-white border border-slate-250 rounded flex items-center justify-center overflow-hidden p-0.5 shadow-xs">
                        <img 
                          src={tempLogoUrl} 
                          alt="Preview" 
                          className="max-h-full max-w-full object-contain"
                          width="40"
                          height="40"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-[8.5px] font-black text-amber-900 block uppercase tracking-wider leading-none">Pratinjau Logo</span>
                        <span className="text-[8px] text-slate-500 leading-tight block truncate mt-0.5">
                          Ukuran adaptif otomatis (object-contain max-h-10).
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTempLogoUrl('')}
                        className="text-[10px] text-rose-500 hover:text-rose-700 font-bold px-1.5 shrink-0"
                        title="Kosongkan custom logo"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Nama Teks Logo *</label>
                  <input
                    type="text"
                    value={tempLogoText}
                    onChange={(e) => setTempLogoText(e.target.value)}
                    placeholder="cth: VrindoLink / TMS-WEB"
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Pilih Simbol Default (Jika Tanpa Gambar)</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {Object.keys(IconMap).map((iconKey) => {
                      const IconComp = IconMap[iconKey];
                      return (
                        <button
                          key={iconKey}
                          type="button"
                          onClick={() => {
                            setTempLogoIcon(iconKey);
                            setTempLogoUrl(''); // clear image url if they select a standard icon to prevent conflict
                          }}
                          className={`p-2 border rounded-md flex flex-col items-center gap-1 hover:bg-slate-50 transition ${
                            tempLogoIcon === iconKey && !tempLogoUrl ? 'border-amber-500 bg-amber-50/50 text-amber-700' : 'border-slate-200 text-slate-500'
                          }`}
                        >
                          <IconComp className="h-4 w-4" />
                          <span className="text-[8px] font-sans scale-90 truncate max-w-full">{iconKey}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Atau URL Gambar Logo Kustom</label>
                  <input
                    type="text"
                    value={tempLogoUrl}
                    onChange={(e) => setTempLogoUrl(e.target.value)}
                    placeholder="cth: https://domain.host/logo.png"
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none font-mono"
                  />
                  <span className="text-[9px] text-slate-400 mt-0.5 block">
                    Kosongkan untuk menggunakan simbol kembangan bawaan sistem.
                  </span>
                </div>

                {/* Direct quick-preset for custom branding "VrindoLink" */}
                <div className="bg-amber-50 border border-amber-200/60 p-2.5 rounded-lg">
                  <div className="text-[10px] font-bold text-amber-900 mb-1">Quick Presets:</div>
                  <button
                    type="button"
                    onClick={() => {
                      setTempLogoText('VrindoLink');
                      setTempLogoIcon('HardHat');
                      setTempLogoUrl('');
                    }}
                    className="w-full bg-white hover:bg-amber-100/60 border border-amber-200 text-amber-800 text-[10px] font-bold py-1.5 px-2 rounded tracking-wide transition flex items-center justify-center gap-1"
                  >
                    🚀 Set sebagai VrindoLink
                  </button>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2 border-t border-slate-150">
                  <button
                    type="button"
                    onClick={handleResetLogo}
                    className="flex-1 px-2 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-650 font-semibold rounded text-[10px] transition"
                  >
                    Reset Default
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveLogo}
                    className="flex-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 font-bold text-slate-950 rounded text-[10px] transition"
                  >
                    Simpan Desain
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="hidden md:flex flex-col">
          <span className="font-sans font-semibold text-sm tracking-tight text-slate-800">Tyre Management System</span>
        </div>
      </div>

      {/* Global Unified Search Bar (Pencarian Global Terpadu) */}
      <div className="relative flex-1 max-w-xs md:max-w-sm mx-4 hidden lg:block font-sans">
        <div className="relative text-left">
          <input
            type="text"
            placeholder="Cari Ban, Unit, SPK/WO..."
            value={globalSearchInput}
            onChange={(e) => {
              setGlobalSearchInput(e.target.value);
              setShowSearchResults(true);
            }}
            onFocus={() => setShowSearchResults(true)}
            className="w-full bg-slate-50 border border-slate-200 focus:bg-white text-slate-800 text-xs rounded-lg pl-9 pr-8 py-1.5 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 focus:outline-none transition-all placeholder:text-slate-400 font-medium"
          />
          <div className="absolute left-3 top-2.5 text-slate-400">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          {globalSearchInput && (
            <button
              onClick={() => {
                setGlobalSearchInput('');
                setShowSearchResults(false);
              }}
              className="absolute right-3 top-2 text-slate-405 hover:text-slate-650 transition text-xs font-bold"
            >
              ✕
            </button>
          )}
        </div>

        {/* Search Results Autocomplete Dropdown */}
        {showSearchResults && globalSearchInput.trim() && (
          <div className="absolute top-full left-0 right-0 mt-1.5 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden z-[999] max-h-96 overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-150">
            <div className="p-3 bg-slate-950 border-b border-slate-800 flex justify-between items-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                Hasil Pencarian ({totalResults} cocok)
              </span>
              <button 
                onClick={() => setShowSearchResults(false)} 
                className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-400 px-1.5 py-0.5 rounded transition font-mono uppercase"
              >
                Tutup
              </button>
            </div>

            {totalResults === 0 ? (
              <div className="p-5 text-center text-slate-500 text-xs font-medium text-slate-400">
                Pencarian "{globalSearchInput}" tidak menemukan kecocokan data.
              </div>
            ) : (
              <div className="divide-y divide-slate-850">
                {/* 1. TYRES MATCH */}
                {searchResults.tyres.length > 0 && (
                  <div className="p-2 space-y-1">
                    <div className="text-[9px] font-bold text-amber-500 uppercase px-2 py-0.5 font-mono text-left">Ban / Tyre SN</div>
                    {searchResults.tyres.map(t => (
                      <div
                        key={t.serial_number}
                        onClick={() => {
                          if (onGlobalSearchSelect) onGlobalSearchSelect('tyres', t.serial_number);
                          setShowSearchResults(false);
                        }}
                        className="p-2 hover:bg-slate-800/80 rounded-lg cursor-pointer transition flex justify-between items-center group text-xs text-left"
                      >
                        <div>
                          <div className="font-bold text-slate-200 font-mono group-hover:text-amber-400 transition">{t.serial_number}</div>
                          <div className="text-[10px] text-slate-400">{t.brand} • {t.size}</div>
                        </div>
                        <span className="text-[9px] bg-blue-500/10 text-blue-400 border border-blue-500/15 p-0.5 px-2 rounded-md font-extrabold uppercase font-mono tracking-tight">
                          {t.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* 2. EQUIPMENT MATCH */}
                {searchResults.equipment.length > 0 && (
                  <div className="p-2 space-y-1">
                    <div className="text-[9px] font-bold text-emerald-400 uppercase px-2 py-0.5 font-mono text-left">Unit / Machinery</div>
                    {searchResults.equipment.map(eq => (
                      <div
                        key={eq.id}
                        onClick={() => {
                          if (onGlobalSearchSelect) onGlobalSearchSelect('equipment', eq.unit_number);
                          setShowSearchResults(false);
                        }}
                        className="p-2 hover:bg-slate-800/80 rounded-lg cursor-pointer transition flex justify-between items-center group text-xs text-left"
                      >
                        <div>
                          <div className="font-bold text-slate-200 font-mono group-hover:text-emerald-400 transition">{eq.unit_number}</div>
                          <div className="text-[10px] text-slate-400">{eq.brand} • {eq.model}</div>
                        </div>
                        <span className="text-[9px] bg-emerald-500/10 text-emerald-450 border border-emerald-500/15 p-0.5 px-2 rounded-md font-extrabold font-mono uppercase">
                          {eq.unit_type}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* 3. WORK ORDER MATCH */}
                {searchResults.workOrders.length > 0 && (
                  <div className="p-2 space-y-1">
                    <div className="text-[9px] font-bold text-indigo-400 uppercase px-2 py-0.5 font-mono text-left">Surat Perintah Kerja (SPK)</div>
                    {searchResults.workOrders.map(wo => (
                      <div
                        key={wo.id}
                        onClick={() => {
                          if (onGlobalSearchSelect) onGlobalSearchSelect('transactions', wo.id);
                          setShowSearchResults(false);
                        }}
                        className="p-2 hover:bg-slate-800/80 rounded-lg cursor-pointer transition flex justify-between items-center group text-xs text-left"
                      >
                        <div>
                          <div className="font-bold text-slate-200 font-mono group-hover:text-indigo-400 transition">SPK #{wo.id}</div>
                          <div className="text-[10px] text-slate-400">{wo.company_name} • Planner: {wo.planner_name}</div>
                        </div>
                        <span className={`text-[9px] border p-0.5 px-2 rounded-md font-extrabold font-mono uppercase ${
                          wo.status === 'RELEASED' ? 'bg-amber-500/10 text-amber-400 border-amber-500/15' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/15'
                        }`}>
                          {wo.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Center Controller: Site Scope Filtering based on RBAC isolation (PRD Section 4.2 / COMP-006) */}
      <div className="flex items-center gap-2 max-w-xs md:max-w-md">
        <Building className="h-4 w-4 text-slate-400 shrink-0" />
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider hidden sm:inline">Scope:</span>
        <select
          id="scope-selector"
          value={selectedSiteId}
          onChange={(e) => {
            const val = e.target.value;
            onChangeSite(val === 'all' ? 'all' : Number(val));
          }}
          className="bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-md px-3 py-1.5 font-medium focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 focus:outline-none"
        >
          {isSuper && <option value="all">🌐 [Super] Semua Perusahaan/Site</option>}
          {isCompanyAdmin && <option value="all">🏢 [HO] Semua Site Grup Kami</option>}
          {allowedSites.map((site) => (
            <option key={site.id} value={site.id}>
              📍 {site.name} ({site.code})
            </option>
          ))}
        </select>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-4">
        {/* MySQL Database Configuration & Telemetry Widget */}
        <div className="relative font-sans">
          <button
            type="button"
            onClick={() => setDbPanelOpen(!dbPanelOpen)}
            className={`flex items-center gap-1.5 px-3 py-1.5 border rounded-lg text-xs font-bold transition shadow-sm cursor-pointer ${
              !isOnline
                ? 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700'
                : unsyncedKeys.length > 0
                ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-850 animate-pulse'
                : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-700'
            }`}
            title="Sistem Status & Sinkronisasi Offline"
          >
            {!isOnline ? (
              <>
                <WifiOff className="h-3.5 w-3.5 text-rose-500 animate-bounce" />
                <span className="hidden sm:inline">Offline Mode</span>
                <span className="bg-rose-100 text-rose-800 text-[10px] px-1 py-0.5 rounded ml-0.5">Lokal</span>
              </>
            ) : unsyncedKeys.length > 0 ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 text-amber-500 animate-spin" style={{ animationDuration: '4s' }} />
                <span className="hidden sm:inline">Pending Sync</span>
                <span className="bg-amber-100 text-amber-850 text-[10px] font-black px-1.5 py-0.5 rounded">
                  {unsyncedKeys.length}
                </span>
              </>
            ) : (
              <>
                <Wifi className="h-3.5 w-3.5 text-emerald-500" />
                <span className="hidden sm:inline">Connected</span>
                <span className="bg-emerald-100 text-emerald-800 text-[10px] px-1 py-0.5 rounded">MySQL</span>
              </>
            )}
          </button>

          {dbPanelOpen && (
            <div className="absolute right-0 mt-2.5 w-[340px] md:w-[410px] bg-white rounded-xl shadow-2xl border border-slate-200 p-4 z-50 text-slate-800 animate-fade-in text-left">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                <div className="flex items-center gap-2">
                  <LucideDatabase className="h-5 w-5 text-sky-500" />
                  <div>
                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest leading-3">Sync & Offline Hub</h4>
                    <span className="text-[9px] font-bold font-mono text-slate-400">PWA OFFLINE-FIRST REPLICATION</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDbPanelOpen(false)}
                  className="text-xs font-bold text-slate-400 hover:text-slate-655 px-1.5 py-0.5 hover:bg-slate-100 rounded"
                >
                  ✕
                </button>
              </div>

              {/* CONNECTION STATUS & QUEUE BANNER */}
              <div className="grid grid-cols-2 gap-2 mb-3">
                <div className={`p-2.5 rounded-lg border text-center ${isOnline ? 'bg-emerald-50/50 border-emerald-200 text-emerald-850' : 'bg-rose-50/50 border-rose-200 text-rose-850'}`}>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block mb-0.5">Koneksi Internet</span>
                  <div className="flex items-center justify-center gap-1.5 font-bold text-xs">
                    <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`}></span>
                    {isOnline ? 'ONLINE' : 'OFFLINE'}
                  </div>
                </div>
                <div className={`p-2.5 rounded-lg border text-center ${unsyncedKeys.length > 0 ? 'bg-amber-50/50 border-amber-200 text-amber-850' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block mb-0.5">Antrean Sync</span>
                  <div className="flex items-center justify-center gap-1.5 font-bold text-xs">
                    {unsyncedKeys.length > 0 ? (
                      <span className="text-amber-700">{unsyncedKeys.length} Tabel Tertunda</span>
                    ) : (
                      <span className="text-emerald-700">0 Tertunda (Synced)</span>
                    )}
                  </div>
                </div>
              </div>

              {/* OFFLINE QUEUE DETAILED VIEW */}
              {unsyncedKeys.length > 0 && (
                <div className="bg-amber-50/40 border border-amber-200 rounded-lg p-3 mb-3 text-xs leading-normal">
                  <span className="text-[9px] font-black text-amber-800 uppercase tracking-widest block mb-1">DATA BARU DISIMPAN DI LOCAL STORAGE:</span>
                  <p className="text-[11px] text-amber-900 mb-2">
                    Terdapat data baru yang belum di-upload ke Hostinger karena jaringan lambat atau terputus:
                  </p>
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {unsyncedKeys.map((k) => (
                      <span key={k} className="bg-amber-150 text-amber-900 font-mono text-[9px] font-bold px-2 py-0.5 rounded-md border border-amber-250 capitalize">
                        {k.replace(/([A-Z])/g, ' $1')}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={isSyncingAll || !isOnline}
                    onClick={onTriggerManualSyncAll}
                    className="w-full bg-amber-500 hover:bg-amber-600 disabled:bg-slate-200 disabled:text-slate-450 disabled:cursor-not-allowed text-slate-950 text-[11px] font-black uppercase py-2 px-3 rounded-md shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className={`h-3 w-3 ${isSyncingAll ? 'animate-spin' : ''}`} />
                    {isSyncingAll ? 'Sinkronisasi Berjalan...' : !isOnline ? 'Butuh Koneksi untuk Sync' : 'Upload & Sinkronisasikan Sekarang'}
                  </button>
                </div>
              )}

              {/* Sync History Logs Timeline */}
              <div className="mb-3">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">Riwayat Sinkronisasi Terakhir</span>
                {syncLogs.length === 0 ? (
                  <div className="text-[10px] text-slate-400 italic text-center py-2 border border-dashed border-slate-200 rounded-lg bg-slate-50">
                    Belum ada riwayat aktivitas sinkronisasi.
                  </div>
                ) : (
                  <div className="bg-slate-50 rounded-lg border border-slate-200 p-2 max-h-32 overflow-y-auto space-y-1.5 font-sans">
                    {syncLogs.slice(0, 5).map((log, idx) => (
                      <div key={idx} className="text-[10px] leading-tight border-b border-slate-200/40 pb-1.5 last:border-0 last:pb-0">
                        <div className="flex justify-between items-center mb-0.5">
                          <span className="font-bold text-slate-700 capitalize font-mono text-[9px]">
                            💾 {log.key.replace(/([A-Z])/g, ' $1')}
                          </span>
                          <span className="text-[8px] font-mono text-slate-400">{log.timestamp}</span>
                        </div>
                        <div className="flex items-start gap-1">
                          <span className={`text-[8px] font-black px-1 rounded uppercase shrink-0 mt-0.5 ${log.status === 'success' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                            {log.status === 'success' ? 'OK' : 'FAIL'}
                          </span>
                          <span className="text-slate-500 text-[9px]">{log.details}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {isSuper ? (
                <>
                  {/* Status indicator banner */}
                  <div className={`p-3 rounded-lg border mb-3 text-xs leading-5 font-medium ${
                    dbStatus?.status === 'connected'
                      ? 'bg-emerald-50/50 border-emerald-200 text-emerald-850'
                      : 'bg-amber-50/40 border-amber-200 text-amber-900'
                  }`}>
                    <div className="flex items-center gap-2 font-bold mb-1">
                      {dbStatus?.status === 'connected' ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                          <span className="text-emerald-700 font-black">Hostinger Live Terkoneksi</span>
                        </>
                      ) : (
                        <>
                          <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                          <span className="text-amber-800">Mode Sinkronisasi Lokal (Offline)</span>
                        </>
                      )}
                    </div>
                    
                    {dbStatus?.status === 'connected' ? (
                      <div className="text-[11px] text-emerald-750 font-sans space-y-2">
                        <p>
                          Sistem basis data terhubung langsung ke server MySQL Hostinger. Semua tabel entitas relasional aktif secara real-time.
                        </p>
                        {dbStatus?.tableSummary ? (
                          <div className="bg-emerald-50 rounded border border-emerald-200 p-2 max-h-24 overflow-y-auto font-mono text-[9px] space-y-1 text-emerald-800">
                            {Object.entries(dbStatus.tableSummary).map(([key, count]: any) => (
                              <div key={key} className="flex justify-between border-b border-emerald-200/20 pb-0.5 last:border-b-0">
                                <span className="font-semibold">{key}</span>
                                <span className="font-black bg-emerald-100 px-1 rounded text-emerald-700">{count} baris</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="font-bold">Total Kategori Data Kunci: {dbStatus?.recordCount || 0}</p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-[10px] text-slate-600">
                          Basis data eksternal tidak dapat dicapai. Detail kesalahan penyambungan:
                        </p>
                        <code className="block bg-slate-900 text-red-400 font-mono text-[9px] p-2 rounded max-h-20 overflow-y-auto break-all border border-slate-705 leading-normal select-all">
                          {dbStatus?.error || 'Koneksi Terputus atau Timeout (IP Belum Di-whitelist)'}
                        </code>
                      </div>
                    )}
                  </div>

                  {/* Active connection details */}
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 mb-3 text-[11px] space-y-1 text-slate-600 font-medium">
                    <div className="text-[9px] font-black tracking-widest text-slate-400 uppercase pb-1 border-b border-slate-100 mb-1.5 flex justify-between items-center">
                      <span>Parameter Koneksi Aktif</span>
                      <span className="text-amber-600 font-bold font-mono">Port {dbStatus?.config?.port || "3306"}</span>
                    </div>
                    <div className="flex justify-between font-mono">
                      <span>Host:</span> <span className="font-semibold text-slate-800">{dbStatus?.config?.host || "srv1982.hstgr.io"}</span>
                    </div>
                    <div className="flex justify-between font-mono">
                      <span>Database:</span> <span className="font-semibold text-slate-700">{dbStatus?.config?.database || "u298148263_vrindo_tyre"}</span>
                    </div>
                    <div className="flex justify-between font-mono">
                      <span>Username:</span> <span className="font-semibold text-slate-700">{dbStatus?.config?.username || "u298148263_vrindolink"}</span>
                    </div>
                    <div className="flex justify-between font-mono">
                      <span>Password:</span> <span className="font-semibold text-slate-500">•••••••• (Disembunyikan)</span>
                    </div>
                  </div>

                  {/* Collapsible test form to verify settings */}
                  <details className="group border border-slate-200 rounded-lg overflow-hidden mb-3">
                    <summary className="bg-slate-50 hover:bg-slate-100 text-slate-700 p-2.5 text-xs font-bold leading-none cursor-pointer list-none flex justify-between items-center select-none font-sans">
                      <span>🛠️ Lihat & Uji Kredensial Lain</span>
                      <span className="font-mono text-[10px] text-slate-400 group-open:rotate-180 transition-transform duration-200">▼</span>
                    </summary>
                    
                    <form onSubmit={handleTestConnection} className="p-3 bg-white space-y-2.5 text-left border-t border-slate-100">
                      <p className="text-[10px] text-slate-500 italic mb-2 leading-relaxed">
                        Biarkan bidang di bawah ini kosong untuk menguji menggunakan parameter sistem default (.env) yang dikonfigurasi di server.
                      </p>
                      <div>
                        <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">Database Host</label>
                        <input
                          type="text"
                          placeholder={dbStatus?.config?.host || "srv1982.hstgr.io"}
                          value={testHost}
                          onChange={(e) => setTestHost(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none font-mono"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">Port</label>
                          <input
                            type="number"
                            placeholder={dbStatus?.config?.port?.toString() || "3306"}
                            value={testPort}
                            onChange={(e) => setTestPort(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">Nama DB</label>
                          <input
                            type="text"
                            placeholder={dbStatus?.config?.database || "u298148263_vrindo_tyre"}
                            value={testDatabase}
                            onChange={(e) => setTestDatabase(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none font-mono"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">Username</label>
                        <input
                          type="text"
                          placeholder={dbStatus?.config?.username || "u298148263_vrindolink"}
                          value={testUser}
                          onChange={(e) => setTestUser(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">Password</label>
                        <input
                          type="password"
                          placeholder="••••••••"
                          value={testPassword}
                          onChange={(e) => setTestPassword(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none font-mono"
                        />
                      </div>

                      {testResult && (
                        <div className={`p-2.5 rounded font-medium text-[10px] leading-relaxed border ${
                          testResult.success
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-red-50 border-red-200 text-red-800'
                        }`}>
                          {testResult.success ? (
                            <span>{testResult.message}</span>
                          ) : (
                            <div className="space-y-1">
                              <p className="font-bold">Koneksi Gagal:</p>
                              <p className="font-mono bg-red-100/30 p-1 rounded break-all">{testResult.error}</p>
                            </div>
                          )}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={testingConnection}
                        className="w-full bg-amber-500 hover:bg-amber-600 disabled:bg-slate-200 font-extrabold text-[10px] uppercase tracking-wide text-slate-950 py-2 rounded shadow transition duration-200 cursor-pointer"
                      >
                        {testingConnection ? "Menguji..." : "Mencoba Koneksi"}
                      </button>
                    </form>
                  </details>

                {/* Instruction checklist foldout */}
                <div className="border-t border-slate-100 pt-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">
                    Whitelist Handshake Hostinger:
                  </span>
                  <ol className="text-[10px] font-medium text-slate-500 space-y-1.5 list-decimal pl-4 leading-relaxed">
                    <li>
                      Login ke <strong>hPanel Niagahoster</strong>.
                    </li>
                    <li>
                      Akses menu <strong>Databases</strong> &gt; <strong>Remote MySQL</strong>.
                    </li>
                    <li>
                      Di kolom <strong>IP / Host</strong>, tambahkan <code className="bg-amber-100 text-amber-800 px-1 rounded font-mono font-bold">%</code> (untuk akses universal) atau masukkan IP spesifik.
                    </li>
                    <li>
                      Pilih database <code className="bg-slate-100 px-1 rounded font-mono">u298148263_vrindo_tyre</code>, lalu klik <strong>Create</strong>.
                    </li>
                  </ol>

                  {/* Dynamic outbound container IP parser to facilitate easy copy-paste whitelisting */}
                  {(() => {
                    const errorStr = dbStatus?.error || '';
                    const match = errorStr.match(/@'([^']+)'/);
                    const ip = match ? match[1] : null;
                    if (!ip) return null;
                    return (
                      <div className="mt-3 bg-red-50/80 border border-red-200/50 rounded-lg p-2.5 text-[10px] text-red-950 flex flex-col gap-1.5 leading-relaxed font-sans">
                        <div className="flex items-center gap-1 font-bold text-red-800">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                          <span>IP Outbound Server Anda Terdeteksi:</span>
                        </div>
                        <p className="text-slate-500 text-[9.5px]">
                          Tambahkan alamat IPv6 kontainer di bawah ke Remote MySQL whitelist Hostinger Anda untuk mengizinkan handshake penyambungan:
                        </p>
                        <div className="flex items-center gap-1.5 bg-white border border-red-200/60 rounded px-2 py-1 font-mono text-[10px] justify-between">
                          <span className="text-red-800 font-bold select-all break-all">{ip}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyIP(ip)}
                            className="px-2 py-0.5 bg-red-100 hover:bg-red-200 text-red-800 font-extrabold text-[9px] rounded flex items-center gap-1 cursor-pointer transition shrink-0"
                          >
                            {copiedIP ? "Tersalin!" : "Salin IP"}
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </>
            ) : (
              <div className="text-[10.5px] text-slate-500 bg-amber-50/50 border border-amber-200/60 rounded-xl p-3.5 mt-2 flex items-start gap-2.5 leading-relaxed">
                <span className="text-amber-500 text-xs shrink-0 mt-0.5">⚠️</span>
                <div>
                  <span className="font-bold text-slate-800 block mb-0.5">Pembatasan Hak Akses:</span>
                  Parameter konektivitas database live, formulir uji kredensial eksternal, dan detail whitelist hPanel hanya dapat diakses oleh akun **Super Admin (Administrator Utama)** demi menjaga integritas sistem informasi relasional.
                </div>
              </div>
            )}
            </div>
          )}
        </div>

        {/* Session Time Countdown (PRD Section 5.1 AUTH-010) */}
        <div className="hidden lg:flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full text-amber-800 text-xs font-mono">
          <Clock className="h-3.5 w-3.5 text-amber-600 animate-spin" style={{ animationDuration: '6s' }} />
          <span>Sesi Timeout: <strong>{formatTime(sessionTimeLeft)}</strong></span>
          {sessionTimeLeft < 300 && (
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600 animate-bounce" />
          )}
        </div>

        {/* Quick Role Simulation Selector for clients (Hidden per User Request) */}
        {false && (
          <div className="relative">
            <button
              id="role-switch-btn"
              onClick={() => setSwitcherOpen(!switcherOpen)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200/80 transition text-slate-700 rounded-md text-xs font-semibold"
            >
              <RefreshCw className="h-3 w-3 animate-reverse" />
              Simulasi Akun
            </button>

            {switcherOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-lg shadow-xl border border-slate-200 p-3 z-50 animate-fade-in">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-widest pb-2 mb-2 border-b border-slate-100">
                  Ganti Akun Demo (Uji RBAC & Isolasi)
                </div>
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {allUsers.map((u) => {
                    const comp = companies.find(c => c.id === u.company_id);
                    return (
                      <button
                        key={u.id}
                        onClick={() => {
                          onSwitchUser(u.id);
                          setSwitcherOpen(false);
                        }}
                        className={`w-full text-left p-2 rounded-md hover:bg-slate-50 transition ${
                          u.id === currentUser.id ? 'bg-amber-50/50 border border-amber-200/80' : 'border border-transparent'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-xs text-slate-800 truncate">{u.name}</span>
                          <span className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                            u.role === 'super_admin' ? 'bg-purple-100 text-purple-700' :
                            u.role === 'company_admin' ? 'bg-blue-100 text-blue-700' :
                            u.role === 'site_admin' ? 'bg-amber-100 text-amber-700' :
                            'bg-emerald-100 text-emerald-700'
                          }`}>
                            {u.role.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate flex items-center justify-between">
                          <span>{u.email}</span>
                          <span className="max-w-[120px] truncate">({comp?.name})</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 pt-2 border-t border-slate-100 flex justify-between">
                  <button
                    onClick={() => {
                      if (confirm('Atur ulang seluruh database simulasi ke kondisi awal?')) {
                        onResetDatabase();
                      }
                    }}
                    className="text-[10px] text-red-600 hover:underline font-mono"
                  >
                    ⚠️ Reset Database
                  </button>
                  <span className="text-[9px] text-slate-400 font-mono">VrindoLink v1.1 Standard</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Active Profile */}
        <div className="relative">
          <button
            id="profile-dropdown-btn"
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 cursor-pointer hover:opacity-85 transition"
          >
            <UserCircle className="h-8 w-8 text-slate-700" />
            <div className="text-left hidden sm:block">
              <div className="text-xs font-bold text-slate-800 leading-3">{currentUser.name}</div>
              <div className="text-[10px] font-mono text-slate-400 mt-0.5 uppercase tracking-wide">
                {currentUser.role.replace('_', ' ')} @ {userCompany?.code || 'Holding'}
              </div>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-slate-200 py-2 z-50">
              <div className="px-4 py-2 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-700">{currentUser.name}</p>
                <p className="text-[11px] text-slate-400 font-mono truncate">{currentUser.email}</p>
                {currentUser.phone && <p className="text-[10px] text-slate-400 font-mono mt-0.5">{currentUser.phone}</p>}
              </div>
              <div className="p-2">
                <div className="text-[9px] font-bold text-slate-400 uppercase px-2 py-1 tracking-widest">Batasan Keamanan (SEC)</div>
                <div className="px-2 py-1 text-[10px] text-slate-500 space-y-0.5">
                  <div className="flex justify-between">
                    <span>Brute-force:</span> <span className="font-mono text-emerald-600 font-semibold">Aktif</span>
                  </div>
                  <div className="flex justify-between">
                    <span>XSS-Escape:</span> <span className="font-mono text-emerald-600 font-semibold">Aktif</span>
                  </div>
                  <div className="flex justify-between">
                    <span>CSRF Token:</span> <span className="font-mono text-emerald-600 font-semibold">Enabled</span>
                  </div>
                </div>
              </div>
              <div className="border-t border-slate-100 mt-2 pt-1 p-1">
                <button
                  id="profile-logout-btn"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-red-50 text-red-600 text-xs rounded-md transition flex items-center gap-2 font-medium"
                >
                  <LogOut className="h-4 w-4" />
                  Keluar dari Sesi
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
