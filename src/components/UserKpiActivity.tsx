import React, { useState, useMemo } from 'react';
import {
  Award,
  Calendar,
  Filter,
  Search,
  Download,
  Printer,
  User as UserIcon,
  Activity,
  AlertCircle,
  TrendingUp,
  Clock,
  ThumbsUp,
  ThumbsDown,
  Star,
  ChevronRight,
  Database,
  RotateCcw,
  CheckCircle,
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
import { AuditLog, User, Company } from '../types';

interface UserKpiActivityProps {
  auditLogs: AuditLog[];
  users: User[];
  companies: Company[];
  currentUser: User;
  currentSiteId: number | string;
}

// Transaction Scoring Weight definition in Indonesian
const ACTION_WEIGHTS: { [key: string]: { label: string; points: number; category: string } } = {
  // Main Data Inputs (High points)
  TYRE_REGISTRATION: { label: 'Registrasi Ban Baru', points: 5, category: 'pencatatan' },
  TYRE_MOUNTING_CREATE: { label: 'Pemasangan Ban', points: 8, category: 'transaksi' },
  TYRE_INSPECTION_CREATE: { label: 'Inspeksi Kondisi Ban', points: 10, category: 'transaksi' },
  TYRE_DEMOUNTING: { label: 'Pelepasan Ban', points: 10, category: 'transaksi' },
  TYRE_REPAIR_ASSIGN: { label: 'Rekomendasi / Repair Ban', points: 6, category: 'transaksi' },
  TYRE_SCRAP_COMMIT: { label: 'Afkir (Scrap) Ban', points: 8, category: 'transaksi' },
  WORK_ORDER_CREATE: { label: 'Pembuatan Work Order', points: 7, category: 'transaksi' },
  
  // Custom transaction logs
  TKPH_CALCULATE_SAVE: { label: 'Kalkulasi Beban TKPH', points: 5, category: 'perhitungan' },
  ASSET_MIGRATION: { label: 'Migrasi Aset Unit', points: 8, category: 'transaksi' },
  
  // Master setups (Moderate points)
  COMPANY_CREATE: { label: 'Registrasi Perusahaan Baru', points: 6, category: 'master_setup' },
  USER_CREATE: { label: 'Pembuatan Akun Pengguna', points: 5, category: 'master_setup' },
  WEAR_LIMIT_SET: { label: 'Settup Batas Aus Ban', points: 5, category: 'master_setup' },
  
  // Updates and Deletions (Minor points/audits)
  COMPANY_UPDATE: { label: 'Pembaruan Data Perusahaan', points: 3, category: 'master_setup' },
  USER_UPDATE: { label: 'Pembaruan Profil User', points: 3, category: 'master_setup' },
  WORK_ORDER_UPDATE: { label: 'Pembaruan Status WO', points: 3, category: 'transaksi' },
  
  // Login Logs & Security Activities (Base audit)
  USER_LOGIN_SUCCESS: { label: 'Login Sistem Sukses', points: 1, category: 'keamanan' },
  SIMULATED_USER_SWITCH: { label: 'Simulasi Akun Alternatif', points: 1, category: 'keamanan' }
};

// Returns descriptive category color in Tailwind classes
const getActionCategoryBadge = (action: string) => {
  const config = ACTION_WEIGHTS[action];
  if (!config) return 'bg-white text-slate-500';
  switch (config.category) {
    case 'pencatatan':
      return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
    case 'transaksi':
      return 'bg-amber-50 text-amber-700 border border-amber-200';
    case 'perhitungan':
      return 'bg-blue-50 text-blue-700 border border-blue-200';
    case 'master_setup':
      return 'bg-purple-50 text-purple-700 border border-purple-200';
    case 'keamanan':
      return 'bg-slate-100 text-slate-500 border border-slate-300';
    default:
      return 'bg-white text-slate-500 border border-slate-300';
  }
};

export default function UserKpiActivity({
  auditLogs = [],
  users = [],
  companies = [],
  currentUser,
  currentSiteId
}: UserKpiActivityProps) {
  // States
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30); // 30 Days ago
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [selectedActionFilter, setSelectedActionFilter] = useState<string>('all');

  // Quick range helper
  const handleQuickRange = (days: number) => {
    const end = new Date();
    const start = new Date();
    if (days === 0) {
      // Hari Ini
      start.setHours(0, 0, 0, 0);
    } else if (days === 30) {
      // Bulan ini (1st of current month)
      start.setDate(1);
    } else {
      start.setDate(end.getDate() - days);
    }
    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
  };

  // Reset filter helper
  const handleResetFilters = () => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    setStartDate(d.toISOString().split('T')[0]);
    setEndDate(new Date().toISOString().split('T')[0]);
    setSearchQuery('');
    setSelectedActionFilter('all');
    setSelectedUserId(null);
  };

  // Get users within current admin's scope & category "company admin and below" (no super_admin, and isolated by company/site)
  const accessibleUsers = useMemo(() => {
    const isSuper = currentUser.role === 'super_admin';
    const isCompanyAdmin = currentUser.role === 'company_admin';
    const isSiteAdmin = currentUser.role === 'site_admin';

    return users.filter((u) => {
      // Rule: "hanya bisa menampilkan data company admin ke bawah" (no super admin)
      if (u.role === 'super_admin') return false;

      if (isSuper) {
        return true;
      }
      if (isCompanyAdmin) {
        const uCompany = companies.find((c) => c.id === u.company_id);
        if (!uCompany) return false;
        return (
          u.company_id === currentUser.company_id ||
          uCompany.parent_id === currentUser.company_id
        );
      }
      if (isSiteAdmin) {
        return u.company_id === currentUser.company_id;
      }
      return u.id === currentUser.id;
    });
  }, [users, companies, currentUser]);

  const accessibleUserIds = useMemo(() => {
    return new Set(accessibleUsers.map((u) => u.id));
  }, [accessibleUsers]);

  const accessibleNames = useMemo(() => {
    return new Set(accessibleUsers.map((u) => u.name));
  }, [accessibleUsers]);

  // Filter logs within range & matching currentSiteId (if any)
  const filteredLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      // Date Check
      if (log.created_at) {
        const logDate = log.created_at.split('T')[0];
        if (logDate < startDate || logDate > endDate) return false;
      }
      // Log belongs to accessible users pool matching by ID first, then fallback to Name if no ID
      if (log.user_id) {
        if (!accessibleUserIds.has(log.user_id)) return false;
      } else if (log.user_name) {
        if (!accessibleNames.has(log.user_name)) return false;
      } else {
        return false;
      }
      return true;
    });
  }, [auditLogs, startDate, endDate, accessibleUserIds, accessibleNames]);

  // Aggregate user assessments/KPI scores
  const userKpiList = useMemo(() => {
    // 1. Create mapping of all registered users to establish baseline 0 score
    const userMap: {
      [id: number]: {
        user: User;
        logs: AuditLog[];
        score: number;
        transactionCount: number;
        actionBreakdown: { [action: string]: number };
        lastActive: string | null;
      };
    } = {};

    accessibleUsers.forEach((u) => {
      // optional filter by company/site ID if app context limits it
      const matchesSite = !currentSiteId || u.company_id === Number(currentSiteId);
      if (matchesSite) {
        userMap[u.id] = {
          user: u,
          logs: [],
          score: 0,
          transactionCount: 0,
          actionBreakdown: {},
          lastActive: null
        };
      }
    });

    // 2. Map actions & calculate scoring from log records
    filteredLogs.forEach((log) => {
      let actorId = log.user_id;
      
      // Fallback matching by name if user_id is null / missing
      if (!actorId && log.user_name) {
        const found = accessibleUsers.find(u => u.name === log.user_name);
        if (found) {
          actorId = found.id;
        }
      }

      if (actorId) {
        if (!userMap[actorId]) {
          // Find matching actual user database object, or stub a generic user
          const matchedUserObj = users.find(u => u.id === actorId);
          if (matchedUserObj) {
            userMap[actorId] = {
              user: matchedUserObj,
              logs: [],
              score: 0,
              transactionCount: 0,
              actionBreakdown: {},
              lastActive: null
            };
          } else {
            // Stub user data
            userMap[actorId] = {
              user: {
                id: actorId,
                name: log.user_name || `User #${actorId}`,
                email: log.user_name ? `${log.user_name.toLowerCase().replace(/\s+/g, '')}@vbsystem.net` : `user${actorId}@vbsystem.net`,
                role: 'site_user' as const,
                company_id: log.company_id || Number(currentSiteId) || 0,
                is_active: true,
                created_at: log.created_at || new Date().toISOString()
              },
              logs: [],
              score: 0,
              transactionCount: 0,
              actionBreakdown: {},
              lastActive: null
            };
          }
        }

        const data = userMap[actorId];
        data.logs.push(log);

        // Score weight
        const actionRating = ACTION_WEIGHTS[log.action];
        const points = actionRating ? actionRating.points : 2; // default 2 pts for unmapped generic log
        
        data.score += points;

        // Count as structural business transaction if weight category is "transaksi" or "pencatatan"
        const isTx = actionRating && (actionRating.category === 'transaksi' || actionRating.category === 'pencatatan');
        if (isTx || log.action !== 'USER_LOGIN_SUCCESS') {
          data.transactionCount++;
        }

        // Action Breakdown counting
        data.actionBreakdown[log.action] = (data.actionBreakdown[log.action] || 0) + 1;

        // Recalculate last logged-in timestamp
        if (!data.lastActive || log.created_at > data.lastActive) {
          data.lastActive = log.created_at;
        }
      }
    });

    // 3. Convert map to array and assign ratings
    return Object.values(userMap)
      .map((entry) => {
        let band = '❄️ TIDAK AKTIF';
        let levelColor = 'text-slate-500 bg-slate-100 border-slate-300';
        let starRating = 0;

        if (entry.score >= 150) {
          band = '⭐️ SANGAT AKTIF (EXCELLENT)';
          levelColor = 'text-emerald-600 bg-emerald-50 border border-emerald-200 font-bold';
          starRating = 5;
        } else if (entry.score >= 80) {
          band = '✨ AKTIF (HIGH PERFORMANCE)';
          levelColor = 'text-amber-600 bg-amber-50 border border-amber-200 font-semibold';
          starRating = 4;
        } else if (entry.score >= 30) {
          band = '📈 CUKUP (ACTIVE)';
          levelColor = 'text-blue-600 bg-blue-50 border border-blue-200';
          starRating = 3;
        } else if (entry.score > 0) {
          band = '📈 JARANG (UNDERACTIVE)';
          levelColor = 'text-slate-500 bg-slate-400/10 border border-slate-300';
          starRating = 2;
        }

        return {
          ...entry,
          band,
          levelColor,
          starRating
        };
      })
      .filter((entry) => {
        // Search Filter
        if (searchQuery.trim() !== '') {
          const query = searchQuery.toLowerCase();
          const nameMatches = entry.user.name.toLowerCase().includes(query);
          const emailMatches = entry.user.email.toLowerCase().includes(query);
          const roleMatches = entry.user.role.toLowerCase().includes(query);
          return nameMatches || emailMatches || roleMatches;
        }
        return true;
      })
      .sort((a, b) => b.score - a.score); // Default ranking by KPI Score descending
  }, [accessibleUsers, filteredLogs, users, currentSiteId, searchQuery]);

  // Aggregate daily log counts for Recharts Timeline chart
  const timelineData = useMemo(() => {
    const dailyMap: { [date: string]: { date: string; registrasi: number; transaksi: number; total: number } } = {};
    
    // Seed dates range to ensure continuous timeline display
    const start = new Date(startDate);
    const end = new Date(endDate);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      dailyMap[dateStr] = { date: dateStr, registrasi: 0, transaksi: 0, total: 0 };
    }

    // Populate actual counts from log history
    filteredLogs.forEach((log) => {
      const dateStr = log.created_at ? log.created_at.split('T')[0] : '';
      if (dateStr && dailyMap[dateStr]) {
        const config = ACTION_WEIGHTS[log.action];
        const isReg = config && config.category === 'pencatatan';
        if (isReg) {
          dailyMap[dateStr].registrasi++;
        } else {
          dailyMap[dateStr].transaksi++;
        }
        dailyMap[dateStr].total++;
      }
    });

    return Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredLogs, startDate, endDate]);

  // Top Action Types breakdown for helper charts/guides
  const actionBreakdownData = useMemo(() => {
    const activityMap: { [action: string]: { name: string; count: number; points: number } } = {};
    
    filteredLogs.forEach((log) => {
      const config = ACTION_WEIGHTS[log.action];
      const nameLabel = config ? config.label : log.action;
      const pts = config ? config.points : 2;

      if (!activityMap[log.action]) {
        activityMap[log.action] = { name: nameLabel, count: 0, points: pts };
      }
      activityMap[log.action].count++;
    });

    return Object.values(activityMap).sort((a, b) => b.count - a.count);
  }, [filteredLogs]);

  // Summary Outstanding Counters
  const summaryKPI = useMemo(() => {
    const totalTransactions = filteredLogs.filter(l => l.action !== 'USER_LOGIN_SUCCESS').length;
    const totalLogins = filteredLogs.filter(l => l.action === 'USER_LOGIN_SUCCESS').length;
    const activeMembersCount = userKpiList.filter((u) => u.score > 0).length;
    const totalRegisteredCount = userKpiList.length;

    // Highest scorer user
    const topScorer = userKpiList.length > 0 && userKpiList[0].score > 0 ? userKpiList[0] : null;

    // Average rating score
    const avgScoreObj = userKpiList.reduce((acc, u) => acc + u.score, 0);
    const averageScore = totalRegisteredCount > 0 ? Math.round(avgScoreObj / totalRegisteredCount) : 0;

    return {
      totalTransactions,
      totalLogins,
      activeMembersCount,
      totalRegisteredCount,
      topScorer,
      averageScore
    };
  }, [userKpiList, filteredLogs]);

  // Individual Selected user drills
  const selectedUserDrilldownData = useMemo(() => {
    if (!selectedUserId) return null;
    const userAssessment = userKpiList.find(u => u.user.id === selectedUserId);
    if (!userAssessment) return null;

    // Filter its logs matching the category selected dropdown
    const logs = userAssessment.logs.filter((log) => {
      if (selectedActionFilter === 'all') return true;
      if (selectedActionFilter === 'transactional') {
        const conf = ACTION_WEIGHTS[log.action];
        return conf && (conf.category === 'transaksi' || conf.category === 'pencatatan');
      }
      return log.action === selectedActionFilter;
    });

    return {
      assessment: userAssessment,
      filteredLogs: logs
    };
  }, [selectedUserId, userKpiList, selectedActionFilter]);

  // Handle Export CSV functions beautifully
  const handleExportCSV = () => {
    try {
      let csvContent = 'data:text/csv;charset=utf-8,';
      csvContent += 'Rank,Username/Email,Nama Lengkap,Otoritas Peran,Total Aktivitas,Skor KPI Terkumpul,Predikat Anggota,Aktivitas Terakhir\n';
      
      userKpiList.forEach((item, index) => {
        const row = [
          index + 1,
          item.user.email,
          item.user.name,
          item.user.role,
          item.transactionCount,
          item.score,
          item.band.replace(/,/g, ''),
          item.lastActive ? item.lastActive.replace('T', ' ').substring(0, 19) : '-'
        ].join(',');
        csvContent += row + '\n';
      });

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `TMS_User_KPI_Report_${startDate}_to_${endDate}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error(e);
    }
  };

  // Immediate Window Print
  const handlePrint = () => {
    window.print();
  };

  return (
    <div id="user-kpi-root" className="space-y-6 max-w-full text-slate-900 print:bg-white print:text-black">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5 print:border-b-2 print:border-slate-300">
        <div>
          <div className="flex items-center gap-2.5 mb-2">
            <div className="p-2 bg-amber-50 rounded-lg text-amber-500 print:text-amber-600">
              <Award className="h-6 w-6" />
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
              User Activity KPI Assessment
            </h1>
          </div>
          <p className="text-xs text-slate-500 font-sans print:text-slate-600">
            Analisis kinerja digital operator, site manager dan penginput data berdasarkan rekam histori log audit keselamatan kerja.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-white hover:bg-slate-100 text-slate-800 hover:text-slate-900 rounded-lg border border-slate-300 font-semibold cursor-pointer transition-all"
            title="Download CSV Assessment Report"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-white hover:bg-slate-100 text-slate-800 hover:text-slate-900 rounded-lg border border-slate-300 font-semibold cursor-pointer transition-all"
            title="Cetak/Print Laporan KPI"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Cetak PDF</span>
          </button>
        </div>
      </div>

      {/* FILTER PANEL */}
      <div className="bg-transparent border border-slate-200 rounded-xl p-4 space-y-4 print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Main date selectors */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-500">
              <Calendar className="h-4 w-4 text-slate-500" />
              <span>PERIODE ANALISIS:</span>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-lg border border-slate-200">
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setSelectedUserId(null);
                }}
                className="bg-transparent text-xs text-slate-900 font-mono outline-hidden border-0 cursor-pointer text-center [color-scheme:light]"
              />
              <span className="text-slate-600 px-0.5 text-xs">s/d</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setSelectedUserId(null);
                }}
                className="bg-transparent text-xs text-slate-900 font-mono outline-hidden border-0 cursor-pointer text-center [color-scheme:light]"
              />
            </div>
          </div>

          {/* Quick ranges */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-50 p-1 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => handleQuickRange(0)}
              className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md text-slate-500 hover:text-slate-900 hover:bg-white/50 transition-all cursor-pointer"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => handleQuickRange(7)}
              className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md text-slate-500 hover:text-slate-900 hover:bg-white/50 transition-all cursor-pointer"
            >
              7 Hari
            </button>
            <button
              type="button"
              onClick={() => handleQuickRange(30)}
              className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md text-slate-500 hover:text-slate-900 hover:bg-white/50 transition-all cursor-pointer"
            >
              Bulan Ini
            </button>
            <button
              type="button"
              onClick={() => handleQuickRange(365)}
              className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md text-slate-500 hover:text-slate-900 hover:bg-white/50 transition-all cursor-pointer"
            >
              Tahun Ini
            </button>
          </div>
        </div>

        {/* Input filters search */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-200/50">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Cari Username / Nama / Otoritas..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSelectedUserId(null);
              }}
              className="w-full bg-slate-50 hover:bg-slate-50/80 border border-slate-200 text-xs pl-9 pr-3 py-2 rounded-lg text-slate-800 placeholder-slate-500 focus:outline-hidden focus:border-amber-500/50"
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="text-[11px] text-slate-500 font-mono">Filter Admin Site:</div>
            <div className="px-3 py-1.5 bg-slate-50 text-xs font-mono font-bold text-amber-500 rounded-lg border border-slate-200 uppercase">
              {currentSiteId ? `📍 Site ID: ${currentSiteId}` : '🌍 SEMUA SITE'}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleResetFilters}
              className="flex items-center gap-1 px-3 py-2 text-xs text-slate-500 hover:text-amber-600 bg-slate-50/80 hover:bg-slate-50 border border-slate-200/85 rounded-lg font-mono transition-all cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Bersihkan Filter</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI BOX OVERVIEWS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Users Active */}
        <div className="bg-transparent border border-slate-200 rounded-xl p-4 flex items-center justify-between hover:border-slate-300/60 transition-all">
          <div className="space-y-1">
            <p className="text-[10px] font-bold font-mono tracking-wider text-slate-500 uppercase">
              Pengguna Aktif
            </p>
            <p className="text-2xl font-black text-slate-900">
              {summaryKPI.activeMembersCount}{' '}
              <span className="text-xs font-medium text-slate-500">
                / {summaryKPI.totalRegisteredCount}
              </span>
            </p>
            <p className="text-[10px] text-emerald-600 font-mono flex items-center gap-1 pt-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Memiliki Aktivitas</span>
            </p>
          </div>
          <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600">
            <UserIcon className="h-5 w-5" />
          </div>
        </div>

        {/* Card 2: Total Transactions Inputs */}
        <div className="bg-transparent border border-slate-200 rounded-xl p-4 flex items-center justify-between hover:border-slate-300/60 transition-all">
          <div className="space-y-1">
            <p className="text-[10px] font-bold font-mono tracking-wider text-slate-500 uppercase">
              Input Transaksi Ban
            </p>
            <p className="text-2xl font-black text-slate-900">
              {summaryKPI.totalTransactions.toLocaleString()}
            </p>
            <p className="text-[10px] text-slate-500 font-mono pt-1">
              Keluaran pencatatan rilis
            </p>
          </div>
          <div className="p-3 bg-amber-50 rounded-lg text-amber-500">
            <Activity className="h-5 w-5" />
          </div>
        </div>

        {/* Card 3: Average KPI Score */}
        <div className="bg-transparent border border-slate-200 rounded-xl p-4 flex items-center justify-between hover:border-slate-300/60 transition-all">
          <div className="space-y-1">
            <p className="text-[10px] font-bold font-mono tracking-wider text-slate-500 uppercase">
              Rata-Rata Nilai KPI
            </p>
            <div className="flex items-baseline gap-1.5">
              <p className="text-2xl font-black text-slate-900">{summaryKPI.averageScore}</p>
              <span className="text-[10px] font-bold text-slate-500">Poin</span>
            </div>
            <p className="text-[10px] text-slate-500 font-mono pt-1">
              Predikat:{' '}
              <span className="text-blue-600">
                {summaryKPI.averageScore >= 80 ? 'Aktif' : summaryKPI.averageScore >= 30 ? 'Cukup' : 'Rendah'}
              </span>
            </p>
          </div>
          <div className="p-3 bg-blue-50 rounded-lg text-blue-600">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>

        {/* Card 4: Top Active Performers */}
        <div className="bg-transparent border border-slate-200 rounded-xl p-4 flex items-center justify-between hover:border-slate-300/60 transition-all">
          <div className="space-y-1 min-w-0">
            <p className="text-[10px] font-bold font-mono tracking-wider text-slate-500 uppercase">
              Top Performance User
            </p>
            <p className="text-sm font-black text-amber-600 truncate uppercase" title={summaryKPI.topScorer?.user.name || 'Tidak ada'}>
              {summaryKPI.topScorer ? summaryKPI.topScorer.user.name : 'Belum Ada'}
            </p>
            <p className="text-[10px] text-slate-500 font-mono tracking-tight flex items-center gap-1 pt-1">
              <Star className="h-3 w-3 fill-amber-400 text-amber-600 shrink-0" />
              <span>Skor: {summaryKPI.topScorer ? summaryKPI.topScorer.score : 0} Poin</span>
            </p>
          </div>
          <div className="p-3 bg-white rounded-lg text-amber-600">
            <Award className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* KPI GUIDES AND SCORING RULES */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 print:hidden">
        <div className="md:col-span-5 bg-transparent border border-slate-200/80 rounded-xl p-4 space-y-3.5">
          <div className="flex items-center gap-2 text-slate-800">
            <Info className="h-4.5 w-4.5 text-amber-500" />
            <span className="text-xs font-bold uppercase tracking-wider font-mono">Bobot Penilaian Pelaporan</span>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            Sistem KPI otomatis menghitung kontribusi pengguna berdasarkan bobot aktivitas pencatatan transaksi rill pada modul operasional:
          </p>

          <div className="space-y-2">
            <div className="grid grid-cols-12 gap-1 items-center bg-slate-50/40 p-1.5 rounded-lg">
              <div className="col-span-8 text-[11px] font-medium text-slate-700">Registrasi Ban Baru</div>
              <div className="col-span-4 text-right text-[11px] font-black font-mono text-emerald-600">+5 Poin</div>
            </div>
            <div className="grid grid-cols-12 gap-1 items-center bg-slate-50/40 p-1.5 rounded-lg">
              <div className="col-span-8 text-[11px] font-medium text-slate-700">Inspeksi & Unmount (Pelepasan)</div>
              <div className="col-span-4 text-right text-[11px] font-black font-mono text-blue-600">+10 Poin</div>
            </div>
            <div className="grid grid-cols-12 gap-1 items-center bg-slate-50/40 p-1.5 rounded-lg">
              <div className="col-span-8 text-[11px] font-medium text-slate-700">Pasang & Afkir/Scrap Ban</div>
              <div className="col-span-4 text-right text-[11px] font-black font-mono text-amber-500">+8 Poin</div>
            </div>
            <div className="grid grid-cols-12 gap-1 items-center bg-slate-50/40 p-1.5 rounded-lg">
              <div className="col-span-8 text-[11px] font-medium text-slate-700">Pembuatan Work Order / Job</div>
              <div className="col-span-4 text-right text-[11px] font-black font-mono text-amber-500">+7 Poin</div>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/60 space-y-1">
            <span className="text-[9px] font-mono tracking-widest text-slate-500 block uppercase">Level Penilaian KPI</span>
            <div className="flex flex-wrap gap-1 text-[9px] font-semibold text-slate-800 uppercase pt-1">
              <span className="bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded-md border border-emerald-200">⭐️ 150+ Sangat Aktif</span>
              <span className="bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded-md border border-amber-200">✨ 80+ Aktif</span>
              <span className="bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded-md border border-blue-200">📈 30+ Cukup</span>
            </div>
          </div>
        </div>

        {/* TIMELINE HISTOGRAM CHART */}
        <div className="md:col-span-7 bg-transparent border border-slate-200/80 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider font-mono text-slate-500">Tren Input Transaksi dan Data Baru</span>
            <p className="text-[11px] text-slate-500">Histrogram volume log masukan harian dalam parameter periode terpilih</p>
          </div>

          <div className="h-56 mt-4 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timelineData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="date" stroke="#64748b" fontSize={9} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={9} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', color: '#0f172a', borderRadius: '8px' }}
                  labelClassName="text-slate-500 text-[10px] font-mono"
                />
                <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: 10 }} />
                <Bar name="Registrasi Unit Baru (+5 Poin)" dataKey="registrasi" fill="#10b981" radius={[3, 3, 0, 0]} />
                <Bar name="Aktivitas Transaksi Lapangan (+6 s/d +10 Poin)" dataKey="transaksi" fill="#f59e0b" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* CORE WORKER LEADERBOARD AND DRILLDOWN */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: MAIN USER LISTINGS AND RANKS */}
        <div className="xl:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wide font-mono text-slate-700">
                Peringkat & Skor Penilaian Pengguna
              </h2>
              <span className="bg-amber-50 text-amber-600 text-[10px] px-2 py-0.5 rounded-full font-mono font-bold">
                {userKpiList.length} User
              </span>
            </div>
            <span className="text-[10px] text-slate-500 font-mono italic print:hidden">Klik user untuk melihat rincian</span>
          </div>

          <div className="bg-transparent border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-800/60 max-h-[560px] overflow-y-auto custom-scrollbar">
            {userKpiList.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <AlertCircle className="h-10 w-10 text-slate-600 mx-auto" />
                <p className="text-xs text-slate-500">Tidak ada pengguna yang cocok dengan parameter filter.</p>
              </div>
            ) : (
              userKpiList.map((item, index) => {
                const isSelected = selectedUserId === item.user.id;
                const companyName = companies.find(c => c.id === item.user.company_id)?.name || `Perusahaan (ID:${item.user.company_id})`;
                
                return (
                  <div
                    key={item.user.id}
                    onClick={() => setSelectedUserId(item.user.id)}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left transition-all cursor-pointer select-none ${
                      isSelected
                        ? 'bg-amber-50 border-l-4 border-amber-500'
                        : 'hover:bg-white/45 border-l-4 border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {/* Rank Index */}
                      <span className={`text-sm font-black font-mono w-5 shrink-0 ${
                        index === 0 ? 'text-amber-600' : index === 1 ? 'text-slate-700' : index === 2 ? 'text-amber-600' : 'text-slate-600'
                      }`}>
                        #{index + 1}
                      </span>

                      {/* User Bio Details */}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-slate-900 truncate uppercase">
                            {item.user.name}
                          </p>
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-md bg-white text-slate-500 font-bold uppercase shrink-0">
                            {item.user.role === 'super_admin' ? 'S-Admin' : item.user.role === 'company_admin' ? 'C-Admin' : item.user.role === 'site_admin' ? 'S-Mgr' : 'Inspector'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 truncate font-mono mt-0.5">{item.user.email}</p>
                        <p className="text-[10px] text-slate-500 truncate mt-1 flex items-center gap-1">
                          <span className="text-slate-600">Site:</span> {companyName}
                        </p>
                      </div>
                    </div>

                    {/* Score KPI Badges right */}
                    <div className="flex sm:flex-col items-end justify-between sm:justify-center gap-1 shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-500 font-mono">KPI Skor:</span>
                        <span className={`text-base font-black font-mono tracking-tight ${item.score > 0 ? 'text-amber-600' : 'text-slate-500'}`}>
                          {item.score}
                        </span>
                      </div>
                      
                      {/* Rating Predicate Badge */}
                      <div className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${item.levelColor}`}>
                        {item.score === 0 ? '❄️ INACTIVE' : item.band.split(' ')[1]}
                      </div>

                      {/* Last Activity stamp */}
                      {item.lastActive ? (
                        <p className="text-[9px] text-slate-500 font-mono mt-1 flex items-center gap-1 justify-end">
                          <Clock className="h-3 w-3" />
                          <span>Active {item.lastActive.split('T')[0]}</span>
                        </p>
                      ) : (
                        <p className="text-[9px] text-slate-600 font-mono mt-1">Belum Ada Transaksi</p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: DRILLDOWN OR SELECTED ACTIVE DETAILS */}
        <div className="xl:col-span-6 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wide font-mono text-slate-700">
            Detail Kontribusidan Log Aktifitas User (Drill-Down)
          </h2>

          {!selectedUserDrilldownData ? (
            <div className="bg-transparent border border-slate-200 border-dashed rounded-xl p-12 text-center h-[560px] flex flex-col items-center justify-center space-y-3">
              <UserIcon className="h-12 w-12 text-slate-700 animate-pulse" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-500">Pilih User Dari Daftar Peringkat</p>
                <p className="text-xs text-slate-600 max-w-sm">
                  Klik baris salah satu pengguna di sebelah kiri untuk menganalisis spesifikasi masukan rincian transaksi serta log audit detail.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-transparent border border-slate-200 hover:border-amber-200 rounded-xl p-5 space-y-6 min-h-[560px] flex flex-col justify-between transition-all">
              
              {/* User Profiling drill */}
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                  <div>
                    <span className="text-[9px] font-mono tracking-widest text-slate-500 uppercase block">TERPILIH UNTUK KPI:</span>
                    <h3 className="text-lg font-black text-amber-600 tracking-tight uppercase mt-0.5">
                      {selectedUserDrilldownData.assessment.user.name}
                    </h3>
                    <p className="text-xs text-slate-500 font-mono">{selectedUserDrilldownData.assessment.user.email}</p>
                  </div>

                  <div className="text-right">
                    <span className={`text-base font-black font-mono p-2 bg-slate-50 rounded-lg border border-slate-200 ${selectedUserDrilldownData.assessment.score > 0 ? 'text-amber-600' : 'text-slate-600'}`}>
                      {selectedUserDrilldownData.assessment.score} <span className="text-[10px] font-bold text-slate-500 uppercase">Pts</span>
                    </span>
                    <p className={`text-[9px] uppercase font-mono mt-2 ${selectedUserDrilldownData.assessment.levelColor} px-2 py-0.5 rounded-md inline-block`}>
                      {selectedUserDrilldownData.assessment.score === 0 ? '❄️ TIDAK AKTIF' : selectedUserDrilldownData.assessment.band}
                    </p>
                  </div>
                </div>

                {/* KPI Breakdown Cards */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80 text-center space-y-0.5">
                    <span className="text-[9px] text-slate-500 font-mono uppercase block">Total Entry</span>
                    <p className="text-base font-black text-slate-900">{selectedUserDrilldownData.assessment.transactionCount}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80 text-center space-y-0.5">
                    <span className="text-[9px] text-slate-500 font-mono uppercase block">Log Sesi</span>
                    <p className="text-base font-black text-slate-900">
                      {selectedUserDrilldownData.assessment.actionBreakdown['USER_LOGIN_SUCCESS'] || 0}
                    </p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80 text-center space-y-0.5">
                    <span className="text-[9px] text-slate-500 font-mono uppercase block">Rating Rank</span>
                    <p className="text-xs font-black text-amber-600 pt-0.5 uppercase">
                      {selectedUserDrilldownData.assessment.score >= 150 ? '⭐️ EXCELLENT' : selectedUserDrilldownData.assessment.score >= 80 ? '✨ HIGH' : selectedUserDrilldownData.assessment.score >= 30 ? '📈 ACTIVE' : '⚠️ UNDER'}
                    </p>
                  </div>
                </div>

                {/* List Action Specific Chart or breakdown */}
                <div>
                  <h4 className="text-[11px] font-bold tracking-wider font-mono text-slate-500 uppercase mb-2">
                    Analisis Komparasi Kategori Masukan Input
                  </h4>

                  <div className="space-y-1.5 max-h-[140px] overflow-y-auto custom-scrollbar">
                    {Object.entries(selectedUserDrilldownData.assessment.actionBreakdown).map(([action, count]) => {
                      const detail = ACTION_WEIGHTS[action] || { label: action, points: 2, category: 'pencatatan' };
                      return (
                        <div key={action} className="flex items-center justify-between text-xs bg-slate-50/50 hover:bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200/50">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`h-2 w-2 rounded-full ${
                              detail.category === 'pencatatan' ? 'bg-emerald-500' : detail.category === 'transaksi' ? 'bg-amber-500' : 'bg-blue-400'
                            }`} />
                            <span className="text-slate-350 truncate">{detail.label}</span>
                          </div>
                          <div className="flex items-center gap-2 font-mono ml-4 text-[11px] shrink-0">
                            <span className="text-slate-500">({count}x)</span>
                            <span className="text-amber-500 font-bold">+{Number(count) * Number(detail.points)} pts</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Exact Audit log lists for targeted user */}
              <div className="space-y-3 pt-4 border-t border-slate-200/80 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-[11px] font-bold tracking-wider font-mono text-slate-500 uppercase">
                      Audit Trail Masukan Rekaman Digital ({selectedUserDrilldownData.filteredLogs.length} Entri)
                    </h4>

                    {/* Filters dropdown internally */}
                    <select
                      value={selectedActionFilter}
                      onChange={(e) => setSelectedActionFilter(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-lg text-[10px] font-mono p-1 text-slate-700 focus:outline-hidden"
                    >
                      <option value="all">Tampilkan Semua Aktivitas</option>
                      <option value="transactional">Hanya Input Transaksi</option>
                      {Object.keys(selectedUserDrilldownData.assessment.actionBreakdown).map(actionKey => (
                        <option key={actionKey} value={actionKey}>
                          {ACTION_WEIGHTS[actionKey]?.label || actionKey}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2 max-h-[190px] overflow-y-auto custom-scrollbar">
                    {selectedUserDrilldownData.filteredLogs.length === 0 ? (
                      <p className="text-[11px] text-slate-600 text-center py-4">Tidak ada log aktivitas sesuai kriteria filter.</p>
                    ) : (
                      selectedUserDrilldownData.filteredLogs.map((log) => {
                        return (
                          <div key={log.id} className="p-2.5 bg-slate-50/70 border border-slate-200/60 rounded-lg flex items-start justify-between gap-3 hover:border-slate-200 font-sans">
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`text-[9px] px-2 py-0.5 font-bold rounded-sm uppercase ${getActionCategoryBadge(log.action)}`}>
                                  {ACTION_WEIGHTS[log.action]?.label || log.action}
                                </span>
                                <span className="text-[9px] font-mono text-slate-500">
                                  ID: {log.target_id || '-'} ({log.target_type || 'system'})
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-700 font-sans leading-tight">
                                {log.new_value ? `Mengatur: ${log.new_value.substring(0, 70)}` : log.old_value ? `Mengubah: ${log.old_value.substring(0, 70)}` : `Melakukan aksi ${log.action}`}
                              </p>
                              <div className="flex items-center gap-2 text-[9px] text-slate-500 font-mono">
                                <span>Waktu: {log.created_at ? log.created_at.substring(0, 19).replace('T', ' ') : '-'}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="pt-2 text-[10px] font-mono text-slate-500 flex items-center justify-between bg-slate-50/15 p-2 rounded-lg border border-slate-200/40">
                  <span>Asal Site ID: {selectedUserDrilldownData.assessment.user.company_id || 'Holding'}</span>
                  <span>Wajib mematuhi SOP validasi input</span>
                </div>
              </div>

            </div>
          )}
        </div>

      </div>

    </div>
  );
}
