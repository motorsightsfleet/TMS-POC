/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Equipment, Company, Tyre, WearLimit, Mounting, Inspection, Demounting, WorkOrder, DualPairIssue } from '../types';
import { Truck, Plus, Eye, Gauge, ToggleLeft, HelpCircle, Wrench, Activity, X, ChevronLeft, Calendar, FileText, Search, Trash2, FileSignature, AlertTriangle, BarChart3, CheckCircle2, Pencil } from 'lucide-react';

interface EquipmentProps {
  equipment: Equipment[];
  companies: Company[];
  tyres: Tyre[];
  mountings: Mounting[];
  wearLimits: WearLimit[];
  onAddEquipment: (eq: Omit<Equipment, 'id'>) => void;
  onUpdateEquipment: (eqs: Equipment[]) => void;
  currentUser: any;
  currentSiteId: number | 'all';
  onAddMounting?: (m: Omit<Mounting, 'id'> & { rtd_1?: number; rtd_2?: number; rtd_3?: number }) => void;
  onAddInspection?: (newI: Omit<Inspection, 'id'>) => void;
  onAddDemounting?: (newD: Omit<Demounting, 'id'>) => void;
  onUpdateTyres?: (tyres: Tyre[]) => void;
  onUpdateMountings?: (mountings: Mounting[]) => void;
  workOrders?: WorkOrder[];
  onUpdateWorkOrder?: (wo: WorkOrder) => void;
  initialSearchQuery?: string;
  dualPairHistory?: DualPairIssue[];
  onUpdateDualPairHistory?: (nextHistory: DualPairIssue[]) => void;
}

export default function EquipmentManagement({
  equipment,
  companies,
  tyres,
  mountings,
  wearLimits,
  onAddEquipment,
  onUpdateEquipment,
  currentUser,
  currentSiteId,
  onAddMounting,
  onAddInspection,
  onAddDemounting,
  onUpdateTyres,
  onUpdateMountings,
  workOrders = [],
  onUpdateWorkOrder,
  initialSearchQuery,
  dualPairHistory = [],
  onUpdateDualPairHistory
}: EquipmentProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [activeTab, setActiveTab] = useState<'LIST' | 'UNIFORMITY'>('LIST');
  const [machinerySearch, setMachinerySearch] = useState('');
  const [selectedUnitForDetail, setSelectedUnitForDetail] = useState<Equipment | null>(null);

  // Sync with Global Search if provided
  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setMachinerySearch(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  const [unitNumber, setUnitNumber] = useState('');
  const [manualDate, setManualDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [unitType, setUnitType] = useState<Equipment['unit_type']>('Rigid Dump Truck');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(2026);
  const [rtdToleranceDual, setRtdToleranceDual] = useState<number>(3);
  const [tyreCount, setTyreCount] = useState<number>(6);
  const [positionPrefix, setPositionPrefix] = useState<'H' | 'T'>('H');
  const [customAxles, setCustomAxles] = useState<{ id: number; type: 'single' | 'double' }[]>([
    { id: 1, type: 'single' },
    { id: 2, type: 'double' }
  ]);

  const handleSelectTemplate = (count: number) => {
    setTyreCount(count);
    let newAxles: { id: number; type: 'single' | 'double' }[] = [];
    if (count === 4) {
      newAxles = [
        { id: Date.now() + 1, type: 'single' },
        { id: Date.now() + 2, type: 'single' }
      ];
    } else if (count === 6) {
      newAxles = [
        { id: Date.now() + 1, type: 'single' },
        { id: Date.now() + 2, type: 'double' }
      ];
    } else if (count === 8) {
      if (positionPrefix === 'T') {
        newAxles = [
          { id: Date.now() + 1, type: 'double' },
          { id: Date.now() + 2, type: 'double' }
        ];
      } else {
        newAxles = [
          { id: Date.now() + 1, type: 'single' },
          { id: Date.now() + 2, type: 'single' },
          { id: Date.now() + 3, type: 'double' }
        ];
      }
    } else if (count === 10) {
      newAxles = [
        { id: Date.now() + 1, type: 'single' },
        { id: Date.now() + 2, type: 'double' },
        { id: Date.now() + 3, type: 'double' }
      ];
    } else if (count === 12) {
      if (positionPrefix === 'T') {
        newAxles = [
          { id: Date.now() + 1, type: 'double' },
          { id: Date.now() + 2, type: 'double' },
          { id: Date.now() + 3, type: 'double' }
        ];
      } else {
        newAxles = [
          { id: Date.now() + 1, type: 'single' },
          { id: Date.now() + 2, type: 'single' },
          { id: Date.now() + 3, type: 'double' },
          { id: Date.now() + 4, type: 'double' }
        ];
      }
    } else {
      newAxles = [
        { id: Date.now() + 1, type: 'single' },
        { id: Date.now() + 2, type: 'single' }
      ];
    }
    setCustomAxles(newAxles);
  };

  const handleTogglePrefix = (prefix: 'H' | 'T') => {
    setPositionPrefix(prefix);
    let newAxles: { id: number; type: 'single' | 'double' }[] = [];
    if (prefix === 'T') {
      if (tyreCount === 8) {
        newAxles = [
          { id: Date.now() + 1, type: 'double' },
          { id: Date.now() + 2, type: 'double' }
        ];
      } else if (tyreCount === 12) {
        newAxles = [
          { id: Date.now() + 1, type: 'double' },
          { id: Date.now() + 2, type: 'double' },
          { id: Date.now() + 3, type: 'double' }
        ];
      } else if (tyreCount === 10) {
        newAxles = [
          { id: Date.now() + 1, type: 'single' },
          { id: Date.now() + 2, type: 'double' },
          { id: Date.now() + 3, type: 'double' }
        ];
      } else if (tyreCount === 6) {
        newAxles = [
          { id: Date.now() + 1, type: 'single' },
          { id: Date.now() + 2, type: 'double' }
        ];
      } else {
        newAxles = [
          { id: Date.now() + 1, type: 'single' },
          { id: Date.now() + 2, type: 'single' }
        ];
      }
    } else {
      if (tyreCount === 8) {
        newAxles = [
          { id: Date.now() + 1, type: 'single' },
          { id: Date.now() + 2, type: 'single' },
          { id: Date.now() + 3, type: 'double' }
        ];
      } else if (tyreCount === 10) {
        newAxles = [
          { id: Date.now() + 1, type: 'single' },
          { id: Date.now() + 2, type: 'double' },
          { id: Date.now() + 3, type: 'double' }
        ];
      } else if (tyreCount === 12) {
        newAxles = [
          { id: Date.now() + 1, type: 'single' },
          { id: Date.now() + 2, type: 'single' },
          { id: Date.now() + 3, type: 'double' },
          { id: Date.now() + 4, type: 'double' }
        ];
      } else if (tyreCount === 6) {
        newAxles = [
          { id: Date.now() + 1, type: 'single' },
          { id: Date.now() + 2, type: 'double' }
        ];
      } else {
        newAxles = [
          { id: Date.now() + 1, type: 'single' },
          { id: Date.now() + 2, type: 'single' }
        ];
      }
    }
    setCustomAxles(newAxles);
  };

  const handleToggleAxleType = (id: number, type: 'single' | 'double') => {
    const updated = customAxles.map(ax => ax.id === id ? { ...ax, type } : ax);
    setCustomAxles(updated);
    const total = updated.reduce((acc, ax) => acc + (ax.type === 'single' ? 2 : 4), 0);
    setTyreCount(total);
  };

  const handleRemoveAxle = (id: number) => {
    if (customAxles.length <= 1) {
      alert('⚠️ Unit harus memiliki minimal 1 sumbu roda!');
      return;
    }
    const updated = customAxles.filter(ax => ax.id !== id);
    setCustomAxles(updated);
    const total = updated.reduce((acc, ax) => acc + (ax.type === 'single' ? 2 : 4), 0);
    setTyreCount(total);
  };

  const handleAddAxle = () => {
    const updated = [...customAxles, { id: Date.now(), type: 'double' }];
    setCustomAxles(updated);
    const total = updated.reduce((acc, ax) => acc + (ax.type === 'single' ? 2 : 4), 0);
    setTyreCount(total);
  };
  const [useKM, setUseKM] = useState(true);
  const [useHM, setUseHM] = useState(true);
  const [siteId, setSiteId] = useState<string>('');
  const [inspectingUnit, setInspectingUnit] = useState<Equipment | null>(null);
  const [showCombinedView, setShowCombinedView] = useState(true);
  const [activeActionUnit, setActiveActionUnit] = useState<Equipment | null>(null);

  // Quick Action Modal states for clicking an axle wheel slot
  const [quickActionSlot, setQuickActionSlot] = useState<string | null>(null);
  const [quickActionType, setQuickActionType] = useState<'MOUNT' | 'SELECT_ACTION' | 'INSPECT' | 'DEMOUNT' | null>(null);

  // Form states for Quick Actions
  // 1. Quick Mounting
  const [qMountTyreSN, setQMountTyreSN] = useState('');
  const [qMountPressure, setQMountPressure] = useState('110');
  const [qMountRtd1, setQMountRtd1] = useState(0);
  const [qMountRtd2, setQMountRtd2] = useState(0);
  const [qMountRtd3, setQMountRtd3] = useState(0);
  const [qMountNotes, setQMountNotes] = useState('');
  const [qMountSearchQuery, setQMountSearchQuery] = useState('');
  const [selectedWOIdForQuickMount, setSelectedWOIdForQuickMount] = useState<string>('');
  const [qTransactionDate, setQTransactionDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  // 2. Quick Inspection
  const [qInspectRtd1, setQInspectRtd1] = useState(0);
  const [qInspectRtd2, setQInspectRtd2] = useState(0);
  const [qInspectRtd3, setQInspectRtd3] = useState(0);
  const [qInspectPressure, setQInspectPressure] = useState('110');
  const [qInspectKM, setQInspectKM] = useState('0');
  const [qInspectHM, setQInspectHM] = useState('0');
  const [qVisualCondition, setQVisualCondition] = useState<'GOOD' | 'MINOR DAMAGE' | 'MAJOR DAMAGE' | 'CRITICAL'>('GOOD');
  const [qDamageType, setQDamageType] = useState('');
  const [qInspectNotes, setQInspectNotes] = useState('');
  useEffect(() => {
    if (quickActionType === 'INSPECT' && inspectingUnit && quickActionSlot) {
      const mount = mountings.find(m => m.equipment_id === inspectingUnit.id && m.axle_position === quickActionSlot);
      const tyre = mount ? tyres.find(t => t.serial_number === mount.tyre_id && t.status === 'MOUNTED') : null;
      if (tyre) {
        setQInspectRtd1(tyre.rtd_1);
        setQInspectRtd2(tyre.rtd_2 || 0);
        setQInspectRtd3(tyre.rtd_3 || 0);
        setQInspectPressure('110');
        setQInspectKM(String(inspectingUnit.current_km || 0));
        setQInspectHM(String(inspectingUnit.current_hm || 0));
        setQVisualCondition('GOOD');
        setQDamageType('');
        setQInspectNotes('');
      }
    }
  }, [quickActionSlot, quickActionType, inspectingUnit, mountings, tyres]);

  // 3. Quick Demounting
  const [qDemountRtd1, setQDemountRtd1] = useState(0);
  const [qDemountRtd2, setQDemountRtd2] = useState(0);
  const [qDemountRtd3, setQDemountRtd3] = useState(0);
  const [qDemountReason, setQDemountReason] = useState<'ROTATION' | 'WEAR LIMIT' | 'DAMAGE' | 'RETREAD' | 'SCRAP'>('ROTATION');
  const [qDemountNextStatus, setQDemountNextStatus] = useState<'STOCK' | 'REPAIR' | 'SCRAP'>('STOCK');
  const [qDemountNotes, setQDemountNotes] = useState('');
  const [selectedWOIdForQuickDemount, setSelectedWOIdForQuickDemount] = useState<string>('');

  // Direct update state for KM & HM in the Blueprint Sidebar
  const [directKMInput, setDirectKMInput] = useState<string>('');
  const [directHMInput, setDirectHMInput] = useState<string>('');
  const [directUpdateDateInput, setDirectUpdateDateInput] = useState<string>('');

  useEffect(() => {
    if (inspectingUnit) {
      setDirectKMInput(String(inspectingUnit.current_km || 0));
      setDirectHMInput(String(inspectingUnit.current_hm || 0));
      const tzoffset = (new Date()).getTimezoneOffset() * 60000;
      const localISOTime = (new Date(Date.now() - tzoffset)).toISOString().slice(0, 16);
      setDirectUpdateDateInput(localISOTime);
    } else {
      setDirectKMInput('');
      setDirectHMInput('');
      setDirectUpdateDateInput('');
    }
  }, [inspectingUnit]);

  useEffect(() => {
    if (directUpdateDateInput) {
      const datePart = directUpdateDateInput.split('T')[0];
      setQTransactionDate(datePart);
    }
  }, [directUpdateDateInput]);

  // Meter reset modal state handles (Virtual Offset logic)
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetType, setResetType] = useState<'KM' | 'HM'>('KM');
  const [lastPhysicalValue, setLastPhysicalValue] = useState<string>('');
  const [newPhysicalValue, setNewPhysicalValue] = useState<string>('0');
  const [resetReason, setResetReason] = useState('');
  const [isSubmittingReset, setIsSubmittingReset] = useState(false);

  // Equipment Editing states
  const [editingEq, setEditingEq] = useState<Equipment | null>(null);
  const [editUnitNumber, setEditUnitNumber] = useState('');
  const [editSiteId, setEditSiteId] = useState('');
  const [editUnitType, setEditUnitType] = useState<Equipment['unit_type']>('Other');
  const [editBrand, setEditBrand] = useState('');
  const [editModel, setEditModel] = useState('');
  const [editYear, setEditYear] = useState<number>(2026);
  const [editRtdToleranceDual, setEditRtdToleranceDual] = useState<number>(3);
  const [editUseKM, setEditUseKM] = useState(false);
  const [editUseHM, setEditUseHM] = useState(false);

  const handleOpenEditModal = (eq: Equipment) => {
    setEditingEq(eq);
    setEditUnitNumber(eq.unit_number);
    setEditSiteId(String(eq.site_id));
    setEditUnitType(eq.unit_type);
    setEditBrand(eq.brand);
    setEditModel(eq.model);
    setEditYear(eq.year || 2026);
    setEditRtdToleranceDual(eq.rtd_tolerance_dual || 3);
    setEditUseKM(eq.lifetime_tracking.includes('KM'));
    setEditUseHM(eq.lifetime_tracking.includes('HM'));
  };

  const handleSaveEditEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEq) return;

    if (!editUnitNumber || !editBrand || !editModel || !editSiteId) {
      alert('Tolong lengkapi atribut unit yang bertanda bintang (*)');
      return;
    }

    // Check duplicate unit number, excluding current editing equipment
    const exists = equipment.some((eq) => eq.id !== editingEq.id && eq.unit_number.toLowerCase() === editUnitNumber.toLowerCase());
    if (exists) {
      alert(`Nomor unit '${editUnitNumber}' sudah terdaftar dalam dabatase!`);
      return;
    }

    const tracker: ('KM' | 'HM')[] = [];
    if (editUseKM) tracker.push('KM');
    if (editUseHM) tracker.push('HM');

    if (tracker.length === 0) {
      alert('Pilih minimal satu satuan pelacakan masa pakai (KM atau Hour Meter HM)');
      return;
    }

    const updatedUnit: Equipment = {
      ...editingEq,
      unit_number: editUnitNumber.toUpperCase(),
      site_id: Number(editSiteId),
      unit_type: editUnitType,
      brand: editBrand,
      model: editModel,
      year: editYear,
      rtd_tolerance_dual: editRtdToleranceDual,
      lifetime_tracking: tracker,
      updated_at: new Date().toISOString()
    };

    const newEquipmentList = equipment.map((eq) => eq.id === editingEq.id ? updatedUnit : eq);
    onUpdateEquipment(newEquipmentList);
    
    // Also update current inspecting unit if it is the one being edited
    if (inspectingUnit && inspectingUnit.id === editingEq.id) {
      setInspectingUnit(updatedUnit);
    }

    setEditingEq(null);
    alert('Informasi unit berhasil diperbarui!');
  };

  const [uniformityFilter, setUniformityFilter] = useState<'ACTIVE' | 'RESOLVED' | 'ALL'>('ACTIVE');

  // Synchronize dynamic dual-pair mismatches with dualPairHistory on load or mountings change
  useEffect(() => {
    if (!onUpdateDualPairHistory) return;

    // 1. Calculate active mismatches right now
    const activeMismatches: Array<{
      equipment_id: number;
      unit_number: string;
      site_id: number;
      slotLeft: string;
      slotRight: string;
      warnings: string[];
      t1: Tyre;
      t2: Tyre;
    }> = [];

    equipment.forEach(eq => {
      const mounts = mountings.filter(m => m.equipment_id === eq.id && !m.is_archived);
      
      const checkPair = (slot1: string, slot2: string) => {
        const m1 = mounts.find(m => m.axle_position === slot1);
        const m2 = mounts.find(m => m.axle_position === slot2);
        if (m1 && m2) {
          const t1 = tyres.find(t => t.serial_number === m1.tyre_id && t.status === 'MOUNTED' && !t.is_archived);
          const t2 = tyres.find(t => t.serial_number === m2.tyre_id && t.status === 'MOUNTED' && !t.is_archived);
          if (t1 && t2) {
            const pairWarnings: string[] = [];
            
            if (t1.manufacture !== t2.manufacture) pairWarnings.push('Merek berbeda');
            if (t1.pattern !== t2.pattern) pairWarnings.push('Pattern berbeda');
            
            const getAvgRtd = (t: Tyre) => {
              let sum = t.rtd_1;
              let count = 1;
              if (t.rtd_2) { sum += t.rtd_2; count++; }
              if (t.rtd_3) { sum += t.rtd_3; count++; }
              return sum / count;
            };
            const tolerance = eq.rtd_tolerance_dual ?? 3;
            if (Math.abs(getAvgRtd(t1) - getAvgRtd(t2)) > tolerance) {
              pairWarnings.push(`Selisih RTD > ${tolerance}mm`);
            }
            
            if (pairWarnings.length > 0) {
              activeMismatches.push({
                equipment_id: eq.id,
                unit_number: eq.unit_number,
                site_id: eq.site_id,
                slotLeft: slot1,
                slotRight: slot2,
                warnings: pairWarnings,
                t1,
                t2
              });
            }
          }
        }
      };

      const p = eq.position_prefix;
      let axles: Array<{ left: string[]; right: string[] }> = [];

      if (eq.tyre_count === 4) {
        axles = [
          { left: [`${p}1`], right: [`${p}2`] },
          { left: [`${p}3`], right: [`${p}4`] }
        ];
      } else if (eq.tyre_count === 6) {
        axles = [
          { left: [`${p}1`], right: [`${p}2`] },
          { left: [`${p}4`, `${p}3`], right: [`${p}5`, `${p}6`] }
        ];
      } else if (eq.tyre_count === 8) {
        if (eq.position_prefix === 'T') {
          axles = [
            { left: [`${p}2`, `${p}1`], right: [`${p}3`, `${p}4`] },
            { left: [`${p}6`, `${p}5`], right: [`${p}8`, `${p}7`] }
          ];
        } else {
          axles = [
            { left: [`${p}1`], right: [`${p}2`] },
            { left: [`${p}3`], right: [`${p}4`] },
            { left: [`${p}6`, `${p}5`], right: [`${p}7`, `${p}8`] }
          ];
        }
      } else if (eq.tyre_count === 10) {
        axles = [
          { left: [`${p}1`], right: [`${p}2`] },
          { left: [`${p}4`, `${p}3`], right: [`${p}5`, `${p}6`] },
          { left: [`${p}8`, `${p}7`], right: [`${p}9`, `${p}10`] }
        ];
      } else if (eq.tyre_count === 12) {
        if (eq.position_prefix === 'T') {
          axles = [
            { left: [`${p}2`, `${p}1`], right: [`${p}3`, `${p}4`] },
            { left: [`${p}6`, `${p}5`], right: [`${p}7`, `${p}8`] },
            { left: [`${p}10`, `${p}9`], right: [`${p}11`, `${p}12`] }
          ];
        } else {
          axles = [
            { left: [`${p}1`], right: [`${p}2`] },
            { left: [`${p}3`], right: [`${p}4`] },
            { left: [`${p}6`, `${p}5`], right: [`${p}7`, `${p}8`] },
            { left: [`${p}10`, `${p}9`], right: [`${p}11`, `${p}12`] }
          ];
        }
      } else {
        const half = Math.ceil(eq.tyre_count / 2);
        axles = [
          {
            left: Array.from({ length: Math.ceil(half/2) }, (_, i) => `${p}${i * 2 + 1}`),
            right: Array.from({ length: Math.ceil(half/2) }, (_, i) => `${p}${i * 2 + 2}`)
          },
          {
            left: Array.from({ length: Math.floor(half/2) }, (_, i) => `${p}${(Math.ceil(half/2) + i) * 2 + 1}`),
            right: Array.from({ length: Math.floor(half/2) }, (_, i) => `${p}${(Math.ceil(half/2) + i) * 2 + 2}`)
          }
        ];
      }

      axles.forEach(axle => {
        if (axle.left.length === 2) {
          checkPair(axle.left[1], axle.left[0]);
        }
        if (axle.right.length === 2) {
          checkPair(axle.right[0], axle.right[1]);
        }
      });
    });

    // 2. Perform reconciliation with existing dualPairHistory state
    let historyChanged = false;
    const nowStr = new Date().toISOString();
    const nextHistory = [...dualPairHistory];

    // Check 2a: For each active mismatch, see if we need to insert or update
    activeMismatches.forEach(m => {
      const existingUnresolved = nextHistory.find(h => 
        h.equipment_id === m.equipment_id && 
        h.slotLeft === m.slotLeft && 
        h.slotRight === m.slotRight && 
        h.status === 'UNRESOLVED'
      );

      if (!existingUnresolved) {
        // Create new unresolved log
        const getAvgRtdVal = (t: Tyre) => {
          let sum = t.rtd_1;
          let count = 1;
          if (t.rtd_2) { sum += t.rtd_2; count++; }
          if (t.rtd_3) { sum += t.rtd_3; count++; }
          return sum / count;
        };

        const newLog: DualPairIssue = {
          id: Date.now() * 1000 + Math.floor(Math.random() * 1000),
          equipment_id: m.equipment_id,
          unit_number: m.unit_number,
          site_id: m.site_id,
          slotLeft: m.slotLeft,
          slotRight: m.slotRight,
          warnings: m.warnings,
          t1_sn: m.t1.serial_number,
          t1_manufacture: m.t1.manufacture,
          t1_pattern: m.t1.pattern,
          t1_rtd: getAvgRtdVal(m.t1),
          t2_sn: m.t2.serial_number,
          t2_manufacture: m.t2.manufacture,
          t2_pattern: m.t2.pattern,
          t2_rtd: getAvgRtdVal(m.t2),
          status: 'UNRESOLVED',
          detected_at: nowStr,
          resolved_at: null,
          resolution_duration: null
        };
        nextHistory.push(newLog);
        historyChanged = true;
      } else {
        // Update warnings/tyres if changed but still unresolved
        const getAvgRtdVal = (t: Tyre) => {
          let sum = t.rtd_1;
          let count = 1;
          if (t.rtd_2) { sum += t.rtd_2; count++; }
          if (t.rtd_3) { sum += t.rtd_3; count++; }
          return sum / count;
        };

        const warningsStr = m.warnings.slice().sort().join(',');
        const existingWarningsStr = existingUnresolved.warnings.slice().sort().join(',');
        
        if (
          warningsStr !== existingWarningsStr || 
          existingUnresolved.t1_sn !== m.t1.serial_number || 
          existingUnresolved.t2_sn !== m.t2.serial_number
        ) {
          existingUnresolved.warnings = m.warnings;
          existingUnresolved.t1_sn = m.t1.serial_number;
          existingUnresolved.t1_manufacture = m.t1.manufacture;
          existingUnresolved.t1_pattern = m.t1.pattern;
          existingUnresolved.t1_rtd = getAvgRtdVal(m.t1);
          existingUnresolved.t2_sn = m.t2.serial_number;
          existingUnresolved.t2_manufacture = m.t2.manufacture;
          existingUnresolved.t2_pattern = m.t2.pattern;
          existingUnresolved.t2_rtd = getAvgRtdVal(m.t2);
          historyChanged = true;
        }
      }
    });

    // Check 2b: For each UNRESOLVED history log, check if it's NO LONGER an active mismatch
    nextHistory.forEach(h => {
      if (h.status === 'UNRESOLVED') {
        const stillMismatched = activeMismatches.some(m => 
          m.equipment_id === h.equipment_id && 
          m.slotLeft === h.slotLeft && 
          m.slotRight === h.slotRight
        );

        if (!stillMismatched) {
          // It has been resolved! Calculate duration
          h.status = 'RESOLVED';
          h.resolved_at = nowStr;
          
          const diffMs = new Date(nowStr).getTime() - new Date(h.detected_at).getTime();
          const diffSecs = Math.floor(diffMs / 1000);
          const diffMins = Math.floor(diffSecs / 60);
          const diffHours = Math.floor(diffMins / 60);
          const diffDays = Math.floor(diffHours / 24);
          
          let durationStr = 'Sangat cepat (< 1 menit)';
          if (diffDays > 0) {
            const hoursPart = diffHours % 24;
            durationStr = `${diffDays} hari ${hoursPart > 0 ? `${hoursPart} jam` : ''}`;
          } else if (diffHours > 0) {
            const minsPart = diffMins % 60;
            durationStr = `${diffHours} jam ${minsPart > 0 ? `${minsPart} menit` : ''}`;
          } else if (diffMins > 0) {
            durationStr = `${diffMins} menit`;
          }
          
          h.resolution_duration = durationStr;
          historyChanged = true;
        }
      }
    });

    if (historyChanged) {
      onUpdateDualPairHistory(nextHistory);
    }
  }, [equipment, mountings, tyres, onUpdateDualPairHistory]);

  const handleOpenResetModal = (type: 'KM' | 'HM') => {
    if (!inspectingUnit) return;
    setResetType(type);
    const currentVal = type === 'KM' ? inspectingUnit.current_km : inspectingUnit.current_hm;
    setLastPhysicalValue(String(currentVal));
    setNewPhysicalValue('0');
    setResetReason('');
    setIsResetModalOpen(true);
  };

  const handleResetMeterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectingUnit) return;

    const lastVal = parseFloat(lastPhysicalValue) || 0;
    const newVal = parseFloat(newPhysicalValue) || 0;

    if (newVal > lastVal) {
      if (!confirm('Peringatan: Nilai fisik baru lebih besar dari nilai fisik terakhir. Apakah Anda yakin?')) {
        return;
      }
    }

    setIsSubmittingReset(true);
    try {
      // Offline fallback offsets
      const diff = lastVal - newVal;
      const localOffsetKm = resetType === 'KM' ? (inspectingUnit.total_offset_km || 0) + diff : (inspectingUnit.total_offset_km || 0);
      const localOffsetHm = resetType === 'HM' ? (inspectingUnit.total_offset_hm || 0) + diff : (inspectingUnit.total_offset_hm || 0);

      // Web API connection trigger
      const response = await fetch('/api/equipment/reset-meter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          equipment_id: inspectingUnit.id,
          reset_type: resetType,
          last_physical_value: lastVal,
          new_physical_value: newVal,
          reason: resetReason,
          changed_by: currentUser?.id || 1
        })
      });

      const resJson = await response.json();
      
      const serverOffsetKm = resJson.success && resJson.total_offset_km !== undefined ? resJson.total_offset_km : localOffsetKm;
      const serverOffsetHm = resJson.success && resJson.total_offset_hm !== undefined ? resJson.total_offset_hm : localOffsetHm;

      const updatedUnit: Equipment = {
        ...inspectingUnit,
        current_km: resetType === 'KM' ? newVal : inspectingUnit.current_km,
        current_hm: resetType === 'HM' ? newVal : inspectingUnit.current_hm,
        total_offset_km: serverOffsetKm,
        total_offset_hm: serverOffsetHm
      };

      // Apply synced update
      const newEquipmentList = equipment.map((eq) => eq.id === inspectingUnit.id ? updatedUnit : eq);
      onUpdateEquipment(newEquipmentList);
      setInspectingUnit(updatedUnit);

      // Lock / Harvest currently running mileage on mounted tyres to their master accumulated lifetime
      const activeMounts = mountings.filter((m) => m.equipment_id === inspectingUnit.id);
      if (activeMounts.length > 0) {
        const updatedTyres = tyres.map((t) => {
          const matchMount = activeMounts.find((m) => m.tyre_id === t.serial_number);
          if (matchMount) {
            if (resetType === 'KM') {
              const ran_km = Math.max(0, lastVal - (matchMount.km_at_mounting || 0));
              return {
                ...t,
                accumulated_km_prior: (t.accumulated_km_prior || 0) + ran_km
              };
            } else if (resetType === 'HM') {
              const ran_hm = Math.max(0, lastVal - (matchMount.hm_at_mounting || 0));
              return {
                ...t,
                accumulated_hm_prior: (t.accumulated_hm_prior || 0) + ran_hm
              };
            }
          }
          return t;
        });

        const updatedMountings = mountings.map((m) => {
          if (m.equipment_id === inspectingUnit.id) {
            if (resetType === 'KM') {
              return {
                ...m,
                km_at_mounting: newVal
              };
            } else if (resetType === 'HM') {
              return {
                ...m,
                hm_at_mounting: newVal
              };
            }
          }
          return m;
        });

        if (onUpdateTyres) onUpdateTyres(updatedTyres);
        if (onUpdateMountings) onUpdateMountings(updatedMountings);
      }

      alert(`Berhasil mereset meter fisik. Virtual Offset ${resetType} akumulasi: +${(resetType === 'KM' ? serverOffsetKm : serverOffsetHm).toLocaleString()} satuan.`);
      setIsResetModalOpen(false);
    } catch (err: any) {
      console.error('Error resetting meter:', err);
      // Force offline-only operation
      const diff = lastVal - newVal;
      const offsetKm = resetType === 'KM' ? (inspectingUnit.total_offset_km || 0) + diff : (inspectingUnit.total_offset_km || 0);
      const offsetHm = resetType === 'HM' ? (inspectingUnit.total_offset_hm || 0) + diff : (inspectingUnit.total_offset_hm || 0);

      const fallbackUnit: Equipment = {
        ...inspectingUnit,
        current_km: resetType === 'KM' ? newVal : inspectingUnit.current_km,
        current_hm: resetType === 'HM' ? newVal : inspectingUnit.current_hm,
        total_offset_km: offsetKm,
        total_offset_hm: offsetHm
      };

      const newEquipmentList = equipment.map((eq) => eq.id === inspectingUnit.id ? fallbackUnit : eq);
      onUpdateEquipment(newEquipmentList);
      setInspectingUnit(fallbackUnit);

      // Lock / Harvest currently running mileage on mounted tyres to their master accumulated lifetime (offline fallback)
      const activeMounts = mountings.filter((m) => m.equipment_id === inspectingUnit.id);
      if (activeMounts.length > 0) {
        const updatedTyres = tyres.map((t) => {
          const matchMount = activeMounts.find((m) => m.tyre_id === t.serial_number);
          if (matchMount) {
            if (resetType === 'KM') {
              const ran_km = Math.max(0, lastVal - (matchMount.km_at_mounting || 0));
              return {
                ...t,
                accumulated_km_prior: (t.accumulated_km_prior || 0) + ran_km
              };
            } else if (resetType === 'HM') {
              const ran_hm = Math.max(0, lastVal - (matchMount.hm_at_mounting || 0));
              return {
                ...t,
                accumulated_hm_prior: (t.accumulated_hm_prior || 0) + ran_hm
              };
            }
          }
          return t;
        });

        const updatedMountings = mountings.map((m) => {
          if (m.equipment_id === inspectingUnit.id) {
            if (resetType === 'KM') {
              return {
                ...m,
                km_at_mounting: newVal
              };
            } else if (resetType === 'HM') {
              return {
                ...m,
                hm_at_mounting: newVal
              };
            }
          }
          return m;
        });

        if (onUpdateTyres) onUpdateTyres(updatedTyres);
        if (onUpdateMountings) onUpdateMountings(updatedMountings);
      }

      alert(`Akses API terputus. Reset diproses via offline simulator. Offset ${resetType} akumulasi: +${(resetType === 'KM' ? offsetKm : offsetHm).toLocaleString()}`);
      setIsResetModalOpen(false);
    } finally {
      setIsSubmittingReset(false);
    }
  };

  // Quick Mounting Submission
  const handleQuickMountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddMounting) {
      alert('Error: Sistem mounting transaksi tidak tersedia!');
      return;
    }
    const targetUnit = activeActionUnit || inspectingUnit;
    if (!targetUnit || !quickActionSlot || !qMountTyreSN) {
      alert('Informasi unit atau ban tidak lengkap!');
      return;
    }

    // Validate SPK/WO
    if (!selectedWOIdForQuickMount) {
      alert('Harap pilih SPK/Work Order sebagai dasar transaksi pemasangan.');
      return;
    }
    const wo = workOrders.find(w => w.id === selectedWOIdForQuickMount);
    if (!wo) {
      alert('Data SPK/Work Order tidak ditemukan.');
      return;
    }
    if (wo.status === 'EXECUTED') {
      alert('Peringatan: Status SPK/Work Order sudah EXECUTED (Selesai). Transaksi pemasangan tidak dapat dilanjutkan karena tidak memiliki dasar yang valid.');
      return;
    }
    // End Validate

    const refWoText = ` [Ref SPK/WO: #${selectedWOIdForQuickMount}]`;
    const finalNotes = qMountNotes 
      ? `[Quick Mount] ${qMountNotes}${refWoText}` 
      : `[Quick Mount] Dipasang langsung melalui skema plot axle.${refWoText}`;

    onAddMounting({
      tyre_id: qMountTyreSN,
      equipment_id: targetUnit.id,
      axle_position: quickActionSlot,
      mounting_date: qTransactionDate,
      hm_at_mounting: targetUnit.current_hm,
      km_at_mounting: targetUnit.current_km,
      cold_inflation_pressure: Number(qMountPressure) || 110,
      mounted_by: currentUser?.id || 1,
      notes: finalNotes,
      rtd_1: Number(qMountRtd1),
      rtd_2: Number(qMountRtd2),
      rtd_3: Number(qMountRtd3)
    });

    // If an onUpdateWorkOrder callback is present and they referenced a Work Order, updated status
    if (onUpdateWorkOrder && selectedWOIdForQuickMount) {
      const parentWo = workOrders.find(wo => wo.id === selectedWOIdForQuickMount);
      if (parentWo) {
        // Just flag or append logs
      }
    }

    alert(`[Transaksi Berhasil] Ban ${qMountTyreSN} terpasang di Axle ${quickActionSlot} pada unit ${targetUnit.unit_number}.${refWoText}`);
    // Close modal & reset states
    setQuickActionSlot(null);
    setQuickActionType(null);
    setQTransactionDate(new Date().toISOString().split('T')[0]);
    setSelectedWOIdForQuickMount('');
  };

  // Quick Inspection Submission
  const handleQuickInspectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddInspection) {
      alert('Error: Sistem inspeksi transaksi tidak tersedia!');
      return;
    }
    const targetUnit = activeActionUnit || inspectingUnit;
    if (!targetUnit || !quickActionSlot) return;

    // Find the mounted tyre
    const mount = mountings.find(m => m.equipment_id === targetUnit.id && m.axle_position === quickActionSlot);
    if (!mount) return;
    const tyre = tyres.find(t => t.serial_number === mount.tyre_id && t.status === 'MOUNTED');
    if (!tyre) return;

    // Validate (Section 6.5)
    if (Number(qInspectRtd1) > tyre.rtd_1 ||
        (Number(qInspectRtd2) > 0 && Number(qInspectRtd2) > (tyre.rtd_2 ?? tyre.otd)) ||
        (Number(qInspectRtd3) > 0 && Number(qInspectRtd3) > (tyre.rtd_3 ?? tyre.otd))) {
      alert(
        `⛔ GAGAL VALIDASI RTD!\n\nKetebalan tapak ban aktual saat dicek tidak boleh melebihi ketebalan terekam sebelumnya (${tyre.rtd_1} mm).\n\nSilakan periksa kembali kaliper sasis Anda karena ban tidak dapat bertambah tebal!`
      );
      return;
    }

    const newKM = Number(qInspectKM);
    const newHM = Number(qInspectHM);

    if (isNaN(newKM) || isNaN(newHM)) {
      alert('Harap masukkan nilai numerik yang valid untuk Odometer dan Hourmeter!');
      return;
    }

    if (targetUnit.lifetime_tracking.includes('KM') && newKM < (targetUnit.current_km || 0)) {
      alert(`⛔ GAGAL VALIDASI ODOMETER!\n\nNilai Odometer baru (${newKM} KM) tidak boleh lebih kecil dari Odometer saat ini (${targetUnit.current_km} KM)!`);
      return;
    }

    if (targetUnit.lifetime_tracking.includes('HM')) {
      if (newHM < (targetUnit.current_hm || 0)) {
        alert(`⛔ GAGAL VALIDASI HOURMETER!\n\nNilai Hourmeter baru (${newHM} HM) tidak boleh lebih kecil dari Hourmeter saat ini (${targetUnit.current_hm} HM)!`);
        return;
      }

      const lastUpdateTimeStr = targetUnit.updated_at || targetUnit.created_at;
      const lastUpdateDate = lastUpdateTimeStr ? new Date(lastUpdateTimeStr) : new Date(Date.now() - 24 * 60 * 60 * 1000);
      const now = new Date();
      const elapsedMs = now.getTime() - lastUpdateDate.getTime();
      const elapsedHours = Math.max(0, elapsedMs / (1000 * 60 * 60));
      const maxAllowedIncrease = Math.max(24, Math.ceil(elapsedHours));
      const hmIncrease = newHM - (targetUnit.current_hm || 0);

      if (hmIncrease > maxAllowedIncrease) {
        alert(`⛔ GAGAL VALIDASI HM (FRAUD DETECTION)!\n\nKenaikan Hourmeter sebesar ${hmIncrease} HM melebihi batas waktu dunia sejak update terakhir (${maxAllowedIncrease} jam).\n\nUntuk menghindari fraud lifetime, maksimal kenaikan yang diizinkan untuk periode ini adalah ${maxAllowedIncrease} HM.`);
        return;
      }
    }

    const finalKM = newKM || targetUnit.current_km || 0;
    const finalHM = newHM || targetUnit.current_hm || 0;

    onAddInspection({
      tyre_id: tyre.serial_number,
      mounting_id: mount.id || 1,
      inspection_date: qTransactionDate,
      rtd_1: Number(qInspectRtd1),
      rtd_2: Number(qInspectRtd2),
      rtd_3: Number(qInspectRtd3),
      inflation_pressure: Number(qInspectPressure) || 110,
      recommended_pressure: 110,
      visual_condition: qVisualCondition,
      damage_type: qDamageType || undefined,
      hm_at_inspection: finalHM,
      km_at_inspection: finalKM,
      virtual_hm_at_inspection: finalHM + (targetUnit.total_offset_hm || 0),
      virtual_km_at_inspection: finalKM + (targetUnit.total_offset_km || 0),
      inspected_by: currentUser?.id || 1,
      notes: qInspectNotes ? `[Quick Inspect] ${qInspectNotes}` : '[Quick Inspect] Dicatatkan cepat melalui skema plot axle.'
    });

    // Update equipment current KM/HM
    const updatedUnit = {
      ...targetUnit,
      current_hm: finalHM,
      current_km: finalKM,
      updated_at: new Date().toISOString()
    };
    onUpdateEquipment(equipment.map(e => e.id === targetUnit.id ? updatedUnit : e));

    alert(`[Transaksi Berhasil] Inspeksi ban ${tyre.serial_number} berhasil dicatat, RTD diperbarui menjadi ${qInspectRtd1} mm.`);
    setQuickActionSlot(null);
    setQuickActionType(null);
    setQTransactionDate(new Date().toISOString().split('T')[0]);
  };

  // Quick Demounting Submission
  const handleQuickDemountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddDemounting) {
      alert('Error: Sistem demounting transaksi tidak tersedia!');
      return;
    }
    const targetUnit = activeActionUnit || inspectingUnit;
    if (!targetUnit || !quickActionSlot) return;

    // Find the mounted tyre
    const mount = mountings.find(m => m.equipment_id === targetUnit.id && m.axle_position === quickActionSlot);
    if (!mount) return;
    const tyre = tyres.find(t => t.serial_number === mount.tyre_id && t.status === 'MOUNTED');
    if (!tyre) return;

    // Validate SPK/WO
    if (!selectedWOIdForQuickDemount) {
      alert('Harap pilih SPK/Work Order sebagai dasar transaksi pelepasan.');
      return;
    }
    const wo = workOrders.find(w => w.id === selectedWOIdForQuickDemount);
    if (!wo) {
      alert('Data SPK/Work Order tidak ditemukan.');
      return;
    }
    if (wo.status === 'EXECUTED') {
      alert('Peringatan: Status SPK/Work Order sudah EXECUTED (Selesai). Transaksi pelepasan tidak dapat dilanjutkan karena tidak memiliki dasar yang valid.');
      return;
    }
    // End Validate

    const refWoText = ` [Ref SPK/WO: #${selectedWOIdForQuickDemount}]`;
    const finalNotes = qDemountNotes 
      ? `[Quick Demount] ${qDemountNotes}${refWoText}` 
      : `[Quick Demount] Dicatatkan cepat melalui skema plot axle.${refWoText}`;

    onAddDemounting({
      tyre_id: tyre.serial_number,
      mounting_id: mount.id || 1,
      demounting_date: qTransactionDate,
      rtd_1_final: Number(qDemountRtd1),
      rtd_2_final: Number(qDemountRtd2),
      rtd_3_final: Number(qDemountRtd3),
      hm_at_demounting: targetUnit.current_hm || 0,
      km_at_demounting: targetUnit.current_km || 0,
      reason: qDemountReason,
      next_status: qDemountNextStatus,
      demounted_by: currentUser?.id || 1,
      notes: finalNotes
    });

    alert(`[Transaksi Berhasil] Ban ${tyre.serial_number} dilepaskan dengan RTD akhir ${qDemountRtd1} mm. Status ban kini menjadi ${qDemountNextStatus}.${refWoText}`);
    setQuickActionSlot(null);
    setQuickActionType(null);
    setQTransactionDate(new Date().toISOString().split('T')[0]);
    setSelectedWOIdForQuickDemount('');
  };

  // Filter based on Site Isolation (COMP-006) and Global Search
  const finalEquipment = equipment.filter((eq) => {
    if (currentSiteId !== 'all' && eq.site_id !== currentSiteId) return false;
    
    if (machinerySearch.trim()) {
      const q = machinerySearch.toLowerCase().trim();
      return (
        eq.unit_number.toLowerCase().includes(q) ||
        eq.brand.toLowerCase().includes(q) ||
        eq.model.toLowerCase().includes(q) ||
        eq.unit_type.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Allowed sites list for selection matching user role
  const allowedSites = companies.filter((c) => {
    if (currentUser.role === 'super_admin') return c.parent_id !== null;
    if (currentUser.role === 'company_admin') {
      return c.parent_id === currentUser.company_id || c.id === currentUser.company_id;
    }
    return c.id === currentUser.company_id;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitNumber || !brand || !model || !siteId) {
      alert('Tolong lengkapi atribut unit yang bertanda bintang (*)');
      return;
    }

    // Duplicate Odometer verification
    const exists = equipment.some((eq) => eq.unit_number.toLowerCase() === unitNumber.toLowerCase());
    if (exists) {
      alert(`Nomor unit '${unitNumber}' sudah terdaftar dalam dabatase!`);
      return;
    }

    const tracker: ('KM' | 'HM')[] = [];
    if (useKM) tracker.push('KM');
    if (useHM) tracker.push('HM');

    if (tracker.length === 0) {
      alert('Pilih minimal satu satuan pelacakan masa pakai (KM atau Hour Meter HM)');
      return;
    }

    onAddEquipment({
      site_id: Number(siteId),
      unit_number: unitNumber.toUpperCase(),
      unit_type: unitType,
      brand,
      model,
      year: Number(year),
      rtd_tolerance_dual: Number(rtdToleranceDual) || 3,
      tyre_count: Number(tyreCount),
      position_prefix: positionPrefix,
      lifetime_tracking: tracker,
      current_km: 0,
      current_hm: 0,
      status: 'ACTIVE',
      created_by: currentUser.id,
      created_at: new Date(manualDate).toISOString()
    });

    // Reset fields
    setUnitNumber('');
    setManualDate(new Date().toISOString().split('T')[0]);
    setBrand('');
    setModel('');
    setYear(2026);
    setShowAddForm(false);
  };

  const getSiteName = (id: number) => {
    const s = companies.find((c) => c.id === id);
    return s ? `${s.name} (${s.code})` : `Site #${id}`;
  };

  // Helper to draw virtual axle layouts based on Tyres fitted using the real truck configurations
  const renderVirtualAxlesLayout = (eq: Equipment, isCombinedPart: 'head' | 'trailer' | null = null) => {
    const p = eq.position_prefix;

    const getDualPairWarnings = (slots: string[]): { type: 'WARNING' | 'CRITICAL', msg: string }[] => {
      if (slots.length < 2) return [];
      const mounted = slots.map(slot => {
        const mount = activeMounts.find(m => m.axle_position === slot);
        return mount ? tyres.find(t => t.serial_number === mount.tyre_id && t.status === 'MOUNTED') : null;
      });

      if (!mounted[0] || !mounted[1]) return [];
      const t1 = mounted[0];
      const t2 = mounted[1];
      const warnings: { type: 'WARNING' | 'CRITICAL', msg: string }[] = [];

      if (t1.manufacture !== t2.manufacture) {
        warnings.push({ type: 'WARNING', msg: 'Merk berbeda' });
      }
      if (t1.pattern !== t2.pattern) {
        warnings.push({ type: 'WARNING', msg: 'Pattern berbeda' });
      }

      const getAvgRtd = (t: Tyre) => {
        let sum = t.rtd_1;
        let count = 1;
        if (t.rtd_2) { sum += t.rtd_2; count++; }
        if (t.rtd_3) { sum += t.rtd_3; count++; }
        return sum / count;
      };

      const t1AvgRtd = getAvgRtd(t1);
      const t2AvgRtd = getAvgRtd(t2);
      const tolerance = eq.rtd_tolerance_dual ?? 3;
      if (Math.abs(t1AvgRtd - t2AvgRtd) > tolerance) {
        warnings.push({ type: 'CRITICAL', msg: `Selisih RTD > ${tolerance}mm` });
      }

      return warnings;
    };

    // We define axles config based on eq.tyre_count
    interface AxleConfig {
      name: string;
      type: 'steering' | 'drive';
      left: string[];
      right: string[];
    }

    let axles: AxleConfig[] = [];
    let truckTypeName = "Truk Engkel Tunggal";

    if (eq.tyre_count === 4) {
      truckTypeName = eq.position_prefix === 'T' ? "Trailer Gandeng (4 Roda)" : "Truk Engkel Tunggal (4 Roda)";
      axles = [
        { name: "Sumbu 1 (Depan - Steer)", type: 'steering', left: [`${p}1`], right: [`${p}2`] },
        { name: "Sumbu 2 (Belakang - Steer/Single)", type: 'steering', left: [`${p}3`], right: [`${p}4`] }
      ];
    } else if (eq.tyre_count === 6) {
      truckTypeName = eq.position_prefix === 'T' ? "Trailer Gandeng / Vessel (6 Roda)" : "Truk Engkel Double (6 Roda)";
      axles = [
        { name: "Sumbu 1 (Depan - Steer)", type: 'steering', left: [`${p}1`], right: [`${p}2`] },
        { name: "Sumbu 2 (Belakang - Ganda Driver)", type: 'drive', left: [`${p}4`, `${p}3`], right: [`${p}5`, `${p}6`] }
      ];
    } else if (eq.tyre_count === 8) {
      if (eq.position_prefix === 'T') {
        truckTypeName = "Trailer Full-Double Tandem (8 Roda)";
        axles = [
          { name: "Sumbu 1 (Tandem 1)", type: 'drive', left: [`${p}2`, `${p}1`], right: [`${p}3`, `${p}4`] },
          { name: "Sumbu 2 (Tandem 2)", type: 'drive', left: [`${p}6`, `${p}5`], right: [`${p}8`, `${p}7`] }
        ];
      } else {
        truckTypeName = "Truk Trintin (8 Roda - Dual Steer)";
        axles = [
          { name: "Sumbu 1 (Depan 1 - Steer)", type: 'steering', left: [`${p}1`], right: [`${p}2`] },
          { name: "Sumbu 2 (Depan 2 - Steer)", type: 'steering', left: [`${p}3`], right: [`${p}4`] },
          { name: "Sumbu 3 (Belakang - Ganda Driver)", type: 'drive', left: [`${p}6`, `${p}5`], right: [`${p}7`, `${p}8`] }
        ];
      }
    } else if (eq.tyre_count === 10) {
      truckTypeName = eq.position_prefix === 'T' ? "Trailer Tandem Heavy Vessel (10 Roda)" : "Truk Tronton (10 Roda - Tandem Axle)";
      axles = [
        { name: "Sumbu 1 (Depan)", type: 'steering', left: [`${p}1`], right: [`${p}2`] },
        { name: "Sumbu 2 (Tandem Belakang 1)", type: 'drive', left: [`${p}4`, `${p}3`], right: [`${p}5`, `${p}6`] },
        { name: "Sumbu 3 (Tandem Belakang 2)", type: 'drive', left: [`${p}8`, `${p}7`], right: [`${p}9`, `${p}10`] }
      ];
    } else if (eq.tyre_count === 12) {
      if (eq.position_prefix === 'T') {
        truckTypeName = "Trailer Heavy Multi-Tandem (12 Roda - Full Double)";
        axles = [
          { name: "Sumbu 1 (Tandem 1)", type: 'drive', left: [`${p}2`, `${p}1`], right: [`${p}3`, `${p}4`] },
          { name: "Sumbu 2 (Tandem 2)", type: 'drive', left: [`${p}6`, `${p}5`], right: [`${p}7`, `${p}8`] },
          { name: "Sumbu 3 (Tandem 3)", type: 'drive', left: [`${p}10`, `${p}9`], right: [`${p}11`, `${p}12`] }
        ];
      } else {
        truckTypeName = "Truk Trinton (12 Roda - Multiaxle)";
        axles = [
          { name: "Sumbu 1 (Depan 1 - Steer)", type: 'steering', left: [`${p}1`], right: [`${p}2`] },
          { name: "Sumbu 2 (Depan 2 - Steer)", type: 'steering', left: [`${p}3`], right: [`${p}4`] },
          { name: "Sumbu 3 (Belakang Tandem 1)", type: 'drive', left: [`${p}6`, `${p}5`], right: [`${p}7`, `${p}8`] },
          { name: "Sumbu 4 (Belakang Tandem 2)", type: 'drive', left: [`${p}10`, `${p}9`], right: [`${p}11`, `${p}12`] }
        ];
      }
    } else {
      // Default fallback for any other tyre_count
      const half = Math.ceil(eq.tyre_count / 2);
      truckTypeName = `Equipment Modular (${eq.tyre_count} Roda)`;
      axles = [
        {
          name: "Sumbu Depan",
          type: 'steering',
          left: Array.from({ length: Math.ceil(half/2) }, (_, i) => `${p}${i * 2 + 1}`),
          right: Array.from({ length: Math.ceil(half/2) }, (_, i) => `${p}${i * 2 + 2}`)
        },
        {
          name: "Sumbu Belakang",
          type: 'drive',
          left: Array.from({ length: Math.floor(half/2) }, (_, i) => `${p}${(Math.ceil(half/2) + i) * 2 + 1}`),
          right: Array.from({ length: Math.floor(half/2) }, (_, i) => `${p}${(Math.ceil(half/2) + i) * 2 + 2}`)
        }
      ];
    }

    // Active mountings for this equipment
    const activeMounts = mountings.filter(m => m.equipment_id === eq.id);

    const getTyreWearStatus = (tyre: Tyre) => {
      // Find wear limit for this size & site
      const limit = wearLimits.find(
        (l) => l.site_id === tyre.site_id && l.tyre_size === tyre.size && (!l.pattern || l.pattern === tyre.pattern)
      ) || wearLimits.find(
        (l) => l.tyre_size === tyre.size && (!l.pattern || l.pattern === tyre.pattern)
      );

      if (!limit) return { color: 'border-blue-500 bg-slate-900 text-slate-100 shadow-blue-550/20', badge: 'bg-blue-100 text-blue-800', label: 'MONITORED' };

      if (tyre.rtd_1 <= limit.wear_limit_rtd) {
        return {
          color: 'border-rose-500 bg-rose-950/90 text-rose-100 ring-2 ring-rose-500/65 shadow-rose-900/50 hover:bg-rose-900',
          badge: 'bg-rose-100 text-rose-800 font-bold animate-pulse',
          label: `CRITICAL RTD ≤ ${limit.wear_limit_rtd}mm`
        };
      }
      if (tyre.rtd_1 <= limit.warning_rtd) {
        return {
          color: 'border-amber-500 bg-amber-950/80 text-amber-105 ring-2 ring-amber-500/55 shadow-amber-900/30 hover:bg-amber-900/80',
          badge: 'bg-amber-100 text-amber-800 font-semibold',
          label: `WARNING RTD ≤ ${limit.warning_rtd}mm`
        };
      }
      return {
        color: 'border-emerald-500 bg-slate-900 text-slate-100 ring-1 ring-emerald-500/30 shadow-emerald-950/10 hover:bg-slate-850',
        badge: 'bg-emerald-100 text-emerald-800',
        label: 'HEALTHY'
      };
    };

    // Helper to render a physical tyre box
    const renderTyreElement = (slot: string, isLeft: boolean) => {
      const mount = activeMounts.find(m => m.axle_position === slot);
      const tyre = mount ? tyres.find(t => t.serial_number === mount.tyre_id && t.status === 'MOUNTED') : undefined;

      // Determine axle position to prevent tooltip clipping
      const axleIndex = axles.findIndex(a => a.left.includes(slot) || a.right.includes(slot));
      const isTopAxle = axleIndex === 0;

      // Dynamically position the tooltip box inside the schema boundaries
      const tooltipPositionClass = `${
        isTopAxle ? 'top-full mt-2' : 'bottom-full mb-2'
      } ${
        isLeft ? 'left-0 translate-x-0' : 'right-0 left-auto translate-x-0'
      }`;

      if (tyre) {
        const { color, label } = getTyreWearStatus(tyre);
        
        // Calculate the actual average of available RTD grooves
        const rtdValues = [tyre.rtd_1, tyre.rtd_2, tyre.rtd_3].filter((v): v is number => typeof v === 'number' && !isNaN(v));
        const avgRtd = rtdValues.length > 0 ? rtdValues.reduce((sum, v) => sum + v, 0) / rtdValues.length : tyre.rtd_1;
        const otd = tyre.otd || 16;
        const wearPercentage = Math.min(100, Math.max(0, (avgRtd / otd) * 100));

        // Statically declare Tailwind classes so they are bundled correctly by the build compiler
        let strokeColorClass = 'stroke-emerald-500';
        if (label.includes('CRITICAL')) {
          strokeColorClass = 'stroke-rose-500 animate-pulse';
        } else if (label.includes('WARNING')) {
          strokeColorClass = 'stroke-amber-500';
        } else if (label === 'MONITORED') {
          if (avgRtd >= 12) {
            strokeColorClass = 'stroke-emerald-500';
          } else if (avgRtd >= 8) {
            strokeColorClass = 'stroke-teal-500';
          } else if (avgRtd >= 4) {
            strokeColorClass = 'stroke-amber-500';
          } else {
            strokeColorClass = 'stroke-rose-500';
          }
        } else {
          // Healthy
          if (avgRtd >= 12) {
            strokeColorClass = 'stroke-emerald-500';
          } else {
            strokeColorClass = 'stroke-emerald-400';
          }
        }

        return (
          <div
            key={slot}
            onClick={(e) => {
              e.stopPropagation();
              setActiveActionUnit(eq);
              setQuickActionSlot(slot);
              setQuickActionType('SELECT_ACTION');
              setQInspectRtd1(tyre.rtd_1);
              setQInspectRtd2(tyre.rtd_2 || 0);
              setQInspectRtd3(tyre.rtd_3 || 0);
              setQDemountRtd1(tyre.rtd_1);
              setQDemountRtd2(tyre.rtd_2 || 0);
              setQDemountRtd3(tyre.rtd_3 || 0);
              setQInspectPressure(String(mount?.cold_inflation_pressure || 110));
              setQVisualCondition('GOOD');
              setQDamageType('');
              setQInspectNotes('');
              setQDemountReason('ROTATION');
              setQDemountNextStatus('STOCK');
              setQDemountNotes('');
            }}
            className={`w-[68px] sm:w-[74px] h-[72px] p-1.5 rounded-lg border flex flex-col items-center justify-center transition-all duration-300 relative group z-20 hover:z-50 cursor-pointer hover:scale-105 hover:ring-2 hover:ring-amber-500/50 active:scale-95 ${color}`}
            title={`Slot ${slot}: ${tyre.manufacture} ${tyre.size} (${tyre.pattern}) - Klik untuk Inspeksi/Pelepasan Quick Action`}
          >
            {/* Tyre tread vertical line decoration to represent rugged pattern */}
            <div className="absolute inset-y-0.5 w-[2px] bg-slate-700/60 left-1/2 -translate-x-1/2 pointer-events-none border-dashed border-r border-slate-700/30" />

            {/* Inner text content */}
            <div className="text-center w-full z-10 select-none flex flex-col items-center justify-center h-full">
              <span className="text-[9px] text-amber-400 font-bold block leading-none mb-0.5">{slot}</span>
              <span className="text-[10px] font-mono font-bold block text-slate-100 w-full leading-tight break-words" title={tyre.serial_number}>
                {tyre.serial_number.replace('SN-', '')}
              </span>
              <span className="text-[9px] text-emerald-300 font-bold block leading-none mt-0.5">{avgRtd.toFixed(1)}mm</span>
            </div>

            {/* Tooltip on Hover */}
            <div className={`hidden group-hover:block absolute ${tooltipPositionClass} w-48 bg-slate-950 text-slate-100 text-[10px] rounded-lg p-2.5 shadow-2xl border border-slate-800 z-50 transition-all leading-tight`}>
              <p className="font-bold border-b border-slate-800 pb-1 mb-1 text-center text-amber-500">Rincian Ban - {slot}</p>
              <div className="space-y-1 text-left font-mono">
                <p><span className="text-slate-400">S/N:</span> {tyre.serial_number}</p>
                <p><span className="text-slate-400">Merek:</span> {tyre.manufacture}</p>
                <p><span className="text-slate-400">Ukuran:</span> {tyre.size}</p>
                <p><span className="text-slate-400">Pola/Type:</span> {tyre.pattern} ({tyre.type})</p>
                <p><span className="text-slate-400">OTD (Baru):</span> {otd} mm</p>
                <p><span className="text-slate-400">RTD Groove 1:</span> {tyre.rtd_1} mm</p>
                {tyre.rtd_2 !== undefined && tyre.rtd_2 !== null && <p><span className="text-slate-400">RTD Groove 2:</span> {tyre.rtd_2} mm</p>}
                {tyre.rtd_3 !== undefined && tyre.rtd_3 !== null && <p><span className="text-slate-400">RTD Groove 3:</span> {tyre.rtd_3} mm</p>}
                <p className="border-t border-slate-800 pt-1 font-bold text-amber-400"><span className="text-slate-400">RTD Rata-rata:</span> {avgRtd.toFixed(1)} mm</p>
                {mount && (
                  <>
                    <p><span className="text-slate-400">Tekanan:</span> {mount.cold_inflation_pressure} PSI</p>
                    <p><span className="text-slate-400">Tgl Pasang:</span> {mount.mounting_date}</p>
                  </>
                )}
                <p className="mt-1 border-t border-slate-800 pt-1 text-center font-bold text-[8px] text-slate-300">
                  Status: {label}
                </p>
                <p className="mt-1 border-t border-dashed border-slate-800 pt-1 text-center text-amber-400 text-[8px] uppercase">
                  Klik untuk aksi cepat
                </p>
              </div>
            </div>
          </div>
        );
      } else {
        return (
          <div
            key={slot}
            onClick={(e) => {
              e.stopPropagation();
              setActiveActionUnit(eq);
              setQuickActionSlot(slot);
              setQuickActionType('MOUNT');
              setQMountSearchQuery('');
              setSelectedWOIdForQuickMount('');
              setQTransactionDate(new Date().toISOString().split('T')[0]);
              // Find the first available stock tyre for the current site to preselect
              const availableInSite = tyres.filter(t => t.status === 'STOCK' && t.site_id === eq.site_id);
              if (availableInSite.length > 0) {
                const targetT = availableInSite[0];
                setQMountTyreSN(targetT.serial_number);
                setQMountRtd1(targetT.rtd_1);
                setQMountRtd2(targetT.rtd_2 || 0);
                setQMountRtd3(targetT.rtd_3 || 0);
              } else {
                setQMountTyreSN('');
                setQMountRtd1(0);
                setQMountRtd2(0);
                setQMountRtd3(0);
              }
              setQMountPressure('110');
              setQMountNotes('');
            }}
            className="w-[68px] sm:w-[74px] h-[72px] rounded-lg border-2 border-dashed border-slate-350 bg-slate-100/70 hover:bg-slate-200/50 hover:border-slate-400 flex flex-col items-center justify-center transition-all cursor-pointer relative z-20 hover:scale-105 active:scale-95"
            title={`Slot ${slot} Kosong - Klik untuk melakukan mounting ban cepat`}
          >
            <span className="text-[9px] font-bold text-slate-500 block leading-tight">{slot}</span>
            <span className="text-[14px] text-slate-400 font-bold block mt-0.5 leading-none">+</span>
            <span className="text-[7px] text-slate-400 font-bold tracking-tighter uppercase font-mono mt-1">KOSONG</span>
          </div>
        );
      }
    };

    return (
      <div className="bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-slate-800 rounded-2xl p-5 space-y-6 text-slate-205 shadow-xl max-w-sm mx-auto relative overflow-hidden">
        {/* Sleek Grid/Lines Graphic Background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:24px_24px] opacity-15" />

        {/* Header Truck Type info */}
        <div className="text-center relative z-10 border-b border-slate-800 pb-3">
          <span className="text-[10px] uppercase font-bold tracking-widest text-amber-500 font-mono">
            {truckTypeName}
          </span>
          <h4 className="text-sm font-black text-slate-100 mt-0.5 tracking-tight font-sans">
            Skema Rangka Axle & Sasis ({eq.unit_number})
          </h4>
          <div className="flex justify-center gap-4 mt-2 text-[8px] font-mono text-slate-400">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded bg-emerald-500 block border border-emerald-400" /> Sehat (Healthy)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded bg-amber-500 block border border-amber-400" /> Batas Warning
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded bg-rose-500 block border border-rose-400 animate-pulse" /> Batas Kritis (Scrap)
            </span>
          </div>
        </div>

        {/* Cab / Front Engine representation */}
        {(!isCombinedPart || isCombinedPart === 'head') ? (
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-24 h-12 bg-slate-800/80 border-2 border-slate-700 rounded-xl relative shadow-md flex flex-col items-center justify-end pb-1.5">
              {/* Front windshield line - perfectly centered horizontal */}
              <div className="w-20 h-2 bg-slate-950/90 rounded-sm absolute top-1.5 left-1/2 transform -translate-x-1/2 border border-slate-800" />
              <div className="flex flex-col items-center justify-center leading-none">
                <span className="text-[9px] font-black text-slate-300 font-mono tracking-wider drop-shadow">
                  KABIN DEPAN
                </span>
                <span className="text-[8px] font-bold text-slate-400 font-mono tracking-wider drop-shadow mt-0.5">
                  ({eq.unit_number})
                </span>
              </div>
              {/* Grill mesh - perfectly centered horizontal */}
              <div className="w-6 h-1 bg-slate-900 rounded-b absolute -top-0.5 left-1/2 transform -translate-x-1/2 border-t border-slate-600" />
            </div>
            {/* Exhaust or antenna decoration */}
            <div className="w-1.5 h-6 bg-slate-700/80 absolute -top-5 left-1/3 rounded-t border-r border-slate-600" title="Knalpot/Exhaust" />
          </div>
        ) : (
          <div className="relative z-10 flex flex-col items-center -mt-3">
            <div className="w-28 h-6 bg-slate-800/85 border border-slate-700 rounded-b-md flex items-center justify-center shadow-inner">
              <span className="text-[7.5px] uppercase font-bold text-amber-500 font-mono tracking-wider">🔗 LINK SEBUT GANDENG ({eq.unit_number})</span>
            </div>
          </div>
        )}

        {/* Inner Chassis Layout */}
        <div className="relative z-10 py-2 space-y-9 px-4">
          {/* Central Structural Spine (Main Chassis Steel Frame) */}
          <div className="absolute left-1/2 top-0 bottom-0 w-3 bg-gradient-to-r from-slate-700 via-slate-800 to-slate-900 transform -translate-x-1/2 rounded shadow-inner border-x border-slate-600 flex flex-col justify-around py-4 opacity-90 z-0">
            {/* Mechanical bolt rivets drawn on the chassis center */}
            <div className="w-1.5 h-1.5 rounded-full bg-slate-950 mx-auto" />
            <div className="w-1.5 h-1.5 rounded-full bg-slate-950 mx-auto" />
            <div className="w-1.5 h-1.5 rounded-full bg-slate-950 mx-auto" />
            <div className="w-1.5 h-1.5 rounded-full bg-slate-950 mx-auto" />
          </div>

          {axles.map((axle, index) => {
            const isDrive = axle.type === 'drive';

            return (
              <div key={index} className="relative flex flex-col items-center w-full select-none z-10 hover:z-30">
                {/* Visual Horizontal Metal Axle Hub Connecting Bars */}
                <div className="absolute w-[65%] h-3 bg-gradient-to-b from-slate-800 to-slate-900 border border-slate-700 top-1/2 -translate-y-1/2 z-0 rounded-sm shadow-md" />

                {/* Differential Gearbox casing at center of drive/tandem axles */}
                {isDrive && (
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-950 border-2 border-slate-700 flex items-center justify-center shadow-lg z-10">
                    <div className="w-2.5 h-2.5 rounded-full bg-slate-800 border border-slate-600 animate-pulse" />
                  </div>
                )}

                {/* Left Wheels and Right Wheels layout */}
                <div className="w-full flex justify-between items-center relative z-10">
                  {/* Left Side Tires (reverse order so outer is on outside, i.e. leftmost) */}
                  <div className="flex flex-col items-end justify-center w-[42%] pr-2">
                    <div className="flex gap-1 justify-end relative">
                      {axle.left.slice().reverse().map((slot) => renderTyreElement(slot, true))}
                      {axle.left.length > 1 && getDualPairWarnings(axle.left).length > 0 && (
                        <div className="absolute -top-1.5 -right-1.5 flex gap-1 z-30">
                          {getDualPairWarnings(axle.left).some(w => w.type === 'CRITICAL') ? (
                            <div className="group relative">
                              <span className="flex items-center justify-center w-4 h-4 bg-rose-600 text-white rounded-full text-[10px] font-bold shadow cursor-help ring-2 ring-slate-900 animate-pulse">!</span>
                              <div className="hidden group-hover:block absolute bottom-full mb-1 right-0 w-32 bg-slate-800 text-white text-[8px] p-1.5 rounded shadow-xl border border-slate-700 z-50">
                                {getDualPairWarnings(axle.left).map((w, i) => <div key={i} className={w.type === 'CRITICAL' ? 'text-rose-400' : 'text-amber-400'}>• {w.msg}</div>)}
                              </div>
                            </div>
                          ) : (
                            <div className="group relative">
                              <span className="flex items-center justify-center w-4 h-4 bg-amber-500 text-slate-900 rounded-full text-[10px] font-bold shadow cursor-help ring-2 ring-slate-900">!</span>
                              <div className="hidden group-hover:block absolute bottom-full mb-1 right-0 w-32 bg-slate-800 text-white text-[8px] p-1.5 rounded shadow-xl border border-slate-700 z-50">
                                {getDualPairWarnings(axle.left).map((w, i) => <div key={i} className={w.type === 'CRITICAL' ? 'text-rose-400' : 'text-amber-400'}>• {w.msg}</div>)}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Centered Sumbu Axle Indicator badge */}
                  <div className="w-11 text-center bg-slate-950/90 border border-slate-800 rounded px-1 py-0.5 text-[7px] font-bold text-slate-400 font-mono uppercase shadow z-10 leading-none">
                    Axle {index + 1}
                  </div>

                  {/* Right Side Tires (outermost is rightmost, i.e., last element) */}
                  <div className="flex flex-col items-start justify-center w-[42%] pl-2">
                    <div className="flex gap-1 justify-start relative">
                      {axle.right.map((slot) => renderTyreElement(slot, false))}
                      {axle.right.length > 1 && getDualPairWarnings(axle.right).length > 0 && (
                        <div className="absolute -top-1.5 -left-1.5 flex gap-1 z-30">
                          {getDualPairWarnings(axle.right).some(w => w.type === 'CRITICAL') ? (
                            <div className="group relative">
                              <span className="flex items-center justify-center w-4 h-4 bg-rose-600 text-white rounded-full text-[10px] font-bold shadow cursor-help ring-2 ring-slate-900 animate-pulse">!</span>
                              <div className="hidden group-hover:block absolute bottom-full mb-1 left-0 w-32 bg-slate-800 text-white text-[8px] p-1.5 rounded shadow-xl border border-slate-700 z-50">
                                {getDualPairWarnings(axle.right).map((w, i) => <div key={i} className={w.type === 'CRITICAL' ? 'text-rose-400' : 'text-amber-400'}>• {w.msg}</div>)}
                              </div>
                            </div>
                          ) : (
                            <div className="group relative">
                              <span className="flex items-center justify-center w-4 h-4 bg-amber-500 text-slate-900 rounded-full text-[10px] font-bold shadow cursor-help ring-2 ring-slate-900">!</span>
                              <div className="hidden group-hover:block absolute bottom-full mb-1 left-0 w-32 bg-slate-800 text-white text-[8px] p-1.5 rounded shadow-xl border border-slate-700 z-50">
                                {getDualPairWarnings(axle.right).map((w, i) => <div key={i} className={w.type === 'CRITICAL' ? 'text-rose-400' : 'text-amber-400'}>• {w.msg}</div>)}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Back Frame Bumper Plate / Mudflap */}
        {(!isCombinedPart || isCombinedPart === 'trailer') ? (
          <div className="relative z-10 flex justify-between items-center border-t border-slate-800/80 pt-3">
            <div className="text-[8px] font-mono text-slate-500 uppercase tracking-tighter">
              Unit: <span className="text-amber-500 font-bold">{eq.unit_number}</span> ({eq.unit_type})
            </div>
            {/* Calculate unit health status */}
            {(() => {
              const allTyres = activeMounts.filter(m => m.equipment_id === eq.id).map(m => tyres.find(t => t.serial_number === m.tyre_id && t.status === 'MOUNTED')).filter(Boolean) as Tyre[];
              const statuses = allTyres.map(t => getTyreWearStatus(t));
              const isCritical = statuses.some(s => s.label.includes('CRITICAL'));
              const isWarning = statuses.some(s => s.label.includes('WARNING'));
              let tailLightClass = 'bg-emerald-500'; // Healthy
              if (isCritical) {
                tailLightClass = 'bg-rose-600 animate-pulse';
              } else if (isWarning) {
                tailLightClass = 'bg-amber-500';
              }
              return (
                <div className="flex gap-1 text-[8px] font-bold mr-1">
                  <span className={`w-6 h-2 rounded-sm ${tailLightClass}`} title="Tail Light Left" />
                  <span className={`w-6 h-2 rounded-sm ${tailLightClass}`} title="Tail Light Right" />
                </div>
              );
            })()}
          </div>
        ) : (
          <div className="relative z-10 border-t border-dashed border-slate-850 pt-2 flex flex-col items-center">
            {/* Visual coupling pin */}
            <div className="w-5 h-5 rounded-full bg-slate-950 border-2 border-slate-700 flex items-center justify-center shadow-lg">
              <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            </div>
            <span className="text-[7.5px] font-bold text-amber-500 font-mono mt-1 uppercase">COUPLING CONNECTOR</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div id="equipment-mgmt" className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Truck className="h-5.5 w-5.5 text-amber-500" />
            Master Unit Alat Berat (Equipment)
          </h1>
          <p className="text-xs text-slate-400 font-medium font-sans">
            Konfigurasi armada per site, layout ban bawaan pabrik, dan batas odometer meteran.
          </p>
        </div>

        {/* Create Equipment Button */}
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
          Registrasi Unit Baru
        </button>
      </div>

      {/* Equipment Add Form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm animate-fade-in space-y-4">
          <h3 className="text-sm font-bold text-slate-700 uppercase tracking-widest border-b border-slate-100 pb-2">
            Registrasi Alat Berat / Equipment
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Tanggal Data (Registrasi) *</label>
              <input
                type="date"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                required
              />
              <p className="text-[9px] text-slate-500 mt-0.5">Dapat diubah untuk keperluan backdate data historis.</p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Nomor Unit / Kode Lambung *</label>
              <input
                type="text"
                value={unitNumber}
                onChange={(e) => setUnitNumber(e.target.value)}
                placeholder="cth: DT-102, ADT-024"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Tipe Unit Tambang *</label>
              <select
                value={unitType}
                onChange={(e) => setUnitType(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
              >
                <option value="Rigid Dump Truck">Rigid Dump Truck (Heavy)</option>
                <option value="Articulated Dump Truck">Articulated Dump Truck (Muck)</option>
                <option value="Excavator">Excavator / Shovel loader</option>
                <option value="Grader">Motor Grader</option>
                <option value="Other">Lainnya</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Penempatan Site Pertambangan *</label>
              <select
                value={siteId}
                onChange={(e) => setSiteId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                required
              >
                <option value="">-- Pilih Site Pemilik --</option>
                {allowedSites.map((site) => (
                  <option key={site.id} value={site.id}>{site.name} ({site.code})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Merek Pabrikan Rangka *</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="cth: Caterpillar, Caterpillar"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Model Unit Konstruksi *</label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="cth: 777D, HD785-7"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Tahun Perakitan Unit</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Toleransi Beda RTD Dual (mm)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={rtdToleranceDual}
                onChange={(e) => setRtdToleranceDual(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                required
              />
            </div>

            {/* Satuan Masa Pakai Tracker */}
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Satuan Pengukur Masa Pakai *</label>
              <div className="flex gap-4 mt-1.5">
                <label className="text-xs flex items-center gap-1.5 cursor-pointer font-semibold text-slate-600">
                  <input
                    type="checkbox"
                    checked={useKM}
                    onChange={(e) => setUseKM(e.target.checked)}
                    className="accent-amber-500 rounded h-3.5 w-3.5 cursor-pointer"
                  />
                  KM (Kilometer Odometer)
                </label>
                <label className="text-xs flex items-center gap-1.5 cursor-pointer font-semibold text-slate-600">
                  <input
                    type="checkbox"
                    checked={useHM}
                    onChange={(e) => setUseHM(e.target.checked)}
                    className="accent-amber-500 rounded h-3.5 w-3.5 cursor-pointer"
                  />
                  HM (Hour Meter Rangka)
                </label>
              </div>
            </div>
          </div>

          {/* DYNAMIC CHASSIS BUILDER SECTION */}
          <div className="border border-slate-200 rounded-xl p-4.5 bg-slate-50/50 space-y-4">
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">🛠️ Konfigurator Skema Sasis & Axle Roda</h4>
              <p className="text-[11px] text-slate-500">Tentukan tipe sasis penggerak (HEAD atau TRAILER) dan total roda secara interaktif.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left Side: Setup Kategori & Template */}
              <div className="lg:col-span-7 space-y-4">
                {/* 1. Kategori Unit (Prefix) */}
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-2 uppercase tracking-wide">1. Pilih Kategori & Prefiks Roda</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Head Card */}
                    <button
                      type="button"
                      onClick={() => {
                        handleTogglePrefix('H');
                        setUnitType('Rigid Dump Truck');
                      }}
                      className={`flex items-start gap-3.5 p-3.5 rounded-xl border text-left cursor-pointer transition-all duration-250 ${
                        positionPrefix === 'H'
                          ? 'border-amber-500 bg-amber-50/20 ring-2 ring-amber-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className={`p-2.2 rounded-lg ${positionPrefix === 'H' ? 'bg-amber-500 text-slate-950' : 'bg-slate-100 text-slate-500'}`}>
                        <Truck className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800 uppercase">HEAD / PRIME MOVER</div>
                        <div className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">Unit penggerak rigid dumper (Prefiks: <span className="font-mono font-bold text-amber-600 bg-amber-50 px-1 rounded">H1-{`H${tyreCount}`}</span>)</div>
                      </div>
                    </button>

                    {/* Trailer Card */}
                    <button
                      type="button"
                      onClick={() => {
                        handleTogglePrefix('T');
                        setUnitType('Other');
                      }}
                      className={`flex items-start gap-3.5 p-3.5 rounded-xl border text-left cursor-pointer transition-all duration-250 ${
                        positionPrefix === 'T'
                          ? 'border-amber-500 bg-amber-50/20 ring-2 ring-amber-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className={`p-2.2 rounded-lg ${positionPrefix === 'T' ? 'bg-amber-500 text-slate-950' : 'bg-slate-100 text-slate-500'}`}>
                        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <rect width="18" height="10" x="3" y="6" rx="2" />
                          <circle cx="7" cy="20" r="2" />
                          <circle cx="17" cy="20" r="2" />
                        </svg>
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800 uppercase">TRAILER / VESSEL EKOR</div>
                        <div className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">Sasis atau vessel gandeng (Prefiks: <span className="font-mono font-bold text-amber-600 bg-amber-50 px-1 rounded">T1-{`T${tyreCount}`}</span>)</div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* 2. Template Rangka / Sasis (Tyre Count) */}
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-2 uppercase tracking-wide">2. Pilih Konfigurasi Jumlah Sumbu Ban</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {[
                      { count: 4, name: '4 Roda', desc: 'Single Steer + Single Aux', sub: 'Model Rigid / Grader' },
                      { count: 6, name: '6 Roda', desc: 'Single Steer + Ganda Driver', sub: 'Muck/Standard HD' },
                      { count: 8, name: '8 Roda', desc: 'Dual Steer + Ganda Driver', sub: 'Trintin / Loaders' },
                      { count: 10, name: '10 Roda', desc: 'Single Steer + Dual Tandem', sub: 'Truk Tronton Cargo' },
                      { count: 12, name: '12 Roda', desc: 'Dual Steer + Dual Tandem', sub: 'Trinton Multiaxle' }
                    ].map((tpl) => (
                      <button
                        type="button"
                        key={tpl.count}
                        onClick={() => handleSelectTemplate(tpl.count)}
                        className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all duration-200 ${
                          tyreCount === tpl.count
                            ? 'border-amber-500 bg-amber-50/10 ring-2 ring-amber-500/20'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between pointer-events-none">
                          <span className="text-xs font-bold text-slate-800">{tpl.name}</span>
                          <span className="font-mono font-bold text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-md">
                            {tpl.count} R
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 mt-1 pointer-events-none line-clamp-1">{tpl.desc}</div>
                        <div className="text-[9px] text-slate-400 font-medium pointer-events-none line-clamp-1">{tpl.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Interactive Axles Customizer Rows */}
                <div className="mt-4 bg-white p-3.5 rounded-xl border border-slate-250 shadow-sm space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">⚙️ Konstruksi Sumbu Roda Tambang</span>
                      <span className="text-[10px] text-slate-400">Atur tipe ban (Tunggal/Ganda) atau tambah/hapus sumbu di sasis secara fleksibel.</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddAxle}
                      className="px-2.5 py-1 bg-slate-900 text-[10.5px] text-amber-500 hover:bg-slate-850 font-bold rounded-lg flex items-center gap-1 hover:scale-105 active:scale-95 transition cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Sumbu Baru
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-[190px] overflow-y-auto pr-1">
                    {customAxles.map((ax, idx) => {
                      const isSingle = ax.type === 'single';
                      return (
                        <div key={ax.id} className="flex items-center justify-between bg-slate-50 border border-slate-200 p-2 rounded-lg gap-3">
                          <div className="text-[11px] font-bold text-slate-700">
                            Sumbu {idx + 1}
                          </div>
                          
                          {/* Type toggles */}
                          <div className="flex bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold border border-slate-200">
                            <button
                              type="button"
                              onClick={() => handleToggleAxleType(ax.id, 'single')}
                              className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                                isSingle
                                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              Tunggal (2 Ban)
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleAxleType(ax.id, 'double')}
                              className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                                !isSingle
                                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              Ganda (4 Ban)
                            </button>
                          </div>

                          {/* Delete Axle Icon */}
                          <button
                            type="button"
                            onClick={() => handleRemoveAxle(ax.id)}
                            className="p-1 px-2 bg-rose-50 text-rose-500 hover:bg-rose-100 hover:text-rose-600 rounded-md border border-rose-100 cursor-pointer hover:scale-105"
                            title="Hapus Sumbu ini dari Sasis"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Info Card */}
                <div className="text-[11px] bg-amber-50/80 border border-amber-200/60 p-3 rounded-lg text-amber-850 leading-relaxed font-sans">
                  <strong>💡 Tips Visual & Akurasi Transaksi:</strong>
                  <p className="mt-0.5 text-slate-600">
                    Sumbu ban akan didaftarkan secara urut sesuai kode prefiks (<span className="font-mono font-bold text-amber-700 bg-white/70 px-0.5 rounded">{positionPrefix}1, {positionPrefix}2</span> dst). Layout ini langsung digunakan untuk operasi Swap Ekor, inspeksi, dan mutasi ban di dashboard utama secara presisi.
                  </p>
                </div>
              </div>

              {/* Right Side: Visual Interactive Sasis Preview Panel */}
              <div className="lg:col-span-5 flex flex-col justify-between bg-slate-900 border border-slate-950 p-4 rounded-xl shadow-inner min-h-[340px]">
                <div className="text-center">
                  <div className="flex items-center justify-between border-b border-rose-50/10 pb-2 mb-3">
                    <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">Live Sasis Blueprint</span>
                    <span className="text-[11px] font-bold text-amber-500 font-mono">
                      {positionPrefix === 'H' ? '🏷️ HEAD' : '🏷️ TRAILER'} (PREVIEW {tyreCount} R)
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 italic mb-2">
                    * Klik roda mana saja untuk rolling skema tipe sumbu *
                  </p>
                </div>

                {/* The Interactive Visual Sasis Drawer */}
                <div className="relative w-full max-w-[240px] mx-auto py-5 flex flex-col justify-center items-center flex-1">
                  {/* Vertical Chassis Metal Frame Line */}
                  <div className="absolute inset-y-0 w-8 bg-slate-800 border-x border-slate-700 shadow-md flex flex-col justify-between p-0.5 rounded-sm">
                    <div className="h-4 w-full border-b border-slate-600 bg-slate-755-10" />
                    <div className="flex-1 w-full border-y border-dashed border-slate-600 bg-slate-800/20" />
                    <div className="h-4 w-full border-t border-slate-600 bg-slate-755-10" />
                  </div>

                  {/* Axles Layout Drawer logic mapping */}
                  <div className="w-full relative z-10 space-y-6">
                    {(() => {
                      const p = positionPrefix;
                      let count = 1;

                      const formAxles = customAxles.map((ax, idx) => {
                        if (ax.type === 'single') {
                          const left = [`${p}${count}`];
                          const right = [`${p}${count + 1}`];
                          count += 2;
                          return {
                            name: `Sumbu ${idx + 1} (Tunggal)`,
                            left,
                            right
                          };
                        } else {
                          const left = [`${p}${count}`, `${p}${count + 1}`];
                          const right = [`${p}${count + 2}`, `${p}${count + 3}`];
                          count += 4;
                          return {
                            name: `Sumbu ${idx + 1} (Ganda)`,
                            left,
                            right
                          };
                        }
                      });

                      return formAxles.map((ax, idx) => (
                        <div key={idx} className="relative flex items-center justify-between px-2">
                          <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-[110px] h-[3px] bg-slate-700 pointer-events-none" />

                          {/* Left Wheels */}
                          <div className="flex gap-1.5 items-center">
                            {ax.left.map((w) => (
                              <button
                                type="button"
                                key={w}
                                title="Klik untuk rolling tipe sumbu ini"
                                onClick={() => {
                                  const targetId = customAxles[idx]?.id;
                                  if (targetId) {
                                    const currentType = customAxles[idx].type;
                                    handleToggleAxleType(targetId, currentType === 'single' ? 'double' : 'single');
                                  }
                                }}
                                className="w-[28px] h-[44px] rounded bg-amber-500 hover:bg-amber-400 border border-amber-300 flex flex-col justify-between items-center py-1 transition-all duration-200 hover:scale-[1.12] active:scale-95 shadow-lg shadow-amber-950/40 cursor-pointer"
                              >
                                <span className="text-[8px] bg-slate-900 px-0.5 rounded text-amber-500 font-mono font-bold leading-none">{w}</span>
                                <div className="w-[18px] h-[1px] border-t border-slate-900 border-dotted" />
                                <div className="w-[18px] h-[1px] border-t border-slate-900 border-dotted" />
                                <div className="w-[18px] h-[1px] border-t border-slate-900 border-dotted" />
                              </button>
                            ))}
                          </div>

                          {/* Axle Number Badge */}
                          <div className="w-5 h-5 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-[8px] text-slate-300 font-bold font-mono pointer-events-none z-10">
                            A{idx + 1}
                          </div>

                          {/* Right Wheels */}
                          <div className="flex gap-1.5 items-center">
                            {ax.right.map((w) => (
                              <button
                                type="button"
                                key={w}
                                title="Klik untuk rolling tipe sumbu ini"
                                onClick={() => {
                                  const targetId = customAxles[idx]?.id;
                                  if (targetId) {
                                    const currentType = customAxles[idx].type;
                                    handleToggleAxleType(targetId, currentType === 'single' ? 'double' : 'single');
                                  }
                                }}
                                className="w-[28px] h-[44px] rounded bg-amber-500 hover:bg-amber-400 border border-amber-300 flex flex-col justify-between items-center py-1 transition-all duration-200 hover:scale-[1.12] active:scale-95 shadow-lg shadow-amber-950/40 cursor-pointer"
                              >
                                <span className="text-[8px] bg-slate-900 px-0.5 rounded text-amber-500 font-mono font-bold leading-none">{w}</span>
                                <div className="w-[18px] h-[1px] border-t border-slate-900 border-dotted" />
                                <div className="w-[18px] h-[1px] border-t border-slate-900 border-dotted" />
                                <div className="w-[18px] h-[1px] border-t border-slate-900 border-dotted" />
                              </button>
                            ))}
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                </div>

                <div className="border-t border-slate-800/80 pt-2 flex justify-between text-[11px] font-mono text-slate-400">
                  <span>Sumbu Sasis: {customAxles.length} Axles</span>
                  <span className="text-amber-500 font-bold">{tyreCount} POSISI BAN</span>
                </div>
              </div>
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
              Registrasikan Rangka
            </button>
          </div>
        </form>
      )}

      {/* Tabs */}
      <div className="flex bg-slate-100 p-1.5 rounded-xl w-full sm:w-fit shadow-inner">
        <button
          onClick={() => setActiveTab('LIST')}
          className={`px-4 py-2 flex items-center gap-2 text-xs font-semibold rounded-lg transition-all ${
            activeTab === 'LIST' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Truck className="h-4 w-4" />
          Daftar Unit Aktif
        </button>
        <button
          onClick={() => setActiveTab('UNIFORMITY')}
          className={`px-4 py-2 flex items-center gap-2 text-xs font-semibold rounded-lg transition-all ${
            activeTab === 'UNIFORMITY' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Activity className="h-4 w-4" />
          Laporan Standarisasi Ban
        </button>
      </div>

      {activeTab === 'LIST' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Table List of Machinery */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="p-4 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-widest flex items-center justify-between">
            <span>Daftar Armada Tambang Aktif ({finalEquipment.length})</span>
            <span className="text-[10px] font-mono lowercase tracking-normal">Filter: site scope</span>
          </div>

          {/* Local machinery list search input */}
          <div className="p-3 bg-slate-50/50 border-b border-slate-200 flex items-center gap-3">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Cari No. Lambung, kualifikasi, merek model..."
                value={machinerySearch}
                onChange={(e) => setMachinerySearch(e.target.value)}
                className="w-full bg-white border border-slate-200 text-slate-800 text-xs rounded-lg pl-8.5 pr-8 py-1.5 focus:ring-1 focus:outline-none focus:border-amber-500 font-medium"
              />
              <div className="absolute left-2.5 top-2 text-slate-400">
                <Search className="h-3.5 w-3.5" />
              </div>
              {machinerySearch && (
                <button
                  type="button"
                  onClick={() => setMachinerySearch('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-650 transition text-xs font-bold"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                  <th className="py-2.5 px-4">No. Lambung / Tipe</th>
                  <th className="py-2.5 px-4">Spesifikasi Merek</th>
                  <th className="py-2.5 px-4">Penempatan Site</th>
                  <th className="py-2.5 text-center px-4">Odometer</th>
                  <th className="py-2.5 text-center px-4">Roda</th>
                  <th className="py-2.5 text-right px-4">Review Rangka</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {finalEquipment.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400 font-medium">
                      Site ini tidak memiliki registered machinery.
                    </td>
                  </tr>
                ) : (
                  finalEquipment.map((eq) => (
                    <tr key={eq.id} className="hover:bg-slate-50/30">
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-800 text-sm leading-tight">{eq.unit_number}</div>
                        <span className="text-[10px] text-slate-400 font-mono tracking-tight">{eq.unit_type}</span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-semibold text-slate-705">{eq.brand}</div>
                        <span className="text-[10px] text-slate-400 font-mono uppercase">{eq.model} ({eq.year || '2026'})</span>
                      </td>
                      <td className="py-4 px-4 text-xs font-medium text-slate-600">
                        {getSiteName(eq.site_id)}
                      </td>
                      <td className="py-4 px-4 text-center font-mono space-y-0.5">
                        {eq.lifetime_tracking.includes('KM') && (
                          <div className="text-xs text-slate-805 font-bold">
                            🚗 {eq.current_km.toLocaleString()} KM
                          </div>
                        )}
                        {eq.lifetime_tracking.includes('HM') && (
                          <div className="text-[10px] text-slate-400 font-semibold">
                            ⏱️ {eq.current_hm.toLocaleString()} HM
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className="bg-slate-150 border border-slate-200 text-slate-700 text-xs font-mono font-bold px-2 py-0.5 rounded">
                          {eq.tyre_count} ({eq.position_prefix})
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(eq)}
                          className="px-2.5 py-1 border border-slate-205 text-[10px] font-bold text-indigo-650 hover:bg-indigo-50 hover:border-indigo-200 rounded transition inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3 text-indigo-500" />
                          Edit
                        </button>
                        <button
                          onClick={() => setInspectingUnit(eq)}
                          className="px-2.5 py-1 border border-slate-205 text-[10px] font-bold text-slate-650 hover:bg-slate-50 rounded transition inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="h-3 w-3" />
                          Plot Axles
                        </button>
                         <button
                           type="button"
                           onClick={() => {
                             // Relational integrity checks
                             const activelyMounted = tyres.filter(t => t.status === 'MOUNTED' && mountings.some(m => m.equipment_id === eq.id && m.tyre_id === t.serial_number && !m.is_archived));
                             const relatedMountings = mountings.filter(m => m.equipment_id === eq.id);
                             const relatedWorkOrders = workOrders?.filter(wo => wo.equipment_id === eq.id) || [];

                             if (activelyMounted.length > 0) {
                               alert(`Unit ${eq.unit_number} tidak dapat diarsipkan/dihapus karena masih memiliki ${activelyMounted.length} ban yang aktif terpasang di sistem. Silakan lakukan pelepasan ban (Demounting) terlebih dahulu.`);
                               return;
                             }

                             const totalTrans = relatedMountings.length + relatedWorkOrders.length;
                             if (totalTrans > 0) {
                               let explanation = `Unit ${eq.unit_number} tidak dapat diarsipkan/dihapus karena sudah memiliki riwayat transaksi aktif berikut:\n`;
                               if (relatedMountings.length > 0) explanation += `- ${relatedMountings.length}x Riwayat Pemasangan/Pelepasan ban (Mounting)\n`;
                               if (relatedWorkOrders.length > 0) explanation += `- ${relatedWorkOrders.length}x Surat Perintah Kerja (SPK) terkait\n`;
                               
                               explanation += `\nMenghapus unit ini sekarang akan merusak keutuhan riwayat / historikal sistem.`;
                               alert(explanation);
                               return;
                             }

                             if (window.confirm(`Apakah Anda yakin ingin menghapus / mengarsipkan unit Master ${eq.unit_number}?\n\nUnit ini akan dipindahkan ke menu 'Data Arsip (ARCHIVED)' dan dapat dipulihkan sewaktu-waktu.`)) {
                               onUpdateEquipment(equipment.map(e => e.id === eq.id ? { ...e, is_archived: true } : e));
                             }
                           }}
                           className="px-2 py-1 border border-rose-100 hover:border-rose-300 bg-rose-50 text-rose-600 hover:text-white hover:bg-rose-500 rounded transition font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer"
                           title="Soft-Delete / Arsipkan Unit"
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
        </div>

        {/* Live Plotting Wheel Blueprint */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 pb-2 border-b border-slate-150 flex items-center justify-between">
            <span>Visualisasi Axle & Posisi Ban</span>
            {inspectingUnit && (
              <span className="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded text-[10px] uppercase font-mono font-bold">
                {inspectingUnit.unit_number} Blueprint
              </span>
            )}
          </h3>

          {inspectingUnit ? (
            <div className="space-y-4">
              <div className="text-xs font-semibold text-slate-700 flex justify-between">
                <div>Plotting Roda untuk Unit: <span className="font-bold text-amber-600">{inspectingUnit.unit_number}</span> ({inspectingUnit.brand} {inspectingUnit.model})</div>
                <div className="text-right text-[10px] text-slate-500 font-normal">
                  Terdaftar: <span className="font-mono">{new Date(inspectingUnit.created_at).toLocaleString('id-ID')}</span>
                </div>
              </div>

              {/* Odometer virtual offset overview card */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wide">
                    <Gauge className="h-4 w-4 text-slate-500" />
                    <span>Metrik Odometer & Hourmeter (Virtual)</span>
                  </div>
                  {currentUser?.role === 'super_admin' ? (
                    <span className="text-[9px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide">Super Admin Access</span>
                  ) : (
                    <span className="text-[9px] bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide font-mono">Read Only</span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* KM metrics Column */}
                  {inspectingUnit.lifetime_tracking.includes('KM') && (
                    <div className="bg-white border border-slate-150 p-3 rounded-lg space-y-2">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Odometer (Jarak KM)</div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between text-slate-600">
                          <span>Fisik Alat:</span>
                          <span className="font-mono font-semibold">{(inspectingUnit.current_km || 0).toLocaleString()} KM</span>
                        </div>
                        <div className="flex justify-between text-indigo-600 font-semibold text-[11px]">
                          <span>Tabungan Offset:</span>
                          <span className="font-mono">+{ (inspectingUnit.total_offset_km || 0).toLocaleString() } KM</span>
                        </div>
                        <div className="border-t border-slate-100 pt-1.5 flex justify-between font-bold text-slate-800 text-sm">
                          <span>Nilai Virtual:</span>
                          <span className="font-mono text-amber-600">{( (inspectingUnit.current_km || 0) + (inspectingUnit.total_offset_km || 0) ).toLocaleString()} KM</span>
                        </div>
                      </div>
                      
                      {(currentUser?.role === 'super_admin' || currentUser?.role === 'company_admin' || currentUser?.role === 'site_admin') && (
                        <button
                          onClick={() => handleOpenResetModal('KM')}
                          className="w-full mt-2.5 py-1 text-[10px] bg-amber-500/10 border border-amber-500 text-amber-700 hover:bg-amber-500 hover:text-white rounded font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Gauge className="h-3 w-3" />
                          Reset Odometer KM
                        </button>
                      )}
                    </div>
                  )}

                  {/* HM metrics Column */}
                  {inspectingUnit.lifetime_tracking.includes('HM') && (
                    <div className="bg-white border border-slate-150 p-3 rounded-lg space-y-2">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Hourmeter (Waktu HM)</div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between text-slate-600">
                          <span>Fisik Alat:</span>
                          <span className="font-mono font-semibold">{(inspectingUnit.current_hm || 0).toLocaleString()} HM</span>
                        </div>
                        <div className="flex justify-between text-indigo-600 font-semibold text-[11px]">
                          <span>Tabungan Offset:</span>
                          <span className="font-mono">+{ (inspectingUnit.total_offset_hm || 0).toLocaleString() } HM</span>
                        </div>
                        <div className="border-t border-slate-100 pt-1.5 flex justify-between font-bold text-slate-800 text-sm">
                          <span>Nilai Virtual:</span>
                          <span className="font-mono text-amber-600">{( (inspectingUnit.current_hm || 0) + (inspectingUnit.total_offset_hm || 0) ).toLocaleString()} HM</span>
                        </div>
                      </div>

                      {(currentUser?.role === 'super_admin' || currentUser?.role === 'company_admin' || currentUser?.role === 'site_admin') && (
                        <button
                          onClick={() => handleOpenResetModal('HM')}
                          className="w-full mt-2.5 py-1 text-[10px] bg-amber-500/10 border border-amber-500 text-amber-700 hover:bg-amber-500 hover:text-white rounded font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Gauge className="h-3 w-3" />
                          Reset Hourmeter HM
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {!(currentUser?.role === 'super_admin' || currentUser?.role === 'company_admin' || currentUser?.role === 'site_admin') && (
                  <p className="text-[9px] text-slate-400 italic text-center">
                    Kontrol Reset fisik hanya dapat diakses oleh peran Super Admin, Company Admin, atau Site Admin.
                  </p>
                )}
              </div>

              {/* Direct Update HM & KM Panel */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wide">
                  <Gauge className="h-4 w-4 text-amber-500" />
                  <span>Update Cepat HM & KM (Direct Update)</span>
                </div>
                <p className="text-[10px] text-slate-500">
                  Perbarui meter fisik alat untuk sinkronisasi runtime tanpa mereset akumulasi baseline. Nilai tidak boleh lebih kecil dari saat ini. Kenaikan HM dibatasi maksimal 24 jam/hari atau jam riil sejak pembaruan terakhir ({new Date(inspectingUnit.updated_at || inspectingUnit.created_at).toLocaleString('id-ID')}).
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* KM input */}
                  {inspectingUnit.lifetime_tracking.includes('KM') && (
                    <div className="space-y-1">
                      <label className="block text-[10px] uppercase font-bold text-slate-500">Odometer Baru (KM)</label>
                      <input
                        type="number"
                        value={directKMInput}
                        onChange={(e) => setDirectKMInput(e.target.value)}
                        className="w-full text-xs font-mono p-2 border border-slate-200 rounded focus:border-amber-500 bg-white outline-none"
                        placeholder="Masukkan KM baru..."
                      />
                    </div>
                  )}

                  {/* HM input */}
                  {inspectingUnit.lifetime_tracking.includes('HM') && (
                    <div className="space-y-1">
                      <label className="block text-[10px] uppercase font-bold text-slate-500">Hourmeter Baru (HM)</label>
                      <input
                        type="number"
                        value={directHMInput}
                        onChange={(e) => setDirectHMInput(e.target.value)}
                        className="w-full text-xs font-mono p-2 border border-slate-200 rounded focus:border-amber-500 bg-white outline-none"
                        placeholder="Masukkan HM baru..."
                      />
                    </div>
                  )}
                </div>

                {/* Backdate DateTime Picker */}
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-bold text-slate-500 flex justify-between">
                    <span>Waktu Pembaruan (Backdate)</span>
                    <span className="text-amber-600 font-normal lowercase italic">Pilih tanggal/jam mundur jika diperlukan</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={directUpdateDateInput}
                    onChange={(e) => setDirectUpdateDateInput(e.target.value)}
                    className="w-full text-xs font-semibold p-2 border border-slate-200 rounded focus:border-amber-500 bg-white outline-none"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const newKM = Number(directKMInput);
                      const newHM = Number(directHMInput);

                      if (isNaN(newKM) || isNaN(newHM)) {
                        alert('Harap masukkan nilai numerik yang valid!');
                        return;
                      }

                      if (inspectingUnit.lifetime_tracking.includes('KM') && newKM < (inspectingUnit.current_km || 0)) {
                        alert(`Nilai Odometer baru (${newKM} KM) tidak boleh lebih kecil dari Odometer saat ini (${inspectingUnit.current_km} KM)!`);
                        return;
                      }

                      const lastUpdateTimeStr = inspectingUnit.updated_at || inspectingUnit.created_at;
                      const lastUpdateDate = lastUpdateTimeStr ? new Date(lastUpdateTimeStr) : new Date(Date.now() - 24 * 60 * 60 * 1000);
                      const selectedUpdateDate = directUpdateDateInput ? new Date(directUpdateDateInput) : new Date();

                      if (isNaN(selectedUpdateDate.getTime())) {
                        alert('Harap masukkan tanggal dan waktu pembaruan yang valid!');
                        return;
                      }

                      if (selectedUpdateDate.getTime() < lastUpdateDate.getTime()) {
                        alert(`Tanggal update mundur tidak boleh lebih awal dari update terakhir unit (${lastUpdateDate.toLocaleString('id-ID')})!`);
                        return;
                      }

                      if (selectedUpdateDate.getTime() > Date.now() + 5 * 60 * 1000) {
                        alert('Tanggal pembaruan tidak boleh di masa depan!');
                        return;
                      }

                      if (inspectingUnit.lifetime_tracking.includes('HM')) {
                        if (newHM < (inspectingUnit.current_hm || 0)) {
                          alert(`Nilai Hourmeter baru (${newHM} HM) tidak boleh lebih kecil dari Hourmeter saat ini (${inspectingUnit.current_hm} HM)!`);
                          return;
                        }

                        const elapsedMs = selectedUpdateDate.getTime() - lastUpdateDate.getTime();
                        const elapsedHours = Math.max(0, elapsedMs / (1000 * 60 * 60));
                        const maxAllowedIncrease = Math.max(24, Math.ceil(elapsedHours));
                        const hmIncrease = newHM - (inspectingUnit.current_hm || 0);

                        if (hmIncrease > maxAllowedIncrease) {
                          alert(`⛔ GAGAL VALIDASI HM (FRAUD DETECTION)!\n\nKenaikan Hourmeter sebesar ${hmIncrease} HM melebihi batas waktu dunia sejak update terakhir (${maxAllowedIncrease} jam).\n\nUntuk menghindari fraud lifetime, maksimal kenaikan yang diizinkan untuk periode ini adalah ${maxAllowedIncrease} HM.`);
                          return;
                        }
                      }

                      const updatedUnit: Equipment = {
                        ...inspectingUnit,
                        current_km: inspectingUnit.lifetime_tracking.includes('KM') ? newKM : inspectingUnit.current_km,
                        current_hm: inspectingUnit.lifetime_tracking.includes('HM') ? newHM : inspectingUnit.current_hm,
                        updated_at: selectedUpdateDate.toISOString()
                      };
                      
                      const newEquipmentList = equipment.map((eq) => eq.id === inspectingUnit.id ? updatedUnit : eq);
                      onUpdateEquipment(newEquipmentList);
                      setInspectingUnit(updatedUnit);
                      alert('Berhasil memperbarui Odometer & Hourmeter fisik unit!');
                    }}
                    className="px-4 py-1.5 text-xs bg-amber-500 hover:bg-amber-600 text-white font-bold rounded shadow-sm hover:shadow transition cursor-pointer"
                  >
                    Simpan Pembaruan Meter
                  </button>
                </div>
              </div>

              {(() => {
                const isHead = inspectingUnit.position_prefix === 'H';
                const connectedTrailer = isHead
                  ? equipment.find(eq => eq.position_prefix === 'T' && eq.active_head_id === inspectingUnit.id)
                  : null;
                const connectedHead = !isHead
                  ? equipment.find(eq => eq.position_prefix === 'H' && eq.id === inspectingUnit.active_head_id)
                  : null;

                const partner = connectedTrailer || connectedHead;

                if (!partner) {
                  // No active connection found
                  return <div onClick={() => setSelectedUnitForDetail(inspectingUnit)} className="cursor-pointer hover:opacity-90">{renderVirtualAxlesLayout(inspectingUnit)}</div>;
                }

                // Partner is connected, we allow switching to combined view
                return (
                  <div className="space-y-4">
                    {/* View switcher tab */}
                    <div className="flex bg-slate-100 p-1.5 rounded-xl text-[11px] font-bold border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setShowCombinedView(false)}
                        className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer text-center ${
                          !showCombinedView
                            ? 'bg-amber-500 text-slate-950 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        🖥️ Tunggal ({inspectingUnit.unit_number})
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCombinedView(true)}
                        className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer text-center ${
                          showCombinedView
                            ? 'bg-amber-500 text-slate-950 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        🚛 Gabungan ({isHead ? inspectingUnit.unit_number : connectedHead?.unit_number} + {isHead ? connectedTrailer?.unit_number : inspectingUnit.unit_number})
                      </button>
                    </div>

                    {showCombinedView ? (
                      <div className="space-y-4">
                        {/* Rendering head */}
                        {isHead 
                          ? <div onClick={() => setSelectedUnitForDetail(inspectingUnit)} className="cursor-pointer hover:opacity-90">{renderVirtualAxlesLayout(inspectingUnit, 'head')}</div>
                          : connectedHead && <div onClick={() => setSelectedUnitForDetail(connectedHead)} className="cursor-pointer hover:opacity-90">{renderVirtualAxlesLayout(connectedHead, 'head')}</div>
                        }

                        {/* High-tech coupling divider */}
                        <div className="flex flex-col items-center justify-center py-2 relative my-3">
                          <div className="w-[4px] h-10 bg-gradient-to-b from-amber-600 via-amber-400 to-amber-600 rounded-full animate-pulse shadow-md border border-slate-700/50 z-10" />
                          <span className="text-[8px] font-mono tracking-widest font-black uppercase text-amber-500 bg-slate-950 px-2.5 py-1 rounded-full border border-slate-800 shadow-md transform translate-y-1 z-20">
                            🔗 TOWLINKED / LINK GANDENGAN AKTIF
                          </span>
                        </div>

                        {/* Rendering trailer */}
                        {isHead
                          ? connectedTrailer && <div onClick={() => setSelectedUnitForDetail(connectedTrailer)} className="cursor-pointer hover:opacity-90">{renderVirtualAxlesLayout(connectedTrailer, 'trailer')}</div>
                          : <div onClick={() => setSelectedUnitForDetail(inspectingUnit)} className="cursor-pointer hover:opacity-90">{renderVirtualAxlesLayout(inspectingUnit, 'trailer')}</div>
                        }
                      </div>
                    ) : (
                      <div onClick={() => setSelectedUnitForDetail(inspectingUnit)} className="cursor-pointer hover:opacity-90">{renderVirtualAxlesLayout(inspectingUnit)}</div>
                    )}
                  </div>
                );
              })()}
              <div className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-200 text-justify leading-relaxed">
                Roda yang dipasang akan mengisi slot <strong>{inspectingUnit.position_prefix}1</strong> sampai <strong>{inspectingUnit.position_prefix}{inspectingUnit.tyre_count}</strong> secara atomic. Anda dapat melakukan mounting ban baru di bawah menu <strong>Transaksi Operasional</strong>.
              </div>
            </div>
          ) : (
            <div className="py-12 border-2 border-dashed border-slate-200 rounded-lg text-center text-slate-400 text-xs italic flex flex-col items-center justify-center gap-2">
              <HelpCircle className="h-8 w-8 text-slate-350 animate-bounce" style={{ animationDuration: '3s' }} />
              <span>Klik tombol 'Plot Axles' pada tabel di samping untuk mereview diagram ban unit secara aktual.</span>
            </div>
          )}
        </div>
      </div>
      )}
      {/* End LIST View */}

      {activeTab === 'UNIFORMITY' && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 sm:p-6 space-y-6">
          <div className="flex flex-col gap-2">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Activity className="h-5 w-5 text-indigo-500" />
              Laporan Analisis Standarisasi Dual Pair Ban
            </h2>
            <p className="text-xs text-slate-500">
              Mendeteksi ketidaksesuaian merek, model pattern, dan selisih ketebalan tread (RTD) yang melebihi batas toleransi pada posisi ban ganda secara dinamis.
            </p>
          </div>
          
          {(() => {
            // Calculate active statistics dynamically from current mounted tyres
            let totalDualPairs = 0;
            let criticalPairs = 0;
            let warningPairs = 0;

            finalEquipment.forEach(eq => {
              const mounts = mountings.filter(m => m.equipment_id === eq.id && !m.is_archived);
              
              const checkPair = (slot1: string, slot2: string) => {
                const m1 = mounts.find(m => m.axle_position === slot1);
                const m2 = mounts.find(m => m.axle_position === slot2);
                if (m1 && m2) {
                  const t1 = tyres.find(t => t.serial_number === m1.tyre_id && t.status === 'MOUNTED' && !t.is_archived);
                  const t2 = tyres.find(t => t.serial_number === m2.tyre_id && t.status === 'MOUNTED' && !t.is_archived);
                  if (t1 && t2) {
                    totalDualPairs++;
                    const pairWarnings: string[] = [];
                    
                    if (t1.manufacture !== t2.manufacture) pairWarnings.push('Merek berbeda');
                    if (t1.pattern !== t2.pattern) pairWarnings.push('Pattern berbeda');
                    
                    const getAvgRtd = (t: Tyre) => {
                      let sum = t.rtd_1;
                      let count = 1;
                      if (t.rtd_2) { sum += t.rtd_2; count++; }
                      if (t.rtd_3) { sum += t.rtd_3; count++; }
                      return sum / count;
                    };
                    const tolerance = eq.rtd_tolerance_dual ?? 3;
                    if (Math.abs(getAvgRtd(t1) - getAvgRtd(t2)) > tolerance) {
                      pairWarnings.push(`Selisih RTD > ${tolerance}mm`);
                    }
                    
                    if (pairWarnings.length > 0) {
                      if (pairWarnings.some(w => w.includes('Selisih RTD'))) {
                        criticalPairs++;
                      } else {
                        warningPairs++;
                      }
                    }
                  }
                }
              };

              const p = eq.position_prefix;
              let axles: Array<{ left: string[]; right: string[] }> = [];

              if (eq.tyre_count === 4) {
                axles = [
                  { left: [`${p}1`], right: [`${p}2`] },
                  { left: [`${p}3`], right: [`${p}4`] }
                ];
              } else if (eq.tyre_count === 6) {
                axles = [
                  { left: [`${p}1`], right: [`${p}2`] },
                  { left: [`${p}4`, `${p}3`], right: [`${p}5`, `${p}6`] }
                ];
              } else if (eq.tyre_count === 8) {
                if (eq.position_prefix === 'T') {
                  axles = [
                    { left: [`${p}2`, `${p}1`], right: [`${p}3`, `${p}4`] },
                    { left: [`${p}6`, `${p}5`], right: [`${p}8`, `${p}7`] }
                  ];
                } else {
                  axles = [
                    { left: [`${p}1`], right: [`${p}2`] },
                    { left: [`${p}3`], right: [`${p}4`] },
                    { left: [`${p}6`, `${p}5`], right: [`${p}7`, `${p}8`] }
                  ];
                }
              } else if (eq.tyre_count === 10) {
                axles = [
                  { left: [`${p}1`], right: [`${p}2`] },
                  { left: [`${p}4`, `${p}3`], right: [`${p}5`, `${p}6`] },
                  { left: [`${p}8`, `${p}7`], right: [`${p}9`, `${p}10`] }
                ];
              } else if (eq.tyre_count === 12) {
                if (eq.position_prefix === 'T') {
                  axles = [
                    { left: [`${p}2`, `${p}1`], right: [`${p}3`, `${p}4`] },
                    { left: [`${p}6`, `${p}5`], right: [`${p}7`, `${p}8`] },
                    { left: [`${p}10`, `${p}9`], right: [`${p}11`, `${p}12`] }
                  ];
                } else {
                  axles = [
                    { left: [`${p}1`], right: [`${p}2`] },
                    { left: [`${p}3`], right: [`${p}4`] },
                    { left: [`${p}6`, `${p}5`], right: [`${p}7`, `${p}8`] },
                    { left: [`${p}10`, `${p}9`], right: [`${p}11`, `${p}12`] }
                  ];
                }
              } else {
                const half = Math.ceil(eq.tyre_count / 2);
                axles = [
                  {
                    left: Array.from({ length: Math.ceil(half/2) }, (_, i) => `${p}${i * 2 + 1}`),
                    right: Array.from({ length: Math.ceil(half/2) }, (_, i) => `${p}${i * 2 + 2}`)
                  },
                  {
                    left: Array.from({ length: Math.floor(half/2) }, (_, i) => `${p}${(Math.ceil(half/2) + i) * 2 + 1}`),
                    right: Array.from({ length: Math.floor(half/2) }, (_, i) => `${p}${(Math.ceil(half/2) + i) * 2 + 2}`)
                  }
                ];
              }

              axles.forEach(axle => {
                if (axle.left.length === 2) {
                  checkPair(axle.left[1], axle.left[0]);
                }
                if (axle.right.length === 2) {
                  checkPair(axle.right[0], axle.right[1]);
                }
              });
            });

            const normalPairs = totalDualPairs - (criticalPairs + warningPairs);
            const normalPercentage = totalDualPairs === 0 ? 0 : Math.round((normalPairs / totalDualPairs) * 100);

            // Filter history by active site assignment
            const siteFilteredHistory = dualPairHistory.filter(h => currentSiteId === 'all' || h.site_id === currentSiteId);
            const displayList = siteFilteredHistory.filter(h => {
              if (uniformityFilter === 'ACTIVE') return h.status === 'UNRESOLVED';
              if (uniformityFilter === 'RESOLVED') return h.status === 'RESOLVED';
              return true;
            });

            const activeCount = siteFilteredHistory.filter(h => h.status === 'UNRESOLVED').length;
            const resolvedCount = siteFilteredHistory.filter(h => h.status === 'RESOLVED').length;

            const formatDate = (isoStr: string) => {
              try {
                const d = new Date(isoStr);
                if (isNaN(d.getTime())) return isoStr;
                return d.toLocaleString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                });
              } catch {
                return isoStr;
              }
            };

            const getRealtimeDuration = (startStr: string) => {
              const start = new Date(startStr);
              const diffMs = new Date().getTime() - start.getTime();
              if (isNaN(diffMs) || diffMs < 0) return '—';
              
              const diffSecs = Math.floor(diffMs / 1000);
              const diffMins = Math.floor(diffSecs / 60);
              const diffHours = Math.floor(diffMins / 60);
              const diffDays = Math.floor(diffHours / 24);
              
              if (diffDays > 0) {
                const hoursPart = diffHours % 24;
                return `${diffDays} hari ${hoursPart > 0 ? `${hoursPart} jam` : ''}`;
              }
              if (diffHours > 0) {
                const minsPart = diffMins % 60;
                return `${diffHours} jam ${minsPart > 0 ? `${minsPart} menit` : ''}`;
              }
              if (diffMins > 0) {
                return `${diffMins} menit`;
              }
              return 'Sangat cepat (< 1 m)';
            };

            return (
              <div className="space-y-6">
                {/* 1. Dynamic Statistics Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Total Pasangan Dual</p>
                      <h3 className="text-2xl font-black text-slate-800 mt-1">{totalDualPairs}</h3>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-slate-200/50 flex items-center justify-center">
                      <Truck className="h-5 w-5 text-slate-400" />
                    </div>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider">Sesuai Standar</p>
                      <h3 className="text-2xl font-black text-emerald-700 mt-1">{normalPairs}</h3>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    </div>
                  </div>
                  <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-amber-600 tracking-wider">Warning (Beda Merk/Pattern)</p>
                      <h3 className="text-2xl font-black text-amber-700 mt-1">{warningPairs}</h3>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                      <AlertTriangle className="h-5 w-5 text-amber-600" />
                    </div>
                  </div>
                  <div className="bg-rose-50 border border-rose-100 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-rose-600 tracking-wider">Kritis (Selisih RTD)</p>
                      <h3 className="text-2xl font-black text-rose-700 mt-1">{criticalPairs}</h3>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center">
                      <Activity className="h-5 w-5 text-rose-600" />
                    </div>
                  </div>
                </div>

                {/* 2. Interactive KPI Filters & Status Buttons */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <span className="text-xs font-bold text-slate-700 whitespace-nowrap">Filter Riwayat:</span>
                    <div className="inline-flex rounded-lg p-0.5 bg-slate-200/60 border border-slate-200 text-xs">
                      <button
                        onClick={() => setUniformityFilter('ACTIVE')}
                        className={`px-3 py-1.5 rounded-md font-medium transition-all cursor-pointer ${
                          uniformityFilter === 'ACTIVE'
                            ? 'bg-white text-slate-800 shadow-xs font-bold'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        🔴 Belum Diperbaiki ({activeCount})
                      </button>
                      <button
                        onClick={() => setUniformityFilter('RESOLVED')}
                        className={`px-3 py-1.5 rounded-md font-medium transition-all cursor-pointer ${
                          uniformityFilter === 'RESOLVED'
                            ? 'bg-white text-slate-800 shadow-xs font-bold'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        🟢 Sudah Diperbaiki ({resolvedCount})
                      </button>
                      <button
                        onClick={() => setUniformityFilter('ALL')}
                        className={`px-3 py-1.5 rounded-md font-medium transition-all cursor-pointer ${
                          uniformityFilter === 'ALL'
                            ? 'bg-white text-slate-800 shadow-xs font-bold'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        Semua ({siteFilteredHistory.length})
                      </button>
                    </div>
                  </div>
                  
                  <div className="text-[10px] text-slate-500 leading-relaxed text-justify max-w-lg">
                    * Log riwayat standarisasi ini terhubung langsung dengan sistem audit. Ketika tim tyreman melakukan <strong>penyeragaman unit</strong> melalui transaksi rotasi/penggantian ban, sistem secara otomatis merekam KPI durasi perbaikan.
                  </div>
                </div>

                {/* 3. Main Data Table */}
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-widest">
                      {uniformityFilter === 'ACTIVE' && 'Detail Unit Mismatch Aktif'}
                      {uniformityFilter === 'RESOLVED' && 'Log Sukses Penyeragaman Ban'}
                      {uniformityFilter === 'ALL' && 'Seluruh Riwayat Standarisasi & KPI'}
                      &nbsp;({displayList.length})
                    </h3>
                    <div className="flex flex-col items-end gap-1">
                      <div className="text-xs font-mono font-medium text-slate-500">
                        Compliance Rate Aktual: <span className={normalPercentage < 80 ? 'text-rose-500 font-bold text-sm' : 'text-emerald-500 font-bold text-sm'}>{normalPercentage}%</span>
                      </div>
                      <div className="w-32 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-500 ${normalPercentage < 80 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${normalPercentage}%` }}></div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[1000px]">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                          <th className="py-3 px-4">No. Unit</th>
                          <th className="py-3 px-4">Posisi Dual</th>
                          <th className="py-3 px-4">Status & Tindakan</th>
                          <th className="py-3 px-4">Penyebab Penyimpangan</th>
                          <th className="py-3 px-4">Info Ban Dalam (Inner)</th>
                          <th className="py-3 px-4">Info Ban Luar (Outer)</th>
                          <th className="py-3 px-4">Toleransi Unit</th>
                          <th className="py-3 px-4">Ter-record Sistem</th>
                          <th className="py-3 px-4">Selesai Diperbaiki</th>
                          <th className="py-3 px-4 text-right">KPI Respon Perbaikan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {displayList.length === 0 ? (
                          <tr>
                            <td colSpan={10} className="py-12 text-center text-slate-400 font-medium text-xs">
                              <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto mb-2 animate-pulse" />
                              {uniformityFilter === 'ACTIVE' && 'Semua ban ganda dalam unit telah memenuhi standar uniformity (100% compliant).'}
                              {uniformityFilter === 'RESOLVED' && 'Belum ada riwayat perbaikan standarisasi yang tercatat.'}
                              {uniformityFilter === 'ALL' && 'Log riwayat standarisasi kosong.'}
                            </td>
                          </tr>
                        ) : (
                          displayList.map((log) => {
                            const isCritical = log.warnings.some(w => w.includes('RTD'));
                            return (
                              <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                                {/* 1. No Unit */}
                                <td className="py-3 px-4">
                                  <div className="font-bold text-slate-800">{log.unit_number}</div>
                                  <div className="text-[10px] text-slate-400 font-mono">ID Eq: #{log.equipment_id}</div>
                                </td>
                                
                                {/* 2. Posisi Dual */}
                                <td className="py-3 px-4">
                                  <span className="font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[10px] font-bold">
                                    {log.slotLeft} - {log.slotRight}
                                  </span>
                                </td>
                                
                                {/* 3. Status & Tindakan */}
                                <td className="py-3 px-4">
                                  {log.status === 'UNRESOLVED' ? (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-rose-50 text-rose-600 border border-rose-200">
                                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                                      Belum Diperbaiki
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-50 text-emerald-600 border border-emerald-200">
                                      ✓ Selesai Dirapikan
                                    </span>
                                  )}
                                </td>
                                
                                {/* 4. Warnings */}
                                <td className="py-3 px-4">
                                  <div className="flex flex-wrap gap-1 max-w-[180px]">
                                    {log.warnings.map((w, wIdx) => (
                                      <span key={wIdx} className={`inline-flex items-center px-1.5 py-0.5 rounded-[4px] text-[8px] font-bold uppercase tracking-wider ${
                                        w.includes('RTD') ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                                      }`}>
                                        {w}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                
                                {/* 5. Inner Tyre Info */}
                                <td className="py-3 px-4">
                                  <div className="font-medium text-slate-700 font-mono text-[10px]">{log.t1_sn}</div>
                                  <div className="text-[10px] text-slate-500">
                                    {log.t1_manufacture} / {log.t1_pattern} <span className="text-slate-400 font-mono">({log.t1_rtd.toFixed(1)}mm)</span>
                                  </div>
                                </td>
                                
                                {/* 6. Outer Tyre Info */}
                                <td className="py-3 px-4">
                                  <div className="font-medium text-slate-700 font-mono text-[10px]">{log.t2_sn}</div>
                                  <div className="text-[10px] text-slate-500">
                                    {log.t2_manufacture} / {log.t2_pattern} <span className="text-slate-400 font-mono">({log.t2_rtd.toFixed(1)}mm)</span>
                                  </div>
                                </td>
                                
                                {/* 7. Tolerance */}
                                <td className="py-3 px-4">
                                  <span className="font-mono text-slate-500 font-medium bg-slate-100 px-1 py-0.5 rounded text-[10px]">
                                    ≤ 3.0 mm
                                  </span>
                                </td>
                                
                                {/* 8. Detected At */}
                                <td className="py-3 px-4 font-mono text-slate-600 text-[10px] whitespace-nowrap">
                                  {formatDate(log.detected_at)}
                                </td>
                                
                                {/* 9. Resolved At */}
                                <td className="py-3 px-4 font-mono text-slate-600 text-[10px] whitespace-nowrap">
                                  {log.resolved_at ? formatDate(log.resolved_at) : (
                                    <span className="text-rose-400 italic text-[9px]">Menunggu Perbaikan</span>
                                  )}
                                </td>
                                
                                {/* 10. KPI Response Duration */}
                                <td className="py-3 px-4 text-right font-semibold whitespace-nowrap">
                                  {log.status === 'UNRESOLVED' ? (
                                    <div className="text-rose-600 font-mono text-[11px] flex flex-col items-end">
                                      <span className="animate-pulse">{getRealtimeDuration(log.detected_at)}</span>
                                      <span className="text-[8px] font-medium tracking-wider text-slate-400 uppercase">Durasi Aktif</span>
                                    </div>
                                  ) : (
                                    <div className="text-emerald-700 font-mono text-[11px] flex flex-col items-end">
                                      <span>{log.resolution_duration}</span>
                                      <span className="text-[8px] font-medium tracking-wider text-slate-400 uppercase">Selesai KPI</span>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Floating Reset Modal Overlay */}
      {isResetModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full overflow-hidden border border-slate-200">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider">Reset Odometer/Hourmeter {resetType}</span>
              <button 
                onClick={() => setIsResetModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer text-xs font-mono font-bold"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleResetMeterSubmit} className="p-4 space-y-3.5">
              <div className="text-[11px] text-slate-500 leading-normal bg-amber-50 border border-amber-100 p-2.5 rounded text-justify">
                Gunakan fitur ini jika terjadi kerusakan fisik odometer/hourmeter di lapangan dan unit diganti baru. Sistem akan menghitung selisih nilai lama ke tabungan offset global secara otomatis.
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Nilai Terakhir (Fisik Sebelumnya)</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={lastPhysicalValue}
                  onChange={(e) => setLastPhysicalValue(e.target.value)}
                  className="w-full text-xs font-semibold font-mono p-2 bg-slate-100 border border-slate-200 rounded text-slate-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Nilai Fisik Baru (Di Alat Baru)</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={newPhysicalValue}
                  onChange={(e) => setNewPhysicalValue(e.target.value)}
                  className="w-full text-xs font-bold font-mono p-2 border border-slate-300 rounded text-amber-600 bg-white focus:border-amber-500 outline-none"
                  placeholder="0"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Alasan Penggantian / Keterangan</label>
                <textarea
                  required
                  rows={2}
                  value={resetReason}
                  onChange={(e) => setResetReason(e.target.value)}
                  placeholder="Contoh: Odometer analog rusak, diganti per tgl 10 Juni"
                  className="w-full text-xs p-2 border border-slate-200 rounded placeholder:text-slate-400 text-slate-705 focus:border-slate-300 outline-none"
                />
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setIsResetModalOpen(false)}
                  className="px-3 py-1.5 border border-slate-200 text-xs font-semibold text-slate-500 hover:bg-slate-50 rounded cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReset}
                  className="px-3.5 py-1.5 bg-amber-500 text-white text-xs font-bold rounded shadow-sm hover:bg-amber-600 transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmittingReset ? 'Memproses...' : 'Simpan Overrides'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Transaction Action Modal Overlay */}
      {quickActionSlot && quickActionType && inspectingUnit && (() => {
        const targetUnit = activeActionUnit || inspectingUnit;
        return (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]">
              
              {/* Header */}
              <div className="p-4 bg-slate-950 text-white flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-widest text-amber-500 font-mono">Quick Action Panel</span>
                  <h3 className="text-sm font-black flex items-center gap-1.5 mt-0.5">
                    <Wrench className="h-4.5 w-4.5 text-amber-400" />
                    Posisi {quickActionSlot} — Unit {targetUnit.unit_number}
                  </h3>
                </div>
              <button 
                onClick={() => {
                  setQuickActionSlot(null);
                  setQuickActionType(null);
                }}
                className="text-slate-400 hover:text-white transition duration-205 text-sm font-mono cursor-pointer bg-slate-900 hover:bg-slate-800 rounded-full w-7 h-7 flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            {/* Modal Body Container with customized scrollbar */}
            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              
              {/* SECTION A: SELECT ACTION OPTION TAB (when slot is occupied) */}
              {quickActionType === 'SELECT_ACTION' && (() => {
                const mount = mountings.find(m => m.equipment_id === targetUnit.id && m.axle_position === quickActionSlot);
                const tyre = mount ? tyres.find(t => t.serial_number === mount.tyre_id && t.status === 'MOUNTED') : null;
                
                if (!tyre) {
                  return (
                    <div className="text-center py-4 text-xs text-slate-500">
                      Error: Ban terpasang tidak ditemukan.
                    </div>
                  );
                }

                return (
                  <div className="space-y-4 text-center">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-left font-sans">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest font-mono">Informasi Ban Aktif</span>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div><span className="text-slate-404">S/N:</span> <strong className="font-mono text-slate-800">{tyre.serial_number}</strong></div>
                        <div><span className="text-slate-404">Merek:</span> <strong className="text-slate-800">{tyre.manufacture}</strong></div>
                        <div><span className="text-slate-410">Ukuran:</span> <strong className="text-slate-800">{tyre.size}</strong></div>
                        <div><span className="text-slate-415">Pattern:</span> <strong className="text-slate-800">{tyre.pattern}</strong></div>
                        <div><span className="text-slate-420">Kondisi:</span> <span className="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-mono font-bold text-[9px]">{tyre.condition}</span></div>
                        <div><span className="text-slate-430">RTD Saat Ini:</span> <strong className="text-amber-600 font-mono">{tyre.rtd_1} mm</strong></div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 font-medium">Pilih tindakan operasional lapangan cepat untuk ban di posisi ini:</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                      {/* Form Inspeksi Card */}
                      <button
                        onClick={() => setQuickActionType('INSPECT')}
                        className="p-4 rounded-xl border border-slate-200 hover:border-amber-500 bg-slate-50 hover:bg-amber-50/10 hover:shadow-md transition text-left space-y-2 cursor-pointer group"
                      >
                        <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition duration-300">
                          <Activity className="h-5 w-5" />
                        </div>
                        <h4 className="text-xs font-bold text-slate-800">1. Inspeksi Ban Rutin (RTD)</h4>
                        <p className="text-[10px] text-slate-400 font-medium leading-relaxed">
                          Ukur sisa ketebalan grip (RTD 1-3), periksa tekanan angin aktual, dan diagnosa kerusakan visual luar ban.
                        </p>
                      </button>

                      {/* Form Pelepasan Card */}
                      <button
                        onClick={() => setQuickActionType('DEMOUNT')}
                        className="p-4 rounded-xl border border-slate-200 hover:border-red-500 bg-slate-50 hover:bg-rose-50/10 hover:shadow-md transition text-left space-y-2 cursor-pointer group"
                      >
                        <div className="w-9 h-9 rounded-lg bg-rose-100 flex items-center justify-center text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition duration-300">
                          <Wrench className="h-5 w-5" />
                        </div>
                        <h4 className="text-xs font-bold text-slate-800">2. Pelepasan Ban (Demount)</h4>
                        <p className="text-[10px] text-slate-400 font-medium leading-relaxed">
                          Lepaskan ban dari unit sasis untuk rotasi, pengiriman ke vendor perbaikan (repair/retread), ban cadangan, atau scrap afkir.
                        </p>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* SECTION B: MOUNT TYRE FORM (when slot is empty) */}
              {quickActionType === 'MOUNT' && (() => {
                const availableTyres = tyres.filter(t => t.status === 'STOCK' && t.site_id === targetUnit.site_id);
                const filteredTyres = availableTyres.filter(t => {
                  const s = qMountSearchQuery.toLowerCase();
                  return t.serial_number.toLowerCase().includes(s) ||
                         t.manufacture.toLowerCase().includes(s) ||
                         (t.pattern && t.pattern.toLowerCase().includes(s)) ||
                         (t.size && t.size.toLowerCase().includes(s));
                });
                
                return (
                  <form onSubmit={handleQuickMountSubmit} className="space-y-3.5 text-left">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] font-medium text-slate-600 flex justify-between">
                      <span>Prosedur: <strong className="text-slate-800">Mounting Cepat</strong></span>
                      <span>Site Unit: <strong className="text-emerald-700">{getSiteName(targetUnit.site_id)}</strong></span>
                    </div>

                    {availableTyres.length === 0 ? (
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-center space-y-2">
                        <p className="text-xs text-amber-850 font-semibold font-sans">
                          Aduh! Tidak ada ban cadangan (status <strong>STOCK</strong>) yang saat ini siap untuk site pertambangan ini.
                        </p>
                        <p className="text-[10px] text-slate-400 font-medium">
                          Silakan daftarkan ban baru di bawah tab <strong>Master Ban</strong> atau tindaklanjuti penyelesaian repair ban terlebih dahulu.
                        </p>
                      </div>
                    ) : (
                      <>
                        {/* Reference SPK / Work Order selector */}
                        {(() => {
                          const relevantOpenWOs = workOrders.filter(wo => wo.equipment_id === targetUnit.id && wo.status === 'RELEASED');
                          if (relevantOpenWOs.length === 0) return null;
                          return (
                            <div className="space-y-1 bg-amber-50/50 border border-amber-200/60 p-2.5 rounded-xl animate-fade-in">
                              <label className="block text-[10px] uppercase font-bold text-amber-800 flex items-center gap-1">
                                <FileSignature className="h-3 w-3 stroke-[3px]" />
                                📜 Referensi SPK / Work Order Terbit Unit Ini
                              </label>
                              <select
                                value={selectedWOIdForQuickMount}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setSelectedWOIdForQuickMount(val);
                                  if (val) {
                                    const parent = workOrders.find(wo => wo.id === val);
                                    if (parent) {
                                      setQTransactionDate(parent.date);
                                      const plannedItem = parent.items.find(item => item.type === 'MOUNT' && item.axle_position === quickActionSlot);
                                      if (plannedItem) {
                                        setQMountTyreSN(plannedItem.tyre_id);
                                        setQMountRtd1(plannedItem.rtd_1 || 0);
                                        setQMountRtd2(plannedItem.rtd_2 || 0);
                                        setQMountRtd3(plannedItem.rtd_3 || 0);
                                        if (plannedItem.cold_inflation_pressure) {
                                          setQMountPressure(String(plannedItem.cold_inflation_pressure));
                                        }
                                        alert(`[Auto Fill] Mengisi data ban S/N ${plannedItem.tyre_id} untuk posisi ${quickActionSlot} berdasarkan SPK #${parent.id}.`);
                                      } else {
                                        alert(`Peringatan: SPK #${parent.id} terpilih, namun tidak ada instruksi fiting (MOUNT) untuk posisi roda ${quickActionSlot}.`);
                                      }
                                    }
                                  } else {
                                    setQTransactionDate(new Date().toISOString().split('T')[0]);
                                  }
                                }}
                                className="w-full text-xs font-bold p-2 border border-amber-200 focus:border-amber-500 rounded outline-none bg-white"
                              >
                                <option value="">-- Melaksanakan tanpa relasi SPK (Manual) --</option>
                                {relevantOpenWOs.map(wo => (
                                  <option key={wo.id} value={wo.id}>
                                    SPK ID #{wo.id} - Planner {wo.planner_name} (Released {wo.date})
                                  </option>
                                ))}
                              </select>
                              <span className="block text-[9px] text-amber-700">Memilih SPK akan langsung memvalidasi serial number dan RTD dari draf instruksi kerja.</span>
                            </div>
                          );
                        })()}

                        {/* Search and Indexing Input */}
                        <div className="space-y-1 bg-slate-50 border border-slate-200 p-2.5 rounded-xl">
                          <label className="block text-[10px] uppercase font-bold text-slate-500">🔍 Cari / Indeks Nomor Seri Ban</label>
                          <div className="relative">
                            <input
                              type="text"
                              value={qMountSearchQuery}
                              onChange={(e) => {
                                const val = e.target.value;
                                setQMountSearchQuery(val);
                                // Automatically pre-select first match if any matches exist
                                const s = val.toLowerCase();
                                const matches = availableTyres.filter(t => 
                                  t.serial_number.toLowerCase().includes(s) ||
                                  t.manufacture.toLowerCase().includes(s) ||
                                  (t.pattern && t.pattern.toLowerCase().includes(s)) ||
                                  (t.size && t.size.toLowerCase().includes(s))
                                );
                                if (matches.length > 0) {
                                  // Keep current selection if still valid, otherwise pre-fill first matching S/N
                                  const matchesCurrent = matches.some(m => m.serial_number === qMountTyreSN);
                                  if (!matchesCurrent) {
                                    const topMatch = matches[0];
                                    setQMountTyreSN(topMatch.serial_number);
                                    setQMountRtd1(topMatch.rtd_1);
                                    setQMountRtd2(topMatch.rtd_2 || 0);
                                    setQMountRtd3(topMatch.rtd_3 || 0);
                                  }
                                } else {
                                  setQMountTyreSN('');
                                }
                              }}
                              placeholder="Ketik S/N Ban, Brand / Merek, atau Pattern..."
                              className="w-full text-xs p-2 pl-8 border border-slate-200 rounded focus:border-amber-500 font-mono outline-none bg-white"
                            />
                            <div className="absolute left-2.5 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
                              <Search className="h-3.5 w-3.5 text-slate-400" />
                            </div>
                            {qMountSearchQuery && (
                              <button
                                type="button"
                                onClick={() => {
                                  setQMountSearchQuery('');
                                  if (availableTyres.length > 0) {
                                    const first = availableTyres[0];
                                    setQMountTyreSN(first.serial_number);
                                    setQMountRtd1(first.rtd_1);
                                    setQMountRtd2(first.rtd_2 || 0);
                                    setQMountRtd3(first.rtd_3 || 0);
                                  }
                                }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-rose-500 hover:text-rose-700 bg-white hover:bg-slate-105 border border-slate-200 px-1.5 py-0.5 rounded cursor-pointer transition"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                          <span className="block text-[9px] text-slate-500 font-medium">
                            {qMountSearchQuery 
                              ? `Menemukan ${filteredTyres.length} dari total ${availableTyres.length} ban stock`
                              : `Masukkan kata kunci untuk mencari instan di antara ${availableTyres.length} ban stock`
                            }
                          </span>
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Pilih Serial Number Ban (Stock) *</label>
                          {filteredTyres.length === 0 ? (
                            <div className="p-2 border border-dashed border-rose-200 bg-rose-50 text-rose-700 text-center text-xs font-semibold rounded font-sans">
                              ❌ Tidak ada ban stock yang cocok dengan pencarian "{qMountSearchQuery}"
                            </div>
                          ) : (
                            <select
                              required
                              value={qMountTyreSN}
                              onChange={(e) => {
                                const sn = e.target.value;
                                setQMountTyreSN(sn);
                                const found = tyres.find(t => t.serial_number === sn);
                                if (found) {
                                  setQMountRtd1(found.rtd_1);
                                  setQMountRtd2(found.rtd_2 || 0);
                                  setQMountRtd3(found.rtd_3 || 0);
                                }
                              }}
                              className="w-full text-xs font-semibold p-2 border border-slate-200 hover:border-slate-300 rounded focus:border-amber-500 font-mono outline-none bg-white"
                            >
                              <option value="">-- Pilih S/N Ban --</option>
                              {filteredTyres.map(t => (
                                <option key={t.serial_number} value={t.serial_number}>
                                  {t.serial_number} — {t.manufacture} {t.size} ({t.pattern} | RTD: {t.rtd_1}mm)
                                </option>
                              ))}
                            </select>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Tekanan Tiup Dingin (PSI)</label>
                            <input
                              type="number"
                              required
                              value={qMountPressure}
                              onChange={(e) => setQMountPressure(e.target.value)}
                              className="w-full text-xs p-2 border border-slate-200 rounded focus:border-amber-500 font-mono outline-none bg-white"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Tanggal Pasang</label>
                            <input
                              type="text"
                              disabled
                              value={new Date(qTransactionDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                              className="w-full text-xs p-2 bg-slate-100 border border-slate-200 rounded font-bold text-slate-700 cursor-not-allowed outline-none"
                            />
                          </div>
                        </div>

                        <div className="border-t border-slate-100 pt-2.5">
                          <span className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-2 font-mono">Parameter Tread RTD (Terbaca Alami)</span>
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="block text-[9px] font-bold text-slate-500 mb-0.5 text-left">Groove 1 (mm)</label>
                              <input
                                type="number"
                                step="0.1"
                                required
                                value={qMountRtd1}
                                onChange={(e) => setQMountRtd1(Number(e.target.value))}
                                className="w-full text-xs p-1.5 border border-slate-200 rounded text-center focus:border-amber-500 font-mono outline-none bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-slate-500 mb-0.5 text-left">Groove 2 (mm)</label>
                              <input
                                type="number"
                                step="0.1"
                                value={qMountRtd2}
                                onChange={(e) => setQMountRtd2(Number(e.target.value))}
                                className="w-full text-xs p-1.5 border border-slate-200 rounded text-center focus:border-amber-500 font-mono outline-none bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-slate-500 mb-0.5 text-left">Groove 3 (mm)</label>
                              <input
                                type="number"
                                step="0.1"
                                value={qMountRtd3}
                                onChange={(e) => setQMountRtd3(Number(e.target.value))}
                                className="w-full text-xs p-1.5 border border-slate-200 rounded text-center focus:border-amber-500 font-mono outline-none bg-white"
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Catatan Tambahan (Opsional)</label>
                          <textarea
                            rows={2}
                            value={qMountNotes}
                            onChange={(e) => setQMountNotes(e.target.value)}
                            placeholder="Tulis kondisi sasis roda, penggantian spacer, dll"
                            className="w-full text-xs p-2 border border-slate-200 rounded focus:border-amber-500 outline-none"
                          />
                        </div>

                        <div className="flex gap-2 justify-end pt-3">
                          <button
                            type="button"
                            onClick={() => {
                              setQuickActionSlot(null);
                              setQuickActionType(null);
                            }}
                            className="px-3 py-2 border border-slate-200 text-xs font-semibold text-slate-500 hover:bg-slate-50 rounded cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-2 bg-amber-550 hover:bg-amber-600 text-white text-xs font-bold rounded shadow transition flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="h-4 w-4" /> Pasang Ban Sekarang
                          </button>
                        </div>
                      </>
                    )}
                  </form>
                );
              })()}

              {/* SECTION C: INSPECTION FORM (when option chosen) */}
              {quickActionType === 'INSPECT' && (() => {
                const mount = mountings.find(m => m.equipment_id === targetUnit.id && m.axle_position === quickActionSlot);
                const tyre = mount ? tyres.find(t => t.serial_number === mount.tyre_id && t.status === 'MOUNTED') : null;
                if (!tyre) return null;

                const isRtdInvalid = Number(qInspectRtd1) > tyre.rtd_1 ||
                                     (Number(qInspectRtd2) > 0 && Number(qInspectRtd2) > (tyre.rtd_2 ?? tyre.otd)) ||
                                     (Number(qInspectRtd3) > 0 && Number(qInspectRtd3) > (tyre.rtd_3 ?? tyre.otd));

                return (
                  <form onSubmit={handleQuickInspectSubmit} className="space-y-3.5 text-left">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex justify-between items-center text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => setQuickActionType('SELECT_ACTION')}
                        className="text-amber-600 hover:text-amber-800 font-bold flex items-center gap-1 cursor-pointer font-sans"
                      >
                        <ChevronLeft className="h-4 w-4" /> Kembali
                      </button>
                      <span className="text-slate-500">Inspeksi: <strong className="text-slate-700 font-mono">{tyre.serial_number}</strong></span>
                    </div>

                    {isRtdInvalid && (
                      <div className="bg-rose-50 border border-rose-200 rounded-lg p-2.5 text-[10px] text-rose-700 font-semibold space-y-1">
                        <p className="flex items-center gap-1 uppercase tracking-wide font-black">
                          ⚠️ Gagal Validasi OTD/RTD!
                        </p>
                        <p className="font-sans font-medium">
                          Grip ban tidak dapat meluas melebihi ketebalan terekam sebelumnya dabatase ({tyre.rtd_1} mm). Silakan masukkan nilai yang valid.
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Odometer KM Aktual *</label>
                        <input
                          type="number"
                          required
                          disabled
                          readOnly
                          value={qInspectKM}
                          className="w-full text-xs p-2 bg-slate-100 border border-slate-200 rounded font-mono outline-none text-slate-700 cursor-not-allowed font-bold"
                        />
                        {targetUnit && (
                          <div className="mt-1 flex items-center justify-between text-[9px] text-slate-500 bg-slate-50 px-1.5 py-0.5 border border-slate-100 rounded font-mono">
                            <span>Virtual:</span>
                            <span className="font-bold text-indigo-600">
                              {(Number(qInspectKM || 0) + (targetUnit.total_offset_km || 0)).toLocaleString()} KM
                            </span>
                          </div>
                        )}
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">HM (Hour Meter) Aktual *</label>
                        <input
                          type="number"
                          required
                          disabled
                          readOnly
                          value={qInspectHM}
                          className="w-full text-xs p-2 bg-slate-100 border border-slate-200 rounded font-mono outline-none text-slate-700 cursor-not-allowed font-bold"
                        />
                        {targetUnit && (
                          <div className="mt-1 flex items-center justify-between text-[9px] text-slate-500 bg-slate-50 px-1.5 py-0.5 border border-slate-100 rounded font-mono">
                            <span>Virtual:</span>
                            <span className="font-bold text-indigo-600">
                              {(Number(qInspectHM || 0) + (targetUnit.total_offset_hm || 0)).toLocaleString()} HM
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Tekanan Angin Aktual (PSI)</label>
                        <input
                          type="number"
                          required
                          value={qInspectPressure}
                          onChange={(e) => setQInspectPressure(e.target.value)}
                          className="w-full text-xs p-2 border border-slate-250 rounded focus:border-amber-500 font-mono outline-none bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Kondisi Visual Ban</label>
                        <select
                          value={qVisualCondition}
                          onChange={(e) => setQVisualCondition(e.target.value as any)}
                          className="w-full text-xs p-2 border border-slate-200 rounded hover:border-slate-300 focus:border-amber-500 outline-none bg-white"
                        >
                          <option value="GOOD">BAIK / NORMAL</option>
                          <option value="MINOR DAMAGE">MINOR DAMAGE (Sayatan Tipis)</option>
                          <option value="MAJOR DAMAGE">MAJOR DAMAGE (Separasi/Kawat)</option>
                          <option value="CRITICAL">KRITIS / PECAH</option>
                        </select>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-2.5">
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="block text-[10px] uppercase font-black text-slate-400 tracking-wider font-mono">Ukur Kedalaman Tapak Ban</span>
                        <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[8px] font-mono leading-none">Sebelumnya: {tyre.rtd_1} mm</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[9px] font-bold text-slate-500 mb-0.5 text-left">Groove 1 (mm) *</label>
                          <input
                            type="number"
                            step="0.1"
                            required
                            value={qInspectRtd1}
                            onChange={(e) => setQInspectRtd1(Number(e.target.value))}
                            className={`w-full text-xs p-1.5 border rounded text-center focus:outline-none font-mono bg-white ${isRtdInvalid ? 'border-rose-300 focus:ring-1 focus:ring-rose-500' : 'border-slate-200 focus:border-amber-500'}`}
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-slate-500 mb-0.5 text-left">Groove 2 (mm)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={qInspectRtd2}
                            onChange={(e) => setQInspectRtd2(Number(e.target.value))}
                            className="w-full text-xs p-1.5 border border-slate-200 rounded text-center focus:border-amber-500 focus:outline-none font-mono bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-slate-500 mb-0.5 text-left">Groove 3 (mm)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={qInspectRtd3}
                            onChange={(e) => setQInspectRtd3(Number(e.target.value))}
                            className="w-full text-xs p-1.5 border border-slate-200 rounded text-center focus:border-amber-500 focus:outline-none font-mono bg-white"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Tipe Kerusakan Lapangan (Jika Ada)</label>
                      <input
                        type="text"
                        value={qDamageType}
                        onChange={(e) => setQDamageType(e.target.value)}
                        placeholder="contoh: Sidewall cut, tread chip, bead separation"
                        className="w-full text-xs p-2 border border-slate-200 rounded focus:border-amber-500 outline-none bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-2">
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Tanggal Inspeksi</label>
                        <input
                          type="date"
                          disabled
                          readOnly
                          value={qTransactionDate}
                          className="w-full text-xs p-1.5 border border-slate-200 rounded font-mono outline-none bg-slate-100 text-slate-700 cursor-not-allowed font-bold"
                        />
                        <span className="text-[9px] text-amber-600 font-medium italic mt-0.5 block">Mengikuti Tanggal Pembaruan HM/KM</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Catatan Inspeksi</label>
                      <textarea
                        rows={2}
                        value={qInspectNotes}
                        onChange={(e) => setQInspectNotes(e.target.value)}
                        placeholder="Tulis detail rekomendasi seperti rotasi, koreksi tekanan dll"
                        className="w-full text-xs p-2 border border-slate-200 rounded focus:border-amber-500 outline-none bg-white"
                      />
                    </div>

                    <div className="flex gap-2 justify-end pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setQuickActionSlot(null);
                          setQuickActionType(null);
                        }}
                        className="px-3 py-2 border border-slate-200 text-xs font-semibold text-slate-500 hover:bg-slate-50 rounded cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={isRtdInvalid}
                        className="px-4 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-bold rounded shadow transition flex items-center gap-1 cursor-pointer"
                      >
                        <Activity className="h-4 w-4" /> Simpan Inspeksi Lapangan
                      </button>
                    </div>
                  </form>
                );
              })()}

              {/* SECTION D: DEMOUNT FORM (when option chosen) */}
              {quickActionType === 'DEMOUNT' && (() => {
                const mount = mountings.find(m => m.equipment_id === targetUnit.id && m.axle_position === quickActionSlot);
                const tyre = mount ? tyres.find(t => t.serial_number === mount.tyre_id && t.status === 'MOUNTED') : null;
                if (!tyre) return null;

                return (
                  <form onSubmit={handleQuickDemountSubmit} className="space-y-3.5 text-left">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex justify-between items-center text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => setQuickActionType('SELECT_ACTION')}
                        className="text-amber-600 hover:text-amber-800 font-bold flex items-center gap-1 cursor-pointer font-sans"
                      >
                        <ChevronLeft className="h-4 w-4" /> Kembali
                      </button>
                      <span className="text-slate-500">Pelepasan: <strong className="text-slate-700 font-mono">{tyre.serial_number}</strong></span>
                    </div>

                    {/* Reference SPK / Work Order selector */}
                    {(() => {
                      const relevantOpenWOs = workOrders.filter(wo => wo.equipment_id === targetUnit.id && wo.status === 'RELEASED');
                      if (relevantOpenWOs.length === 0) return null;
                      return (
                        <div className="space-y-1 bg-amber-50/50 border border-amber-200/60 p-2.5 rounded-xl animate-fade-in font-sans">
                          <label className="block text-[10px] uppercase font-bold text-amber-800 flex items-center gap-1">
                            <FileSignature className="h-3 w-3 stroke-[3px]" />
                            📜 Referensi SPK / Work Order Terbit Unit Ini
                          </label>
                          <select
                            value={selectedWOIdForQuickDemount}
                            onChange={(e) => {
                              const val = e.target.value;
                              setSelectedWOIdForQuickDemount(val);
                              if (val) {
                                const parent = workOrders.find(wo => wo.id === val);
                                if (parent) {
                                  const plannedItem = parent.items.find(item => item.type === 'DEMOUNT' && item.tyre_id === tyre.serial_number);
                                  if (plannedItem) {
                                    setQDemountRtd1(plannedItem.rtd_1 || 0);
                                    setQDemountRtd2(plannedItem.rtd_2 || 0);
                                    setQDemountRtd3(plannedItem.rtd_3 || 0);
                                    if (plannedItem.reason) {
                                      setQDemountReason(plannedItem.reason as any);
                                    }
                                    if (plannedItem.next_status) {
                                      setQDemountNextStatus(plannedItem.next_status as any);
                                    }
                                    alert(`[Auto Fill] Mengisi data de-mounting ban S/N ${tyre.serial_number} berdasarkan instruksi SPK #${parent.id}.`);
                                  } else {
                                    alert(`Peringatan: SPK #${parent.id} terpilih, namun tidak ada instruksi pelepasan (DEMOUNT) untuk ban S/N ${tyre.serial_number} di draf SPK.`);
                                  }
                                }
                              }
                            }}
                            className="w-full text-xs font-bold p-2 border border-amber-200 focus:border-amber-500 rounded outline-none bg-white font-sans"
                          >
                            <option value="">-- Melaksanakan tanpa relasi SPK (Manual) --</option>
                            {relevantOpenWOs.map(wo => (
                              <option key={wo.id} value={wo.id}>
                                SPK ID #{wo.id} - Planner {wo.planner_name} (Released {wo.date})
                              </option>
                            ))}
                          </select>
                          <span className="block text-[9px] text-amber-700 font-sans">Menghubungkan pelepasan ban ini dengan berkas Surat Perintah Kerja site.</span>
                        </div>
                      );
                    })()}

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Alasan Pelepasan Ban *</label>
                        <select
                          value={qDemountReason}
                          onChange={(e) => setQDemountReason(e.target.value as any)}
                          className="w-full text-xs p-2 border border-slate-200 rounded hover:border-slate-300 focus:border-amber-500 outline-none bg-white"
                        >
                          <option value="ROTATION">ROTASI POSISI / BAN SEREP</option>
                          <option value="WEAR LIMIT">MELEBIHI BATAS WEAR LIMIT (Gundul)</option>
                          <option value="DAMAGE">KERUSAKAN FISIK (Puncture/Slashed)</option>
                          <option value="RETREAD">DIKIRIM RETREAD (Vulkanisir Ulang)</option>
                          <option value="SCRAP">SCRAP / AFKIR TOTAL</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Status Tujuan Ban *</label>
                        <select
                          value={qDemountNextStatus}
                          onChange={(e) => setQDemountNextStatus(e.target.value as any)}
                          className="w-full text-xs p-2 border border-slate-200 rounded hover:border-slate-300 focus:border-amber-500 outline-none bg-white"
                        >
                          <option value="STOCK">STOCK (Siap pasang kembali di lain waktu)</option>
                          <option value="REPAIR">REPAIR (Bengkel vendor pemulihan ban)</option>
                          <option value="SCRAP">SCRAP (Dibuang / tidak bisa dipakai lagi)</option>
                        </select>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-2.5">
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="block text-[10px] uppercase font-black text-slate-400 tracking-wider font-mono">Input Hasil Akhir Tread RTD</span>
                        <span className="bg-slate-150 text-slate-500 px-1.5 py-0.5 rounded text-[8px] font-mono leading-none font-semibold">Sblm: {tyre.rtd_1} mm</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[9px] font-bold text-slate-500 mb-0.5 text-left">Final Groove 1 (mm) *</label>
                          <input
                            type="number"
                            step="0.1"
                            required
                            value={qDemountRtd1}
                            onChange={(e) => setQDemountRtd1(Number(e.target.value))}
                            className="w-full text-xs p-1.5 border border-slate-200 rounded text-center focus:border-amber-500 focus:outline-none font-mono bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-slate-500 mb-0.5 text-left">Final Groove 2 (mm)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={qDemountRtd2}
                            onChange={(e) => setQDemountRtd2(Number(e.target.value))}
                            className="w-full text-xs p-1.5 border border-slate-200 rounded text-center focus:border-amber-500 focus:outline-none font-mono bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-slate-500 mb-0.5 text-left">Final Groove 3 (mm)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={qDemountRtd3}
                            onChange={(e) => setQDemountRtd3(Number(e.target.value))}
                            className="w-full text-xs p-1.5 border border-slate-200 rounded text-center focus:border-amber-500 focus:outline-none font-mono bg-white"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-2">
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Tanggal Pelepasan</label>
                        <input
                          type="date"
                          disabled
                          readOnly
                          value={qTransactionDate}
                          className="w-full text-xs p-1.5 border border-slate-200 rounded font-mono outline-none bg-slate-100 text-slate-700 cursor-not-allowed font-bold"
                        />
                        <span className="text-[9px] text-amber-600 font-medium italic mt-0.5 block">Mengikuti Tanggal Pembaruan HM/KM</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Catatan Pelepasan Ban</label>
                      <textarea
                        rows={2}
                        value={qDemountNotes}
                        onChange={(e) => setQDemountNotes(e.target.value)}
                        placeholder="Tulis alasan teknis pelepasan, misal kawat terlihat, bengkak, bocor halus"
                        className="w-full text-xs p-2 border border-slate-200 rounded focus:border-amber-500 outline-none bg-white"
                      />
                    </div>

                    <div className="flex gap-2 justify-end pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setQuickActionSlot(null);
                          setQuickActionType(null);
                        }}
                        className="px-3 py-2 border border-slate-200 text-xs font-semibold text-slate-500 hover:bg-slate-50 rounded cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 bg-red-650 hover:bg-red-700 text-white text-xs font-bold rounded shadow transition flex items-center gap-1 cursor-pointer"
                      >
                        <Wrench className="h-4 w-4" /> Proses Pelepasan Ban
                      </button>
                    </div>
                  </form>
                );
              })()}

            </div>
          </div>
        </div>
        );
      })()}

      {/* Floating Edit Equipment Modal Overlay */}
      {editingEq && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                <Pencil className="h-4 w-4 text-amber-500 animate-pulse" />
                Edit Master Unit: {editingEq.unit_number}
              </span>
              <button 
                type="button"
                onClick={() => setEditingEq(null)}
                className="text-slate-400 hover:text-white cursor-pointer text-xs font-mono font-bold"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleSaveEditEquipment} className="p-5 space-y-4 max-h-[85vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1 font-sans">Nomor Unit / Kode Lambung *</label>
                  <input
                    type="text"
                    value={editUnitNumber}
                    onChange={(e) => setEditUnitNumber(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none uppercase font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1 font-sans">Tipe Unit Tambang *</label>
                  <select
                    value={editUnitType}
                    onChange={(e) => setEditUnitType(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-medium focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  >
                    <option value="Rigid Dump Truck">Rigid Dump Truck (Heavy)</option>
                    <option value="Articulated Dump Truck">Articulated Dump Truck (Muck)</option>
                    <option value="Excavator">Excavator / Shovel loader</option>
                    <option value="Grader">Motor Grader</option>
                    <option value="Other">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1 font-sans">Penempatan Site Pertambangan *</label>
                  <select
                    value={editSiteId}
                    onChange={(e) => setEditSiteId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-medium focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  >
                    <option value="">-- Pilih Site Pemilik --</option>
                    {allowedSites.map((site) => (
                      <option key={site.id} value={site.id}>{site.name} ({site.code})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1 font-sans">Merek Pabrikan *</label>
                  <input
                    type="text"
                    value={editBrand}
                    onChange={(e) => setEditBrand(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-medium focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1 font-sans">Model Unit *</label>
                  <input
                    type="text"
                    value={editModel}
                    onChange={(e) => setEditModel(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-medium focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1 font-sans">Tahun Perakitan Unit</label>
                  <input
                    type="number"
                    value={editYear}
                    onChange={(e) => setEditYear(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1 font-sans">Toleransi Beda RTD Dual (mm)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={editRtdToleranceDual}
                    onChange={(e) => setEditRtdToleranceDual(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1 font-sans">Pelacakan Masa Pakai *</label>
                  <div className="flex gap-4 mt-2">
                    <label className="text-xs flex items-center gap-1.5 cursor-pointer font-semibold text-slate-600">
                      <input
                        type="checkbox"
                        checked={editUseKM}
                        onChange={(e) => setEditUseKM(e.target.checked)}
                        className="accent-amber-500 rounded h-3.5 w-3.5 cursor-pointer"
                      />
                      KM
                    </label>
                    <label className="text-xs flex items-center gap-1.5 cursor-pointer font-semibold text-slate-600">
                      <input
                        type="checkbox"
                        checked={editUseHM}
                        onChange={(e) => setEditUseHM(e.target.checked)}
                        className="accent-amber-500 rounded h-3.5 w-3.5 cursor-pointer"
                      />
                      HM
                    </label>
                  </div>
                </div>
              </div>

              {/* Layout Info (Read-Only to preserve active mountings relationship and prevent data corruption) */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider font-mono">Skema Rangka & Sasis (Terkunci)</div>
                <div className="grid grid-cols-2 gap-2 mt-1.5 text-xs font-medium text-slate-700">
                  <div>Tipe Sasis: <span className="font-bold text-slate-800 font-mono">{editingEq.position_prefix === 'H' ? 'HEAD / PRIME MOVER' : 'TRAILER / TRUCK'}</span></div>
                  <div>Jumlah Roda: <span className="font-bold text-slate-800 font-mono">{editingEq.tyre_count} Roda</span></div>
                </div>
                <p className="text-[9px] text-slate-500 mt-1.5 leading-relaxed font-sans">
                  * Untuk menjaga integritas sasis yang sedang aktif dan log sejarah pemeriksaan RTD ban terpasang, tipe sasis dan jumlah ban bawaan pabrik tidak dapat diubah setelah pendaftaran awal.
                </p>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingEq(null)}
                  className="px-3.5 py-1.5 border border-slate-200 text-xs font-semibold text-slate-500 hover:bg-slate-50 rounded cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-900 text-xs font-bold rounded shadow-sm hover:shadow transition cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Detail Modal */}
      {selectedUnitForDetail && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-950 border border-slate-700 rounded-2xl w-full max-w-sm max-h-[90vh] overflow-y-auto shadow-2xl relative">
            <button
              onClick={() => setSelectedUnitForDetail(null)}
              className="absolute top-3 right-3 p-1 rounded-full bg-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-700 transition"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="p-5">
              {renderVirtualAxlesLayout(selectedUnitForDetail)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
