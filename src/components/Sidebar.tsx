/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Building2,
  Users,
  Truck,
  Disc,
  Wrench,
  RefreshCw,
  History,
  TrendingUp,
  FileCheck,
  ShieldCheck,
  Database,
  LineChart,
  DollarSign,
  Award,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Scale,
  Gauge,
  Trash2,
  BookOpen,
  Wallet,
  Coins,
  Archive,
  Activity
} from 'lucide-react';
import { Role } from '../types';

export type TabID =
  | 'dashboard'
  | 'companies'
  | 'users'
  | 'equipment'
  | 'tyres'
  | 'transactions'
  | 'trailers'
  | 'forecast'
  | 'costs'
  | 'perform'
  | 'history'
  | 'inspection_monitoring'
  | 'migration'
  | 'prd'
  | 'erd'
  | 'notes'
  | 'audit'
  | 'production'
  | 'tkph'
  | 'prod_cost_dashboard'
  | 'scrap_dashboard'
  | 'budget'
  | 'archive'
  | 'user_kpi'
  | 'scrap_guide';

interface SidebarProps {
  activeTab: TabID;
  setActiveTab: (tab: TabID) => void;
  userRole: Role;
  allowedMenus?: string[];
}

export default function Sidebar({ activeTab, setActiveTab, userRole, allowedMenus }: SidebarProps) {
  // Navigation categories configuration
  const categories = [
    {
      id: 'analytics' as const,
      title: 'DASHBOARD & ANALISIS',
      items: [
        {
          id: 'dashboard' as TabID,
          label: 'Dashboard KPI',
          sub: 'Phase 6 - Analytics',
          icon: LayoutDashboard,
          roles: ['super_admin', 'company_admin', 'site_admin', 'site_user'],
          phase: 'v1.1 KPI'
        },
        {
          id: 'forecast' as TabID,
          label: 'Forecast & Planning',
          sub: 'Planning & Purchase',
          icon: LineChart,
          roles: ['super_admin', 'company_admin', 'site_admin', 'site_user'],
          phase: 'v1.1 Report'
        },
        {
          id: 'costs' as TabID,
          label: 'Dashboard Cost Report',
          sub: 'Realisasi Biaya Operasional',
          icon: Coins,
          roles: ['super_admin', 'company_admin', 'site_admin'],
          phase: 'v1.1 Cost'
        },
        {
          id: 'perform' as TabID,
          label: 'Perform Lifetime Ban',
          sub: 'Analisis Durabilitas KM & HM',
          icon: Award,
          roles: ['super_admin', 'company_admin', 'site_admin', 'site_user'],
          phase: 'v1.1 Life'
        },
         {
          id: 'history' as TabID,
          label: 'Timeline & History SN',
          sub: 'Phase 5 - Life Chronology',
          icon: History,
          roles: ['super_admin', 'company_admin', 'site_admin', 'site_user'],
          phase: 'Phase 5'
        },
        {
          id: 'inspection_monitoring' as TabID,
          label: 'Inspeksi & Monitoring RTD',
          sub: 'Pantauan Inspeksi Mingguan',
          icon: ShieldCheck,
          roles: ['super_admin', 'company_admin', 'site_admin', 'site_user'],
          phase: 'v1.3 Inspect'
        },
        {
          id: 'prod_cost_dashboard' as TabID,
          label: 'Dashboard Analisis Ton/KM',
          sub: 'Efisiensi Size, Brand & Pattern',
          icon: TrendingUp,
          roles: ['super_admin', 'company_admin', 'site_admin'],
          phase: 'v1.2 Prod'
        },
        {
          id: 'scrap_dashboard' as TabID,
          label: 'Dashboard Analisis Scrap',
          sub: 'Pola Kerusakan & Klaim Ban',
          icon: Trash2,
          roles: ['super_admin', 'company_admin', 'site_admin', 'site_user'],
          phase: 'v1.2 Scrap'
        },
        {
          id: 'budget' as TabID,
          label: 'Budget Monitoring',
          sub: 'Plan vs Actual Cost',
          icon: Wallet,
          roles: ['super_admin', 'company_admin', 'site_admin'],
          phase: 'v1.3 Budget'
        }
      ]
    },
    {
      id: 'master' as const,
      title: 'STRUKTUR & ASET MASTER',
      items: [
        {
          id: 'companies' as TabID,
          label: 'Perusahaan & Site',
          sub: 'Hierarchy',
          icon: Building2,
          roles: ['super_admin', 'company_admin'],
          phase: 'Phase 1'
        },
        {
          id: 'users' as TabID,
          label: 'Manajemen User',
          sub: 'RBAC Access',
          icon: Users,
          roles: ['super_admin', 'company_admin', 'site_admin'],
          phase: 'Phase 1'
        },
        {
          id: 'equipment' as TabID,
          label: 'Master Unit (Equipment)',
          sub: 'Axles & Odometer',
          icon: Truck,
          roles: ['super_admin', 'company_admin', 'site_admin', 'site_user'],
          phase: 'Phase 2'
        },
        {
          id: 'tyres' as TabID,
          label: 'Registrasi Ban (Tyre)',
          sub: 'SN Registry',
          icon: Disc,
          roles: ['super_admin', 'company_admin', 'site_admin', 'site_user'],
          phase: 'Phase 2'
        },
        {
          id: 'scrap_guide' as TabID,
          label: 'Scrap Guide',
          sub: 'Master Kerusakan Scrap',
          icon: BookOpen,
          roles: ['super_admin', 'company_admin', 'site_admin', 'site_user'],
          phase: 'v1.4 Master'
        }
      ]
    },
    {
      id: 'operations' as const,
      title: 'OPERASIONAL & TRANSAKSI',
      items: [
        {
          id: 'transactions' as TabID,
          label: 'Transaksi Operasional',
          sub: 'Mount/Inspect',
          icon: Wrench,
          roles: ['super_admin', 'company_admin', 'site_admin', 'site_user'],
          phase: 'Phase 3/4'
        },
        {
          id: 'trailers' as TabID,
          label: 'Swap Ekor / Trailer',
          sub: 'Perpindahan Seri Serentak',
          icon: RefreshCw,
          roles: ['super_admin', 'company_admin', 'site_admin', 'site_user'],
          phase: 'v1.1 Bulk'
        },
        {
          id: 'production' as TabID,
          label: 'Pencatatan Ton / KM',
          sub: 'Produksi & Price per Ton/KM',
          icon: Scale,
          roles: ['super_admin', 'company_admin', 'site_admin', 'site_user'],
          phase: 'v1.2 Prod'
        },
        {
          id: 'tkph' as TabID,
          label: 'Kalkulasi & Batas TKPH',
          sub: 'Tonne Kilometres Per Hour',
          icon: Gauge,
          roles: ['super_admin', 'company_admin', 'site_admin', 'site_user'],
          phase: 'v1.2 TKPH'
        },
        {
          id: 'migration' as TabID,
          label: 'Migrasi Aset Site',
          sub: 'Sister Migration',
          icon: TrendingUp,
          roles: ['super_admin', 'company_admin'],
          phase: 'Phase 3'
        }
      ]
    },
    {
      id: 'security_docs' as const,
      title: 'AUDIT & DOKUMEN TEKNIS',
      items: [
        {
          id: 'audit' as TabID,
          label: 'Audit Log & Keamanan',
          sub: 'SEC Protection Logs',
          icon: ShieldCheck,
          roles: ['super_admin', 'company_admin'],
          phase: 'Security'
        },
        {
          id: 'user_kpi' as TabID,
          label: 'KPI & Aktivitas User',
          sub: 'User Activity KPI',
          icon: Activity,
          roles: ['super_admin', 'company_admin', 'site_admin'],
          phase: 'Analytics'
        },
        {
          id: 'archive' as TabID,
          label: 'Data Arsip (ARCHIVED)',
          sub: 'Soft-Deleted Transactions',
          icon: Archive,
          roles: ['super_admin', 'company_admin', 'site_admin'],
          phase: 'Security'
        },
        {
          id: 'prd' as TabID,
          label: 'PRD Dokumen Aplikasi',
          sub: 'Spesifikasi & Dokumen Teknis',
          icon: FileCheck,
          roles: ['super_admin'],
          phase: 'v1.1 PRD'
        },
        {
          id: 'erd' as TabID,
          label: 'ERD Skema Relasi',
          sub: 'Entity Relationship Diagram',
          icon: Database,
          roles: ['super_admin'],
          phase: 'v1.1 ERD'
        },
        {
          id: 'notes' as TabID,
          label: 'Catatan & Dokumentasi',
          sub: 'Manual & Internal Notes',
          icon: BookOpen,
          roles: ['super_admin'],
          phase: 'v1.3 Docs'
        }
      ]
    }
  ];

  // State to track expanded accordion categories
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    analytics: true,
    master: true,
    operations: true,
    security_docs: true
  });

  // Collapse/Expand state with localStorage persistence for seamless UX
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('tms_sidebar_collapsed');
      return saved === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('tms_sidebar_collapsed', String(isCollapsed));
    } catch (e) {
      console.error(e);
    }
  }, [isCollapsed]);

  // Automatically expand parent category folder when the activeTab state shifts
  useEffect(() => {
    const parentCategory = categories.find((cat) =>
      cat.items.some((item) => {
        if (item.id !== activeTab) return false;
        if (allowedMenus && allowedMenus.length > 0) {
          return allowedMenus.includes(item.id);
        }
        return item.roles.includes(userRole);
      })
    );
    if (parentCategory) {
      setExpandedCategories((prev) => ({
        ...prev,
        [parentCategory.id]: true
      }));
    }
  }, [activeTab, userRole, allowedMenus]);

  const toggleCategory = (catId: string) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [catId]: !prev[catId]
    }));
  };

  return (
    <aside
      id="tms-sidebar"
      className={`transition-all duration-300 ease-in-out shrink-0 select-none border-r border-slate-800/50 bg-slate-950 text-slate-300 flex flex-col shadow-2xl ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Sidebar Profile Card Summary */}
      <div className={`border-b border-slate-800/50 bg-black/20 transition-all duration-300 flex flex-col ${isCollapsed ? 'p-3 items-center' : 'p-5'}`}>
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 bg-emerald-500 rounded-full animate-pulse shrink-0" />
          {!isCollapsed && (
            <span className="text-[10px] font-semibold tracking-wider font-mono uppercase text-emerald-500 truncate">System Gateway</span>
          )}
        </div>
        {!isCollapsed && (
          <>
            <p className="text-xs text-slate-400 mt-1">Pola Akses:</p>
            <p className="text-sm font-semibold text-slate-100 uppercase tracking-tight truncate">
              {userRole === 'super_admin' ? '⚡ Super Admin' : userRole === 'company_admin' ? '🏢 Company Admin' : userRole === 'site_admin' ? '📍 Site Admin' : '🔩 Site Inspector'}
            </p>
          </>
        )}
        {isCollapsed && (
          <p className="text-[9px] font-bold text-emerald-400 mt-1.5 uppercase font-mono tracking-tight" title={userRole}>
            {userRole === 'super_admin' ? 'SUPR' : userRole === 'company_admin' ? 'COMP' : userRole === 'site_admin' ? 'SITE' : 'INSP'}
          </p>
        )}
      </div>

      {/* Grouped Folder Navigation Links */}
      <nav className={`flex-1 space-y-3 overflow-y-auto custom-scrollbar transition-all duration-300 ${isCollapsed ? 'p-1.5' : 'p-3'}`}>
        {categories.map((cat, index) => {
          // Filter items based on whether user's role is authorized or has custom permissions
          const allowedItems = cat.items.filter((item) => {
            if (allowedMenus && allowedMenus.length > 0) {
              return allowedMenus.includes(item.id);
            }
            return item.roles.includes(userRole);
          });
          
          // Hide whole folder if no child is accessible for current role
          if (allowedItems.length === 0) return null;

          const isExpanded = expandedCategories[cat.id];
          const hasActiveChild = allowedItems.some((item) => item.id === activeTab);

          return (
            <div key={cat.id} className="space-y-1">
              
              {/* Collapsible Folder Header Button */}
              {isCollapsed ? (
                index > 0 && <hr className="border-slate-800/60 my-2 mx-1" />
              ) : (
                <button
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-all text-left uppercase font-mono font-black text-[10px] tracking-wider cursor-pointer border border-transparent ${
                    hasActiveChild 
                      ? 'text-amber-500 font-bold bg-white/5 border-white/5' 
                      : 'text-slate-500 hover:text-slate-300 hover:bg-white/5 hover:border-white/5'
                  }`}
                >
                  <span>{cat.title}</span>
                  <ChevronDown 
                    className={`h-3 w-3 transition-transform duration-350 ease-in-out shrink-0 ${
                      isExpanded ? 'rotate-0' : '-rotate-90 text-slate-600'
                    }`} 
                  />
                </button>
              )}

              {/* Collapsed/Expanded Items content */}
              <div 
                className={`transition-all duration-300 ease-in-out overflow-hidden space-y-1 ${
                  isCollapsed 
                    ? 'opacity-100 py-1' 
                    : `pl-1 border-l-2 border-slate-800/40 ml-1.5 ${
                        isExpanded ? 'max-h-[500px] opacity-100 py-1' : 'max-h-0 opacity-0 pointer-events-none'
                      }`
                }`}
              >
                {allowedItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      title={`${item.label} (${item.sub})`}
                      className={`w-full flex items-center rounded-lg transition-all text-left group cursor-pointer border border-transparent ${
                        isCollapsed ? 'justify-center py-2.5 px-0' : 'justify-between px-3 py-2'
                      } ${
                        isActive
                          ? 'bg-amber-500 text-amber-950 font-bold shadow-lg shadow-amber-500/20 border-amber-400'
                          : 'hover:bg-white/10 text-slate-400 hover:text-slate-100 hover:shadow-sm'
                      }`}
                    >
                      <div className={`flex items-center min-w-0 ${isCollapsed ? 'justify-center' : 'gap-2'}`}>
                        <Icon className={`h-4 w-4 shrink-0 transition-transform duration-250 ${isActive ? 'text-slate-950' : 'text-slate-400 group-hover:text-slate-100 group-hover:scale-110'}`} />
                        {!isCollapsed && (
                          <div className="min-w-0">
                            <p className="text-xs font-bold leading-tight truncate">{item.label}</p>
                            <p className={`text-[9px] font-mono leading-none mt-0.5 truncate ${isActive ? 'text-slate-800' : 'text-slate-500'}`}>
                              {item.sub}
                            </p>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

            </div>
          );
        })}
      </nav>

      {/* Toggle Sidebar Button & Corporate Badge Footer */}
      <div className="border-t border-slate-800/50 bg-black/20">
        {/* Toggle Collapse Button */}
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`w-full flex items-center justify-center gap-2 py-3 text-slate-400 hover:text-amber-400 hover:bg-white/5 transition-all font-mono text-[10px] tracking-wider cursor-pointer font-bold ${
            isCollapsed ? 'border-b border-slate-800/50 font-mono' : 'border-b border-slate-800/50'
          }`}
          title={isCollapsed ? "Expand Sidebar / Tampilkan Menu" : "Collapse Sidebar / Sembunyikan Menu"}
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4 animate-pulse text-amber-500" />
          ) : (
            <ChevronLeft className="h-4 w-4 text-amber-500" />
          )}
        </button>

        {/* Corporate Badge */}
        <div className={`transition-all duration-300 text-center ${isCollapsed ? 'p-3' : 'p-4'}`}>
          {isCollapsed ? (
            <div className="flex justify-center" title="Local Persist Active • © 2026 VrindoLink v1.1">
              <Database className="h-4 w-4 text-slate-600 hover:text-amber-500 transition-colors" />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-500 font-mono uppercase tracking-widest">
                <Database className="h-3.5 w-3.5 text-slate-600" />
                <span>Local Persist Active</span>
              </div>
              <p className="text-[9px] text-slate-600 mt-1 font-mono">
                © 2026 VrindoLink • v1.1
              </p>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
