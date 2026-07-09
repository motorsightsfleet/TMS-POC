/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { ShieldCheck, Calendar, Search, Download, AlertTriangle, CheckCircle, Clock, Activity, Crosshair, ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend
} from 'recharts';
import { Equipment, Tyre, Mounting, Inspection } from '../types';

interface InspectionMonitoringProps {
  currentSiteId: number | 'all';
  equipment: Equipment[];
  tyres: Tyre[];
  mountings: Mounting[];
  inspections: Inspection[];
}

export default function InspectionMonitoring({
  currentSiteId,
  equipment,
  tyres,
  mountings,
  inspections
}: InspectionMonitoringProps) {
  const [searchQuery, setSearchQuery] = useState('');
  
  // Date range filter state (default 30 days)
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SAFE' | 'OVERDUE'>('ALL');
  const [overdueThreshold, setOverdueThreshold] = useState<number>(30);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  // Reset pagination when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, overdueThreshold, itemsPerPage]);

  const siteEquipment = useMemo(() => {
    return currentSiteId === 'all' 
      ? equipment 
      : equipment.filter(u => u.site_id === currentSiteId);
  }, [equipment, currentSiteId]);

  // Comprehensive analysis per equipment based on latest inspections
  const unitAnalysis = useMemo(() => {
    return siteEquipment.map(eq => {
      // Find current active mountings for this equipment
      const activeTyreIds = tyres.filter(t => t.status === 'MOUNTED').map(t => t.serial_number);
      const eqMountings = mountings.filter(m => m.equipment_id === eq.id && activeTyreIds.includes(m.tyre_id));
      const mountedTyres = eqMountings.map(m => m.tyre_id);

      // Find all inspections for these tyres
      const eqInspections = inspections
        .filter(i => mountedTyres.includes(i.tyre_id))
        .sort((a,b) => b.inspection_date.localeCompare(a.inspection_date));
      
      const lastInspection = eqInspections.length > 0 ? eqInspections[0] : null;
      const daysSince = lastInspection 
        ? Math.floor((new Date().getTime() - new Date(lastInspection.inspection_date).getTime()) / (1000 * 3600 * 24)) 
        : Infinity;

      let minRtd = Infinity;
      let worstCondition = 'GOOD';
      const conditionRank = { 'GOOD': 1, 'MINOR DAMAGE': 2, 'MAJOR DAMAGE': 3, 'CRITICAL': 4 };

      // Consider latest inspection for each tyre
      mountedTyres.forEach(tid => {
         const latestTyreInsp = inspections.filter(i => i.tyre_id === tid).sort((a,b) => b.inspection_date.localeCompare(a.inspection_date))[0];
         if (latestTyreInsp) {
            if (latestTyreInsp.rtd_1 < minRtd) minRtd = latestTyreInsp.rtd_1;
            if (conditionRank[latestTyreInsp.visual_condition as keyof typeof conditionRank] > conditionRank[worstCondition as keyof typeof conditionRank]) {
                worstCondition = latestTyreInsp.visual_condition;
            }
         }
      });

      return {
        ...eq,
        isMonitored: daysSince <= overdueThreshold, // configurable typical cycle
        lastInspectionDate: lastInspection ? lastInspection.inspection_date : null,
        daysSince,
        minRtd: minRtd !== Infinity ? minRtd : null,
        worstCondition: minRtd !== Infinity ? worstCondition : 'UNKNOWN'
      };
    });
  }, [siteEquipment, mountings, inspections, tyres, overdueThreshold]);

  const kpiData = useMemo(() => {
    const total = unitAnalysis.length;
    const safe = unitAnalysis.filter(u => u.isMonitored && u.worstCondition !== 'CRITICAL' && u.worstCondition !== 'MAJOR DAMAGE').length;
    const overdue = unitAnalysis.filter(u => !u.isMonitored).length;
    const critical = unitAnalysis.filter(u => u.worstCondition === 'CRITICAL' || u.worstCondition === 'MAJOR DAMAGE').length;
    return { total, safe, overdue, critical };
  }, [unitAnalysis]);

  const conditionPieData = useMemo(() => {
    const counts = { 'GOOD': 0, 'MINOR DAMAGE': 0, 'MAJOR DAMAGE': 0, 'CRITICAL': 0, 'UNKNOWN': 0 };
    unitAnalysis.forEach(u => {
      counts[u.worstCondition as keyof typeof counts]++;
    });
    return [
      { name: 'Good', value: counts['GOOD'], color: '#10B981' },
      { name: 'Minor Damage', value: counts['MINOR DAMAGE'], color: '#F59E0B' },
      { name: 'Major Damage', value: counts['MAJOR DAMAGE'], color: '#F97316' },
      { name: 'Critical', value: counts['CRITICAL'], color: '#EF4444' },
      { name: 'Unknown / No Data', value: counts['UNKNOWN'], color: '#94A3B8' }
    ].filter(d => d.value > 0);
  }, [unitAnalysis]);

  const filteredUnits = unitAnalysis.filter(u => {
    const matchSearch = u.unit_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        u.model.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === 'ALL' ||
                        (statusFilter === 'SAFE' && u.isMonitored) ||
                        (statusFilter === 'OVERDUE' && !u.isMonitored);
    return matchSearch && matchStatus;
  }).sort((a,b) => {
    // Sort critical and overdue first
    const aRisk = a.worstCondition === 'CRITICAL' || a.worstCondition === 'MAJOR DAMAGE' ? 3 : (!a.isMonitored ? 2 : 1);
    const bRisk = b.worstCondition === 'CRITICAL' || b.worstCondition === 'MAJOR DAMAGE' ? 3 : (!b.isMonitored ? 2 : 1);
    if (bRisk !== aRisk) return bRisk - aRisk;
    return a.daysSince - b.daysSince;
  });

  const exportToCSV = () => {
    const headers = ["Unit Number", "Unit Type", "Brand", "Model", "Last Inspection", "Lowest RTD", "Worst Condition", "Status"];
    const rows = filteredUnits.map(u => [
      u.unit_number, 
      u.unit_type, 
      u.brand, 
      u.model, 
      u.lastInspectionDate || 'Never', 
      u.minRtd ? `${u.minRtd} mm` : 'N/A',
      u.worstCondition,
      u.isMonitored ? 'Monitored' : 'Overdue'
    ]);
    const csvContent = [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "inspection_report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getConditionBadge = (condition: string, daysSince: number) => {
    if (daysSince > overdueThreshold) return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200"><Clock className="h-3 w-3" /> Overdue</span>;
    switch (condition) {
      case 'GOOD': return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"><CheckCircle className="h-3 w-3" /> Safe</span>;
      case 'MINOR DAMAGE': return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">Attention Needed</span>;
      case 'MAJOR DAMAGE': 
      case 'CRITICAL': 
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200"><AlertTriangle className="h-3 w-3" /> Critical</span>;
      default: return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500 border border-slate-200">Unknown</span>;
    }
  };

  const totalPages = itemsPerPage === -1 ? 1 : Math.ceil(filteredUnits.length / itemsPerPage);
  const paginatedUnits = itemsPerPage === -1 ? filteredUnits : filteredUnits.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div id="tms-inspection-monitoring" className="space-y-6">
      {/* Header Area */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <ShieldCheck className="h-7 w-7 text-blue-600" />
            Inspeksi & Monitoring RTD
          </h1>
          <p className="text-slate-500 text-sm mt-1">Status inspeksi armada dan kondisi ban aktual (RTD). Filtered for {overdueThreshold}-day compliance.</p>
        </div>
        <div className="flex bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm items-center p-1">
           <Calendar className="h-4 w-4 text-slate-400 ml-2" />
           <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="text-sm outline-none bg-transparent py-1.5 px-3 border-r border-slate-200 font-medium text-slate-700 focus:ring-0" />
           <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="text-sm outline-none bg-transparent py-1.5 px-3 font-medium text-slate-700 focus:ring-0" />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <p className="text-sm font-medium text-slate-500">Total Units</p>
            <div className="p-2 bg-slate-50 text-slate-600 rounded-lg">
              <Crosshair className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-900">{kpiData.total}</h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <p className="text-sm font-medium text-emerald-600">Safe & Monitored</p>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <CheckCircle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-emerald-700">{kpiData.safe}</h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-orange-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <p className="text-sm font-medium text-orange-600">Overdue (&gt;{overdueThreshold} Days)</p>
            <div className="p-2 bg-orange-50 text-orange-600 rounded-lg">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-orange-700">{kpiData.overdue}</h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-red-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <p className="text-sm font-medium text-red-600">Critical Condition</p>
            <div className="p-2 bg-red-50 text-red-600 rounded-lg">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-red-700">{kpiData.critical}</h3>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart Area */}
        <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-6">Unit Condition Overview</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={conditionPieData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {conditionPieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                </Pie>
                <RechartsTooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ fontWeight: 500 }}
                />
                <Legend iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Data Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col">
          <div className="p-6 border-b border-slate-100 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            <h2 className="text-base font-semibold text-slate-900">Equipment Inspection Logs</h2>
            <div className="flex flex-wrap gap-2 w-full lg:w-auto">
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-2 text-sm text-slate-600">
                <Filter className="h-4 w-4 mr-2" />
                <select 
                  className="bg-transparent border-none focus:ring-0 text-sm py-2 pl-0 pr-6 outline-none"
                  value={overdueThreshold}
                  onChange={(e) => setOverdueThreshold(Number(e.target.value))}
                >
                  <option value={7}>Weekly (7 days)</option>
                  <option value={15}>Bi-Weekly (15 days)</option>
                  <option value={30}>Monthly (30 days)</option>
                </select>
              </div>
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-2 text-sm text-slate-600">
                <select 
                  className="bg-transparent border-none focus:ring-0 text-sm py-2 pl-0 pr-6 outline-none"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                >
                  <option value="ALL">All Status</option>
                  <option value="SAFE">Safe &amp; Monitored</option>
                  <option value="OVERDUE">Overdue Only</option>
                </select>
              </div>
              <div className="relative flex-1 sm:flex-none">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search Unit..."
                  className="w-full sm:w-64 text-sm border border-slate-200 pl-9 pr-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-shadow"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <button 
                onClick={exportToCSV}
                className="flex items-center justify-center gap-2 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 px-3 py-2 rounded-lg font-medium transition-colors text-sm"
                title="Export list"
              >
                <Download className="h-4 w-4" />
              </button>
            </div>
          </div>
          
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 font-medium">
                  <th className="px-6 py-4">Unit Number</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">Last Inspection</th>
                  <th className="px-6 py-4">Lowest RTD</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {paginatedUnits.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                      No units found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  paginatedUnits.map(u => (
                    <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">{u.unit_number}</div>
                        <div className="text-xs text-slate-500">{u.brand} {u.model}</div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">{u.unit_type}</td>
                      <td className="px-6 py-4">
                        <div className="text-slate-900">{u.lastInspectionDate ? new Date(u.lastInspectionDate).toLocaleDateString() : 'Never'}</div>
                        <div className={`text-xs ${u.daysSince > overdueThreshold ? 'text-red-500 font-medium' : 'text-slate-500'}`}>
                          {u.daysSince === Infinity ? 'No data' : `${u.daysSince} days ago`}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {u.minRtd ? (
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-slate-900 font-medium">{u.minRtd} mm</span>
                            {u.minRtd < 10 && <AlertTriangle className="h-3 w-3 text-red-500" />}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">N/A</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {getConditionBadge(u.worstCondition, u.daysSince)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span>Rows per page:</span>
              <select 
                className="border border-slate-200 rounded px-2 py-1 outline-none text-slate-700 bg-white focus:ring-2 focus:ring-blue-500"
                value={itemsPerPage}
                onChange={(e) => setItemsPerPage(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={-1}>All</option>
              </select>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-slate-500">
                Showing {itemsPerPage === -1 || filteredUnits.length === 0 ? (filteredUnits.length === 0 ? 0 : 1) : (currentPage - 1) * itemsPerPage + 1} - {itemsPerPage === -1 ? filteredUnits.length : Math.min(currentPage * itemsPerPage, filteredUnits.length)} of {filteredUnits.length}
              </span>
              <div className="flex items-center gap-1">
                <button 
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button 
                  disabled={currentPage === totalPages || totalPages === 0}
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
