/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { Tyre, Equipment, Mounting, Inspection, Demounting, Repair, ScrapAnalysis, User, WorkOrder, WorkOrderItem, Company, ScrapGuide, PriceListItem, WOAttribute } from '../types';
import SafetyConfirmModal from './SafetyConfirmModal';
import {
  Wrench,
  Disc,
  ArrowUpRight,
  ArrowDownLeft,
  Eye,
  Camera,
  Activity,
  AlertTriangle,
  History,
  FileText,
  UserCheck,
  X,
  Search,
  Download,
  Calendar,
  Clock,
  Info,
  Printer,
  Plus,
  Check,
  CheckCircle,
  FileSpreadsheet,
  AlertOctagon,
  FilePlus,
  CheckCircle2,
  Trash2,
  Edit2,
  Save,
  RefreshCcw
} from 'lucide-react';

const ensureHttps = (url: string | undefined | null): string => {
  if (!url) return '';
  if (typeof url === 'string' && url.startsWith('http://') && window.location.protocol === 'https:') {
    return url.replace(/^http:\/\//i, 'https://');
  }
  return url;
};

interface TransactionManagementProps {
  tyres: Tyre[];
  equipment: Equipment[];
  mountings: Mounting[];
  inspections: Inspection[];
  repairs: Repair[];
  scrapAnalyses: ScrapAnalysis[];
  scrapGuides: ScrapGuide[];
  onAddMounting: (m: Omit<Mounting, 'id'> & { rtd_1?: number; rtd_2?: number; rtd_3?: number }) => void;
  onAddInspection: (i: Omit<Inspection, 'id'>) => void;
  onAddDemounting: (d: Omit<Demounting, 'id'>) => void;
  onAddRepair: (r: Omit<Repair, 'id'>) => void;
  onUpdateRepair: (r: Repair) => void;
  onAddScrap: (s: Omit<ScrapAnalysis, 'id'>) => void;
  onUpdateScrap?: (s: ScrapAnalysis) => void;
  onRevertScrap?: (scrapId: number, tyreId: string) => void;
  currentUser: User;
  currentSiteId: number | 'all';
  workOrders: WorkOrder[];
  onAddWorkOrder: (wo: Omit<WorkOrder, 'id'>) => void;
  onUpdateWorkOrder: (wo: WorkOrder) => void;
  onDeleteWorkOrder: (id: string) => void;
  companies: Company[];
  initialSearchQuery?: string;
  priceList?: PriceListItem[];
  woAttributes?: WOAttribute[];
  onUpdateWoAttributes?: (newAttrs: WOAttribute[]) => void;
}

export default function TransactionManagement({
  tyres,
  equipment,
  mountings,
  inspections,
  repairs,
  scrapAnalyses,
  scrapGuides,
  onAddMounting,
  onAddInspection,
  onAddDemounting,
  onAddRepair,
  onUpdateRepair,
  onAddScrap,
  onUpdateScrap,
  onRevertScrap,
  currentUser,
  currentSiteId,
  workOrders,
  onAddWorkOrder,
  onUpdateWorkOrder,
  onDeleteWorkOrder,
  companies = [],
  initialSearchQuery,
  priceList = [],
  woAttributes = [],
  onUpdateWoAttributes = () => {}
}: TransactionManagementProps) {
  const [activeSubTab, setActiveSubTab] = useState<'work_order' | 'mount' | 'inspect' | 'demount' | 'repair' | 'scrap'>('work_order');
  const [manualDate, setManualDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  // Work Order Management States
  const [woViewMode, setWoViewMode] = useState<'list' | 'create' | 'pdf'>('list');
  const [selectedWOForView, setSelectedWOForView] = useState<WorkOrder | null>(null);
  const [editingWoId, setEditingWoId] = useState<string | null>(null);

  // Find current company and site details based on the selected Work Order's site ID or the logged-in user's company ID
  const resolvedBrandDetails = useMemo(() => {
    const siteId = selectedWOForView ? selectedWOForView.site_id : (currentUser?.company_id || 1);
    const siteObj = companies?.find(c => c.id === siteId);

    if (!siteObj) {
      return {
        companyName: selectedWOForView?.company_name || 'PT. MITRA BARITO UTAMA',
        siteName: 'Samboja Coal Project',
        siteLocation: 'Kalimantan Timur',
        siteCode: 'SBL'
      };
    }

    let companyName = siteObj.name;
    let siteName = siteObj.name;
    let siteLocation = siteObj.address || 'Kalimantan Timur';
    let siteCode = siteObj.code || 'SBL';

    // If it has a parent_id, seek parent holding company name
    if (siteObj.parent_id) {
      const parentObj = companies?.find(c => c.id === siteObj.parent_id);
      if (parentObj) {
        companyName = parentObj.name;
        siteName = siteObj.name;
      }
    }

    return {
      companyName,
      siteName,
      siteLocation,
      siteCode
    };
  }, [selectedWOForView, companies, currentUser]);

  const defaultCompanyName = useMemo(() => {
    const userSite = companies?.find(c => c.id === currentUser?.company_id);
    if (!userSite) return 'PT. MITRA BARITO UTAMA';
    if (userSite.parent_id) {
      const parent = companies?.find(c => c.id === userSite.parent_id);
      return parent ? parent.name : userSite.name;
    }
    return userSite.name;
  }, [companies, currentUser]);
  
  const availableGuides = useMemo(() => {
    let holdingId: number;
    if (typeof currentSiteId === 'number') {
       const siteCompany = companies.find(c => c.id === currentSiteId);
       holdingId = siteCompany?.parent_id || currentSiteId;
    } else {
       const userCompany = companies.find(c => c.id === currentUser.company_id);
       holdingId = userCompany?.parent_id || currentUser.company_id;
    }
    return scrapGuides.filter(g => g.company_id === holdingId);
  }, [scrapGuides, companies, currentUser, currentSiteId]);
  
  // Work Order Creator States
  const [woCompanyName, setWoCompanyName] = useState<string>(() => {
    const userSite = companies?.find(c => c.id === currentUser?.company_id);
    if (!userSite) return 'PT. MITRA BARITO UTAMA';
    if (userSite.parent_id) {
      const parent = companies?.find(c => c.id === userSite.parent_id);
      return parent ? parent.name : userSite.name;
    }
    return userSite.name;
  });
  const [woEquipmentId, setWoEquipmentId] = useState<number>(0);
  const [woPlannerName, setWoPlannerName] = useState(currentUser?.name || '');
  const [woTyremanName, setWoTyremanName] = useState('');
  const [woDriverName, setWoDriverName] = useState('');
  const [woDate, setWoDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [woMountLines, setWoMountLines] = useState<Array<{
    axle_position: string;
    tyre_id: string;
    reason: string;
    rtd_1: number;
    rtd_2: number;
    rtd_3: number;
    cold_inflation_pressure: number;
  }>>([]);
  const [woDemountLines, setWoDemountLines] = useState<Array<{
    tyre_id: string;
    reason: string;
    next_status: string;
    rtd_1_final: number;
    rtd_2_final: number;
    rtd_3_final: number;
  }>>([]);

  // Interactive transaction fields state
  const [isAttrModalOpen, setIsAttrModalOpen] = useState(false);
  const [attrCategory, setAttrCategory] = useState<'ALASAN_PASANG' | 'ALASAN_LEPAS' | 'TUJUAN_AKHIR'>('ALASAN_PASANG');
  const [attrValue, setAttrValue] = useState('');
  const [attrSystemValue, setAttrSystemValue] = useState<'STOCK' | 'REPAIR' | 'SCRAP'>('STOCK');

  const [targetTyreSN, setTargetTyreSN] = useState('');
  const [targetEquipmentId, setTargetEquipmentId] = useState('');
  const [axlePosition, setAxlePosition] = useState('');
  const [inflationPressure, setInflationPressure] = useState<number>(110);
  const [mountNotes, setMountNotes] = useState('');
  const [mountRtd1, setMountRtd1] = useState<number>(0);
  const [mountRtd2, setMountRtd2] = useState<number>(0);
  const [mountRtd3, setMountRtd3] = useState<number>(0);

  // Inspection states
  const [inspectTyreSN, setInspectTyreSN] = useState('');
  const [inspectRtd1, setInspectRtd1] = useState<number>(40.0);
  const [inspectRtd2, setInspectRtd2] = useState<number>(0);
  const [inspectRtd3, setInspectRtd3] = useState<number>(0);
  const [inspectPressure, setInspectPressure] = useState<number>(105);
  const [visualCondition, setVisualCondition] = useState<'GOOD' | 'MINOR DAMAGE' | 'MAJOR DAMAGE' | 'CRITICAL'>('GOOD');
  const [damageType, setDamageType] = useState('');
  const [inspectNotes, setInspectNotes] = useState('');

  // Master Attributes Filtering for Multi-Company isolation
  const activeCompanyId = useMemo(() => {
    return currentUser?.company_id || 0;
  }, [currentUser]);

  const activeCompanyAttributes = useMemo(() => {
    return woAttributes.filter(attr => attr.company_id === activeCompanyId);
  }, [woAttributes, activeCompanyId]);

  const reasonsForMounting = useMemo(() => {
    const custom = activeCompanyAttributes
      .filter(attr => attr.category === 'ALASAN_PASANG')
      .map(attr => attr.value);
    const defaults = ["Penggantian Ban Standar", "Pemasangan Ban Baru", "Rotasi Ban Sumbu", "Pemasangan Kembali setelah Repair"];
    return Array.from(new Set([...defaults, ...custom]));
  }, [activeCompanyAttributes]);

  const reasonsForDemounting = useMemo(() => {
    const custom = activeCompanyAttributes
      .filter(attr => attr.category === 'ALASAN_LEPAS')
      .map(attr => attr.value);
    const defaults = ["ROTASI (ROTATION)", "BATAS AUS (WEAR LIMIT)", "KERUSAKAN (DAMAGE)", "RETREAD (VULKANISASI)", "AFKIR (SCRAP)"];
    return Array.from(new Set([...defaults, ...custom]));
  }, [activeCompanyAttributes]);

  const destinationsForDemounting = useMemo(() => {
    const custom = activeCompanyAttributes
      .filter(attr => attr.category === 'TUJUAN_AKHIR')
      .map(attr => ({
        label: attr.value,
        system_value: attr.system_value || 'STOCK'
      }));
    
    const defaults = [
      { label: "GUDANG STOCK", system_value: "STOCK" },
      { label: "REPAIR", system_value: "REPAIR" },
      { label: "SCRAP / JUNK", system_value: "SCRAP" }
    ];

    const combined = [...defaults];
    custom.forEach(cust => {
      if (!combined.some(item => item.label.toUpperCase() === cust.label.toUpperCase())) {
        combined.push(cust);
      }
    });
    return combined;
  }, [activeCompanyAttributes]);

  // Demount states
  const [demountTyreSN, setDemountTyreSN] = useState('');
  const [demountRtd1, setDemountRtd1] = useState<number>(30.0);
  const [demountRtd2, setDemountRtd2] = useState<number>(0);
  const [demountRtd3, setDemountRtd3] = useState<number>(0);
  const [demountReason, setDemountReason] = useState<Demounting['reason']>('ROTATION');
  const [demountNextStatus, setDemountNextStatus] = useState<'STOCK' | 'REPAIR' | 'SCRAP'>('STOCK');
  const [demountNotes, setDemountNotes] = useState('');

  // Repair states
  const [repairTyreSN, setRepairTyreSN] = useState('');
  const [repairType, setRepairType] = useState<Repair['repair_type']>('PUNCTURE REPAIR');
  const [patternRetread, setPatternRetread] = useState('');
  const [repairVendor, setRepairVendor] = useState('');
  const [repairCost, setRepairCost] = useState<number>(0);
  const [repairDesc, setRepairDesc] = useState('');

  // Scrap Analysis states
  const [scrapTyreSN, setScrapTyreSN] = useState('');
  const [scrapReasonPreset, setScrapReasonPreset] = useState('');
  const [customScrapReason, setCustomScrapReason] = useState('');
  const [damageCategory, setDamageCategory] = useState('');
  const [damageCausePreset, setDamageCausePreset] = useState('OPERATIONAL');
  const [customDamageCause, setCustomDamageCause] = useState('');
  const [scrapRtd, setScrapRtd] = useState<number>(8.0);
  const [scrapRtd2, setScrapRtd2] = useState<number>(0);
  const [scrapRtd3, setScrapRtd3] = useState<number>(0);
  const [scrapPhoto, setScrapPhoto] = useState('https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&q=80&w=400');
  const [claimEligible, setClaimEligible] = useState(false);
  const [scrapNotes, setScrapNotes] = useState('');
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);

  // Hostinger Image Upload Config & Status State Variables
  const [hostingerUploadUrl, setHostingerUploadUrl] = useState<string>(() => {
    try {
      return localStorage.getItem('tms_hostinger_upload_url') || 'https://vbsystem.net/upload.php';
    } catch {
      return 'https://vbsystem.net/upload.php';
    }
  });
  const [hostingerSecret, setHostingerSecret] = useState<string>(() => {
    try {
      return localStorage.getItem('tms_hostinger_upload_secret') || 'vbsystem_photo_secret_2026';
    } catch {
      return 'vbsystem_photo_secret_2026';
    }
  });
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'failed' | 'fallback'>('idle');
  const [uploadError, setUploadError] = useState<string>('');
  const [showUploadSettings, setShowUploadSettings] = useState<boolean>(false);

  // Scrap editing states
  const [editingScrap, setEditingScrap] = useState<ScrapAnalysis | null>(null);
  const [editScrapRtd, setEditScrapRtd] = useState<number>(0);
  const [editScrapRtd2, setEditScrapRtd2] = useState<number>(0);
  const [editScrapRtd3, setEditScrapRtd3] = useState<number>(0);
  const [editScrapReasonPreset, setEditScrapReasonPreset] = useState<string>('');
  const [editCustomScrapReason, setEditCustomScrapReason] = useState<string>('');
  const [editDamageCategory, setEditDamageCategory] = useState<string>('');
  const [editScrapPhoto, setEditScrapPhoto] = useState<string>('');
  const [editClaimEligible, setEditClaimEligible] = useState<boolean>(false);
  const [editScrapNotes, setEditScrapNotes] = useState<string>('');

  // Decision Modal states for active In Progress repair records
  const [selectedRepairForAction, setSelectedRepairForAction] = useState<Repair | null>(null);
  const [editingRepair, setEditingRepair] = useState<Repair | null>(null);
  const [actionCost, setActionCost] = useState<number>(0);
  const [actionMaterials, setActionMaterials] = useState<string>('');
  const [actionPatternRetread, setActionPatternRetread] = useState<string>('');
  const [actionRtdAfterRepair, setActionRtdAfterRepair] = useState<number>(24);
  const [actionNotes, setActionNotes] = useState<string>('');
  const [rejectReason, setRejectReason] = useState<string>('');
  const [showRejectForm, setShowRejectForm] = useState<boolean>(false);

  // Additional repair filter and detail view states (KPI optimized)
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedRepairForView, setSelectedRepairForView] = useState<Repair | null>(null);

  // Sync with Global Search if provided
  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setSearchQuery(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  // Safety confirm modal state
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

  // Export to CSV/Excel for Vendor Performance Review
  const handleExportExcel = (filteredList: Repair[]) => {
    const headers = [
      'Ref ID',
      'Tanggal Pengajuan',
      'Tanggal Selesai/Eksekusi',
      'Serial Number Ban',
      'Ukuran Ban',
      'Brand Ban',
      'Jenis Tindakan',
      'Pattern Retread/Baru',
      'Bengkel Vendor',
      'Deskripsi Kerusakan',
      'Kedalaman Tread (mm)',
      'Tindakan Ke',
      'Biaya Final (Rp)',
      'Status Perbaikan',
      'Durasi KPI (Hari)',
      'Catatan Detail'
    ];

    const rows = filteredList.map(r => {
      const associatedTyre = tyres.find(t => t.serial_number === r.tyre_id);
      
      const tyreHistoryRepairs = repairs
        .filter(allRep => allRep.tyre_id === r.tyre_id)
        .sort((a, b) => new Date(a.repair_date_in).getTime() - new Date(b.repair_date_in).getTime() || a.id - b.id);
      const seqNum = tyreHistoryRepairs.findIndex(allRep => allRep.id === r.id) + 1;

      const start = new Date(r.repair_date_in);
      const end = r.repair_date_out ? new Date(r.repair_date_out) : new Date();
      const durationDays = Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

      const rtdValue = r.repair_type === 'RETREAD' ? (r.rtd_after_repair || '-') : (associatedTyre?.rtd_1 || '-');

      return [
        r.id,
        r.repair_date_in,
        r.repair_date_out || 'In Progress',
        `"${r.tyre_id}"`,
        associatedTyre?.size || '-',
        associatedTyre?.manufacture || '-',
        r.repair_type,
        r.repair_type === 'RETREAD' ? (r.pattern_retread || '-') : '-',
        `"${r.repair_vendor || '-'}"`,
        `"${(r.damage_description || '').replace(/"/g, '""')}"`,
        rtdValue,
        seqNum,
        r.repair_cost || 0,
        r.repair_status === 'COMPLETED' ? 'APPROVED' : r.repair_status === 'FAILED' ? 'REJECTED' : r.repair_status,
        durationDays,
        `"${(r.notes || '').replace(/\n/g, ' ').replace(/"/g, '""')}"`
      ];
    });

    const csvContent = "\uFEFF" + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Histori_Repair_Retread_Vendor_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper to pre-populate and open decision modal
  const handleOpenDecisionModal = (rep: Repair) => {
    setSelectedRepairForAction(rep);
    setActionCost(rep.repair_cost || 0);
    setActionMaterials('');
    
    // Find the associated tyre to pre-populate retread pattern or depth
    const associatedTyre = tyres.find(t => t.serial_number === rep.tyre_id);
    setActionPatternRetread(rep.pattern_retread || associatedTyre?.pattern || '');
    setActionRtdAfterRepair(rep.rtd_after_repair || associatedTyre?.otd || 24);
    setActionNotes(rep.notes || '');
    setRejectReason('');
    setShowRejectForm(false);
  };

  // Decision Modal Approve submission helper
  const handleApproveRepair = () => {
    if (!selectedRepairForAction) return;

    if (selectedRepairForAction.repair_type === 'RETREAD' && !actionPatternRetread) {
      alert('Masukkan Pattern Retread baru yang diterapkan pada ban!');
      return;
    }

    const updatedNotes = [
      actionNotes.trim(),
      actionMaterials.trim() ? `• Material Perbaikan: ${actionMaterials.trim()}` : null
    ].filter(Boolean).join('\n');

    onUpdateRepair({
      ...selectedRepairForAction,
      repair_status: 'COMPLETED',
      repair_cost: Number(actionCost),
      repair_date_out: new Date().toISOString().split('T')[0],
      pattern_retread: selectedRepairForAction.repair_type === 'RETREAD' ? actionPatternRetread : undefined,
      rtd_after_repair: selectedRepairForAction.repair_type === 'RETREAD' ? Number(actionRtdAfterRepair) : undefined,
      notes: updatedNotes || undefined
    });

    alert(`Tindakan ${selectedRepairForAction.repair_type} untuk ban ${selectedRepairForAction.tyre_id} disetujui (Status: COMPLETED). Sisa depth dikonversi ke ${selectedRepairForAction.repair_type === 'RETREAD' ? `${actionRtdAfterRepair} mm (Pattern: ${actionPatternRetread})` : 'kondisi semula'}, ban dikembalikan ke Gudang Site (STOCK). Cost terhitung penuh sebesar Rp ${Number(actionCost).toLocaleString('id-ID')}.`);
    setSelectedRepairForAction(null);
  };

  // Decision Modal Reject submission helper
  const handleRejectRepair = () => {
    if (!selectedRepairForAction) return;
    if (!rejectReason.trim()) {
      alert('Silakan tuliskan alasan penolakan tindakan terlebih dahulu.');
      return;
    }

    onUpdateRepair({
      ...selectedRepairForAction,
      repair_status: 'FAILED',
      repair_cost: 0, // Cost is set to 0 as per instructions
      repair_date_out: new Date().toISOString().split('T')[0],
      notes: `[REJECTED/CANCELLED] Alasan: ${rejectReason.trim()} \n${actionNotes.trim()}`
    });

    alert(`Tindakan ${selectedRepairForAction.repair_type} untuk ban ${selectedRepairForAction.tyre_id} ditolak (Status: FAILED). Biaya diset ke Rp 0, ban dikembalikan ke Gudang Site (STOCK) untuk penugasan ulang.`);
    setSelectedRepairForAction(null);
  };

  // Upload helper to send file through our secure backend proxy to Hostinger's upload.php
  const uploadImageToHostinger = async (file: File, isEditMode: boolean = false): Promise<string> => {
    setUploadStatus('uploading');
    setUploadError('');
    
    // Convert file to Base64 first to easily send over JSON to our proxy API
    const getBase64 = (f: File): Promise<string> => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(f);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
      });
    };

    try {
      const base64Photo = await getBase64(file);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000); // 20 seconds timeout

      const response = await fetch('/api/proxy-upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          photo: base64Photo,
          hostingerUploadUrl,
          hostingerSecret
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({ error: `Status ${response.status}` }));
        throw new Error(errJson.error || `HTTP Error! Status: ${response.status}`);
      }

      const resJson = await response.json();
      if (resJson && resJson.success && resJson.url) {
        setUploadStatus('success');
        if (isEditMode) {
          setEditScrapPhoto(resJson.url);
        } else {
          setScrapPhoto(resJson.url);
        }
        return resJson.url;
      } else {
        throw new Error(resJson?.message || resJson?.error || 'Format URL respon sukses tidak sesuai.');
      }
    } catch (err: any) {
      console.warn('Hostinger secure proxy upload failed. Initiating fallback base64 storage:', err);
      const isAbort = err.name === 'AbortError';
      const cleanMsg = isAbort 
        ? 'Koneksi timeout. Server lambat merespon.' 
        : (err.message || 'Kesalahan Jaringan.');
      
      setUploadError(cleanMsg);
      setUploadStatus('fallback');

      // Use FileReader Base64 string as offline or connection-safe fallback data
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            if (isEditMode) {
              setEditScrapPhoto(reader.result);
            } else {
              setScrapPhoto(reader.result);
            }
            resolve(reader.result);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  // File loading helper to handle base64 URL conversions (or other local inputs)
  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await uploadImageToHostinger(file, false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingPhoto(true);
  };

  const handleDragLeave = () => {
    setIsDraggingPhoto(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingPhoto(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      await uploadImageToHostinger(file, false);
    }
  };

  const calculateAverageRtd = (v1: number, v2: number, v3: number): string => {
    const vals = [v1, v2, v3].filter(v => typeof v === 'number' && v > 0);
    if (vals.length === 0) return '0.00';
    const sum = vals.reduce((a, b) => a + b, 0);
    return (sum / vals.length).toFixed(2);
  };

  // Filter lists based on Site Isolation (COMP-006)
  const siteFilteredTyres = tyres.filter((t) => {
    if (currentSiteId === 'all') return true;
    return t.site_id === currentSiteId;
  });

  const siteFilteredEquipment = equipment.filter((eq) => {
    if (currentSiteId === 'all') return true;
    return eq.site_id === currentSiteId;
  });

  // STOCK Tyres for Mounting or Repair
  const availableStockTyres = siteFilteredTyres.filter((t) => t.status === 'STOCK');
  // MOUNTED Tyres for Inspections or Demounting
  const activeMountedTyres = siteFilteredTyres.filter((t) => t.status === 'MOUNTED');
  // STOCK or REPAIR Tyres for Scrap Analysis
  const potentialScrapTyres = siteFilteredTyres.filter((t) => t.status === 'STOCK' || t.status === 'REPAIR');

  // DYNAMIC AXLE CALCULATIONS based on Selected Equipment (PRD Section 6.1)
  const selectedEq = siteFilteredEquipment.find((eq) => eq.id === Number(targetEquipmentId));

  const getAvailableAxleSlots = () => {
    if (!selectedEq) return [];
    // Total available positions (e.g. H1 to H6)
    const totalSlots = Array.from({ length: selectedEq.tyre_count }, (_, i) => `${selectedEq.position_prefix}${i + 1}`);

    // Map occupied slots based on active mounted tires dynamically
    const occupiedSlots = mountings
      .filter((m) => m.equipment_id === selectedEq.id)
      .map((m) => m.axle_position);

    return totalSlots.filter((slot) => !occupiedSlots.includes(slot));
  };

  const availableSlots = getAvailableAxleSlots();

  // MOUNTING TRANSACTION SUBMISSION
  const handleMountingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetTyreSN || !targetEquipmentId || !axlePosition) {
      alert('Tolong lengkapi form pemasangan ban!');
      return;
    }

    const eq = siteFilteredEquipment.find((x) => x.id === Number(targetEquipmentId));
    if (!eq) return;

    onAddMounting({
      tyre_id: targetTyreSN,
      equipment_id: eq.id,
      axle_position: axlePosition,
      mounting_date: manualDate,
      hm_at_mounting: eq.current_hm,
      km_at_mounting: eq.current_km,
      cold_inflation_pressure: Number(inflationPressure),
      mounted_by: currentUser.id,
      notes: mountNotes || undefined,
      rtd_1: Number(mountRtd1),
      rtd_2: Number(mountRtd2),
      rtd_3: Number(mountRtd3)
    });

    alert(`Berhasil memasang ban ${targetTyreSN} pada unit ${eq.unit_number} di posisi axle ${axlePosition}!`);
    setTargetTyreSN('');
    setTargetEquipmentId('');
    setAxlePosition('');
    setMountNotes('');
    setMountRtd1(0);
    setMountRtd2(0);
    setMountRtd3(0);
  };

  // INSPECTION SUBMISSION with strict Previous RTD validation checks (PRD Section 6.5)
  const handleInspectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectTyreSN || !inspectRtd1) {
      alert('Tolong lengkapi atribut pemeriksaan ban!');
      return;
    }

    // Find actual tire to check negative RTD value limits
    const tyreObj = tyres.find((t) => t.serial_number === inspectTyreSN);
    if (!tyreObj) return;

    // VALIDATION POINT (PRD Section 6.5: "RTD aktual tidak boleh lebih besar dari RTD pada inspeksi sebelumnya")
    if (inspectRtd1 > tyreObj.rtd_1 ||
        (inspectRtd2 > 0 && inspectRtd2 > (tyreObj.rtd_2 ?? tyreObj.otd)) ||
        (inspectRtd3 > 0 && inspectRtd3 > (tyreObj.rtd_3 ?? tyreObj.otd))) {
      alert(
        `⛔ GAGAL VALIDASI RTD!\n\nKetebalan tapak ban aktual saat dicek tidak boleh melebihi ketebalan terekam sebelumnya.\n\nSilakan periksa kembali kaliper sasis Anda karena ban tidak dapat bertambah tebal akibat keausan!`
      );
      return;
    }

    onAddInspection({
      tyre_id: inspectTyreSN,
      mounting_id: 1, // simulated key reference
      inspection_date: manualDate,
      rtd_1: Number(inspectRtd1),
      rtd_2: Number(inspectRtd2),
      rtd_3: Number(inspectRtd3),
      inflation_pressure: Number(inspectPressure),
      recommended_pressure: 110, // standard reference limit
      visual_condition: visualCondition,
      damage_type: damageType || undefined,
      hm_at_inspection: tyreObj.serial_number.includes('BS-1001') ? 1200 : 450,
      inspected_by: currentUser.id,
      notes: inspectNotes || undefined
    });

    alert(`Inspeksi ban ${inspectTyreSN} berhasil dicatat, RTD diperbarui.`);
    setInspectTyreSN('');
    setInspectNotes('');
    setInspectRtd1(0);
    setInspectRtd2(0);
    setInspectRtd3(0);
  };

  // DEMOUNTING SUBMISSION
  const handleDemountingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!demountTyreSN) {
      alert('Pilih ban terpasang yang akan dilepaskan!');
      return;
    }

    onAddDemounting({
      tyre_id: demountTyreSN,
      mounting_id: 1,
      demounting_date: manualDate,
      rtd_1_final: Number(demountRtd1),
      rtd_2_final: Number(demountRtd2),
      rtd_3_final: Number(demountRtd3),
      hm_at_demounting: 1540,
      km_at_demounting: 11450,
      reason: demountReason,
      next_status: demountNextStatus,
      demounted_by: currentUser.id,
      notes: demountNotes || undefined
    });

    alert(`Ban ${demountTyreSN} dilepaskan dari unit operasional dengan sisa kedalaman ${demountRtd1} mm. Status ban diubah menjadi ${demountNextStatus}.`);
    setDemountTyreSN('');
    setDemountNotes('');
    setDemountRtd1(0);
    setDemountRtd2(0);
    setDemountRtd3(0);
  };

  // REPAIR TRANSACTION SUBMISSION
  const handleRepairSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repairTyreSN || !repairVendor) {
      alert('Tolong isi informasi penugasan repair ban!');
      return;
    }

    if (repairType === 'RETREAD' && !patternRetread) {
      alert('Tolong isi informasi Pattern Retread!');
      return;
    }

    onAddRepair({
      tyre_id: repairTyreSN,
      repair_type: repairType,
      damage_description: repairDesc,
      repair_date_in: manualDate,
      repair_vendor: repairVendor,
      repair_cost: Number(repairCost),
      repair_status: 'IN PROGRESS',
      repaired_by: currentUser.id,
      pattern_retread: repairType === 'RETREAD' ? patternRetread : undefined
    });

    alert(`Ban ${repairTyreSN} dikirim ke bengkel vendor ${repairVendor} untuk tindakan ${repairType === 'RETREAD' ? `RETREAD (${patternRetread})` : 'PUNCTURE REPAIR'}.`);
    setRepairTyreSN('');
    setRepairVendor('');
    setRepairDesc('');
    setPatternRetread('');
  };

  const handleEditPhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await uploadImageToHostinger(file, true);
    }
  };

  const handleSelectScrapForEdit = (scrap: ScrapAnalysis) => {
    setEditingScrap(scrap);
    setEditScrapRtd(scrap.rtd_1_final);
    setEditScrapRtd2(scrap.rtd_2_final ?? 0);
    setEditScrapRtd3(scrap.rtd_3_final ?? 0);
    
    // Check if the reason is a preset in availableGuides
    const reasonIsPreset = availableGuides.some(g => g.scrap_code === scrap.scrap_reason);
    if (reasonIsPreset) {
      setEditScrapReasonPreset(scrap.scrap_reason);
      setEditCustomScrapReason('');
    } else {
      setEditScrapReasonPreset('CUSTOM');
      setEditCustomScrapReason(scrap.scrap_reason);
    }
    setEditDamageCategory(scrap.damage_category);
    setEditScrapPhoto(scrap.photo_1);
    setEditClaimEligible(scrap.claim_eligible);
    setEditScrapNotes(scrap.notes || '');
  };

  const handleRevertToStock = (sa: ScrapAnalysis) => {
    if (!onRevertScrap) return;
    if (confirm('Apakah Anda yakin ingin mengembalikan ban ini (batal scrap) ke status STOCK secara manual? Aksi ini akan menghapus data history scrap ini.')) {
      onRevertScrap(sa.id, sa.tyre_id);
      alert('Berhasil mengembalikan status ban ke STOCK.');
    }
  };

  const handleEditScrapSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingScrap) return;
    if (!editScrapPhoto) {
      alert('Dokumentasi analisis scrap wajib menyertakan foto ban!');
      return;
    }

    const finalScrapReason = editScrapReasonPreset === 'CUSTOM' ? (editCustomScrapReason.trim() || 'Lainnya') : editScrapReasonPreset;

    const updated: ScrapAnalysis = {
      ...editingScrap,
      rtd_1_final: Number(editScrapRtd),
      rtd_2_final: Number(editScrapRtd2),
      rtd_3_final: Number(editScrapRtd3),
      scrap_reason: finalScrapReason,
      damage_category: editDamageCategory,
      photo_1: editScrapPhoto,
      claim_eligible: editClaimEligible,
      notes: editScrapNotes || undefined,
    };

    if (onUpdateScrap) {
      onUpdateScrap(updated);
    }
    alert(`Berhasil memperbarui data scrap untuk ban ${editingScrap.tyre_id}!`);
    setEditingScrap(null);
  };

  // SCRAP ANALYSIS SUBMISSION (PRD Section 6.8 & required photograph)
  const handleScrapSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scrapTyreSN || !scrapPhoto) {
      alert('Dokumentasi analisis scrap wajib menyertakan foto ban!');
      return;
    }

    const t = tyres.find((x) => x.serial_number === scrapTyreSN);
    if (!t) return;

    const finalScrapReason = scrapReasonPreset === 'CUSTOM' ? (customScrapReason.trim() || 'Lainnya') : scrapReasonPreset;
    const finalDamageCause = damageCategory; // Removed Akar Asal Penyebab, using category

    setSafetyModal({
      isOpen: true,
      title: 'TINDAKAN SENSITIF: AFKIR PERMANEN BAN',
      message: `PERINGATAN: Anda akan melakukan afkir permanen (scrap) terhadap Ban #${scrapTyreSN} dengan sebab "${finalScrapReason}". Tindakan ini membelah status ban keluar dari inventaris operasional/gudang dan menutup sejarahnya selamanya. Geser slider keselamatan laparangan di bawah untuk melanjutkan.`,
      actionText: 'Tegaskan Scrap',
      severity: 'danger',
      requireSlider: true,
      requireTypedWord: 'AFKIR',
      onConfirm: () => {
        // Calculate true dynamic lifetime accumulated up to this exact scrap moment
        let calcKm = t.accumulated_km_prior || 0;
        let calcHm = t.accumulated_hm_prior || 0;

        const activeMount = mountings?.find((m) => m.tyre_id === t.serial_number);
        if (activeMount) {
          const activeEq = equipment?.find((e) => e.id === activeMount.equipment_id);
          const eqKm = activeEq?.current_km || 0;
          const eqHm = activeEq?.current_hm || 0;

          const mountInspections = (inspections?.filter((i) => i.mounting_id === activeMount.id) || [])
            .filter((i) => i.km_at_inspection <= eqKm && (i.hm_at_inspection || 0) <= eqHm);
          let maxInspKm = 0;
          let maxInspHm = 0;
          mountInspections.forEach((i) => {
             if (i.km_at_inspection && i.km_at_inspection > maxInspKm) maxInspKm = i.km_at_inspection;
             if (i.hm_at_inspection && i.hm_at_inspection > maxInspHm) maxInspHm = i.hm_at_inspection;
          });

          const latestKm = Math.max(eqKm, maxInspKm);
          const latestHm = Math.max(eqHm, maxInspHm);

          calcKm += Math.max(0, latestKm - (activeMount.km_at_mounting || 0));
          calcHm += Math.max(0, latestHm - (activeMount.hm_at_mounting || 0));
        }

        // Maintain demo placeholder metrics only for baseline dummy entities if they got no other activity
        if (calcKm === 0 && t.serial_number.includes('BS-1001')) {
          calcKm = 7450;
          calcHm = 1245;
        } else if (calcKm === 0 && t.serial_number === 'SN-BS-1002') {
          calcKm = 4400;
          calcHm = 420;
        }

        onAddScrap({
          tyre_id: scrapTyreSN,
          scrap_date: manualDate,
          scrap_reason: finalScrapReason,
          damage_category: damageCategory,
          damage_cause: finalDamageCause,
          rtd_1_final: Number(scrapRtd),
          rtd_2_final: Number(scrapRtd2),
          rtd_3_final: Number(scrapRtd3),
          total_lifetime_km: calcKm,
          total_lifetime_hm: calcHm,
          photo_1: scrapPhoto,
          claim_eligible: claimEligible,
          scrapped_by: currentUser.id,
          notes: scrapNotes || undefined
        });

        alert(`Ban ${scrapTyreSN} dinyatakan SCRAP (Afkir) dengan sebab: "${finalScrapReason}". Rekaman siklus hidup ban ditutup.`);
        setScrapTyreSN('');
        setScrapNotes('');
        setCustomScrapReason('');
        setCustomDamageCause('');
        setScrapRtd(0);
        setScrapRtd2(0);
        setScrapRtd3(0);
      }
    });
  };

  const startEditWorkOrder = (wo: WorkOrder) => {
    setEditingWoId(wo.id);
    setWoCompanyName(wo.company_name);
    setWoEquipmentId(wo.equipment_id);
    setWoPlannerName(wo.planner_name);
    setWoTyremanName(wo.tyreman_name);
    setWoDriverName(wo.driver_name);
    setWoDate(wo.date);
    
    // Separate mounts and demounts
    const mounts = wo.items.filter(item => item.type === 'MOUNT');
    const demounts = wo.items.filter(item => item.type === 'DEMOUNT');
    
    setWoMountLines(mounts.map(m => ({
      axle_position: m.axle_position,
      tyre_id: m.tyre_id,
      reason: m.reason,
      rtd_1: m.rtd_1,
      rtd_2: m.rtd_2 || 0,
      rtd_3: m.rtd_3 || 0,
      cold_inflation_pressure: m.cold_inflation_pressure || 110
    })));

    setWoDemountLines(demounts.map(d => ({
      tyre_id: d.tyre_id,
      reason: (d.reason as any) || 'ROTATION',
      rtd_1_final: d.rtd_1,
      rtd_2_final: d.rtd_2 || 0,
      rtd_3_final: d.rtd_3 || 0,
      next_status: d.next_status || 'STOCK'
    })));
    
    setWoViewMode('create');
  };

  // Pre-filter Tyres for creator inputs
  const stockTyres = tyres.filter(t => t.status === 'STOCK' && (currentSiteId === 'all' || t.site_id === currentSiteId));
  
  const mountedTyresForUnit = tyres.filter(t => {
    if (t.status !== 'MOUNTED') return false;
    const m = mountings.find(mount => mount.tyre_id === t.serial_number);
    return m ? m.equipment_id === woEquipmentId : false;
  });

  const targetUnitObj = equipment.find(eq => eq.id === woEquipmentId);

  // Submit new Work Order
  const handleAddNewWorkOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!woEquipmentId) {
      alert("Harap pilih Unit Sasar terlebih dahulu!");
      return;
    }
    if (woMountLines.length === 0 && woDemountLines.length === 0) {
      alert("Harap tambahkan minimal 1 baris pekerjaan (Pemasangan atau Pelepasan)!");
      return;
    }
    const totalItems = woMountLines.length + woDemountLines.length;
    if (totalItems > 70) {
      alert(`Batas maksimal item dalam satu SPK adalah 70 nomor seri ban (Saat ini: ${totalItems} item).`);
      return;
    }

    // Validate that all lines are filled
    const mountEmpty = woMountLines.some(line => !line.tyre_id || !line.axle_position);
    const demountEmpty = woDemountLines.some(line => !line.tyre_id);
    if (mountEmpty || demountEmpty) {
      alert("Semua item pekerjaan wajib dipilih No. Seri Ban dan Axelnya!");
      return;
    }

    // Validate no serial number duplicates inside the draft
    const allSns = [...woMountLines.map(l => l.tyre_id), ...woDemountLines.map(l => l.tyre_id)];
    const uniqueSns = new Set(allSns);
    if (uniqueSns.size !== allSns.length) {
      alert("Gagal: Terdapat duplikasi nomor seri ban dalam draf SPK yang sama!");
      return;
    }

    // Prepare complete consolidated items list
    const items: WorkOrderItem[] = [
      ...woMountLines.map(l => {
        const tyre = tyres.find(t => t.serial_number === l.tyre_id)!;
        return {
          type: 'MOUNT' as const,
          axle_position: l.axle_position,
          tyre_id: l.tyre_id,
          size: tyre.size,
          manufacture: tyre.manufacture,
          pattern: tyre.pattern,
          rtd_1: l.rtd_1,
          rtd_2: l.rtd_2,
          rtd_3: l.rtd_3,
          cold_inflation_pressure: l.cold_inflation_pressure,
          reason: l.reason
        };
      }),
      ...woDemountLines.map(l => {
        const tyre = tyres.find(t => t.serial_number === l.tyre_id)!;
        return {
          type: 'DEMOUNT' as const,
          axle_position: tyres.find(t => t.serial_number === l.tyre_id) ? mountings.find(m => m.tyre_id === l.tyre_id)?.axle_position || 'N/A' : 'N/A',
          tyre_id: l.tyre_id,
          size: tyre.size,
          manufacture: tyre.manufacture,
          pattern: tyre.pattern,
          rtd_1: l.rtd_1_final,
          rtd_2: l.rtd_2_final,
          rtd_3: l.rtd_3_final,
          reason: l.reason,
          next_status: l.next_status
        };
      })
    ];

    if (editingWoId) {
      const existingWO = workOrders.find(wo => wo.id === editingWoId);
      if (existingWO) {
        onUpdateWorkOrder({
          ...existingWO,
          company_name: woCompanyName,
          date: woDate,
          equipment_id: woEquipmentId,
          equipment_unit_number: targetUnitObj?.unit_number || 'N/A',
          items,
          planner_name: woPlannerName,
          tyreman_name: woTyremanName || 'Belum Ditunjuk',
          driver_name: woDriverName || 'Belum Ditunjuk',
        });
        alert(`Draf SPK / Work Order dengan ID ${editingWoId} berhasil diperbarui.`);
      }
    } else {
      onAddWorkOrder({
        company_name: woCompanyName,
        date: woDate,
        equipment_id: woEquipmentId,
        equipment_unit_number: targetUnitObj?.unit_number || 'N/A',
        site_id: typeof currentSiteId === 'number' ? currentSiteId : (currentUser.company_id || 1),
        items,
        planner_name: woPlannerName,
        tyreman_name: woTyremanName || 'Belum Ditunjuk',
        driver_name: woDriverName || 'Belum Ditunjuk',
        status: 'RELEASED', // Autorelease
        created_at: new Date().toISOString()
      });
      alert(`Draf SPK / Work Order berhasil dibuat dan otomatis bertransisi ke status APPROVED/RELEASED.`);
    }
    
    // Clear state
    setEditingWoId(null);
    setWoViewMode('list');
    setWoEquipmentId(0);
    setWoTyremanName('');
    setWoDriverName('');
    setWoDate(new Date().toISOString().split('T')[0]);
    setWoMountLines([]);
    setWoDemountLines([]);
  };

  return (
    <div id="transaction-mgmt" className="space-y-6">
      {/* Sub Navigation */}
      <div className="flex border-b border-slate-200 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveSubTab('work_order')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider relative -mb-px border-b-2 transition shrink-0 ${
            activeSubTab === 'work_order' ? 'border-amber-500 text-amber-600 font-bold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          📜 SPK / Work Order
        </button>
        <button
          onClick={() => setActiveSubTab('mount')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider relative -mb-px border-b-2 transition shrink-0 ${
            activeSubTab === 'mount' ? 'border-amber-500 text-amber-600 font-bold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          📈 1. Pasang Ban (Mounting)
        </button>
        <button
          onClick={() => setActiveSubTab('inspect')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider relative -mb-px border-b-2 transition shrink-0 ${
            activeSubTab === 'inspect' ? 'border-amber-500 text-amber-600 font-bold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          👁️ 2. Inspeksi RTD (Inspection)
        </button>
        <button
          onClick={() => setActiveSubTab('demount')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider relative -mb-px border-b-2 transition shrink-0 ${
            activeSubTab === 'demount' ? 'border-amber-500 text-amber-600 font-bold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          📉 3. Lepas Ban (Demounting)
        </button>
        <button
          onClick={() => setActiveSubTab('repair')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider relative -mb-px border-b-2 transition shrink-0 ${
            activeSubTab === 'repair' ? 'border-amber-500 text-amber-600 font-bold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          🛠️ 4. Perbaikan Vendor (Repair)
        </button>
        <button
          onClick={() => setActiveSubTab('scrap')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider relative -mb-px border-b-2 transition shrink-0 ${
            activeSubTab === 'scrap' ? 'border-amber-500 text-amber-600 font-bold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          🪓 5. Afkir Ban (Scrap)
        </button>
      </div>

      {/* 0. WORK ORDER / SPK COMPONENT */}
      {activeSubTab === 'work_order' && (
        <div className="space-y-6 animate-fade-in print:p-0 print:absolute print:inset-0 print:bg-white print:z-[9999]">
          {/* Header Dashboard Banner */}
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-sm border border-slate-700 relative overflow-hidden flex flex-col md:flex-row gap-6 md:items-center justify-between text-left print:hidden">
            <div className="space-y-2 z-10">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 font-extrabold text-[10px] uppercase tracking-wider font-mono animate-pulse">
                  DOKUMENTASI OTORISASI UNIT
                </span>
                <span className="text-slate-400 font-mono text-[10px]">• STANDARD OPERATING PROCEDURE</span>
              </div>
              <h2 className="text-xl font-black uppercase tracking-wider text-slate-100 flex items-center gap-2">
                📜 Tyre Management SPK & Work Order Hub
              </h2>
              <p className="text-xs text-slate-300 font-medium leading-relaxed max-w-3xl">
                Setiap penggantian atau pencopotan ban di site wajib didasari oleh dokumen <strong>Surat Perintah Kerja (SPK)</strong>. 
                Satu dokumen dapat menampung hingga 10 baris operasi ban. Draf dapat di-export langsung ke file PDF atau 
                diberikan satu-klik otomatis eksekusi ke gudang virtual sasis.
              </p>
            </div>
            
            <div className="flex-shrink-0 z-10 flex gap-2">
              {woViewMode === 'list' ? (
                <button
                  type="button"
                  onClick={() => {
                    setWoViewMode('create');
                    setWoCompanyName(defaultCompanyName);
                    setWoPlannerName(currentUser?.name || 'PLANNER SITE');
                    setWoDate(new Date().toISOString().split('T')[0]);
                  }}
                  className="bg-amber-500 text-slate-950 font-bold px-4 py-2.5 rounded-xl hover:bg-amber-400 active:scale-95 transition text-xs flex items-center gap-2 shadow-lg shadow-amber-500/10 cursor-pointer"
                >
                  <Plus className="h-4 w-4 stroke-[3px]" />
                  Buat Surat Perintah Kerja (SPK)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setWoViewMode('list')}
                  className="bg-slate-755 text-slate-200 font-bold px-4 py-2.5 rounded-xl hover:bg-slate-600 transition text-xs flex items-center gap-2 cursor-pointer"
                >
                   Kembali ke Antrean SPK
                </button>
              )}
            </div>
          </div>

          {/* LIST VIEW */}
          {woViewMode === 'list' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden text-left">
              <div className="p-5 border-b border-slate-50 flex items-center justify-between">
                <div className="space-y-1">
                  <h3 className="font-bold text-slate-900 text-sm">Antrean & Riwayat SPK Terbit</h3>
                  <p className="text-[11px] text-slate-500">Daftar otorisasi operasional yang diterbitkan oleh perencana ban di unit tambang.</p>
                </div>
                <div className="text-xs font-mono text-slate-400">
                  Total Terdaftar: <strong className="text-slate-700">{workOrders.length} SPK</strong>
                </div>
              </div>

              {workOrders.length === 0 ? (
                <div className="p-16 text-center space-y-3">
                  <span className="text-4xl text-slate-300 inline-block animate-bounce">📋</span>
                  <p className="text-slate-400 text-xs font-medium">Belum ada Surat Perintah Kerja (SPK) yang terdaftar untuk site ini.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setWoViewMode('create');
                      setWoCompanyName(defaultCompanyName);
                      setWoDate(new Date().toISOString().split('T')[0]);
                    }}
                    className="mt-2 text-xs font-bold text-amber-600 hover:text-amber-700 underline"
                  >
                    Mulai Buat Dokumen SPK Pertama Anda →
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold font-mono">
                      <tr>
                        <th className="p-4 text-left">No. SPK / WO</th>
                        <th className="p-4 text-left">Tanggal Terbit</th>
                        <th className="p-4 text-left">Perusahaan</th>
                        <th className="p-4 text-left">Target Unit</th>
                        <th className="p-4 text-center">Jumlah Ban</th>
                        <th className="p-4 text-left">Planner Pembuat</th>
                        <th className="p-4 text-center">Status Dokumen</th>
                        <th className="p-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {workOrders.map((wo) => {
                        const mounts = wo.items.filter(i => i.type === 'MOUNT');
                        const demounts = wo.items.filter(i => i.type === 'DEMOUNT');
                        return (
                          <tr key={wo.id} className="hover:bg-slate-50/50 transition">
                            <td className="p-4 font-mono font-bold text-slate-900">{wo.id}</td>
                            <td className="p-4">{wo.date}</td>
                            <td className="p-4 font-semibold">{wo.company_name}</td>
                            <td className="p-4 font-mono">
                              <span className="bg-slate-100 px-2 py-0.5 rounded font-bold text-slate-800">
                                {wo.equipment_unit_number || 'N/A'}
                              </span>
                            </td>
                            <td className="p-4 text-center">
                              <span className="bg-slate-50 px-2 py-1 rounded inline-flex gap-2">
                                <span className="text-[10px] font-bold text-emerald-600 font-mono">+{mounts.length} Pasang</span>
                                <span className="text-[10px] font-bold text-rose-600 font-mono">-{demounts.length} Lepas</span>
                              </span>
                            </td>
                            <td className="p-4 text-slate-600">{wo.planner_name}</td>
                            <td className="p-4 text-center">
                              {wo.status === 'RELEASED' ? (
                                <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 font-bold font-mono text-[10px]">
                                  <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-ping" />
                                  APPROVED / RELEASED
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-bold font-mono text-[10px]">
                                  <Check className="h-3.5 w-3.5 text-slate-500" />
                                  EXECUTED (SELESAI)
                                </span>
                              )}
                            </td>
                            <td className="p-4 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedWOForView(wo);
                                    setWoViewMode('pdf');
                                  }}
                                  className="p-1 px-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-250 text-slate-700 font-bold rounded-lg transition text-[11px] flex items-center gap-1 cursor-pointer"
                                  title="Lihat PDF & Print Dokumen"
                                >
                                  <Printer className="h-3.5 w-3.5 text-slate-500" />
                                  Cetak PDF
                                </button>
                                {wo.status === 'RELEASED' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSafetyModal({
                                          isOpen: true,
                                          title: 'KONFIRMASI EKSEKUSI SPK',
                                          message: `Anda akan menandai Surat Perintah Kerja (SPK) #${wo.id} ini sebagai Selesai / Sudah Dieksekusi secara manual. Pastikan seluruh pengerjaan unit dan ban sudah tuntas dikerjakan di lapangan.`,
                                          actionText: 'Eksekusi SPK',
                                          severity: 'warning',
                                          requireSlider: true,
                                          onConfirm: () => {
                                            onUpdateWorkOrder({ ...wo, status: 'EXECUTED' });
                                            
                                            wo.items.forEach(item => {
                                              if (item.type === 'MOUNT') {
                                                const isAlreadyMounted = mountings.some(m => m.tyre_id === item.tyre_id) || tyres.some(t => t.serial_number === item.tyre_id && t.status === 'MOUNTED');
                                                if (isAlreadyMounted) {
                                                  // Skip mounting transaction if the tyre is already mounted
                                                  return;
                                                }
                                                onAddMounting({
                                                  tyre_id: item.tyre_id,
                                                  equipment_id: wo.equipment_id,
                                                  axle_position: item.axle_position,
                                                  mounting_date: wo.date,
                                                  hm_at_mounting: 0,
                                                  km_at_mounting: 0,
                                                  cold_inflation_pressure: 0,
                                                  mounted_by: currentUser.id,
                                                });
                                              } else if (item.type === 'DEMOUNT') {
                                                const isAlreadyDemounted = !tyres.some(t => t.serial_number === item.tyre_id && t.status === 'MOUNTED');
                                                if (isAlreadyDemounted) {
                                                  // Skip demounting transaction if the tyre is already demounted
                                                  return;
                                                }
                                                const currentMount = mountings.find(m => m.tyre_id === item.tyre_id && !m.is_archived);
                                                
                                                const mappedStatusObj = destinationsForDemounting.find(d => d.label === item.next_status);
                                                const resolvedStatus = mappedStatusObj ? mappedStatusObj.system_value : (['STOCK', 'REPAIR', 'SCRAP'].includes(item.next_status || '') ? item.next_status : 'STOCK');
                                                
                                                onAddDemounting({
                                                  tyre_id: item.tyre_id,
                                                  mounting_id: currentMount?.id || 0,
                                                  demounting_date: wo.date,
                                                  rtd_1_final: item.rtd_1 || 0,
                                                  rtd_2_final: item.rtd_2 || 0,
                                                  rtd_3_final: item.rtd_3 || 0,
                                                  hm_at_demounting: 0,
                                                  km_at_demounting: 0,
                                                  reason: (item.reason as any) || 'ROTATION',
                                                  next_status: resolvedStatus as any,
                                                  demounted_by: currentUser.id,
                                                });

                                                if (resolvedStatus === 'REPAIR') {
                                                  onAddRepair({
                                                    tyre_id: item.tyre_id,
                                                    repair_date_in: wo.date,
                                                    repair_type: 'PUNCTURE REPAIR',
                                                    repair_vendor: 'Menunggu Vendor (Auto SPK)',
                                                    repair_status: 'IN PROGRESS',
                                                    repaired_by: currentUser.id,
                                                    damage_description: item.reason || 'Reparasi rujukan SPK',
                                                    notes: `Otomatis diregistrasi dari SPK #${wo.id}`
                                                  });
                                                } else if (resolvedStatus === 'SCRAP') {
                                                  onAddScrap({
                                                    tyre_id: item.tyre_id,
                                                    scrap_date: wo.date,
                                                    scrap_reason: 'WEAR LIMIT', // Fallback, normally they edit it
                                                    damage_category: 'Menunggu Analisis',
                                                    damage_cause: 'Menunggu Analisis',
                                                    rtd_1_final: item.rtd_1 || 0,
                                                    rtd_2_final: item.rtd_2 || 0,
                                                    rtd_3_final: item.rtd_3 || 0,
                                                    total_lifetime_km: 0,
                                                    total_lifetime_hm: 0,
                                                    scrapped_by: currentUser.id,
                                                    photo_1: '',
                                                    claim_eligible: false,
                                                    notes: `Otomatis diafkir dari SPK #${wo.id}`
                                                  });
                                                }
                                              }
                                            });
                                          }
                                        });
                                      }}
                                      className="p-1 px-2.5 bg-emerald-100 hover:bg-emerald-200 border border-emerald-200 text-emerald-700 font-bold rounded-lg transition text-[11px] flex items-center gap-1 cursor-pointer"
                                      title="Tandai Selesai"
                                    >
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      Selesai
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => startEditWorkOrder(wo)}
                                      className="p-1 px-2.5 bg-blue-100 hover:bg-blue-200 border border-blue-200 text-blue-700 font-bold rounded-lg transition text-[11px] flex items-center gap-1 cursor-pointer"
                                      title="Edit SPK"
                                    >
                                      Edit SPK
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSafetyModal({
                                          isOpen: true,
                                          title: 'ARSIPKAN SPK (SOFT-DELETE)',
                                          message: `Apakah Anda yakin ingin menghapus / mengarsipkan Surat Perintah Kerja (SPK) #${wo.id}? SPK ini akan dipindahkan ke menu 'Data Arsip (ARCHIVED)' dan dapat dipulihkan sewaktu-waktu.`,
                                          actionText: 'Arsip SPK',
                                          severity: 'danger',
                                          requireSlider: true,
                                          requireTypedWord: 'HAPUS',
                                          onConfirm: () => {
                                            onDeleteWorkOrder(wo.id);
                                          }
                                        });
                                      }}
                                      className="p-1 px-2.5 bg-red-100/90 hover:bg-red-200 border border-red-200 text-red-700 font-bold rounded-lg transition text-[11px] flex items-center gap-1 cursor-pointer"
                                      title="Soft-Delete / Arsipkan SPK"
                                    >
                                      Hapus
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* CREATE WORK ORDER PANEL */}
          {woViewMode === 'create' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 text-left space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">
                    {editingWoId ? `Edit SPK Otorisasi Penggantian Ban (${editingWoId})` : `Formulir Terbit SPK Otorisasi Penggantian Ban`}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {editingWoId ? `Mengedit data perintah kerja.` : `Mendaftarkan perintah kerja baru.`} Batas pengisian adalah kombinasi maximal 70 nomor seri ban untuk fiting axle.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAttrModalOpen(true)}
                  className="bg-slate-50 hover:bg-slate-100 text-slate-700 font-extrabold text-[11px] px-3.5 py-2 rounded-xl border border-slate-200 transition flex items-center gap-1.5 shadow-sm self-start sm:self-auto cursor-pointer"
                >
                  <Wrench className="h-3.5 w-3.5 text-slate-500 animate-pulse" />
                  Atur Master Atribut SPK ({activeCompanyAttributes.length})
                </button>
              </div>

              {/* Basic Fields */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Nama Perusahaan / Site</label>
                  <input
                    type="text"
                    value={woCompanyName}
                    onChange={(e) => setWoCompanyName(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-200 text-xs rounded-xl p-2.5 focus:outline-none focus:border-amber-500 font-semibold"
                    placeholder="Contoh: PT. MITRA BARITO UTAMA"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Target Unit Penerima (Equipment)</label>
                  <select
                    value={woEquipmentId}
                    onChange={(e) => {
                      setWoEquipmentId(Number(e.target.value));
                      // Clear previously chosen lines because unit active status has shifted
                      setWoMountLines([]);
                      setWoDemountLines([]);
                    }}
                    required
                    className="w-full bg-slate-50 border border-slate-200 text-xs rounded-xl p-2.5 focus:outline-none focus:border-amber-500 font-bold"
                  >
                    <option value="0">-- Pilih Unit Head / Trailer --</option>
                    {equipment
                      .filter(eq => currentSiteId === 'all' || eq.site_id === currentSiteId)
                      .map(eq => (
                        <option key={eq.id} value={eq.id}>
                          🚚 {eq.unit_number} - {eq.unit_type} ({eq.brand} {eq.model})
                        </option>
                      ))
                    }
                  </select>
                  {woEquipmentId !== 0 && (
                    <div className="mt-2 text-[10px] bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-slate-700 space-y-1 block">
                      {(() => {
                        const eq = equipment.find(e => e.id === woEquipmentId);
                        if (!eq) return null;
                        return (
                          <>
                            <div className="flex justify-between items-center border-b border-slate-200/60 pb-1 mb-1">
                              <span className="font-semibold">Aktual KM:</span>
                              <span className="font-mono font-bold text-amber-600">{eq.current_km.toLocaleString('id-ID')}</span>
                            </div>
                            <div className="flex justify-between items-center border-b border-slate-200/60 pb-1 mb-1">
                              <span className="font-semibold">Aktual HM:</span>
                              <span className="font-mono font-bold text-amber-600">{eq.current_hm.toLocaleString('id-ID')}</span>
                            </div>
                            <div className="flex justify-between items-center border-b border-slate-200/60 pb-1 mb-1">
                              <span className="font-semibold text-slate-500">Offset KM:</span>
                              <span className="font-mono font-medium text-slate-600">{eq.total_offset_km?.toLocaleString('id-ID') || 0}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="font-semibold text-slate-500">Offset HM:</span>
                              <span className="font-mono font-medium text-slate-600">{eq.total_offset_hm?.toLocaleString('id-ID') || 0}</span>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Nama Pembuat (Planner)</label>
                  <input
                    type="text"
                    value={woPlannerName}
                    onChange={(e) => setWoPlannerName(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-200 text-xs rounded-xl p-2.5 focus:outline-none"
                    placeholder="Nama Planner"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Tanggal Terbit</label>
                  <input
                    type="date"
                    value={woDate}
                    onChange={(e) => setWoDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 text-xs rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono"
                    required
                  />
                  <p className="text-[9px] text-slate-400 mt-1">Bisa dimundurkan (backdate) untuk historis.</p>
                </div>
              </div>

              {/* Responsible persons */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Nama Tyreman Eksekutor</label>
                  <input
                    type="text"
                    value={woTyremanName}
                    onChange={(e) => setWoTyremanName(e.target.value)}
                    placeholder="Ketik Nama Tyreman (contoh: Sugeng / Junaedi)"
                    required
                    className="w-full bg-white border border-slate-200 text-xs rounded-lg p-2 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Nama Driver Unit / Operator</label>
                  <input
                    type="text"
                    value={woDriverName}
                    onChange={(e) => setWoDriverName(e.target.value)}
                    placeholder="Ketik Nama Driver Operator unit (contoh: Bambang W.)"
                    required
                    className="w-full bg-white border border-slate-200 text-xs rounded-lg p-2 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Operations Matrix Tables */}
              {woEquipmentId === 0 ? (
                <div className="bg-amber-50 text-amber-800 p-8 text-center rounded-xl border border-amber-100 text-xs font-semibold">
                  ⚠️ Mohon memilih Unit Penerima di atas terlebih dahulu untuk memunculkan draf isian ban yang sesuai.
                </div>
              ) : (
                <div className="space-y-6">
                  
                  {/* Part A: Tyres to Mount */}
                  <div className="space-y-3 bg-white p-4 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <span className="bg-emerald-100 text-emerald-800 rounded px-2 py-0.5 font-bold text-[10px]">TABEL A</span>
                        <h4 className="font-extrabold text-slate-800 text-xs">Pemasangan Ban Baru atau Stock (MOUNTING)</h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (woMountLines.length + woDemountLines.length >= 70) {
                            alert("Anda telah mencapai batas maksimum 70 item dalam draf SPK!");
                            return;
                          }
                          setWoMountLines([
                            ...woMountLines,
                            { axle_position: '', tyre_id: '', reason: 'Penggantian Ban Standar', rtd_1: 0, rtd_2: 0, rtd_3: 0, cold_inflation_pressure: 110 }
                          ]);
                        }}
                        className="bg-emerald-600 text-white font-bold text-[11px] px-3 py-1.5 rounded-lg hover:bg-emerald-700 transition flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" /> Tambah Baris Pasang (Mount)
                      </button>
                    </div>

                    {woMountLines.length === 0 ? (
                      <p className="text-slate-400 text-center py-6 border border-dashed border-slate-200 rounded-lg text-[11px]">Belum ada ban yang direncanakan dipasang. Klik tombol di kanan atas untuk menambah pekerjaan.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-slate-50 text-slate-500 font-mono text-[10px]">
                            <tr>
                              <th className="p-2 border border-slate-100 text-left">Posisi Axle</th>
                              <th className="p-2 border border-slate-100 text-left">No. Seri Ban (SN STOCK)</th>
                              <th className="p-2 border border-slate-100 text-left">Detil Ukuran & Brand</th>
                              <th className="p-2 border border-slate-100 text-center w-20">RTD 1 (mm)</th>
                              <th className="p-2 border border-slate-100 text-center w-20">RTD 2</th>
                              <th className="p-2 border border-slate-100 text-center w-20">RTD 3</th>
                              <th className="p-2 border border-slate-100 text-center w-24">Tekanan</th>
                              <th className="p-2 border border-slate-100 text-left">Alasan / Catatan</th>
                              <th className="p-2 border border-slate-100 text-center">Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {woMountLines.map((line, idx) => {
                              const selectedTyre = tyres.find(ty => ty.serial_number === line.tyre_id);
                              return (
                                <tr key={idx} className="border-b border-slate-100">
                                  <td className="p-2 border border-slate-100">
                                    <select
                                      value={line.axle_position}
                                      onChange={(e) => {
                                        const newLines = [...woMountLines];
                                        newLines[idx].axle_position = e.target.value;
                                        setWoMountLines(newLines);
                                      }}
                                      required
                                      className="bg-white border rounded p-1 w-20 text-xs font-bold text-center"
                                    >
                                      <option value="">-- Axle --</option>
                                      {Array.from({ length: targetUnitObj?.tyre_count || 10 }).map((_, i) => {
                                        const prefix = targetUnitObj?.position_prefix || 'H';
                                        const pos = `${prefix}${i + 1}`;
                                        
                                        // Check if position is already occupied
                                        const isOccupied = mountings.some(m => m.equipment_id === targetUnitObj?.id && m.axle_position === pos);
                                        if (isOccupied) return null;
                                        
                                        return <option key={pos} value={pos}>{pos}</option>;
                                      })}
                                    </select>
                                  </td>
                                  <td className="p-2 border border-slate-100">
                                    <select
                                      value={line.tyre_id}
                                      onChange={(e) => {
                                        const sn = e.target.value;
                                        const tObj = tyres.find(ty => ty.serial_number === sn);
                                        const newLines = [...woMountLines];
                                        newLines[idx].tyre_id = sn;
                                        if (tObj) {
                                          newLines[idx].rtd_1 = tObj.rtd_1;
                                          newLines[idx].rtd_2 = tObj.rtd_2 || 0;
                                          newLines[idx].rtd_3 = tObj.rtd_3 || 0;
                                        }
                                        setWoMountLines(newLines);
                                      }}
                                      required
                                      className="bg-white border text-xs rounded select-none p-1 w-36 font-mono"
                                    >
                                      <option value="">-- Pilih SN Ban --</option>
                                      {stockTyres.map(ty => (
                                        <option key={ty.serial_number} value={ty.serial_number}>{ty.serial_number} ({ty.condition})</option>
                                      ))}
                                    </select>
                                  </td>
                                  <td className="p-2 border border-slate-100 text-[10px] text-slate-500 font-mono">
                                    {selectedTyre ? `${selectedTyre.size} • ${selectedTyre.manufacture} • ${selectedTyre.pattern}` : 'Belum dipilih'}
                                  </td>
                                  <td className="p-2 border border-slate-100 text-center">
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={line.rtd_1}
                                      onChange={(e) => {
                                        const newLines = [...woMountLines];
                                        newLines[idx].rtd_1 = Number(e.target.value);
                                        setWoMountLines(newLines);
                                      }}
                                      className="w-12 border rounded text-center p-0.5"
                                    />
                                  </td>
                                  <td className="p-2 border border-slate-100 text-center">
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={line.rtd_2}
                                      onChange={(e) => {
                                        const newLines = [...woMountLines];
                                        newLines[idx].rtd_2 = Number(e.target.value);
                                        setWoMountLines(newLines);
                                      }}
                                      className="w-12 border rounded text-center p-0.5"
                                    />
                                  </td>
                                  <td className="p-2 border border-slate-100 text-center">
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={line.rtd_3}
                                      onChange={(e) => {
                                        const newLines = [...woMountLines];
                                        newLines[idx].rtd_3 = Number(e.target.value);
                                        setWoMountLines(newLines);
                                      }}
                                      className="w-12 border rounded text-center p-0.5"
                                    />
                                  </td>
                                  <td className="p-2 border border-slate-100 text-center">
                                    <input
                                      type="number"
                                      value={line.cold_inflation_pressure}
                                      onChange={(e) => {
                                        const newLines = [...woMountLines];
                                        newLines[idx].cold_inflation_pressure = Number(e.target.value);
                                        setWoMountLines(newLines);
                                      }}
                                      className="w-16 border rounded text-center p-0.5 font-bold text-slate-800"
                                      required
                                    />
                                  </td>
                                  <td className="p-2 border border-slate-100">
                                    <select
                                      value={reasonsForMounting.includes(line.reason) ? line.reason : "CUSTOM"}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        const newLines = [...woMountLines];
                                        if (val === "CUSTOM") {
                                          newLines[idx].reason = "";
                                        } else {
                                          newLines[idx].reason = val;
                                        }
                                        setWoMountLines(newLines);
                                      }}
                                      className="bg-white border rounded p-1 w-full text-xs font-medium"
                                    >
                                      {reasonsForMounting.map(reason => (
                                        <option key={reason} value={reason}>{reason}</option>
                                      ))}
                                      <option value="CUSTOM">-- Tulis Manual (Kustom) --</option>
                                    </select>
                                    {!reasonsForMounting.includes(line.reason) && (
                                      <input
                                        type="text"
                                        value={line.reason}
                                        onChange={(e) => {
                                          const newLines = [...woMountLines];
                                          newLines[idx].reason = e.target.value;
                                          setWoMountLines(newLines);
                                        }}
                                        className="mt-1 w-full border rounded p-1 text-[11px]"
                                        placeholder="Tulis alasan pemasangan..."
                                        required
                                      />
                                    )}
                                  </td>
                                  <td className="p-2 border border-slate-100 text-center">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setWoMountLines(woMountLines.filter((_, i) => i !== idx));
                                      }}
                                      className="text-rose-500 hover:text-rose-700 transition cursor-pointer"
                                    >
                                      <Trash2 className="h-4 w-4 inline" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Part B: Tyres to Demount */}
                  <div className="space-y-3 bg-white p-4 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <span className="bg-rose-100 text-rose-800 rounded px-2 py-0.5 font-bold text-[10px]">TABEL B</span>
                        <h4 className="font-extrabold text-slate-800 text-xs">Pencopotan / Pelepasan Ban Terpasang (DEMOUNTING)</h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (woMountLines.length + woDemountLines.length >= 70) {
                            alert("Anda telah mencapai batas maksimum 70 item dalam draf SPK!");
                            return;
                          }
                          setWoDemountLines([
                            ...woDemountLines,
                            { tyre_id: '', reason: 'WEAR LIMIT', next_status: 'STOCK', rtd_1_final: 0, rtd_2_final: 0, rtd_3_final: 0 }
                          ]);
                        }}
                        className="bg-rose-600 text-white font-bold text-[11px] px-3 py-1.5 rounded-lg hover:bg-rose-700 transition flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" /> Tambah Baris Lepas (Demount)
                      </button>
                    </div>

                    {woDemountLines.length === 0 ? (
                      <p className="text-slate-400 text-center py-6 border border-dashed border-slate-200 rounded-lg text-[11px]">{mountedTyresForUnit.length === 0 ? "⚠️ UNIT SASAR TIDAK MEMPUNYAI BAN TERPASANG DI SISTEM!" : "Belum ada ban yang direncanakan dilepas. Klik tombol di atas jika ada ban yang akan dicopot."}</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-slate-50 text-slate-500 font-mono text-[10px]">
                            <tr>
                              <th className="p-2 border border-slate-100 text-left">No. Seri Ban terpasang</th>
                              <th className="p-2 border border-slate-100 text-center w-16">Posisi Aktif saat ini</th>
                              <th className="p-2 border border-slate-100 text-left">Kapasitas Skenario</th>
                              <th className="p-2 border border-slate-100 text-center w-20">Final RTD 1</th>
                              <th className="p-2 border border-slate-100 text-center w-20">Final RTD 2</th>
                              <th className="p-2 border border-slate-100 text-center w-20">Final RTD 3</th>
                              <th className="p-2 border border-slate-100 text-left">Alasan Lepas</th>
                              <th className="p-2 border border-slate-100 text-left">Tujuan Akhir</th>
                              <th className="p-2 border border-slate-100 text-center">Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {woDemountLines.map((line, idx) => {
                              const currentTyre = tyres.find(ty => ty.serial_number === line.tyre_id);
                              const activePos = currentTyre ? mountings.find(m => m.tyre_id === currentTyre.serial_number)?.axle_position || 'N/A' : 'N/A';
                              return (
                                <tr key={idx} className="border-b border-slate-100">
                                  <td className="p-2 border border-slate-100">
                                    <select
                                      value={line.tyre_id}
                                      onChange={(e) => {
                                        const sn = e.target.value;
                                        const tObj = tyres.find(ty => ty.serial_number === sn);
                                        const newLines = [...woDemountLines];
                                        newLines[idx].tyre_id = sn;
                                        if (tObj) {
                                          newLines[idx].rtd_1_final = tObj.rtd_1;
                                          newLines[idx].rtd_2_final = tObj.rtd_2 || 0;
                                          newLines[idx].rtd_3_final = tObj.rtd_3 || 0;
                                        }
                                        setWoDemountLines(newLines);
                                      }}
                                      required
                                      className="bg-white border rounded p-1 w-36 text-xs font-mono font-bold"
                                    >
                                      <option value="">-- Pilih Ban Unit Terpasang --</option>
                                      {mountedTyresForUnit.map(ty => (
                                        <option key={ty.serial_number} value={ty.serial_number}>{ty.serial_number} ({mountings.find(m => m.tyre_id === ty.serial_number)?.axle_position || 'N/A'})</option>
                                      ))}
                                    </select>
                                  </td>
                                  <td className="p-2 border border-slate-100 font-mono font-bold text-center text-slate-800 bg-slate-50">
                                    {activePos}
                                  </td>
                                  <td className="p-2 border border-slate-100 text-[10px] text-slate-500 font-mono">
                                    {currentTyre ? `${currentTyre.size} • ${currentTyre.manufacture} • ${currentTyre.pattern}` : 'Belum dipilih'}
                                  </td>
                                  <td className="p-2 border border-slate-100 text-center">
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={line.rtd_1_final}
                                      onChange={(e) => {
                                        const newLines = [...woDemountLines];
                                        newLines[idx].rtd_1_final = Number(e.target.value);
                                        setWoDemountLines(newLines);
                                      }}
                                      className="w-12 border rounded text-center p-0.5"
                                    />
                                  </td>
                                  <td className="p-2 border border-slate-100 text-center">
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={line.rtd_2_final}
                                      onChange={(e) => {
                                        const newLines = [...woDemountLines];
                                        newLines[idx].rtd_2_final = Number(e.target.value);
                                        setWoDemountLines(newLines);
                                      }}
                                      className="w-12 border rounded text-center p-0.5"
                                    />
                                  </td>
                                  <td className="p-2 border border-slate-100 text-center">
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={line.rtd_3_final}
                                      onChange={(e) => {
                                        const newLines = [...woDemountLines];
                                        newLines[idx].rtd_3_final = Number(e.target.value);
                                        setWoDemountLines(newLines);
                                      }}
                                      className="w-12 border rounded text-center p-0.5"
                                    />
                                  </td>
                                  <td className="p-2 border border-slate-100">
                                    <select
                                      value={reasonsForDemounting.includes(line.reason) ? line.reason : "CUSTOM"}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        const newLines = [...woDemountLines];
                                        if (val === "CUSTOM") {
                                          newLines[idx].reason = "";
                                        } else {
                                          newLines[idx].reason = val;
                                        }
                                        setWoDemountLines(newLines);
                                      }}
                                      className="bg-white border rounded p-1 w-full text-xs"
                                    >
                                      {reasonsForDemounting.map(reason => (
                                        <option key={reason} value={reason}>{reason}</option>
                                      ))}
                                      <option value="CUSTOM">-- Tulis Manual (Kustom) --</option>
                                    </select>
                                    {!reasonsForDemounting.includes(line.reason) && (
                                      <input
                                        type="text"
                                        value={line.reason}
                                        onChange={(e) => {
                                          const newLines = [...woDemountLines];
                                          newLines[idx].reason = e.target.value;
                                          setWoDemountLines(newLines);
                                        }}
                                        className="mt-1 w-full border rounded p-1 text-[11px]"
                                        placeholder="Tulis alasan lepas..."
                                        required
                                      />
                                    )}
                                  </td>
                                  <td className="p-2 border border-slate-100 font-mono">
                                    <select
                                      value={destinationsForDemounting.some(d => d.label === line.next_status || d.system_value === line.next_status) ? (destinationsForDemounting.find(d => d.label === line.next_status || d.system_value === line.next_status)?.label || line.next_status) : "CUSTOM"}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        const newLines = [...woDemountLines];
                                        if (val === "CUSTOM") {
                                          newLines[idx].next_status = "";
                                        } else {
                                          newLines[idx].next_status = val;
                                        }
                                        setWoDemountLines(newLines);
                                      }}
                                      className="bg-white border rounded p-1 w-full text-xs font-bold text-center"
                                    >
                                      {destinationsForDemounting.map(dest => (
                                        <option key={dest.label} value={dest.label}>{dest.label}</option>
                                      ))}
                                      <option value="CUSTOM">-- Tulis Manual (Kustom) --</option>
                                    </select>
                                    {(!destinationsForDemounting.some(d => d.label === line.next_status || d.system_value === line.next_status) || line.next_status === "") && (
                                      <input
                                        type="text"
                                        value={line.next_status}
                                        onChange={(e) => {
                                          const newLines = [...woDemountLines];
                                          newLines[idx].next_status = e.target.value;
                                          setWoDemountLines(newLines);
                                        }}
                                        className="mt-1 w-full border rounded p-1 text-[11px] font-mono text-center font-bold"
                                        placeholder="Kustom..."
                                        required
                                      />
                                    )}
                                  </td>
                                  <td className="p-2 border border-slate-100 text-center">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setWoDemountLines(woDemountLines.filter((_, i) => i !== idx));
                                      }}
                                      className="text-rose-500 hover:text-rose-700 transition cursor-pointer"
                                    >
                                      <Trash2 className="h-4 w-4 inline" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* Action buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setWoViewMode('list')}
                  className="bg-slate-100 text-slate-700 font-bold px-5 py-2.5 rounded-xl hover:bg-slate-200 transition text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleAddNewWorkOrder}
                  className="bg-amber-500 text-slate-950 font-black px-6 py-2.5 rounded-xl hover:bg-amber-400 active:scale-95 transition text-xs shadow-lg shadow-amber-500/15 cursor-pointer"
                >
                  {editingWoId ? 'Simpan Perubahan' : 'Terbitkan SPK (Auto Approved)'}
                </button>
              </div>
            </div>
          )}

          {/* PRINT PREVIEW / PDF DRAFT VIEW */}
          {woViewMode === 'pdf' && selectedWOForView && (
            <div className="space-y-6">
              {/* Toolbar */}
              <div className="bg-slate-100 p-3 rounded-xl border border-slate-200 flex items-center justify-between text-left print:hidden">
                <div className="flex items-center gap-2">
                  <span className="text-xl">📄</span>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">Print Preview Otorisasi Dokumen</h4>
                    <p className="text-[10px] text-slate-500">Tampilan ramah cetak media kertas sesuai standar instruksi kerja departemen Planner Tyre.</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-1.5 rounded-lg text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Cetak / Simpan ke PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setWoViewMode('list')}
                    className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-4 py-1.5 rounded-lg text-xs cursor-pointer"
                  >
                    Tutup Preview
                  </button>
                </div>
              </div>

              {/* Printable Document Sheet mockup */}
              <div id="print-sheet-component" className="bg-white text-slate-900 border border-slate-300 p-10 max-w-4xl mx-auto shadow-2xl relative select-text text-left print:p-0 print:border-0 print:shadow-none print:max-w-full font-serif leading-normal">
                {/* Header Letterhead */}
                <div className="flex justify-between items-start border-b-2 border-slate-900 pb-5 mb-6">
                  <div>
                    <h1 className="text-xl font-bold font-sans tracking-tight uppercase text-slate-950">{resolvedBrandDetails.companyName}</h1>
                    <p className="text-xs text-slate-600 font-sans mt-0.5">Departemen Tyre Management System & Fleet Reliability</p>
                    <p className="text-[10px] text-slate-500 font-sans mt-0.5">Lokasi / Site: {resolvedBrandDetails.siteName} ({resolvedBrandDetails.siteLocation})</p>
                  </div>
                  <div className="text-right">
                    <div className="inline-block border-2 border-slate-950 px-3 py-1 font-sans font-black text-xs text-slate-950 uppercase tracking-widest font-mono">
                      WO-TYRE-DOC
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono mt-1">Sistem Otomatis Terbit</p>
                  </div>
                </div>

                {/* Doc Title */}
                <div className="text-center space-y-1 mb-8">
                  <h2 className="text-lg font-black font-sans uppercase tracking-wider underline">SURAT PERINTAH KERJA (SPK) BAN</h2>
                  <p className="text-xs font-mono text-slate-600">Nomor: {selectedWOForView.id} / SPK / TYRE / {resolvedBrandDetails.siteCode} / {new Date(selectedWOForView.date).getFullYear()}</p>
                </div>

                {/* Unit Details Metadata */}
                <div className="grid grid-cols-2 gap-4 border border-slate-900 p-4 rounded bg-slate-50/50 mb-6 font-sans text-[11px]">
                  <div className="space-y-1.5">
                    <p className="text-slate-600">ID Unit Sasar / Odometer:</p>
                    <p className="text-sm font-bold text-slate-950 uppercase font-mono bg-slate-200/50 px-2 py-0.5 rounded inline-block">
                      {selectedWOForView.equipment_unit_number || 'N/A'}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Kondisi KM: <strong className="text-slate-800">{(equipment.find(eq=>eq.id===selectedWOForView.equipment_id)?.current_km || 0).toLocaleString()} KM</strong> | HM: <strong className="text-slate-800">{(equipment.find(eq=>eq.id===selectedWOForView.equipment_id)?.current_hm || 0).toLocaleString()} HM</strong>
                    </p>
                  </div>
                  <div className="space-y-1.5 text-right flex flex-col justify-end">
                    <p className="text-slate-600">Tanggal Terbit Kerja: <strong className="text-slate-950 font-mono">{selectedWOForView.date}</strong></p>
                    <p className="text-slate-600">Status Otorisasi: <strong className="text-emerald-700 uppercase font-mono font-bold">{selectedWOForView.status}</strong></p>
                  </div>
                </div>

                {/* Operations Tables consolidated */}
                <div className="space-y-6 font-sans mb-8">
                  
                  {/* Table Pemasangan */}
                  {selectedWOForView.items.filter(i=>i.type==='MOUNT').length > 0 && (
                    <div className="space-y-2">
                      <h4 className="font-extrabold text-[12px] uppercase text-slate-900 flex items-center gap-1">
                        <span>A. INSTALASI / PEMASANGAN BAN BARU ATAU STOCK (MOUNTING)</span>
                      </h4>
                      <table className="w-full text-[11px] border-collapse border border-slate-900 text-slate-900">
                        <thead className="bg-slate-100/80 font-bold border-b border-slate-900">
                          <tr>
                            <th className="p-2 border border-slate-950 text-center w-12">POSISI</th>
                            <th className="p-2 border border-slate-950 text-left">SERIAL NUMBER BAN</th>
                            <th className="p-2 border border-slate-950 text-center">SIZE</th>
                            <th className="p-2 border border-slate-950 text-left">MERK</th>
                            <th className="p-2 border border-slate-950 text-left">PATTERN</th>
                            <th className="p-2 border border-slate-950 text-center w-28">RTD (G1/G2/G3)</th>
                            <th className="p-2 border border-slate-950 text-center">PRESSURE</th>
                            <th className="p-2 border border-slate-950 text-left">REASON MOUNTING</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-400">
                          {selectedWOForView.items.filter(i=>i.type==='MOUNT').map((item, idy) => (
                            <tr key={idy} className="hover:bg-slate-55/10 text-slate-900 animate-fade-in">
                              <td className="p-2 border border-slate-950 font-bold text-center bg-slate-50">{item.axle_position}</td>
                              <td className="p-2 border border-slate-950 font-bold tracking-tight font-mono">{item.tyre_id}</td>
                              <td className="p-2 border border-slate-950 font-mono text-center">{item.size}</td>
                              <td className="p-2 border border-slate-950 uppercase">{item.manufacture}</td>
                              <td className="p-2 border border-slate-950 font-mono">{item.pattern}</td>
                              <td className="p-2 border border-slate-950 text-center font-mono">
                                {item.rtd_1} / {item.rtd_2 || 0} / {item.rtd_3 || 0} mm
                              </td>
                              <td className="p-2 border border-slate-950 text-center font-bold font-mono">{item.cold_inflation_pressure || 110} PSI</td>
                              <td className="p-2 border border-slate-950 text-slate-600">{item.reason}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Table Pelepasan */}
                  {selectedWOForView.items.filter(i=>i.type==='DEMOUNT').length > 0 && (
                    <div className="space-y-2">
                      <h4 className="font-extrabold text-[12px] uppercase text-slate-900 flex items-center gap-1">
                        <span>B. PENCAPUTAN / DE-MOUNTING BAN (KONDISI COPOTAN LAPANGAN)</span>
                      </h4>
                      <table className="w-full text-[11px] border-collapse border border-slate-900 text-slate-900">
                        <thead className="bg-slate-100/80 font-bold border-b border-slate-900">
                          <tr>
                            <th className="p-2 border border-slate-950 text-center w-12">POSISI</th>
                            <th className="p-2 border border-slate-950 text-left">SERIAL NUMBER BAN</th>
                            <th className="p-2 border border-slate-950 text-center">SIZE</th>
                            <th className="p-2 border border-slate-950 text-left">MERK</th>
                            <th className="p-2 border border-slate-950 text-left">PATTERN</th>
                            <th className="p-2 border border-slate-950 text-center w-28">RTD FINAL (G1/G2/G3)</th>
                            <th className="p-2 border border-slate-950 text-center w-20">ALUR TUJUAN</th>
                            <th className="p-2 border border-slate-950 text-left">REASON REMOVE</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-400">
                          {selectedWOForView.items.filter(i=>i.type==='DEMOUNT').map((item, idy) => (
                            <tr key={idy} className="hover:bg-slate-55/10 text-slate-900">
                              <td className="p-2 border border-slate-950 font-bold text-center bg-slate-50">{item.axle_position}</td>
                              <td className="p-2 border border-slate-950 font-bold tracking-tight font-mono">{item.tyre_id}</td>
                              <td className="p-2 border border-slate-950 font-mono text-center">{item.size}</td>
                              <td className="p-2 border border-slate-950 uppercase">{item.manufacture}</td>
                              <td className="p-2 border border-slate-950 font-mono">{item.pattern}</td>
                              <td className="p-2 border border-slate-950 text-center font-mono">
                                {item.rtd_1} / {item.rtd_2 || 0} / {item.rtd_3 || 0} mm
                              </td>
                              <td className="p-2 border border-slate-950 text-center font-bold font-mono text-rose-700 uppercase">{item.next_status || 'STOCK'}</td>
                              <td className="p-2 border border-slate-950 text-slate-600">{item.reason}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                </div>

                {/* Signatures */}
                <div className="grid grid-cols-3 gap-6 pt-16 font-sans text-center text-xs">
                  <div className="space-y-12">
                    <p className="text-slate-600">Disiapkan Oleh (Planner):</p>
                    <div className="border-b border-slate-400 pb-1 font-bold italic font-sans mx-auto w-36 text-slate-900">
                      {selectedWOForView.planner_name}
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono">Paraf Planner Site</p>
                  </div>
                  <div className="space-y-12">
                    <p className="text-slate-600">Eksekutor Lapangan (Tyreman):</p>
                    <div className="border-b border-slate-400 pb-1 font-bold italic mx-auto w-36 text-slate-900">
                      {selectedWOForView.tyreman_name}
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono">Paraf Tim Tyreman</p>
                  </div>
                  <div className="space-y-12">
                    <p className="text-slate-600">Disaksikan Oleh (Driver / Operator):</p>
                    <div className="border-b border-slate-400 pb-1 font-bold italic mx-auto w-36 text-slate-900">
                      {selectedWOForView.driver_name}
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono">Paraf Driver Unit</p>
                  </div>
                </div>

                <div className="mt-12 text-center text-[10px] text-slate-400 font-sans border-t border-dashed border-slate-200 pt-3">
                  Informasi ini merupakan dokumen digital resmi. Obyek ban yang terdaftar di dalam SPK 
                  mempunyai silsilah rantai kepemilikan aset yang disinkronisasi melalui sistem kontrol database.
                </div>
              </div>
            </div>
          )}

        </div>
      )}

      {/* 1. MOUNTING PANEL (Pasang Ban) */}
      {activeSubTab === 'mount' && (
        <div className="space-y-6 animate-fade-in">
          {/* Informational Guidance Hub Banner */}
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-sm border border-slate-700 relative overflow-hidden flex flex-col md:flex-row gap-6 md:items-center justify-between text-left">
            <div className="space-y-2 z-10">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 font-extrabold text-[10px] uppercase tracking-wider font-mono">
                  SINKRONISASI ASSET SENSITIF
                </span>
                <span className="text-slate-400 font-mono text-[10px]">• PANEL DIREKTORI</span>
              </div>
              <h2 className="text-lg font-bold uppercase tracking-wider text-slate-100 flex items-center gap-2">
                📈 Panduan Pemasangan Ban (Mounting)
              </h2>
              <p className="text-xs text-slate-300 font-medium leading-relaxed max-w-2xl">
                Demi menjaga akurasi urutan silsilah ban (genealogy tracking) dan penelusuran sasis unit tambang yang akurat, 
                perekaman tindakan <strong>Pemasangan Ban (Mounting)</strong> wajib dilakukan langsung secara kontekstual 
                melalui menu <strong className="text-amber-400">Master Unit (Equipment)</strong>.
              </p>
            </div>
            <div className="flex-shrink-0 z-10">
              <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60 flex items-center gap-2.5">
                <span className="text-2xl">🚜</span>
                <div className="text-left">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">DIALURKAN KE MENU</span>
                  <span className="text-xs font-semibold text-slate-205">Master Unit (Equipment)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Workflow Guide */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs text-left space-y-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <Info className="h-4 w-4 text-amber-500" />
              Langkah-Langkah Pemasangan Ban pada Axle Unit
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-sans">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 space-y-1">
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[11px] mb-1">1</div>
                <p className="font-bold text-slate-800 uppercase text-[10px]">Pindah Navigasi</p>
                <p className="text-slate-500 text-[11px]">Buka menu navigasi utama di bagian atas dan klik tab <strong>Master Unit (Equipment)</strong>.</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 space-y-1">
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[11px] mb-1">2</div>
                <p className="font-bold text-slate-800 uppercase text-[10px]">Pilih Unit Sasaran</p>
                <p className="text-slate-500 text-[11px]">Cari dan klik tombol <strong>Detail/Manage</strong> pada unit RIG sasar (cth: <em>DT-001</em>).</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 space-y-1">
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[11px] mb-1">3</div>
                <p className="font-bold text-slate-800 uppercase text-[10px]">Pilih Posisi Roda</p>
                <p className="text-slate-500 text-[11px]">Pada visual tata letak roda sasis, klik axle kosong yang longgar atau ban terpasang.</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 space-y-1">
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[11px] mb-1">4</div>
                <p className="font-bold text-slate-800 uppercase text-[10px]">Terapkan Formula</p>
                <p className="text-slate-500 text-[11px]">Klik <strong>Action → Pasang Ban</strong>, tentukan ban STOCK, isi pressure dingin, lalu klik konfirmasi.</p>
              </div>
            </div>
          </div>

          {/* Real-time Mounting History Table (Read-Only reference Desk) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 text-left">
            <div>
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <History className="h-4 w-4 text-amber-500" />
                Histori Registrasi Pemasangan Ban (Active Mountings)
              </h3>
              <p className="text-xs text-slate-400 font-medium">
                Log silsilah penugasan roda aktif terpantau pada unit tambang di area site sasar.
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-100 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-bold text-[10px] uppercase border-b border-slate-100 tracking-wider">
                    <th className="py-2.5 px-4 font-bold">Tanggal Pasang</th>
                    <th className="py-2.5 px-4 font-bold">Serial Number (SN)</th>
                    <th className="py-2.5 px-4 font-bold">Nomor Unit Rig</th>
                    <th className="py-2.5 px-4 font-bold text-center">Letak Axle</th>
                    <th className="py-2.5 px-4 font-bold text-center font-mono">Cold Pressure</th>
                    <th className="py-2.5 px-4 font-bold">Pemasang PJS</th>
                    <th className="py-2.5 px-4 font-bold">Catatan Pemasangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[11px]">
                  {(() => {
                    const filteredMounts = mountings.filter(m => {
                      if (currentSiteId === 'all') return true;
                      const tyre = tyres.find(t => t.serial_number === m.tyre_id);
                      return tyre && tyre.site_id === currentSiteId;
                    });

                    if (filteredMounts.length === 0) {
                      return (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                            Belum ada riwayat pemasangan ban yang tercatat di site aktif ini.
                          </td>
                        </tr>
                      );
                    }

                    return filteredMounts.map((m) => {
                      const associatedTyre = tyres.find(ty => ty.serial_number === m.tyre_id);
                      const unit = equipment.find(eq => eq.id === m.equipment_id);
                      return (
                        <tr key={m.id} className="hover:bg-slate-50/50 transition">
                          <td className="py-2.5 px-4 font-mono font-semibold text-slate-600">{m.mounting_date}</td>
                          <td className="py-2.5 px-4 font-mono font-black text-slate-800 select-all">{m.tyre_id}</td>
                          <td className="py-2.5 px-4 font-bold text-slate-700">
                            🚜 {unit ? unit.unit_number : `Unit ID: ${m.equipment_id}`}
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono font-bold text-[10.5px]">
                              Axle {m.axle_position}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-center font-mono font-bold text-emerald-600">{m.cold_inflation_pressure} PSI</td>
                          <td className="py-2.5 px-4 font-medium text-slate-650">User (Supervisor #{m.mounted_by})</td>
                          <td className="py-2.5 px-4 text-slate-500 italic truncate max-w-[150px]" title={m.notes}>{m.notes || '—'}</td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. INSPECTION PANEL (Inspeksi RTD) */}
      {activeSubTab === 'inspect' && (
        <div className="space-y-6 animate-fade-in">
          {/* Informational Guidance Hub Banner */}
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-sm border border-slate-700 relative overflow-hidden flex flex-col md:flex-row gap-6 md:items-center justify-between text-left">
            <div className="space-y-2 z-10">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 font-extrabold text-[10px] uppercase tracking-wider font-mono">
                  SINKRONISASI RTD SENSITIF
                </span>
                <span className="text-slate-400 font-mono text-[10px]">• PANEL DIREKTORI</span>
              </div>
              <h2 className="text-lg font-bold uppercase tracking-wider text-slate-100 flex items-center gap-2">
                👁️ Inspeksi Ban & Pengukuran RTD (Inspection)
              </h2>
              <p className="text-xs text-slate-300 font-medium leading-relaxed max-w-2xl">
                Alat ukur parameter ban (inspeksi RTD Groove, visual kawat, dan tekanan ban aktif) telah disatukan pada layout unit tambang. 
                Hal ini menjamin riwayat keausan (wear rate) dan performa sasis terpantau secara presisi dan logis. 
                Pencatatan langsung dilakukan melalui menu <strong className="text-amber-400">Master Unit (Equipment)</strong>.
              </p>
            </div>
            <div className="flex-shrink-0 z-10">
              <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60 flex items-center gap-2.5">
                <span className="text-2xl">📝</span>
                <div className="text-left">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">DIALURKAN KE MENU</span>
                  <span className="text-xs font-semibold text-slate-205">Master Unit (Equipment)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Workflow Guide */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs text-left space-y-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <Info className="h-4 w-4 text-amber-500" />
              Langkah-Langkah Log Inspeksi Lapangan (RTD Groove mm)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-sans">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 space-y-1">
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[11px] mb-1">1</div>
                <p className="font-bold text-slate-800 uppercase text-[10px]">Arahkan Unit</p>
                <p className="text-slate-500 text-[11px]">Pergi ke menu <strong>Master Unit (Equipment)</strong> di bar atas.</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 space-y-1">
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[11px] mb-1">2</div>
                <p className="font-bold text-slate-800 uppercase text-[10px]">Masuk Pengaturan</p>
                <p className="text-slate-500 text-[11px]">Pilih unit beroperasi (rigid/articulated) yang ingin diinspeksi keadaannya.</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 space-y-1">
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[11px] mb-1">3</div>
                <p className="font-bold text-slate-800 uppercase text-[10px]">Klik Ban Unit</p>
                <p className="text-slate-500 text-[11px]">Pada layout roda aktif, klik ban yang ingin diukur tapak groove-nya.</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 space-y-1">
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[11px] mb-1">4</div>
                <p className="font-bold text-slate-800 uppercase text-[10px]">Tulis Log Check</p>
                <p className="text-slate-500 text-[11px]">Pilih <strong>Action → Inspeksi Ban</strong>, tuliskan hasil ukur RTD, visual check, dan pressure aktual.</p>
              </div>
            </div>
          </div>

          {/* Real-time Inspections History Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 text-left">
            <div>
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <History className="h-4 w-4 text-amber-500" />
                Histori Terdaftar Log Inspeksi Tapak Ban (RTD Check Logs)
              </h3>
              <p className="text-xs text-slate-400 font-medium border-b border-slate-100 pb-2">
                Log tracking keausan ketebalan kembang groove, kondisi kawat visual, dan tekanan angin lapangan.
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-100 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-bold text-[10px] uppercase border-b border-slate-100 tracking-wider">
                    <th className="py-2.5 px-4 font-bold">Tanggal Cek</th>
                    <th className="py-2.5 px-4 font-bold">Serial Number (SN)</th>
                    <th className="py-2.5 px-4 text-center">Odometer / HM</th>
                    <th className="py-2.5 px-4 text-center">Sisa RTD-1</th>
                    <th className="py-2.5 px-4 text-center">Sisa RTD-2</th>
                    <th className="py-2.5 px-4 text-center">Sisa RTD-3</th>
                    <th className="py-2.5 px-4 text-center font-sans font-bold">Rerata Tapak</th>
                    <th className="py-2.5 px-4 text-center font-mono font-bold">Actual Pressure</th>
                    <th className="py-2.5 px-4 text-center">Kondisi Visual</th>
                    <th className="py-2.5 px-4">Inspektor / PJ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[11px]">
                  {(() => {
                    const filteredInspects = inspections.filter(i => {
                      if (currentSiteId === 'all') return true;
                      const tyre = tyres.find(t => t.serial_number === i.tyre_id);
                      return tyre && tyre.site_id === currentSiteId;
                    });

                    if (filteredInspects.length === 0) {
                      return (
                        <tr>
                          <td colSpan={10} className="py-8 text-center text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                            Belum ada riwayat inspeksi RTD lapangan yang tercatat di site aktif ini.
                          </td>
                        </tr>
                      );
                    }

                    return filteredInspects.map((i) => {
                      return (
                        <tr key={i.id} className="hover:bg-slate-50/50 transition">
                          <td className="py-2.5 px-4 font-mono font-semibold text-slate-655">{i.inspection_date}</td>
                          <td className="py-2.5 px-4 font-mono font-black text-slate-800 select-all">{i.tyre_id}</td>
                          <td className="py-2.5 px-4 text-center font-mono">
                            <div className="font-bold text-slate-700">{i.km_at_inspection ? `${i.km_at_inspection.toLocaleString()} KM` : '0 KM'}</div>
                            {i.virtual_km_at_inspection && i.virtual_km_at_inspection !== i.km_at_inspection && (
                              <div className="text-[9px] text-indigo-600 font-bold leading-none mt-0.5" title="Odometer Terakumulasi (Virtual)">
                                Virtual: {i.virtual_km_at_inspection.toLocaleString()} KM
                              </div>
                            )}
                            <div className="text-[10px] text-slate-500 mt-0.5 font-medium">{i.hm_at_inspection || 0} HM</div>
                            {i.virtual_hm_at_inspection && i.virtual_hm_at_inspection !== i.hm_at_inspection && (
                              <div className="text-[9px] text-indigo-600 font-bold leading-none mt-0.5" title="Hourmeter Terakumulasi (Virtual)">
                                Virtual: {i.virtual_hm_at_inspection.toLocaleString()} HM
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-center font-mono font-bold text-slate-700">{i.rtd_1} mm</td>
                          <td className="py-2.5 px-4 text-center font-mono text-slate-500">{i.rtd_2 ? `${i.rtd_2} mm` : '—'}</td>
                          <td className="py-2.5 px-4 text-center font-mono text-slate-500">{i.rtd_3 ? `${i.rtd_3} mm` : '—'}</td>
                          <td className="py-2.5 px-4 text-center font-mono font-black text-amber-700 bg-amber-50/40">
                            {calculateAverageRtd(i.rtd_1, i.rtd_2 ?? 0, i.rtd_3 ?? 0)} mm
                          </td>
                          <td className="py-2.5 px-4 text-center font-mono font-bold text-slate-700">{i.inflation_pressure} PSI</td>
                          <td className="py-2.5 px-4 text-center">
                            <span className={`inline-flex px-2 py-0.5 rounded-full font-black text-[9px] ${
                              i.visual_condition === 'GOOD' ? 'bg-emerald-100 text-emerald-800 border border-emerald-250' :
                              i.visual_condition === 'MINOR DAMAGE' ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-red-50 text-red-700 border border-red-200'
                            }`}>
                              ● {i.visual_condition}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 font-semibold">Inspektor #{i.inspected_by}</td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. DEMOUNTING PANEL (Lepas Ban) */}
      {activeSubTab === 'demount' && (
        <div className="space-y-6 animate-fade-in">
          {/* Informational Guidance Hub Banner */}
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-sm border border-slate-700 relative overflow-hidden flex flex-col md:flex-row gap-6 md:items-center justify-between text-left">
            <div className="space-y-2 z-10">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 font-extrabold text-[10px] uppercase tracking-wider font-mono">
                  MIGRASI AKSIS OPERASIONAL
                </span>
                <span className="text-slate-400 font-mono text-[10px]">• PANEL DIREKTORI</span>
              </div>
              <h2 className="text-lg font-bold uppercase tracking-wider text-slate-100 flex items-center gap-2">
                📉 Pelepasan Ban dari Unit (Demounting)
              </h2>
              <p className="text-xs text-slate-300 font-medium leading-relaxed max-w-2xl">
                Tindakan melepaskan ban (Demounting) untuk tujuan rotasi roda unit sasis, masuk masa vulkanisir pabrik, atau afkir scrap 
                wajib diselesaikan secara realtime berpasangan dengan unit aktifnya. Hub pelepasan ini telah dipindahkan 
                secara terpadu ke dalam menu <strong className="text-amber-400">Master Unit (Equipment)</strong>.
              </p>
            </div>
            <div className="flex-shrink-0 z-10">
              <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60 flex items-center gap-2.5">
                <span className="text-2xl">🔧</span>
                <div className="text-left">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">DIALURKAN KE MENU</span>
                  <span className="text-xs font-semibold text-slate-205">Master Unit (Equipment)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Workflow Guide */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs text-left space-y-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <Info className="h-4 w-4 text-amber-500" />
              Langkah-Langkah Pelepasan Ban (Demounting)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-sans">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 space-y-1">
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[11px] mb-1">1</div>
                <p className="font-bold text-slate-800 uppercase text-[10px]">Buka Master Unit</p>
                <p className="text-slate-500 text-[11px]">Masuk ke menu utama <strong>Master Unit (Equipment)</strong> dari dashboard atas.</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 space-y-1">
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[11px] mb-1">2</div>
                <p className="font-bold text-slate-800 uppercase text-[10px]">Pilih Unit Terpasang</p>
                <p className="text-slate-500 text-[11px]">Pilih nomor unit tempat ban tersebut terpasang saat ini.</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 space-y-1">
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[11px] mb-1">3</div>
                <p className="font-bold text-slate-800 uppercase text-[10px]">Klik Axle Asosiatif</p>
                <p className="text-slate-500 text-[11px]">Klik diagram visual ban yang ingin dilepaskan dari unit RIG tersebut.</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 space-y-1">
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[11px] mb-1">4</div>
                <p className="font-bold text-slate-800 uppercase text-[10px]">Lepaskan Aset</p>
                <p className="text-slate-500 text-[11px]">Pilih <strong>Action → Lepas Ban (Demount)</strong>, isi final RTD ketebalan tapak, lalu pilih status tujuan ban (STOCK/REPAIR/SCRAP).</p>
              </div>
            </div>
          </div>

          {/* Reference: Ban yang Sedang Aktif Terpasang di Unit Tambang Lapangan */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 text-left">
            <div>
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-500" />
                Status Rujukan Ban Terpasang Aktif Saat Ini (Live Mounted Tyres Ledger)
              </h3>
              <p className="text-xs text-slate-400 font-medium">
                Daftar ban lapangan yang sedang beroperasi di sasis aktif site saat ini. Silakan kunjungi unit di bawah via menu Master Unit untuk pelepasan.
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-100 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-bold text-[10px] uppercase border-b border-slate-100 tracking-wider">
                    <th className="py-2.5 px-4 font-bold">Serial Number (SN)</th>
                    <th className="py-2.5 px-4 font-bold">Lokasi Unit Terpasang</th>
                    <th className="py-2.5 px-4 text-center">Posisi Roda (Axle)</th>
                    <th className="py-2.5 px-4 text-center">Brand & Ukuran</th>
                    <th className="py-2.5 px-4 text-center">Sisa RTD Saat Ini</th>
                    <th className="py-2.5 px-4 text-center">Status Ban</th>
                    <th className="py-2.5 px-4">Tinjau / Alur Lanjut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[11px]">
                  {(() => {
                    if (activeMountedTyres.length === 0) {
                      return (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                            Tidak ada ban yang sedang aktif terpasang pada unit operasional di site ini.
                          </td>
                        </tr>
                      );
                    }

                    return activeMountedTyres.map((t) => {
                      const activeMount = [...mountings]
                        .reverse()
                        .find((m) => m.tyre_id === t.serial_number);
                      const unit = activeMount ? equipment.find((x) => x.id === activeMount.equipment_id) : null;
                      
                      return (
                        <tr key={t.serial_number} className="hover:bg-slate-50/50 transition">
                          <td className="py-2.5 px-4 font-mono font-black text-slate-800 select-all">{t.serial_number}</td>
                          <td className="py-2.5 px-4 font-bold text-slate-700">
                            {unit ? `🚜 ${unit.unit_number} (${unit.brand} ${unit.model})` : '—'}
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-mono font-bold text-[10px] border border-amber-100">
                              Axle {activeMount?.axle_position || 'N/A'}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-center text-slate-500 font-medium">
                            {t.manufacture} ({t.size})
                          </td>
                          <td className="py-2.5 px-4 text-center font-mono font-extrabold text-amber-600">
                            {t.rtd_1} mm
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full font-black text-[9px] bg-red-50 text-red-755 border border-red-200">
                              ● MOUNTED
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-slate-450 italic font-medium">
                            Buka Master Unit → {unit ? unit.unit_number : 'Unit'} untuk aksi pelepasan.
                          </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. REPAIR PANEL (Perbaikan Ban) */}
      {activeSubTab === 'repair' && (
        <>
          <form onSubmit={handleRepairSubmit} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 animate-fade-in">
          <div>
            <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Log Order Registrasi Repair Vendor (Phase 4)</h2>
            <p className="text-xs text-slate-400 font-medium">
              Kirimkan ban rusak ke bengkel vulkanisir/reparasi rekanan luar site untuk menambah lifetime dan kedalaman.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Pilih Ban Pendukung (STOCK Gudang) *</label>
              <select
                value={repairTyreSN}
                onChange={(e) => setRepairTyreSN(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:outline-none"
                required
              >
                <option value="">-- Menampilkan Ban Gudang --</option>
                {availableStockTyres.map((t) => (
                  <option key={t.serial_number} value={t.serial_number}>
                     {t.serial_number} — OTD: {t.otd}mm (Tread: {t.rtd_1}mm)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Nama Bengkel Vendor Reparasi *</label>
              <input
                type="text"
                value={repairVendor}
                onChange={(e) => setRepairVendor(e.target.value)}
                placeholder="cth: CV Vulkanisir Cipta Utama"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:bg-white"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Jenis Repair Dipilih *</label>
              <select
                value={repairType}
                onChange={(e) => {
                  const val = e.target.value as any;
                  setRepairType(val);
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
              >
                <option value="PUNCTURE REPAIR">Puncture Repair</option>
                <option value="RETREAD">Retread</option>
              </select>
            </div>

            {repairType === 'RETREAD' && (
              <div>
                <label className="text-xs font-semibold text-amber-700 block mb-1">Pattern_retread *</label>
                <input
                  type="text"
                  value={patternRetread}
                  onChange={(e) => setPatternRetread(e.target.value)}
                  placeholder="Masukkan nama pattern atau compound (cth: REG-1 / MS-3)"
                  className="w-full bg-amber-50/50 border border-amber-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:bg-white focus:ring-1 focus:ring-amber-500 text-amber-900 font-semibold"
                  required
                />
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Frekuensi Riwayat Ban Ini *</label>
              <div className="w-full bg-slate-100 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-slate-700 flex items-center justify-between">
                <span>{repairTyreSN ? `${repairs.filter((r) => r.tyre_id === repairTyreSN).length} Kali Terdaftar` : 'Pilih ban terlebih dahulu'}</span>
                {repairTyreSN && (
                  <span className="text-amber-600 font-extrabold bg-amber-100/60 px-1.5 py-0.5 rounded text-[10px]">
                    Tindakan Ke-{repairs.filter((r) => r.tyre_id === repairTyreSN).length + 1}
                  </span>
                )}
              </div>
            </div>

            {currentUser?.role !== 'site_user' && (
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Estimasi Biaya Reparasi (IDR Rp) *</label>
                <input
                  type="number"
                  value={repairCost}
                  onChange={(e) => setRepairCost(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono focus:outline-none focus:bg-white"
                  required
                />
              </div>
            )}

            <div className="md:col-span-2">
              <label className="text-xs font-semibold text-slate-600 block mb-1">Deskripsi Kerusakan Tapak & Lapisan *</label>
              <input
                type="text"
                value={repairDesc}
                onChange={(e) => setRepairDesc(e.target.value)}
                placeholder="cth: Mengalami sobek dinding casing luar 5cm"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:bg-white"
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="submit"
              disabled={!repairTyreSN}
              className="px-5 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-bold rounded-lg text-xs transition cursor-pointer"
            >
              Simpan Penugasan Bengkel
            </button>
          </div>
        </form>

        {/* REPAIR LOG LIST TABLE */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 mt-4 animate-fade-in text-left">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <Wrench className="h-4 w-4 text-amber-500" />
                Histori Registrasi Repair & Retread Vendor
              </h3>
              <p className="text-xs text-slate-400 font-medium">
                Riwayat pengiriman ban luar site ke bengkel perbaikan rekanan terpantau di site kerja aktif.
              </p>
            </div>
            
            {/* Export Excel Button */}
            <button
              type="button"
              onClick={() => {
                const siteFiltered = repairs.filter(r => currentSiteId === 'all' || tyres.find(ty => ty.serial_number === r.tyre_id)?.site_id === currentSiteId);
                const fullyFiltered = siteFiltered.filter(r => {
                  if (filterStatus !== 'ALL') {
                    if (filterStatus === 'IN PROGRESS' && r.repair_status !== 'IN PROGRESS') return false;
                    if (filterStatus === 'APPROVED' && r.repair_status !== 'COMPLETED') return false;
                    if (filterStatus === 'REJECTED' && r.repair_status !== 'FAILED') return false;
                  }
                  if (filterType !== 'ALL' && r.repair_type !== filterType) return false;
                  if (searchQuery.trim()) {
                    const q = searchQuery.toLowerCase().trim();
                    return r.tyre_id.toLowerCase().includes(q) || (r.repair_vendor || '').toLowerCase().includes(q);
                  }
                  return true;
                });
                handleExportExcel(fullyFiltered);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 hover:shadow-xs text-white font-extrabold text-[11px] rounded-lg transition-colors cursor-pointer self-start md:self-auto"
            >
              <Download className="h-3.5 w-3.5" />
              Export ke Excel (.CSV)
            </button>
          </div>

          {/* DYNAMIC KPI METRICS ROW BASED ON SELECTION */}
          {(() => {
            const siteFiltered = repairs.filter(r => currentSiteId === 'all' || tyres.find(ty => ty.serial_number === r.tyre_id)?.site_id === currentSiteId);
            const fullyFiltered = siteFiltered.filter(r => {
              if (filterStatus !== 'ALL') {
                if (filterStatus === 'IN PROGRESS' && r.repair_status !== 'IN PROGRESS') return false;
                if (filterStatus === 'APPROVED' && r.repair_status !== 'COMPLETED') return false;
                if (filterStatus === 'REJECTED' && r.repair_status !== 'FAILED') return false;
              }
              if (filterType !== 'ALL' && r.repair_type !== filterType) return false;
              if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                return r.tyre_id.toLowerCase().includes(q) || (r.repair_vendor || '').toLowerCase().includes(q);
              }
              return true;
            });

            const total = fullyFiltered.length;
            const inProgress = fullyFiltered.filter(r => r.repair_status === 'IN PROGRESS').length;
            const approved = fullyFiltered.filter(r => r.repair_status === 'COMPLETED').length;
            const rejected = fullyFiltered.filter(r => r.repair_status === 'FAILED').length;

            // KPI Average Duration (Days)
            const completedList = fullyFiltered.filter(r => r.repair_status === 'COMPLETED' || r.repair_status === 'FAILED');
            let avgDays = 0;
            if (completedList.length > 0) {
              const totalDaysComp = completedList.reduce((acc, r) => {
                const start = new Date(r.repair_date_in);
                const end = r.repair_date_out ? new Date(r.repair_date_out) : new Date();
                const diff = Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
                return acc + diff;
              }, 0);
              avgDays = Math.round((totalDaysComp / completedList.length) * 10) / 10;
            }

            return (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-150 text-[11px]">
                <div className="bg-white p-2 rounded-lg border border-slate-200">
                  <span className="text-slate-400 block font-bold uppercase text-[9px]">TOTAL DATA</span>
                  <p className="font-extrabold text-slate-800 text-lg">{total} <span className="text-xs font-normal text-slate-500">Ban</span></p>
                </div>
                <div className="bg-white p-2 rounded-lg border border-slate-200">
                  <span className="text-amber-600 block font-bold uppercase text-[9px] flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                    IN PROGRESS
                  </span>
                  <p className="font-extrabold text-amber-700 text-lg">{inProgress}</p>
                </div>
                <div className="bg-white p-2 rounded-lg border border-slate-200">
                  <span className="text-green-600 block font-bold uppercase text-[9px]">APPROVED (SELESAI)</span>
                  <p className="font-extrabold text-green-700 text-lg">{approved}</p>
                </div>
                <div className="bg-white p-2 rounded-lg border border-slate-200">
                  <span className="text-red-600 block font-bold uppercase text-[9px]">REJECTED (BATAL)</span>
                  <p className="font-extrabold text-red-700 text-lg">{rejected}</p>
                </div>
                <div className="bg-white p-2 rounded-lg border border-slate-200 col-span-2 md:col-span-1">
                  <span className="text-slate-500 block font-bold uppercase text-[9px] flex items-center gap-1">
                    <Clock className="h-3 w-3 text-slate-400" />
                    KPI RATA-RATA DURASI
                  </span>
                  <p className="font-extrabold text-slate-800 text-lg">
                    {avgDays > 0 ? `${avgDays} Hari` : '0 Hari'}
                  </p>
                </div>
              </div>
            );
          })()}

          {/* FILTER CONSOLE PANEL */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50/50 p-3.5 rounded-xl border border-slate-200/60">
            {/* Search Input */}
            <div className="relative">
              <label className="text-[10px] font-bold text-slate-500 block mb-1 uppercase">Pencarian SN Ban / Vendor</label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari Serial Number atau Vendor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-3 py-1 text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none font-semibold text-slate-700"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <label className="text-[10px] font-bold text-slate-500 block mb-1 uppercase">Saring Status Perbaikan</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 font-semibold text-slate-700 font-sans"
              >
                <option value="ALL">SEMUA STATUS ({repairs.filter(r => currentSiteId === 'all' || tyres.find(ty => ty.serial_number === r.tyre_id)?.site_id === currentSiteId).length})</option>
                <option value="IN PROGRESS">STATUS: IN PROGRESS</option>
                <option value="APPROVED">STATUS: APPROVED (COMPLETED)</option>
                <option value="REJECTED">STATUS: REJECTED (FAILED)</option>
              </select>
            </div>

            {/* Type Filter */}
            <div>
              <label className="text-[10px] font-bold text-slate-500 block mb-1 uppercase">Saring Jenis Tindakan</label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 font-semibold text-slate-700 font-sans"
              >
                <option value="ALL">SEMUA JENIS TINDAKAN</option>
                <option value="PUNCTURE REPAIR">PUNCTURE REPAIR</option>
                <option value="RETREAD">RETREAD (VULKANISIR)</option>
                <option value="VULCANIZING">VULCANIZING</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-100 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold text-[10px] uppercase border-b border-slate-100 tracking-wider">
                  <th className="py-2.5 px-4 font-bold">Tgl Request (In)</th>
                  <th className="py-2.5 px-4 font-bold">Tgl Selesai (Out)</th>
                  <th className="py-2.5 px-4 font-bold text-center">Durasi KPI</th>
                  <th className="py-2.5 px-4 font-bold">Serial Number (SN)</th>
                  <th className="py-2.5 px-4 font-bold text-center">Jenis & Detail Retread</th>
                  <th className="py-2.5 px-4 font-bold text-center">Tread Kedalaman</th>
                  <th className="py-2.5 px-4 font-bold">Bengkel Vendor</th>
                  <th className="py-2.5 px-3 font-bold text-center">Ke-</th>
                  {currentUser?.role !== 'site_user' && (
                    <th className="py-2.5 px-4 font-bold text-right font-sans">Biaya Final</th>
                  )}
                  <th className="py-2.5 px-4 font-bold text-center">Status</th>
                  <th className="py-2.5 px-4 font-bold text-center">Aksi / Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[11px]">
                {(() => {
                  const siteFiltered = repairs.filter(r => currentSiteId === 'all' || tyres.find(ty => ty.serial_number === r.tyre_id)?.site_id === currentSiteId);
                  const fullyFiltered = siteFiltered.filter(r => {
                    if (filterStatus !== 'ALL') {
                      if (filterStatus === 'IN PROGRESS' && r.repair_status !== 'IN PROGRESS') return false;
                      if (filterStatus === 'APPROVED' && r.repair_status !== 'COMPLETED') return false;
                      if (filterStatus === 'REJECTED' && r.repair_status !== 'FAILED') return false;
                    }
                    if (filterType !== 'ALL' && r.repair_type !== filterType) return false;
                    if (searchQuery.trim()) {
                      const q = searchQuery.toLowerCase().trim();
                      return r.tyre_id.toLowerCase().includes(q) || (r.repair_vendor || '').toLowerCase().includes(q);
                    }
                    return true;
                  });

                  if (fullyFiltered.length === 0) {
                    return (
                      <tr>
                        <td colSpan={currentUser?.role !== 'site_user' ? 11 : 10} className="py-8 text-center text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                          Tidak ada ban perbaikan yang cocok dengan filter aktif di site ini.
                        </td>
                      </tr>
                    );
                  }

                  return fullyFiltered.map((r, idx) => {
                    const associatedTyre = tyres.find(t => t.serial_number === r.tyre_id);
                    // Sequence sequence count
                    const tyreHistoryRepairs = repairs
                      .filter(allRep => allRep.tyre_id === r.tyre_id)
                      .sort((a, b) => new Date(a.repair_date_in).getTime() - new Date(b.repair_date_in).getTime() || a.id - b.id);
                    const seqNum = tyreHistoryRepairs.findIndex(allRep => allRep.id === r.id) + 1;

                    // Calculate live duration in days
                    const start = new Date(r.repair_date_in);
                    const end = r.repair_date_out ? new Date(r.repair_date_out) : new Date();
                    const durationDays = Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

                    return (
                      <tr key={r.id} className="hover:bg-slate-50/70 transition">
                        {/* Request Date */}
                        <td className="py-2.5 px-4 font-mono select-all font-semibold text-slate-650">
                          {r.repair_date_in}
                        </td>

                        {/* Execution Date */}
                        <td className="py-2.5 px-4 font-mono font-semibold text-slate-700">
                          {r.repair_date_out ? (
                            r.repair_date_out
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.2 rounded font-extrabold animate-pulse border border-amber-100">
                              ● IN PROGRESS
                            </span>
                          )}
                        </td>

                        {/* KPI Duration */}
                        <td className="py-2.5 px-4 text-center">
                          <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full font-mono font-black text-[10.5px] ${
                            r.repair_status === 'COMPLETED' ? 'bg-slate-100 text-slate-700' :
                            r.repair_status === 'IN PROGRESS' ? 'bg-amber-100 text-amber-700' : 'bg-slate-50 text-slate-500'
                          }`}>
                            {durationDays} Hari
                          </span>
                        </td>

                        {/* SN Clickable */}
                        <td 
                          onClick={() => setSelectedRepairForView(r)}
                          className="py-2.5 px-4 font-mono font-black select-all text-slate-800 hover:text-amber-600 hover:underline cursor-pointer"
                          title="Klik untuk melihat detail lengkap perbaikan ban"
                        >
                          <span className="flex items-center gap-1.5">
                            {r.tyre_id}
                            <Eye className="h-3 w-3 text-slate-400 flex-shrink-0 animate-pulse" />
                          </span>
                        </td>

                        {/* Repair Type & Detail Retread */}
                        <td className="py-2.5 px-4 text-center font-sans">
                          <div className="flex flex-col gap-0.5 items-center">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-extrabold ${
                              r.repair_type === 'RETREAD' ? 'bg-purple-100 text-purple-700 border border-purple-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                            }`}>
                              {r.repair_type === 'RETREAD' ? 'Retread' : r.repair_type === 'PUNCTURE REPAIR' ? 'Puncture' : r.repair_type}
                            </span>
                            {r.repair_type === 'RETREAD' && r.pattern_retread && (
                              <span className="text-[9.5px] font-mono font-bold text-purple-600">
                                ({r.pattern_retread})
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Tread Depth MM */}
                        <td className="py-2.5 px-4 text-center font-mono">
                          {r.repair_type === 'RETREAD' ? (
                            <span className="font-bold text-slate-700">
                              {associatedTyre?.otd ? `${associatedTyre.otd}mm → ` : ''}
                              <span className="text-purple-650 font-black">{r.rtd_after_repair || '-'}mm</span>
                            </span>
                          ) : (
                            <span className="text-slate-500 text-[10px]">
                              Asli: {associatedTyre?.rtd_1 || '-'}mm
                            </span>
                          )}
                        </td>

                        {/* Vendor Name */}
                        <td className="py-2.5 px-4 font-semibold text-slate-650 truncate max-w-[120px] font-sans text-[11px]" title={r.repair_vendor}>
                          {r.repair_vendor || '-'}
                        </td>

                        {/* Treat Sequence */}
                        <td className="py-2.5 px-3 text-center">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono font-extrabold text-[10px]">
                            {seqNum}
                          </span>
                        </td>

                        {/* Cost final */}
                        {currentUser?.role !== 'site_user' && (
                          <td className="py-2.5 px-4 font-mono font-black text-slate-850 text-right">
                            {r.repair_cost ? `Rp ${r.repair_cost.toLocaleString('id-ID')}` : 'Rp 0'}
                          </td>
                        )}

                        {/* Status badge */}
                        <td className="py-2.5 px-4 text-center font-sans">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black ${
                            r.repair_status === 'COMPLETED' ? 'bg-green-100 text-green-800 border border-green-200' :
                            r.repair_status === 'FAILED' ? 'bg-red-50 text-red-700 border border-red-200 pr-2' :
                            r.repair_status === 'SCRAPPED' ? 'bg-slate-100 text-slate-800 border border-slate-200' :
                            'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            ● {r.repair_status === 'COMPLETED' ? 'APPROVED' : r.repair_status === 'FAILED' ? 'REJECTED' : r.repair_status}
                          </span>
                        </td>

                        {/* Actions column */}
                        <td className="py-2.5 px-4 text-center font-sans">
                          <div className="flex items-center justify-center gap-1.5 font-sans">
                            {r.repair_status === 'IN PROGRESS' ? (
                              <button
                                type="button"
                                onClick={() => handleOpenDecisionModal(r)}
                                className="py-1 px-2.5 bg-amber-500 hover:bg-amber-600 hover:shadow-xs text-slate-950 font-extrabold text-[10px] rounded transition-all cursor-pointer shadow-sm font-sans"
                              >
                                Tindak Lanjut
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setSelectedRepairForView(r)}
                                className="py-1 px-2.5 bg-slate-150 hover:bg-slate-200 text-slate-700 font-extrabold text-[10px] rounded transition-all cursor-pointer border border-slate-300/40 font-sans"
                              >
                                Detail
                              </button>
                            )}
                            {currentUser?.role !== 'site_user' && (
                              <button
                                type="button"
                                onClick={() => setEditingRepair(r)}
                                className="p-1 px-2 bg-slate-50 hover:bg-amber-50 text-slate-400 hover:text-amber-600 border border-slate-200 hover:border-amber-200 rounded transition-all cursor-pointer shadow-sm"
                                title="Edit Registrasi Repair"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        </div>
      </>
    )}

      {/* 5. SCRAP ANALYSIS PANEL (Afkir Ban) */}
      {activeSubTab === 'scrap' && (
        <form onSubmit={handleScrapSubmit} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 animate-fade-in">
          <div>
            <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Form Scrap Analisis & Penutupan Siklus Ban (Phase 4)</h2>
            <p className="text-xs text-slate-400 font-medium">
              Eksklusif untuk melakukan afkir secara permanen. Menuntut lampiran bukti gambar lapang sesuai dengan SEC-009.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Pilih Ban Sasar Afkir (di Gudang/Repair) *</label>
              <select
                value={scrapTyreSN}
                onChange={(e) => {
                  setScrapTyreSN(e.target.value);
                  const selectedT = tyres.find((x) => x.serial_number === e.target.value);
                  if (selectedT) {
                    setScrapRtd(selectedT.rtd_1);
                    setScrapRtd2(selectedT.rtd_2 ?? 0);
                    setScrapRtd3(selectedT.rtd_3 ?? 0);
                  }
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:outline-none"
                required
              >
                <option value="">-- Menampilkan Ban Terpilih --</option>
                {potentialScrapTyres.map((t) => (
                  <option key={t.serial_number} value={t.serial_number}>
                     {t.serial_number} — OTD: {t.otd}mm (Sisa: {t.rtd_1} mm | Status: {t.status})
                  </option>
                ))}
              </select>
            </div>

            {scrapTyreSN && (
              <div className="md:col-span-2 space-y-4">
                <div className="border border-slate-200 bg-slate-50/50 p-4 rounded-xl space-y-4">
                  <div className="border-b border-slate-200/60 pb-3 mb-1 space-y-2">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Metode Ketebalan Tapak Akhir (Scrap RTD Groove mm)</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Groove 1 (RTD_1) *</label>
                        <input
                          type="number"
                          step="0.1"
                          value={scrapRtd}
                          onChange={(e) => setScrapRtd(Number(e.target.value))}
                          className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Groove 2 (RTD_2)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={scrapRtd2}
                          onChange={(e) => setScrapRtd2(Number(e.target.value))}
                          className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Groove 3 (RTD_3)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={scrapRtd3}
                          onChange={(e) => setScrapRtd3(Number(e.target.value))}
                          className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold text-amber-600 block mb-1 font-sans">Rata-rata RTD</label>
                        <input
                          type="text"
                          value={`${calculateAverageRtd(scrapRtd, scrapRtd2, scrapRtd3)} mm`}
                          disabled
                          className="w-full bg-slate-200 border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-mono font-bold text-amber-700"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">Sebab Utama Scrap *</label>
                    <select
                      value={scrapReasonPreset}
                      onChange={(e) => {
                        const val = e.target.value;
                        setScrapReasonPreset(val);
                        if (val !== 'CUSTOM') {
                          const guide = availableGuides.find(g => g.scrap_code === val);
                          if (guide) {
                            setDamageCategory(guide.category);
                          }
                        }
                      }}
                      className="w-full bg-white border border-slate-205 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                    >
                      <option value="" disabled>Pilih Panduan Master...</option>
                      {availableGuides.map(g => (
                        <option key={g.id} value={g.scrap_code}>{g.scrap_code}</option>
                      ))}
                      <option value="CUSTOM">✍️ [Tulis Kalimat Sebab Kastem Baru...]</option>
                    </select>

                    {scrapReasonPreset === 'CUSTOM' && (
                      <div className="mt-2 animate-fade-in">
                        <input
                          type="text"
                          value={customScrapReason}
                          onChange={(e) => setCustomScrapReason(e.target.value)}
                          placeholder="Ketik detail sebab utama scrap..."
                          className="w-full bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 font-medium"
                          required
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">Kategori *</label>
                    <input
                      type="text"
                      className="w-full bg-slate-100 border border-slate-205 rounded-lg px-3 py-1.5 text-xs focus:outline-none font-semibold text-slate-600"
                      value={damageCategory}
                      readOnly
                    />
                  </div>
                </div>
              </div>

                {/* Direct camera snap, dragging, or computer file pick */}
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/40">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Camera className="h-4 w-4 text-amber-500 animate-pulse" />
                      Foto Bukti Kerusakan Ban * <span className="text-[10px] text-amber-600 font-mono font-medium">(Wajib, Standarisasi Keamanan SEC-009)</span>
                    </label>

                    <div className="flex items-center gap-2">
                      {currentUser?.role === 'super_admin' && (
                        <button
                          type="button"
                          onClick={() => setShowUploadSettings(!showUploadSettings)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold text-slate-705 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition shadow-xs cursor-pointer select-none"
                          title="Atur parameter direktori Hosting atau Token Keamanan Anda"
                        >
                          ⚙️ {showUploadSettings ? 'Sembunyikan Pengaturan' : 'Atur Hostinger Photo Uploader'}
                        </button>
                      )}

                      {scrapPhoto && (
                        <span className="bg-emerald-50 text-emerald-700 text-[9px] font-bold px-1.5 py-0.5 rounded border border-emerald-200 flex items-center gap-1 font-mono uppercase">
                          ✓ Foto Terlampir
                        </span>
                      )}
                    </div>
                  </div>

                  {currentUser?.role === 'super_admin' && showUploadSettings && (
                    <div className="mb-4 bg-slate-100 border border-slate-200 rounded-lg p-3 text-left space-y-3 animate-fade-in shadow-xs">
                      <div className="flex items-center justify-between border-b border-slate-205 pb-1">
                        <span className="text-[10px] uppercase font-black text-slate-500 tracking-wider">Konfigurasi Endpoint API (upload.php)</span>
                        <a 
                          href="/upload.php.txt" 
                          target="_blank" 
                          rel="noreferrer" 
                          className="text-[10px] font-bold text-indigo-650 hover:underline flex items-center gap-0.5"
                        >
                          📥 Unduh upload.php.txt
                        </a>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-1">Hostinger upload.php URL</label>
                          <input
                            type="url"
                            value={hostingerUploadUrl}
                            onChange={(e) => {
                              const val = e.target.value;
                              setHostingerUploadUrl(val);
                              localStorage.setItem('tms_hostinger_upload_url', val);
                            }}
                            placeholder="Contoh: https://vbsystem.net/upload.php"
                            className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 font-mono text-slate-700 focus:outline-none"
                          />
                          <p className="text-[9px] text-slate-400 mt-1">
                            Alamat file penerima unggahan di server Hostinger.
                          </p>
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-1">Upload Secret Key (Handshake)</label>
                          <input
                            type="text"
                            value={hostingerSecret}
                            onChange={(e) => {
                              const val = e.target.value;
                              setHostingerSecret(val);
                              localStorage.setItem('tms_hostinger_upload_secret', val);
                            }}
                            placeholder="Password rahasia file php"
                            className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 font-mono text-slate-700 focus:outline-none"
                          />
                          <p className="text-[9px] text-slate-400 mt-1">
                            Kode keamanan handshake harus sama dengan variabel <code className="bg-slate-200 px-1 rounded text-red-650 font-bold">$expectedSecret</code> di PHP.
                          </p>
                        </div>
                      </div>

                      <div className="bg-amber-50 border border-amber-200 rounded p-2 text-[10px] text-amber-850 space-y-1 leading-relaxed">
                        <p className="font-bold">💡 LANGKAH INSTALASI DI HOSTINGER:</p>
                        <ol className="list-decimal pl-4 space-y-1">
                          <li>Buat file bernama <strong className="font-sans font-bold">upload.php</strong> di root folder website Hostinger Anda (misal: <code className="font-mono bg-amber-100 px-0.5 rounded">public_html/upload.php</code>).</li>
                          <li>Buka file itu, lalu copy dan paste kode PHP lengkap di bawah ini. Sesuaikan variabel token jika perlu.</li>
                          <li>Pastikan folder <strong className="font-sans font-bold">uploads/</strong> telah dibuat otomatis di sebelah file tersebut dan memiliki permission CHMOD 755 (bisa ditulis).</li>
                        </ol>
                        
                        <div className="mt-2.5">
                          <details className="cursor-pointer group">
                            <summary className="text-[9.5px] font-black text-amber-800 hover:text-amber-900 list-item select-none uppercase tracking-wider outline-none">
                              [KLIK DISINI] Tampilkan Kode Lengkap PHP upload.php (Copy-Paste)
                            </summary>
                            <div className="mt-2 text-slate-200 bg-slate-900 p-2.5 rounded border border-slate-800 font-mono text-[9.5px] max-h-48 overflow-y-auto overflow-x-auto whitespace-pre leading-tight select-all">
{`<?php
// Ganti * dengan alamat domain TMS Anda saat Go-Live untuk keamanan maksimum
// Contoh: header("Access-Control-Allow-Origin: https://tms.vbsystem.net");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Upload-Secret");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(["success" => false, "error" => "Hanya menerima POST"]);
    exit();
}

// Konfigurasi Lokasi Penyimpanan (Di Luar Root Git jika disetting dengan benar)
// Path absolut server untuk folder penyimpanan.
// Pastikan folder ini BERADA DI LUAR lingkup folder yang ditimpa oleh update Git.
// Contoh: Jika Git update file di folder public_html/app, taruh upload.php dan tms_uploads di public_html/
$uploadDir = __DIR__ . '/tms_uploads/';
// Path web relatif (URL) dari website untuk mengakses foto
$uploadWebPath = '/tms_uploads/';

$expectedSecret = "${hostingerSecret || 'vbsystem_photo_secret_2026'}"; 
$headers = getallheaders();
$receivedSecret = isset($headers['X-Upload-Secret']) ? $headers['X-Upload-Secret'] : (isset($_POST['secret']) ? $_POST['secret'] : '');

if (empty($receivedSecret) || $receivedSecret !== $expectedSecret) {
    http_response_code(403);
    echo json_encode(["success" => false, "error" => "Kode keamanan salah atau tidak terkirim."]);
    exit();
}

if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

if (!isset($_FILES['photo']) || $_FILES['photo']['error'] !== UPLOAD_ERR_OK) {
    echo json_encode(["success" => false, "error" => "Berkas gambar tidak ditemukan."]);
    exit();
}

$fileTmp = $_FILES['photo']['tmp_name'];
$fileName = $_FILES['photo']['name'];
$fileSize = $_FILES['photo']['size'];

if ($fileSize > 5 * 1024 * 1024) {
    echo json_encode(["success" => false, "error" => "Maksimal ukuran file adalah 5 MB."]);
    exit();
}

$allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
$mimeType = '';
if (function_exists('finfo_open')) {
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mimeType = finfo_file($finfo, $fileTmp);
    finfo_close($finfo);
} else {
    $mimeType = isset($_FILES['photo']['type']) ? $_FILES['photo']['type'] : '';
}

$origExtension = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));
$allowedExts = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
if (!in_array($mimeType, $allowedTypes) && !in_array($origExtension, $allowedExts)) {
    echo json_encode(["success" => false, "error" => "Hanya gambar JPG, PNG, WEBP, GIF."]);
    exit();
}

$uniqueFileName = 'img_' . md5(uniqid(microtime(), true)) . '_' . time() . '.' . $origExtension;
$targetFilePath = $uploadDir . $uniqueFileName;

if (move_uploaded_file($fileTmp, $targetFilePath)) {
    $protocol = "http://";
    if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
        $protocol = "https://";
    } elseif (!empty($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https') {
        $protocol = "https://";
    } elseif (!empty($_SERVER['HTTP_FRONT_END_HTTPS']) && $_SERVER['HTTP_FRONT_END_HTTPS'] !== 'off') {
        $protocol = "https://";
    }
    $host = $_SERVER['HTTP_HOST'];
    $fileWebUrl = $protocol . $host . $uploadWebPath . $uniqueFileName;
    // Bersihkan double slashes jika ada kesalahan parsing path
    $fileWebUrl = preg_replace('/([^:])(\/{2,})/', '$1/', $fileWebUrl);

    echo json_encode([
        "success" => true,
        "url" => $fileWebUrl,
        "filename" => $uniqueFileName,
        "message" => "Foto berhasil diunggah dan disimpan permanen di Hostinger."
    ]);
} else {
    echo json_encode(["success" => false, "error" => "Gagal menulis file. Periksa izin CHMOD folder: " . $uploadDir]);
}
?>`}
                            </div>
                          </details>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-7">
                      <div
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        onClick={() => document.getElementById('camera-scrap-upload')?.click()}
                        className={`border-2 border-dashed rounded-xl p-5 text-center transition duration-200 cursor-pointer flex flex-col items-center justify-center min-h-[140px] ${
                          isDraggingPhoto
                            ? 'border-amber-500 bg-amber-50'
                            : 'border-slate-200 hover:border-amber-400 bg-white hover:bg-slate-50/55'
                        }`}
                        title="Klik untuk memilih foto komputer atau aktifkan Kamera HP langsung"
                      >
                        <input
                          type="file"
                          id="camera-scrap-upload"
                          accept="image/*"
                          className="hidden"
                          onChange={handlePhotoFileChange}
                        />

                        <Camera className="h-7 w-7 text-slate-400 mb-1.5" />
                        
                        <p className="text-xs font-bold text-slate-700">
                          Ambil Foto dari Kamera HP / Upload File
                        </p>
                        <p className="text-[9.5px] text-slate-400 mt-0.5 max-w-[280px]">
                          Klik daerah ini untuk memilih media dari laptop Anda, atau langsung memotret ban di HP.
                        </p>

                        <div className="mt-3 flex gap-1.5">
                          <span className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[9px] text-slate-600 font-bold px-2 py-1 rounded shadow-sm">
                            📷 Potret HP (Kamera)
                          </span>
                          <span className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[9px] text-slate-600 font-bold px-2 py-1 rounded shadow-sm">
                            📁 Galeri File (PC/Mobile)
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-5 flex flex-col justify-between border border-slate-200 rounded-xl p-3 bg-white text-center shadow-sm">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Preview Bukti Lapangan</span>
                      
                      {scrapPhoto ? (
                        <div className="space-y-2 flex flex-col items-center">
                          <div className="relative border border-slate-200 rounded-lg overflow-hidden max-h-[85px] shadow-inner inline-block bg-slate-150">
                            <img
                              src={scrapPhoto}
                              alt="Scrap failure proof"
                              className="h-16 w-auto object-cover max-w-full"
                              referrerPolicy="no-referrer"
                              width="400"
                              height="300"
                            />
                            <span className="absolute bottom-0.5 right-0.5 bg-amber-500 text-slate-950 text-[7px] font-sans font-black px-1 rounded shadow uppercase tracking-wider">
                              Preview
                            </span>
                          </div>

                          <div className="flex gap-1 justify-center">
                            <button
                              type="button"
                              onClick={() => {
                                setScrapPhoto('');
                                const inp = document.getElementById('camera-scrap-upload') as HTMLInputElement;
                                if (inp) inp.value = '';
                                setUploadStatus('idle');
                              }}
                              className="px-2 py-0.5 font-bold text-[9px] bg-red-50 text-red-650 hover:bg-red-100 rounded border border-red-200 transition cursor-pointer"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setScrapPhoto('https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&q=80&w=400');
                                setUploadStatus('idle');
                              }}
                              className="px-2 py-0.5 font-bold text-[9px] bg-slate-100 hover:bg-slate-150 text-slate-600 rounded border border-slate-200 transition cursor-pointer"
                            >
                              Default Unsplash
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="my-auto text-slate-400 p-2">
                          <p className="text-[10px] font-bold font-mono">BELUM ADA FOTO</p>
                          <p className="text-[9px] mt-0.5">Potret atau pilih gambar beresolusi tinggi (maks. 5MB).</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Hostinger Direct Image Upload Live Handler - Highly secure CORS endpoint */}
                  {currentUser?.role === 'super_admin' && (
                    <div className="mt-3.5 bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 text-left">
                      <div className="flex items-center justify-between gap-1.5 flex-wrap">
                        <div className="flex items-center gap-1.5 font-bold text-[11px] text-indigo-900">
                          <Activity className="h-4 w-4 text-indigo-600 shrink-0" />
                          <span>Koneksi Upload Hostinger</span>
                        </div>
                        <span className={`text-[8.5px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          uploadStatus === 'uploading' ? 'bg-amber-100 text-amber-800 animate-pulse' :
                          uploadStatus === 'success' ? 'bg-emerald-150 text-emerald-800 border border-emerald-250' :
                          uploadStatus === 'fallback' ? 'bg-amber-50 text-amber-900 border border-amber-200' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {uploadStatus === 'uploading' ? 'Mengunggah...' :
                           uploadStatus === 'success' ? 'Hostinger Terkoneksi (URL)' :
                           uploadStatus === 'fallback' ? 'Cadangan Lokal Aktif' : 'Siap'}
                        </span>
                      </div>

                      {uploadStatus === 'fallback' && (
                        <p className="text-[10px] text-amber-800 font-medium mt-1.5 leading-relaxed bg-amber-50/50 p-2 rounded border border-amber-150/40">
                          🔔 Koneksi langsung tidak tersedia. Foto otomatis dicadangkan dengan aman di penyimpanan lokal sistem.
                        </p>
                      )}

                      <details className="mt-2.5 text-xs">
                        <summary className="text-[10.5px] font-extrabold text-indigo-700 cursor-pointer hover:underline outline-none select-none">
                          ⚙️ Atur URL & Token Keamanan (Klik disini untuk mengubah)
                        </summary>
                        <div className="mt-2.5 space-y-2 bg-white/95 p-3 rounded-lg border border-indigo-100/55 shadow-xs">
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 block mb-1">Hostinger upload.php URL:</label>
                            <input
                              type="text"
                              value={hostingerUploadUrl}
                              onChange={(e) => {
                                setHostingerUploadUrl(e.target.value);
                                localStorage.setItem('tms_hostinger_upload_url', e.target.value);
                              }}
                              placeholder="cth: https://domainanda.com/upload.php"
                              className="w-full text-xs text-slate-800 border border-slate-200 px-3 py-1.5 rounded-lg focus:outline-none focus:border-indigo-500 bg-white"
                            />
                            <p className="text-[9px] text-slate-400 mt-0.5">Letakkan file PHP Hostinger Anda di URL ini.</p>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 block mb-1">Secret Key Handshake (Token):</label>
                            <input
                              type="text"
                              value={hostingerSecret}
                              onChange={(e) => {
                                setHostingerSecret(e.target.value);
                                localStorage.setItem('tms_hostinger_upload_secret', e.target.value);
                              }}
                              placeholder="Kunci Handshake Keamanan"
                              className="w-full text-xs text-slate-800 border border-slate-200 px-3 py-1.5 rounded-lg focus:outline-none focus:border-indigo-500 bg-white"
                            />
                            <p className="text-[9px] text-slate-400 mt-0.5">Kunci pengaman harus sama dengan token di file upload.php agar diizinkan.</p>
                          </div>
                        </div>
                      </details>
                    </div>
                  )}
                </div>

                {/* Klaim Garansi Toggle */}
                <div className="bg-slate-50/45 border border-slate-200 p-3 rounded-lg flex items-center justify-between">
                  <div className="text-left">
                    <span className="text-xs font-bold text-slate-700 block">Klaim Garansi Pabrik</span>
                    <span className="text-[10px] text-slate-405 block">Tandai jika kerusakan disebabkan oleh kegagalan produksi awal ban.</span>
                  </div>
                  <label className="text-xs flex items-center gap-2 cursor-pointer font-bold text-slate-600 select-none">
                    <input
                      type="checkbox"
                      checked={claimEligible}
                      onChange={(e) => setClaimEligible(e.target.checked)}
                      className="accent-amber-500 h-5 w-5 rounded border-slate-200 text-amber-500 focus:ring-amber-500 cursor-pointer"
                    />
                    <span className="text-xs font-bold">Eligible (Layak Klaim)</span>
                  </label>
                </div>
              </div>
            )}

            <div className="md:col-span-2">
              <label className="text-xs font-semibold text-slate-600 block mb-1">Deskripsi Tambahan / Kronologi Insiden Lapangan</label>
              <textarea
                value={scrapNotes}
                onChange={(e) => setScrapNotes(e.target.value)}
                placeholder="Sebutkan KM lokasi insiden..."
                rows={2}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:bg-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="submit"
              disabled={!scrapTyreSN}
              className="px-5 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold rounded-lg text-xs transition cursor-pointer"
            >
              Selesaikan Scrap & Afkir Ban
            </button>
          </div>
        </form>
      )}

      {/* Tabel Data Scrap */}
      {activeSubTab === 'scrap' && (
        <div id="scrap-list-table-container" className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 animate-fade-in text-left">
          <div>
            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Tabel Data Scrap (Afkir) Ban</h3>
            <p className="text-xs text-slate-400 font-medium">History dan kelengkapan dokumentasi ban yang telah diafkir secara permanen dari site.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold font-mono">
                <tr>
                  <th className="p-3 text-left">No. Seri Ban</th>
                  <th className="p-3 text-left">Tanggal Scrap</th>
                  <th className="p-3 text-left">Sebab Scrap</th>
                  <th className="p-3 text-left">Kategori / Sebab</th>
                  <th className="p-3 text-center">OTD (mm)</th>
                  <th className="p-3 text-center">RTD Akhir (mm)</th>
                  <th className="p-3 text-center">Wear %</th>
                  <th className="p-3 text-center">Lifetime KM / HM</th>
                  <th className="p-3 text-center">Total Cost</th>
                  <th className="p-3 text-center">CPK / CPH</th>
                  <th className="p-3 text-center">Foto Bukti</th>
                  <th className="p-3 text-center">Garansi OTR</th>
                  <th className="p-3 text-left">Deskripsi / Kronologi</th>
                  <th className="p-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 text-slate-705">
                {(() => {
                  const filteredScraps = scrapAnalyses.filter((sa) => {
                    // 1. Filter by Site
                    if (currentSiteId !== 'all') {
                      const associatedTyre = tyres.find(t => t.serial_number === sa.tyre_id);
                      if (!associatedTyre || associatedTyre.site_id !== currentSiteId) {
                        return false;
                      }
                    }

                    // 2. Filter by User login
                    // A site_user can only see their own registered scrap entries.
                    // Adms/supers/holding-admins (privileged roles) can see all.
                    const isPrivileged = currentUser?.role === 'super_admin' || currentUser?.role === 'company_admin' || currentUser?.role === 'site_admin';
                    if (isPrivileged) return true;

                    return sa.scrapped_by === currentUser?.id;
                  });

                  if (filteredScraps.length === 0) {
                    return (
                      <tr>
                        <td colSpan={14} className="p-8 text-center text-slate-400">
                          Belum ada data ban yang diafkir (Scrap) untuk site terpilih atau akses akun Anda.
                        </td>
                      </tr>
                    );
                  }

                  return filteredScraps.map((sa) => {
                    const associatedTyre = tyres.find(t => t.serial_number === sa.tyre_id);
                    const otd = associatedTyre?.otd || 0;
                    const rtdAvg = calculateAverageRtd(sa.rtd_1_final, sa.rtd_2_final ?? 0, sa.rtd_3_final ?? 0);
                    const avgRtdNum = parseFloat(rtdAvg);
                    const wearPct = otd > 0 ? Math.min(100, Math.max(0, ((otd - avgRtdNum) / otd) * 100)) : 0;

                    // Cost calculations using priceList
                    const pl = priceList && priceList.length > 0 ? priceList : [];
                    const getTyreInitialCost = (tUnit: Tyre | undefined) => {
                      if (!tUnit) return 0;
                      const match = pl.find(p => p.tyre_size === tUnit.size && p.brand === tUnit.manufacture && p.type === tUnit.type);
                      if (match) return match.price;
                      const fallback = pl.find(p => p.tyre_size === tUnit.size && p.brand === tUnit.manufacture);
                      return fallback?.price || 0;
                    };
                    const initialCost = getTyreInitialCost(associatedTyre);
                    const tyreRepairs = repairs.filter(r => r.tyre_id === sa.tyre_id);
                    const totalRepCost = tyreRepairs.reduce((sum, r) => sum + (r.repair_cost || 0), 0);
                    const totalCost = initialCost + totalRepCost;

                    const cpk = sa.total_lifetime_km > 0 ? (totalCost / sa.total_lifetime_km) : 0;
                    const cph = sa.total_lifetime_hm > 0 ? (totalCost / sa.total_lifetime_hm) : 0;

                    const isSiteUser = currentUser?.role === 'site_user';

                    return (
                      <tr key={sa.id} className="hover:bg-slate-50/50 transition">
                        <td className="p-3 font-mono font-bold text-slate-900">{sa.tyre_id}</td>
                        <td className="p-3 whitespace-nowrap">{sa.scrap_date}</td>
                        <td className="p-3">
                          <span className="font-semibold text-rose-600 block">{sa.scrap_reason}</span>
                        </td>
                        <td className="p-3">
                          <span className="text-slate-700 block text-[11px] font-bold">{sa.damage_category}</span>
                          <span className="text-slate-400 block text-[10px] italic">{sa.damage_cause}</span>
                        </td>
                        <td className="p-3 text-center font-mono font-bold text-slate-800">
                          {otd > 0 ? `${otd} mm` : '-'}
                        </td>
                        <td className="p-3 text-center font-mono">
                          <div className="inline-block bg-slate-50 hover:bg-slate-100 border border-slate-200/60 rounded px-2 py-1 space-y-0.5">
                            <span className="block text-[10px] text-slate-500 text-left">G1: {sa.rtd_1_final}</span>
                            {(sa.rtd_2_final !== undefined && sa.rtd_2_final > 0) || (sa.rtd_3_final !== undefined && sa.rtd_3_final > 0) ? (
                              <>
                                <span className="block text-[10px] text-slate-500 text-left">G2: {sa.rtd_2_final ?? 0}</span>
                                <span className="block text-[10px] text-slate-500 text-left">G3: {sa.rtd_3_final ?? 0}</span>
                              </>
                            ) : null}
                            <span className="block text-[10px] border-t border-slate-200/60 pt-0.5 font-bold text-amber-700 text-left">Rata2: {rtdAvg}</span>
                          </div>
                        </td>
                        <td className="p-3 text-center font-bold">
                          <div className="space-y-0.5" title="Wear % computed from average RTD to OTD">
                            <span className={wearPct > 80 ? 'text-red-600' : wearPct > 50 ? 'text-orange-600' : 'text-slate-700'}>
                              {wearPct > 0 ? `${wearPct.toFixed(1)}%` : '0%'}
                            </span>
                            <span className="block text-[9px] text-slate-450 font-normal">terpakai</span>
                          </div>
                        </td>
                        <td className="p-3 text-center font-mono text-[11px] whitespace-nowrap">
                          <span className="block font-semibold text-slate-700">{(sa.total_lifetime_km || 0).toLocaleString('id-ID')} KM</span>
                          <span className="block text-[10px] text-slate-400">{(sa.total_lifetime_hm || 0).toLocaleString('id-ID')} HM</span>
                        </td>
                        <td className="p-3 text-center font-mono">
                          {isSiteUser ? (
                            <span className="text-slate-400" title="Akses Terbatas">-</span>
                          ) : (
                            <span className="font-bold text-slate-805">
                              {totalCost > 0 ? `Rp ${totalCost.toLocaleString('id-ID')}` : 'Rp 0'}
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-center font-mono whitespace-nowrap text-[11px]">
                          {isSiteUser ? (
                            <span className="text-slate-400" title="Akses Terbatas">-</span>
                          ) : (
                            <div className="space-y-0.5">
                              <span className="block font-medium text-indigo-705">
                                CPK: {cpk > 0 ? `Rp ${cpk.toLocaleString('id-ID', { maximumFractionDigits: 1 })}/KM` : 'Rp 0/KM'}
                              </span>
                              <span className="block font-medium text-emerald-705">
                                CPH: {cph > 0 ? `Rp ${cph.toLocaleString('id-ID', { maximumFractionDigits: 1 })}/HM` : 'Rp 0/HM'}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {sa.photo_1 ? (
                            <div className="relative border border-slate-200 rounded overflow-hidden h-8 w-12 mx-auto cursor-pointer shadow-sm" title="Klik untuk membuka foto">
                              <a href={ensureHttps(sa.photo_1)} target="_blank" rel="noopener noreferrer">
                                <img src={ensureHttps(sa.photo_1)} alt="Bukti Lapang" className="h-full w-full object-cover" referrerPolicy="no-referrer" width="48" height="32" />
                              </a>
                            </div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {sa.claim_eligible ? (
                            <span className="bg-emerald-50 text-emerald-700 text-[9.5px] font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                              Yes
                            </span>
                          ) : (
                            <span className="bg-slate-100 text-slate-500 text-[9.5px] font-bold px-2 py-0.5 rounded-full border border-slate-200">
                              No
                            </span>
                          )}
                        </td>
                        <td className="p-3 max-w-[200px] truncate" title={sa.notes}>
                          {sa.notes || '-'}
                        </td>
                        <td className="p-3 text-center whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => handleSelectScrapForEdit(sa)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-[11px] transition cursor-pointer shadow-sm"
                          >
                            <Edit2 className="h-3 w-3 stroke-[2.5px]" />
                            Edit
                          </button>
                          {onRevertScrap && (
                            <button
                              type="button"
                              onClick={() => handleRevertToStock(sa)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-500 hover:bg-rose-400 text-white font-bold rounded-lg text-[11px] transition cursor-pointer shadow-sm"
                              title="Kembalikan ke status STOCK"
                            >
                              <RefreshCcw className="h-3 w-3 stroke-[2.5px]" />
                              Batal Scrap
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EDIT SCRAP MODAL */}
      {editingScrap && (
        <div id="scrap-edit-modal-wrapper" className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto animate-fadeIn text-left">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full overflow-hidden text-left flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between font-bold">
              <div className="space-y-0.25">
                <h3 className="text-sm font-bold uppercase tracking-wider">Edit Scrap Analisis & Penutupan Siklus Ban</h3>
                <p className="text-[10px] text-slate-305 font-medium">Ubah rincian kedalaman, klaim, sebab, atau kronologi afkir</p>
              </div>
              <button 
                type="button" 
                onClick={() => setEditingScrap(null)} 
                className="text-slate-400 hover:text-white transition-colors cursor-pointer p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleEditScrapSubmit} className="p-5 overflow-y-auto space-y-4 text-xs text-slate-700 flex-1">
              <div>
                <span className="text-[10px] text-slate-400 block uppercase font-bold">No. Seri Ban</span>
                <span className="font-mono font-black text-slate-800 text-xs bg-slate-100 px-2 py-1 rounded inline-block mt-0.5">
                  {editingScrap.tyre_id}
                </span>
              </div>

              {/* Ketebalan Tapak Akhir (Scrap RTD Groove mm) */}
              <div className="border border-slate-200 bg-slate-50/50 p-3.5 rounded-xl space-y-3">
                <h4 className="text-[10px] uppercase font-bold text-slate-500 block">Ketebalan Tapak Akhir (Scrap RTD Groove mm)</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <div>
                    <label className="text-[9px] uppercase font-bold text-slate-500 block mb-1">Groove 1 (RTD_1) *</label>
                    <input
                      type="number"
                      step="0.1"
                      value={editScrapRtd}
                      onChange={(e) => setEditScrapRtd(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[9px] uppercase font-bold text-slate-500 block mb-1">Groove 2 (RTD_2)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={editScrapRtd2}
                      onChange={(e) => setEditScrapRtd2(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] uppercase font-bold text-slate-500 block mb-1">Groove 3 (RTD_3)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={editScrapRtd3}
                      onChange={(e) => setEditScrapRtd3(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] uppercase font-bold text-amber-600 block mb-1 font-sans">Rata-rata RTD</label>
                    <input
                      type="text"
                      value={`${calculateAverageRtd(editScrapRtd, editScrapRtd2, editScrapRtd3)} mm`}
                      disabled
                      className="w-full bg-slate-200 border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-mono font-bold text-amber-700"
                    />
                  </div>
                </div>
              </div>

              {/* Sebab Utama & Kategori */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Sebab Utama Scrap *</label>
                  <select
                    value={editScrapReasonPreset}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditScrapReasonPreset(val);
                      if (val !== 'CUSTOM') {
                        const guide = availableGuides.find(g => g.scrap_code === val);
                        if (guide) {
                          setEditDamageCategory(guide.category);
                        }
                      }
                    }}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none"
                  >
                    <option value="" disabled>Pilih Panduan Master...</option>
                    {availableGuides.map(g => (
                      <option key={g.id} value={g.scrap_code}>{g.scrap_code}</option>
                    ))}
                    <option value="CUSTOM">✍️ [Tulis Kalimat Sebab Kastem Baru...]</option>
                  </select>

                  {editScrapReasonPreset === 'CUSTOM' && (
                    <div className="mt-2 animate-fade-in">
                      <input
                        type="text"
                        value={editCustomScrapReason}
                        onChange={(e) => setEditCustomScrapReason(e.target.value)}
                        placeholder="Ketik detail sebab utama scrap..."
                        className="w-full bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 font-medium font-sans"
                        required
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Kategori *</label>
                  <input
                    type="text"
                    className="w-full bg-slate-100 border border-slate-205 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600"
                    value={editDamageCategory}
                    readOnly
                  />
                </div>
              </div>

              {/* Foto Bukti Kerusakan (Camera / File Picker) */}
              <div className="border border-slate-200 bg-slate-50/50 p-3.5 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Camera className="h-4 w-4 text-amber-500" />
                    Foto Bukti Kerusakan Ban * <span className="text-[10px] text-amber-600 font-mono font-medium">(Wajib, SEC-009)</span>
                  </label>
                  <span className={`text-[8.5px] font-bold px-1.5 py-0.5 rounded ${
                    uploadStatus === 'uploading' ? 'bg-amber-100 text-amber-800 animate-pulse' :
                    uploadStatus === 'success' ? 'bg-emerald-100 text-emerald-800' :
                    uploadStatus === 'fallback' ? 'bg-amber-100 text-amber-850' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {uploadStatus === 'uploading' ? 'Mengunggah...' :
                     uploadStatus === 'success' ? '✓ Uploaded Hostinger' :
                     uploadStatus === 'fallback' ? 'Cadangan Lokal' : 'Hostinger Target'}
                  </span>
                </div>

                {uploadStatus === 'fallback' && (
                  <p className="text-[9.5px] text-amber-700 leading-normal font-sans">
                    🔔 Foto berhasil dicadangkan dengan aman ke database lokal.
                  </p>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                  <div>
                    {/* The Hidden File Input */}
                    <input
                      type="file"
                      id="edit-camera-scrap-upload"
                      accept="image/*"
                      className="hidden"
                      onChange={handleEditPhotoFileChange}
                    />
                    
                    <button
                      type="button"
                      onClick={() => document.getElementById('edit-camera-scrap-upload')?.click()}
                      className="w-full py-3 px-4 border border-dashed border-slate-300 rounded-xl hover:border-amber-400 bg-white hover:bg-slate-50 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-1 shadow-xs"
                    >
                      <Camera className="h-5 w-5 text-slate-400" />
                      <span className="text-xs font-bold text-slate-755">📷 Potret / Pilih File</span>
                      <span className="text-[9.5px] text-slate-400 text-center">Buka Kamera HP atau Galeri</span>
                    </button>
                  </div>

                  <div className="flex flex-col items-center justify-center border border-slate-250 rounded-xl p-2 bg-white min-h-[85px] shadow-xs text-center">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Preview Bukti</span>
                    {editScrapPhoto ? (
                      <div className="space-y-1 text-center">
                        <div className="relative border border-slate-200 rounded overflow-hidden max-h-[55px] inline-block bg-slate-100">
                          <img
                            src={editScrapPhoto}
                            alt="Scrap preview"
                            className="h-10 w-auto object-cover max-w-full"
                            referrerPolicy="no-referrer"
                            width="40"
                            height="40"
                          />
                        </div>
                        <div className="flex justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditScrapPhoto('');
                              const inp = document.getElementById('edit-camera-scrap-upload') as HTMLInputElement;
                              if (inp) inp.value = '';
                              setUploadStatus('idle');
                            }}
                            className="px-1.5 py-0.5 text-[8.5px] font-bold bg-red-50 text-red-650 hover:bg-red-100 rounded border border-red-200 cursor-pointer"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-400 text-[9px] font-semibold font-mono">Belum ada foto</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Klaim Garansi */}
              <div className="bg-slate-50 border border-slate-200 p-2.5 rounded-lg flex items-center justify-between">
                <div className="text-left">
                  <span className="text-xs font-bold text-slate-700 block">Klaim Garansi Pabrik</span>
                  <span className="text-[10px] text-slate-400 block">Tandai jika defect diproduksi masal.</span>
                </div>
                <label className="text-xs flex items-center gap-2 cursor-pointer font-bold text-slate-600 select-none">
                  <input
                    type="checkbox"
                    checked={editClaimEligible}
                    onChange={(e) => setEditClaimEligible(e.target.checked)}
                    className="accent-amber-500 h-5 w-5 rounded border-slate-200 text-amber-500 cursor-pointer"
                  />
                  <span>Layak Klaim</span>
                </label>
              </div>

              {/* Deskripsi Tambahan */}
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Deskripsi Tambahan / Kronogi</label>
                <textarea
                  value={editScrapNotes}
                  onChange={(e) => setEditScrapNotes(e.target.value)}
                  placeholder="Sebutkan catatan kronologis..."
                  rows={2}
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none"
                />
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingScrap(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs transition cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DECISION ACTION / APPROVAL MODAL FOR REPAIRS */}
      {selectedRepairForAction && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full overflow-hidden text-left flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold uppercase tracking-wider">Konfirmasi Keputusan Bengkel</h3>
                <p className="text-[10px] text-slate-300 font-medium">Tindak lanjut penyelesaian repair / retread dengan vendor</p>
              </div>
              <button 
                type="button" 
                onClick={() => setSelectedRepairForAction(null)} 
                className="text-slate-400 hover:text-white transition-colors cursor-pointer p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs text-slate-700">
              {/* Informational Cards */}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Serial Number Ban</span>
                  <span className="font-mono font-black text-slate-800 text-xs">{selectedRepairForAction.tyre_id}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Jenis Tindakan</span>
                  <span className={`inline-flex px-1.5 py-0.2 rounded font-extrabold text-[10px] mt-0.5 ${
                    selectedRepairForAction.repair_type === 'RETREAD' ? 'bg-purple-100 text-purple-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {selectedRepairForAction.repair_type}
                  </span>
                </div>
                <div className="col-span-2 border-t border-slate-200/50 pt-2 mt-1">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Bengkel Rekanan (Vendor) & Kerusakan</span>
                  <p className="font-semibold text-slate-700">
                    {selectedRepairForAction.repair_vendor || '-'} — <span className="font-normal italic">"{selectedRepairForAction.damage_description}"</span>
                  </p>
                </div>
              </div>

              {!showRejectForm ? (
                // APPROVAL FORM SECTION
                <div className="space-y-4 animate-fadeIn">
                  {/* Validation Cost */}
                  {currentUser?.role !== 'site_user' && (
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        Validasi Total Biaya Perbaikan (Rp) *
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-2 font-bold text-slate-400">Rp</span>
                        <input
                          type="number"
                          value={actionCost}
                          onChange={(e) => setActionCost(Number(e.target.value))}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs font-mono focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none font-bold"
                          required
                          placeholder="Contoh: 1500000"
                        />
                      </div>
                      <p className="text-[9.5px] text-slate-400 mt-1">
                        Tinjau biaya tagihan vendor sebelum menyetujui. Biaya ini akan diakumulasi ke dalam cost laporan tyre.
                      </p>
                    </div>
                  )}

                  {/* Fields Specific to Repair Type */}
                  {selectedRepairForAction.repair_type === 'RETREAD' ? (
                    <div className="p-3 border border-purple-100 bg-purple-50/40 rounded-xl space-y-3">
                      <div className="font-bold text-purple-900 border-b border-purple-200/50 pb-1.5 mb-1 text-[11px] uppercase tracking-wide">
                        Atribut Retread (Vulkanisir) Baru
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-bold text-purple-800 block mb-1">Pattern Tapak Baru *</label>
                          <input
                            type="text"
                            value={actionPatternRetread}
                            onChange={(e) => setActionPatternRetread(e.target.value.toUpperCase())}
                            placeholder="cth: VLTS / REG-A1"
                            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs uppercase font-mono font-semibold focus:outline-none focus:ring-1 focus:ring-purple-500"
                            required
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-purple-800 block mb-1">Kedalaman Tread baru (mm) *</label>
                          <input
                            type="number"
                            step="0.1"
                            value={actionRtdAfterRepair}
                            onChange={(e) => setActionRtdAfterRepair(Number(e.target.value))}
                            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-semibold focus:outline-none focus:ring-1 focus:ring-purple-500"
                            required
                            min="1"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    // PUNCTURE REPAIR or OTHER
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">Material / Bahan Repair yang Dipakai</label>
                      <input
                        type="text"
                        value={actionMaterials}
                        onChange={(e) => setActionMaterials(e.target.value)}
                        placeholder="Contoh: Patch Tech No.22, lem vulkan, kawat lilit..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                      />
                      <p className="text-[9.5px] text-slate-400 mt-1">
                        Sebutkan spareparts / patch material yang habis terpakai dalam perbaikan ini.
                      </p>
                    </div>
                  )}

                  {/* Notes */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">Catatan Proses Tambahan</label>
                    <textarea
                      value={actionNotes}
                      onChange={(e) => setActionNotes(e.target.value)}
                      placeholder="Tuliskan catatan pengerjaan tambahan..."
                      rows={2}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                // REJECTION FORM SECTION
                <div className="space-y-3.5 border-l-2 border-red-500 pl-3.5 py-1 animate-fadeIn">
                  <div className="space-y-1">
                    <span className="font-bold text-red-700 text-[11px] uppercase tracking-wide flex items-center gap-1">
                      ⚠️ Penolakan Tindakan Bengkel
                    </span>
                    <p className="text-slate-500 text-[10px]">
                      Tindakan perbaikan dibatalkan / ditolak dengan pengembalian ban. Biaya pengerjaan perbaikan ini otomatis disesuaikan menjadi Rp 0.
                    </p>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-red-900 block mb-1">Alasan Penolakan / Pembatalan *</label>
                    <textarea
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Masukkan alasan penolakan, cth: Ban rusak parah struktur dalam, vendor menolak perbaikan karena berisiko, atau pengerjaan tidak selesai..."
                      rows={3}
                      className="w-full bg-red-50/35 border border-red-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-red-500 focus:bg-white focus:outline-none"
                      required
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 border-t border-slate-200 p-4 flex items-center justify-between">
              {/* Back to normal state or cancel button */}
              {showRejectForm ? (
                <button
                  type="button"
                  onClick={() => setShowRejectForm(false)}
                  className="px-3 py-1.5 border border-slate-200 hover:bg-slate-100 text-slate-600 font-bold rounded-lg cursor-pointer text-xs"
                >
                  Kembali ke Setuju
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowRejectForm(true)}
                  className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 font-bold rounded-lg cursor-pointer text-xs border border-red-200/60"
                >
                  Tolak Proses (Reject)
                </button>
              )}

              {/* Confirm / Submit Buttons */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedRepairForAction(null)}
                  className="px-3 py-1.5 border border-slate-200 hover:bg-slate-100 text-slate-500 font-bold rounded-lg cursor-pointer text-xs"
                >
                  Batal
                </button>

                {showRejectForm ? (
                  <button
                    type="button"
                    onClick={handleRejectRepair}
                    disabled={!rejectReason.trim()}
                    className="px-4 py-1.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold rounded-lg overflow-hidden text-xs cursor-pointer shadow-sm transition-colors"
                  >
                    Lanjutkan Penolakan
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleApproveRepair}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg overflow-hidden text-xs cursor-pointer shadow-sm"
                  >
                    Setujui & Selesaikan
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* READ-ONLY DETAIL VIEW MODAL FOR SERIAL NUMBERS */}
      {selectedRepairForView && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-2xl w-full overflow-hidden text-left flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="bg-slate-900 text-white p-4.5 flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-505 font-bold font-mono text-[9px] uppercase tracking-wider">
                    REPAIR LOG NO: {selectedRepairForView.id}
                  </span>
                  <span className="text-[11px] text-slate-400 font-bold font-mono">• BAN DETAIL VIEW</span>
                </div>
                <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 leading-none">
                  <Wrench className="h-4 w-4 text-amber-500" />
                  Detail Histori Perbaikan Ban: {selectedRepairForView.tyre_id}
                </h3>
              </div>
              <button 
                type="button" 
                onClick={() => setSelectedRepairForView(null)} 
                className="text-slate-400 hover:text-white transition-colors cursor-pointer p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-700">
              
              {/* Grid 1: Tyre Identity */}
              <div className="space-y-2">
                <h4 className="font-bold text-[10.5px] uppercase text-amber-600 tracking-wider border-b border-slate-100 pb-1">
                  1. Spesifikasi Teknis Ban
                </h4>
                {(() => {
                  const t = tyres.find(x => x.serial_number === selectedRepairForView.tyre_id);
                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200/50">
                      <div>
                        <span className="text-[9.5px] text-slate-400 uppercase block font-medium">Serial Number</span>
                        <span className="font-mono font-black text-slate-800 text-xs select-all">{selectedRepairForView.tyre_id}</span>
                      </div>
                      <div>
                        <span className="text-[9.5px] text-slate-400 uppercase block font-medium">Brand Pabrikan</span>
                        <span className="font-bold text-slate-700 text-xs">{t?.manufacture || 'UNKNOWN'}</span>
                      </div>
                      <div>
                        <span className="text-[9.5px] text-slate-400 uppercase block font-medium">Ukuran Ban</span>
                        <span className="font-mono font-extrabold text-slate-705 text-xs">{t?.size || '-'}</span>
                      </div>
                      <div>
                        <span className="text-[9.5px] text-slate-400 uppercase block font-medium">Asli / OTD (mm)</span>
                        <span className="font-mono font-black text-slate-800 text-xs">{t?.otd || '-'} mm</span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Grid 2: Project Milestones & KPI */}
              <div className="space-y-2">
                <h4 className="font-bold text-[10.5px] uppercase text-amber-600 tracking-wider border-b border-slate-100 pb-1">
                  2. Status Registrasi & Durasi KPI Vendor
                </h4>
                {(() => {
                  const start = new Date(selectedRepairForView.repair_date_in);
                  const end = selectedRepairForView.repair_date_out ? new Date(selectedRepairForView.repair_date_out) : new Date();
                  const durationDays = Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200/50">
                      <div>
                        <span className="text-[9.5px] text-slate-400 uppercase block font-medium">Tanggal Request (In)</span>
                        <span className="font-mono font-bold text-slate-700 text-xs">{selectedRepairForView.repair_date_in}</span>
                      </div>
                      <div>
                        <span className="text-[9.5px] text-slate-400 uppercase block font-medium">Tanggal Eksekusi (Out)</span>
                        <span className="font-mono font-bold text-slate-700 text-xs text-slate-805">
                          {selectedRepairForView.repair_date_out || <span className="text-amber-600 font-extrabold animate-pulse">In Progress</span>}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9.5px] text-slate-400 uppercase block font-medium">Siklus Durasi KPI</span>
                        <span className="font-mono font-extrabold text-slate-850 text-xs">{durationDays} Hari Kerja</span>
                      </div>
                      <div>
                        <span className="text-[9.5px] text-slate-400 uppercase block font-medium">Status Verifikasi</span>
                        <span className={`inline-flex items-center px-2 py-0.5 mt-0.5 rounded-full text-[9px] font-black ${
                          selectedRepairForView.repair_status === 'COMPLETED' ? 'bg-green-100 text-green-800 border border-green-200' :
                          selectedRepairForView.repair_status === 'FAILED' ? 'bg-red-50 text-red-700 border border-red-200 pr-2' :
                          'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}>
                          ● {selectedRepairForView.repair_status === 'COMPLETED' ? 'APPROVED' : selectedRepairForView.repair_status === 'FAILED' ? 'REJECTED' : selectedRepairForView.repair_status}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Grid 3: Actions & Attributes details */}
              <div className="space-y-2">
                <h4 className="font-bold text-[10.5px] uppercase text-amber-600 tracking-wider border-b border-slate-100 pb-1">
                  3. Spesifikasi Tindakan & Atribut Perbaikan
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200/50">
                  <div>
                    <span className="text-[9.5px] text-slate-400 uppercase block font-medium">Jenis Tindakan</span>
                    <span className={`inline-flex px-2 py-0.5 rounded font-extrabold text-[10px] mt-0.5 ${
                      selectedRepairForView.repair_type === 'RETREAD' ? 'bg-purple-100 text-purple-700 border border-purple-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                    }`}>
                      {selectedRepairForView.repair_type}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9.5px] text-slate-400 uppercase block font-medium">Pattern Tapak Retread</span>
                    <span className="font-mono font-bold text-slate-750 text-xs">{selectedRepairForView.pattern_retread || <span className="text-slate-350 italic">—</span>}</span>
                  </div>
                  <div>
                    <span className="text-[9.5px] text-slate-400 uppercase block font-medium">Kedalaman Tread Akhir</span>
                    <span className="font-mono font-black text-slate-800 text-xs">
                      {selectedRepairForView.rtd_after_repair ? `${selectedRepairForView.rtd_after_repair} mm` : <span className="text-slate-350 italic">—</span>}
                    </span>
                  </div>
                </div>
              </div>

              {/* Grid 4: Vendor & Costs */}
              <div className="space-y-2">
                <h4 className="font-bold text-[10.5px] uppercase text-amber-600 tracking-wider border-b border-slate-100 pb-1">
                  4. Akuntabilitas Rekanan Bengkel & Biaya
                </h4>
                {(() => {
                  const tyreHistoryRepairs = repairs
                    .filter(allRep => allRep.tyre_id === selectedRepairForView.tyre_id)
                    .sort((a, b) => new Date(a.repair_date_in).getTime() - new Date(b.repair_date_in).getTime() || a.id - b.id);
                  const seqNum = tyreHistoryRepairs.findIndex(allRep => allRep.id === selectedRepairForView.id) + 1;

                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200/50">
                      <div>
                        <span className="text-[9.5px] text-slate-400 uppercase block font-medium">Nama Bengkel Vendor</span>
                        <p className="font-bold text-slate-800 text-xs">{selectedRepairForView.repair_vendor || '-'}</p>
                      </div>
                      <div>
                        <span className="text-[9.5px] text-slate-400 uppercase block font-medium">Urutan Registrasi Ke-</span>
                        <p className="font-mono font-extrabold text-slate-750 text-xs">{seqNum} kali terdaftar</p>
                      </div>
                      {currentUser?.role !== 'site_user' && (
                        <div className="bg-amber-500/10 p-1.5 px-2.5 rounded-lg border border-amber-250">
                          <span className="text-[9.5px] text-amber-800 uppercase block font-black">VALIDATED COST (BIAYA)</span>
                          <p className="font-mono font-black text-amber-900 text-xs mt-0.5">
                            Rp {(selectedRepairForView.repair_cost || 0).toLocaleString('id-ID')}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Grid 5: Damages description and logs */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200/60 font-sans">
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase font-bold mb-1">KERUSAKAN UTAMA TAPAK / CASING</span>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 text-slate-755 italic font-medium leading-relaxed">
                    "{selectedRepairForView.damage_description || 'Tidak ada deskripsi kerusakan awal.'}"
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-slate-500 block uppercase font-bold mb-1">LAPORAN PENGERJAAN & CATATAN DETAIL PROSES</span>
                  <div className="bg-white p-3 rounded-lg border border-slate-200 font-mono text-[10.5px] text-slate-600 whitespace-pre-line leading-relaxed max-h-[120px] overflow-y-auto select-all">
                    {selectedRepairForView.notes || '— Tidak ada catatan pengerjaan tambahan dari pengawas site.'}
                  </div>
                </div>
              </div>

            </div>

            {/* Footer */}
            <div className="bg-slate-50 border-t border-slate-200 p-4.5 flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-medium">
                Sistem Manajemen Ban Operasional — Departemen Tyre & Perawatan Aset
              </span>
              <button
                type="button"
                onClick={() => setSelectedRepairForView(null)}
                className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg cursor-pointer text-xs"
              >
                Tutup Jendela Detail
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Repair Modal */}
      {editingRepair && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-xl animate-scale-in flex flex-col">
            <div className="bg-slate-50 border-b border-slate-100 p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-amber-100 p-1.5 rounded-lg">
                  <Edit2 className="h-4 w-4 text-amber-600" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800 text-sm">Edit Data Registrasi Repair</h3>
                  <p className="text-[10.5px] text-slate-500 font-medium">S/N: <span className="font-mono text-slate-700 font-bold">{editingRepair.tyre_id}</span></p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingRepair(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={(e) => {
              e.preventDefault();
              onUpdateRepair(editingRepair);
              setEditingRepair(null);
            }} className="p-4 space-y-4">
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Tanggal Keluar (Date In)</label>
                  <input
                    type="date"
                    value={editingRepair.repair_date_in || ''}
                    onChange={(e) => setEditingRepair({ ...editingRepair, repair_date_in: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Tanggal Selesai (Date Out)</label>
                  <input
                    type="date"
                    value={editingRepair.repair_date_out || ''}
                    onChange={(e) => setEditingRepair({ ...editingRepair, repair_date_out: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Nama Bengkel Rekanan / Vendor</label>
                <input
                  type="text"
                  value={editingRepair.repair_vendor || ''}
                  onChange={(e) => setEditingRepair({ ...editingRepair, repair_vendor: e.target.value })}
                  placeholder="Contoh: PT. Bintang Retread"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Tipe Tindakan</label>
                  <select
                    value={editingRepair.repair_type}
                    onChange={(e) => setEditingRepair({ ...editingRepair, repair_type: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none"
                  >
                    <option value="REPAIR">Puncture Repair</option>
                    <option value="RETREAD">Retread / Vulkanisir</option>
                    <option value="INSPECTION">Inspeksi Lanjut</option>
                  </select>
                </div>
                <div>
                  {currentUser?.role !== 'site_user' && (
                    <>
                      <label className="text-xs font-semibold text-slate-600 block mb-1">Biaya Vendor (Cost)</label>
                      <input
                        type="number"
                        min="0"
                        value={editingRepair.repair_cost || ''}
                        onChange={(e) => setEditingRepair({ ...editingRepair, repair_cost: Number(e.target.value) })}
                        placeholder="Contoh: 3500000"
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono"
                      />
                    </>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Deskripsi Kerusakan / Catatan</label>
                <textarea
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                  rows={3}
                  value={editingRepair.damage_description || ''}
                  onChange={(e) => setEditingRepair({ ...editingRepair, damage_description: e.target.value })}
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 mt-4">
                <button
                  type="button"
                  onClick={() => setEditingRepair(null)}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold text-slate-500 hover:bg-slate-100 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition flex items-center gap-1.5 cursor-pointer shadow-sm shadow-amber-200"
                >
                  <Save className="h-3.5 w-3.5" />
                  Simpan Perubahan
                </button>
              </div>
            </form>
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

      {/* MASTER ATTRIBUTES MODAL */}
      {isAttrModalOpen && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-lg w-full overflow-hidden flex flex-col max-h-[85vh] animate-scale-up">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-amber-500" />
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Master Atribut SPK</h3>
                  <p className="text-[10px] text-slate-500 font-medium">Khusus Perusahaan: <span className="font-bold text-amber-600">{woCompanyName || 'Default Perusahaan'}</span></p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAttrModalOpen(false);
                  setAttrValue('');
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              
              {/* Category selector */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Pilih Kategori Atribut</label>
                <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
                  {(['ALASAN_PASANG', 'ALASAN_LEPAS', 'TUJUAN_AKHIR'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setAttrCategory(cat);
                        setAttrValue('');
                      }}
                      className={`text-[10px] font-extrabold py-2 px-1 rounded-lg text-center transition cursor-pointer ${
                        attrCategory === cat
                          ? 'bg-white text-amber-600 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {cat === 'ALASAN_PASANG' ? 'Alasan Pasang' : cat === 'ALASAN_LEPAS' ? 'Alasan Lepas' : 'Tujuan Akhir'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Add New Attribute Form */}
              <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-xl space-y-3">
                <h4 className="text-[11px] font-bold text-slate-700">Tambah Atribut Baru</h4>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={attrValue}
                    onChange={(e) => setAttrValue(e.target.value)}
                    placeholder={
                      attrCategory === 'ALASAN_PASANG' 
                        ? 'Contoh: Rekomendasi Foreman / Ban Rusak' 
                        : attrCategory === 'ALASAN_LEPAS'
                        ? 'Contoh: Ban Sobek / Ganti Unit'
                        : 'Contoh: Vendor Vulkanisir Giti'
                    }
                    className="w-full bg-white border border-slate-250 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 font-semibold"
                  />
                  {attrCategory === 'TUJUAN_AKHIR' && (
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Kategori Sistem:</span>
                      <select
                        value={attrSystemValue}
                        onChange={(e) => setAttrSystemValue(e.target.value as any)}
                        className="bg-white border border-slate-250 rounded-lg p-1.5 text-xs font-bold font-mono"
                      >
                        <option value="STOCK">GUDANG STOCK</option>
                        <option value="REPAIR">REPAIR / REPARASI</option>
                        <option value="SCRAP">SCRAP / JUNK / AFKIR</option>
                      </select>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!attrValue.trim()) {
                        alert('Silakan tulis nilai atribut terlebih dahulu!');
                        return;
                      }
                      
                      // Create new WOAttribute
                      const newAttr: WOAttribute = {
                        id: Date.now(),
                        company_id: activeCompanyId,
                        category: attrCategory,
                        value: attrValue.trim(),
                        system_value: attrCategory === 'TUJUAN_AKHIR' ? attrSystemValue : undefined,
                        created_at: new Date().toISOString()
                      };

                      const updatedAttrs = [...woAttributes, newAttr];
                      onUpdateWoAttributes(updatedAttrs);
                      setAttrValue('');
                      alert('Atribut berhasil ditambahkan!');
                    }}
                    className="w-full bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-[11px] py-2 rounded-xl transition shadow-sm cursor-pointer"
                  >
                    Simpan Atribut
                  </button>
                </div>
              </div>

              {/* Attributes List */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-bold text-slate-700 flex justify-between">
                  <span>Daftar Atribut Kustom Anda</span>
                  <span className="text-slate-400 font-mono">
                    ({activeCompanyAttributes.filter(a => a.category === attrCategory).length})
                  </span>
                </h4>
                
                <div className="border border-slate-100 rounded-xl overflow-hidden max-h-[180px] overflow-y-auto">
                  {activeCompanyAttributes.filter(a => a.category === attrCategory).length === 0 ? (
                    <div className="p-6 text-center text-[11px] text-slate-400 font-medium">
                      Belum ada atribut kustom untuk kategori ini. Sistem menggunakan opsi bawaan standar.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 bg-white">
                      {activeCompanyAttributes
                        .filter(a => a.category === attrCategory)
                        .map((attr) => (
                          <div key={attr.id} className="p-3 flex items-center justify-between hover:bg-slate-50 transition">
                            <div className="flex flex-col gap-0.5">
                              <span className="text-xs font-bold text-slate-800">{attr.value}</span>
                              {attr.category === 'TUJUAN_AKHIR' && (
                                <span className="text-[9px] font-extrabold text-amber-600 font-mono">
                                  KATEGORI: {attr.system_value || 'STOCK'}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm('Apakah Anda yakin ingin menghapus atribut master ini?')) {
                                  const updated = woAttributes.filter(a => a.id !== attr.id);
                                  onUpdateWoAttributes(updated);
                                }
                              }}
                              className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-slate-100 transition cursor-pointer"
                              title="Hapus"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      }
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setIsAttrModalOpen(false);
                  setAttrValue('');
                }}
                className="bg-slate-200 hover:bg-slate-350 text-slate-700 font-extrabold text-[11px] px-4 py-2 rounded-xl transition cursor-pointer"
              >
                Selesai / Tutup
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
