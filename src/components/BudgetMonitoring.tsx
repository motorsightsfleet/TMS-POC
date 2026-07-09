/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Save, AlertCircle, TrendingUp, TrendingDown, Target, Wallet } from 'lucide-react';
import { Equipment, Tyre, Mounting, Budget, BudgetLog, PriceListItem } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, Cell } from 'recharts';

interface BudgetMonitoringProps {
  currentSiteId: number | 'all';
  equipment: Equipment[];
  tyres: Tyre[];
  mountings: Mounting[];
  budgets: Budget[];
  budgetLogs: BudgetLog[];
  onUpdateBudgetsAndLogs: (buds: Budget[], logs: BudgetLog[]) => void;
  priceList: PriceListItem[];
}

export default function BudgetMonitoring({
  currentSiteId,
  equipment,
  tyres,
  mountings,
  budgets,
  budgetLogs,
  onUpdateBudgetsAndLogs,
  priceList
}: BudgetMonitoringProps) {
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [selectedMonth, setSelectedMonth] = useState<number>(6);

  // Derive local edits from current period state
  const [localBudgets, setLocalBudgets] = useState<{ unit_type: string, plan_amount: number }[]>([]);

  // Update localBudgets whenever period changes
  React.useEffect(() => {
     const map = new Map<string, number>();
     budgets.forEach(b => {
         if (b.month === selectedMonth && b.year === selectedYear) {
            map.set(b.unit_type, b.plan_amount);
         }
     });
     setLocalBudgets(Array.from(map.entries()).map(([k, v]) => ({ unit_type: k, plan_amount: v })));
  }, [budgets, selectedMonth, selectedYear]);

  const siteEquipment = useMemo(() => {
    return currentSiteId === 'all' 
      ? equipment 
      : equipment.filter(e => e.site_id === currentSiteId);
  }, [equipment, currentSiteId]);

  const unitTypes = useMemo(() => {
    return Array.from(new Set(siteEquipment.map(e => e.unit_type)));
  }, [siteEquipment]);

  const budgetData = useMemo(() => {
    return unitTypes.map(type => {
      const planItem = localBudgets.find(b => b.unit_type === type);
      const plan = planItem?.plan_amount || 0;
      
      const unitsOfType = siteEquipment.filter(e => e.unit_type === type);
      let autoReference = 0;
      unitsOfType.forEach(eq => {
        const eqMountings = mountings.filter(m => m.equipment_id === eq.id);
        eqMountings.forEach(m => {
          const tyre = tyres.find(t => t.serial_number === m.tyre_id);
          if (tyre) {
            const price = priceList.find(p => p.tyre_size === tyre.size && p.brand === tyre.manufacture);
            if (price) autoReference += price.price;
          }
        });
      });

      const actual = autoReference; // Assuming actual mapping is identical to autoRef for now
      const variance = plan - actual;
      const usagePercentage = plan > 0 ? (actual / plan) * 100 : 0;

      return {
        unit_type: type,
        plan,
        autoReference,
        actual,
        variance,
        usagePercentage
      };
    });
  }, [unitTypes, localBudgets, siteEquipment, mountings, tyres, priceList]);

  // Totals
  const totalPlan = budgetData.reduce((acc, curr) => acc + curr.plan, 0);
  const totalActual = budgetData.reduce((acc, curr) => acc + curr.actual, 0);
  const totalVariance = totalPlan - totalActual;
  const isOverBudget = totalVariance < 0;

  const handlePlanChange = (unit_type: string, value: string) => {
    const numValue = Number(value.replace(/\D/g, ''));
    setLocalBudgets(prev => {
      const existing = prev.find(p => p.unit_type === unit_type);
      if (existing) {
        return prev.map(p => p.unit_type === unit_type ? { ...p, plan_amount: numValue } : p);
      }
      return [...prev, { unit_type, plan_amount: numValue }];
    });
  };

  const handleSavePlanUpdates = () => {
    let nextBudgets = [...budgets];
    const newLogs: BudgetLog[] = [];
    const timestamp = new Date().toISOString();
    
    // Process each local budget entry
    localBudgets.forEach(lb => {
      // Find the actual existing budget entry in the master array
      const existingIdx = nextBudgets.findIndex(b => b.unit_type === lb.unit_type && b.month === selectedMonth && b.year === selectedYear);
      
      if (existingIdx !== -1) {
        const existing = nextBudgets[existingIdx];
        const difference = lb.plan_amount - existing.plan_amount;
        
        if (difference !== 0) {
          // It was modified
          const action = difference > 0 ? 'TOP_UP' : 'UPDATE';
          newLogs.push({
            id: Date.now() + Math.random(),
            budget_id: existing.id,
            date: timestamp,
            action,
            amount: Math.abs(difference),
            notes: difference > 0 ? `Addition of ${formatCurrency(Math.abs(difference))}` : `Reduced by ${formatCurrency(Math.abs(difference))}`
          });
          nextBudgets[existingIdx] = { ...existing, plan_amount: lb.plan_amount };
        }
      } else {
        // Did not exist: Create
        if (lb.plan_amount > 0) { // Only create if amount > 0
          const newId = Date.now() + Math.random();
          const targetSiteId = currentSiteId === 'all' ? 0 : currentSiteId;
          const newBudget: Budget = {
            id: newId,
            site_id: targetSiteId,
            year: selectedYear,
            month: selectedMonth,
            unit_type: lb.unit_type as any,
            plan_amount: lb.plan_amount
          };
          nextBudgets.push(newBudget);
          newLogs.push({
            id: Date.now() + Math.random() + 1,
            budget_id: newId,
            date: timestamp,
            action: 'CREATE',
            amount: lb.plan_amount,
            notes: "Initial Budget Setting"
          });
        }
      }
    });

    onUpdateBudgetsAndLogs(nextBudgets, newLogs);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val);
  };

  return (
    <div id="tms-budget-monitoring" className="space-y-6">
      {/* Header Area */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <span className="flex items-center justify-center h-8 w-8 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-black font-mono tracking-tighter shrink-0 border border-emerald-200/60 shadow-xs">
              Rp
            </span>
            Budget Monitoring
          </h1>
          <p className="text-slate-500 text-sm mt-1">Track tyre operational costs and plan your asset budgets effectively.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm">
            <select 
              value={selectedMonth} 
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="py-2 pl-3 pr-8 text-sm outline-none border-r border-slate-200 focus:ring-0 bg-transparent"
            >
              {[...Array(12)].map((_, i) => (
                <option key={i + 1} value={i + 1}>{new Date(2000, i, 1).toLocaleString('default', { month: 'short' })}</option>
              ))}
            </select>
            <select 
              value={selectedYear} 
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="py-2 pl-3 pr-8 text-sm outline-none focus:ring-0 bg-transparent"
            >
              {[2025, 2026, 2027, 2028].map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <button onClick={handleSavePlanUpdates} className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-medium transition-colors text-sm shadow-sm ring-1 ring-slate-900/10">
            <Save className="h-4 w-4" />
            Save Plan Updates
          </button>
        </div>
      </div>
      
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <p className="text-sm font-medium text-slate-500">Total Plan Budget</p>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <Target className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-900">{formatCurrency(totalPlan)}</h3>
            <p className="text-xs text-slate-500 mt-1">Planned cost for current period</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <p className="text-sm font-medium text-slate-500">Total Actual Cost</p>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-900">{formatCurrency(totalActual)}</h3>
            <p className="text-xs text-slate-500 mt-1">Total value of mounted tyres</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <p className="text-sm font-medium text-slate-500">Total Variance</p>
            <div className={`p-2 rounded-lg ${isOverBudget ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>
              {isOverBudget ? <TrendingDown className="h-5 w-5" /> : <TrendingUp className="h-5 w-5" />}
            </div>
          </div>
          <div className="mt-4">
            <h3 className={`text-2xl font-bold ${isOverBudget ? 'text-red-600' : 'text-emerald-600'}`}>
              {formatCurrency(Math.abs(totalVariance))}
            </h3>
            <p className="text-xs text-slate-500 mt-1 inline-flex items-center gap-1">
              {isOverBudget ? 'Over Budget' : 'Remaining Budget'}
              {isOverBudget && <AlertCircle className="h-3 w-3" />}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart Area */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-6">Plan vs Actual Comparison</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetData} margin={{ top: 10, right: 10, left: 20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="unit_type" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} dy={10} />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#64748B' }} 
                  tickFormatter={(val) => `Rp ${(val / 1000000).toFixed(0)}M`}
                />
                <RechartsTooltip 
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                <Bar dataKey="plan" name="Plan Budget" fill="#94A3B8" radius={[4, 4, 0, 0]} maxBarSize={50} />
                <Bar dataKey="actual" name="Actual Cost" radius={[4, 4, 0, 0]} maxBarSize={50}>
                  {budgetData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.variance < 0 ? '#EF4444' : '#10B981'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Input Form Setup Area */}
        <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
          <h2 className="text-base font-semibold text-slate-900 mb-2">Budget Allocation</h2>
          <p className="text-sm text-slate-500 mb-6">Set your planned budget per unit type for the current period.</p>
          
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {budgetData.map((b) => (
              <div key={b.unit_type} className="group border border-slate-200 rounded-xl p-4 hover:border-blue-300 transition-colors bg-slate-50 hover:bg-white">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-slate-900">{b.unit_type}</span>
                  <span className="text-xs font-mono text-slate-500">Ref: {formatCurrency(b.autoReference)}</span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium text-sm">Rp</span>
                  <input 
                    type="text" 
                    value={b.plan.toLocaleString('id-ID')}
                    onChange={(e) => handlePlanChange(b.unit_type, e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-right transition-shadow"
                  />
                </div>
                <div className="flex items-center justify-between mt-3 text-xs">
                  <span className={b.variance < 0 ? 'text-red-500 font-medium' : 'text-slate-500'}>
                    Usage: {b.usagePercentage.toFixed(1)}%
                  </span>
                  <div className="flex-1 ml-4 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${b.usagePercentage > 100 ? 'bg-red-500' : 'bg-emerald-500'}`} 
                      style={{ width: `${Math.min(b.usagePercentage, 100)}%` }} 
                    />
                  </div>
                </div>
              </div>
            ))}
            {budgetData.length === 0 && (
              <div className="text-center py-8 text-slate-500 text-sm">
                No units found for current scope.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm mt-6">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Budget History Logs</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead>
              <tr className="border-b border-slate-100 font-medium text-slate-500">
                <th className="pb-3 pr-4">Date</th>
                <th className="pb-3 px-4">Period</th>
                <th className="pb-3 px-4">Unit Type</th>
                <th className="pb-3 px-4">Action</th>
                <th className="pb-3 px-4 text-right">Amount Change (IDR)</th>
                <th className="pb-3 pl-4">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {budgetLogs.length === 0 ? (
                 <tr>
                    <td colSpan={6} className="text-center py-6 text-slate-400">No log entries found</td>
                 </tr>
              ) : budgetLogs.map(log => {
                const targetBudget = budgets.find(b => b.id === log.budget_id);
                // only show logs for current site constraints if not all
                if (currentSiteId !== 'all' && targetBudget?.site_id !== currentSiteId && targetBudget?.site_id !== 0) {
                    return null;
                }
                return (
                  <tr key={log.id} className="hover:bg-slate-50/50">
                    <td className="py-3 pr-4 text-slate-900">{new Date(log.date).toLocaleString()}</td>
                    <td className="py-3 px-4 text-slate-500">{targetBudget ? `${targetBudget.month}/${targetBudget.year}` : '-'}</td>
                    <td className="py-3 px-4 font-medium text-slate-900">{targetBudget?.unit_type || 'Unknown'}</td>
                    <td className="py-3 px-4">
                       <span className={`inline-flex items-center px-2 py-1 rounded-md text-[10px] font-bold tracking-wider uppercase ${
                          log.action === 'CREATE' ? 'bg-blue-100 text-blue-700' :
                          log.action === 'TOP_UP' ? 'bg-emerald-100 text-emerald-700' :
                          'bg-amber-100 text-amber-700'
                       }`}>
                          {log.action.replace('_', ' ')}
                       </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700">
                       {log.action === 'UPDATE' && log.notes?.startsWith('Reduced') ? '-' : '+'}{formatCurrency(log.amount)}
                    </td>
                    <td className="py-3 pl-4 text-slate-500 truncate max-w-xs" title={log.notes}>{log.notes || '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
