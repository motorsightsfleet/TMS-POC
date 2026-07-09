/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Database, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Minimize2,
  Search, 
  HelpCircle, 
  Info, 
  FileText,
  Workflow, 
  Layers, 
  BookOpen,
  ArrowRightLeft,
  X,
  MapPin,
  Clock,
  Settings
} from 'lucide-react';

interface ERDField {
  name: string;
  type: string;
  isPk?: boolean;
  isFk?: boolean;
  references?: string;
  notes?: string;
}

interface ERDTable {
  id: string;
  name: string;
  category: 'hierarchy' | 'inventory' | 'transactions' | 'maintenance';
  color: string;
  x: number;
  y: number;
  fields: ERDField[];
  description: string;
}

export default function ERDViewer() {
  // Zoom & Pan state
  const [zoom, setZoom] = useState<number>(0.8);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 40, y: 80 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  
  // Selection & Search state
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [hoveredTableId, setHoveredTableId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [highlightedCategory, setHighlightedCategory] = useState<string | 'all'>('all');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const canvasRef = useRef<HTMLDivElement>(null);

  // Definisi metadata schema yang sangat lengkap pencerminan dari /src/types.ts
  const tables: ERDTable[] = useMemo(() => [
    {
      id: 'Company',
      name: 'Company / Site Tenant',
      category: 'hierarchy',
      color: 'indigo',
      x: 80,
      y: 60,
      description: 'Menyimpan holdings parent company serta entitas child site/branch pertambangan.',
      fields: [
        { name: 'id', type: 'number', isPk: true, notes: 'Auto increment' },
        { name: 'parent_id', type: 'number | null', isFk: true, references: 'Company.id', notes: 'Menunjuk ke Holding' },
        { name: 'name', type: 'string', notes: 'Nama site atau entitas' },
        { name: 'code', type: 'string', notes: 'Kode logistik unik' },
        { name: 'industry_type', type: 'string', notes: 'mining, fleet, dsb.' },
        { name: 'is_active', type: 'boolean' },
        { name: 'created_at', type: 'string' }
      ]
    },
    {
      id: 'User',
      name: 'User / Operator',
      category: 'hierarchy',
      color: 'indigo',
      x: 480,
      y: 60,
      description: 'Manajemen pengguna aplikasi dengan role-based authorization (super_admin, company_admin, site_admin, site_user).',
      fields: [
        { name: 'id', type: 'number', isPk: true },
        { name: 'company_id', type: 'number', isFk: true, references: 'Company.id' },
        { name: 'name', type: 'string' },
        { name: 'email', type: 'string', notes: 'Digunakan untuk login' },
        { name: 'role', type: 'Role', notes: 'super_admin | company_admin | site_admin | site_user' },
        { name: 'is_active', type: 'boolean' },
        { name: 'created_at', type: 'string' }
      ]
    },
    {
      id: 'AuditLog',
      name: 'Audit Log & Sec Log',
      category: 'hierarchy',
      color: 'indigo',
      x: 880,
      y: 60,
      description: 'Perekaman log forensik audit trail untuk setiap aksi modifikasi, transfer, swap, dsb.',
      fields: [
        { name: 'id', type: 'number', isPk: true },
        { name: 'user_id', type: 'number | null', isFk: true, references: 'User.id' },
        { name: 'user_name', type: 'string' },
        { name: 'company_id', type: 'number | null', isFk: true, references: 'Company.id' },
        { name: 'action', type: 'string', notes: 'TRAILER_SWAP_BULK dsb.' },
        { name: 'target_type', type: 'string', notes: 'tyre | equipment dsb.' },
        { name: 'target_id', type: 'string | number' },
        { name: 'old_value', type: 'string' },
        { name: 'new_value', type: 'string' },
        { name: 'ip_address', type: 'string' },
        { name: 'created_at', type: 'string' }
      ]
    },
    {
      id: 'Equipment',
      name: 'Equipment (Alat Berat)',
      category: 'inventory',
      color: 'amber',
      x: 80,
      y: 420,
      description: 'Master unit truk (rigid, articulated) dan unit trailer/ekor yang dipasangi ban.',
      fields: [
        { name: 'id', type: 'number', isPk: true },
        { name: 'site_id', type: 'number', isFk: true, references: 'Company.id' },
        { name: 'unit_number', type: 'string', notes: 'DT-101, TL-001 dsb.' },
        { name: 'unit_type', type: 'string', notes: 'Truck, Excavator, Trailer dsb.' },
        { name: 'brand', type: 'string' },
        { name: 'model', type: 'string' },
        { name: 'tyre_count', type: 'number', notes: 'Jumlah posisi roda unit' },
        { name: 'position_prefix', type: 'string', notes: 'H (Head) atau T (Trailer / Ekor)' },
        { name: 'current_km', type: 'number' },
        { name: 'current_hm', type: 'number' },
        { name: 'status', type: 'string', notes: 'ACTIVE | INACTIVE' },
        { name: 'active_head_id', type: 'number | null', isFk: true, references: 'Equipment.id', notes: 'Pasangan Traksi Ekor' },
        { name: 'paired_head_km', type: 'number', notes: 'KM awal saat dikonek' },
        { name: 'paired_head_hm', type: 'number', notes: 'HM awal saat dikonek' },
        { name: 'created_by', type: 'number', isFk: true, references: 'User.id' }
      ]
    },
    {
      id: 'Tyre',
      name: 'Tyre Asset Register',
      category: 'inventory',
      color: 'amber',
      x: 880,
      y: 420,
      description: 'Data aset ban fisik dengan nomor seri unik, ukuran, sisa ketebalan tapak aktual (RTD), dan lifetime prior.',
      fields: [
        { name: 'serial_number', type: 'string', isPk: true },
        { name: 'size', type: 'string', notes: 'e.g. 18.00R33' },
        { name: 'manufacture', type: 'string', notes: 'Bridgestone, Michelin, dsb.' },
        { name: 'pattern', type: 'string' },
        { name: 'type', type: 'string', notes: 'Radial | Bias' },
        { name: 'otd', type: 'number', notes: 'Original Tread Depth (mm)' },
        { name: 'rtd_1', type: 'number', notes: 'Groove berjalan terkini' },
        { name: 'condition', type: 'string', notes: 'NEW | RETREAD | USED' },
        { name: 'company_id', type: 'number', isFk: true, references: 'Company.id' },
        { name: 'site_id', type: 'number', isFk: true, references: 'Company.id' },
        { name: 'status', type: 'string', notes: 'STOCK | MOUNTED | REPAIR | SCRAP' },
        { name: 'accumulated_km_prior', type: 'number', notes: 'Riwayat jarak tambahan (Trailer swap)' },
        { name: 'accumulated_hm_prior', type: 'number', notes: 'Riwayat jam kerja tambahan' },
        { name: 'created_by', type: 'number', isFk: true, references: 'User.id' }
      ]
    },
    {
      id: 'WearLimit',
      name: 'Wear Limit Sisa Tapak',
      category: 'inventory',
      color: 'amber',
      x: 80,
      y: 840,
      description: 'Konfigurasi batas ketebalan tapak ban minimum sebelum harus dilepas (Wear Limit Rtd) untuk keselamatan site.',
      fields: [
        { name: 'id', type: 'number', isPk: true },
        { name: 'site_id', type: 'number', isFk: true, references: 'Company.id' },
        { name: 'tyre_size', type: 'string' },
        { name: 'pattern', type: 'string' },
        { name: 'wear_limit_rtd', type: 'number', notes: 'Batas kritis (mm)' },
        { name: 'warning_rtd', type: 'number', notes: 'Batas warning (mm)' },
        { name: 'effective_date', type: 'string' }
      ]
    },
    {
      id: 'Mounting',
      name: 'Mounting (Pemasangan Ban)',
      category: 'transactions',
      color: 'emerald',
      x: 480,
      y: 420,
      description: 'Pencatatan penempatan ban pada unit alat berat/ekor beserta data kilometer saat pasang.',
      fields: [
        { name: 'id', type: 'number', isPk: true },
        { name: 'tyre_id', type: 'string', isFk: true, references: 'Tyre.serial_number' },
        { name: 'equipment_id', type: 'number', isFk: true, references: 'Equipment.id' },
        { name: 'axle_position', type: 'string', notes: 'e.g. H1, T3 (Sumbu Roda)' },
        { name: 'mounting_date', type: 'string' },
        { name: 'km_at_mounting', type: 'number' },
        { name: 'hm_at_mounting', type: 'number' },
        { name: 'cold_inflation_pressure', type: 'number' },
        { name: 'mounted_by', type: 'number', isFk: true, references: 'User.id' }
      ]
    },
    {
      id: 'Inspection',
      name: 'Inspection (Pemeriksaan RTD)',
      category: 'transactions',
      color: 'emerald',
      x: 480,
      y: 840,
      description: 'Pengukuran sisa alur kembangan tapak (RTD) berkala dan tekanan angin aktual.',
      fields: [
        { name: 'id', type: 'number', isPk: true },
        { name: 'tyre_id', type: 'string', isFk: true, references: 'Tyre.serial_number' },
        { name: 'mounting_id', type: 'number', isFk: true, references: 'Mounting.id' },
        { name: 'inspection_date', type: 'string' },
        { name: 'rtd_1', type: 'number', notes: 'Tebal kembangan terukur (mm)' },
        { name: 'inflation_pressure', type: 'number', notes: 'PSI harian' },
        { name: 'visual_condition', type: 'string', notes: 'GOOD, MINOR, CRITICAL, dsb.' },
        { name: 'inspected_by', type: 'number', isFk: true, references: 'User.id' }
      ]
    },
    {
      id: 'Demounting',
      name: 'Demounting (Pelepasan Ban)',
      category: 'transactions',
      color: 'emerald',
      x: 880,
      y: 840,
      description: 'Transaksi mencopot ban dari roda unit untuk rotasi, rechap, scrap atau repair.',
      fields: [
        { name: 'id', type: 'number', isPk: true },
        { name: 'tyre_id', type: 'string', isFk: true, references: 'Tyre.serial_number' },
        { name: 'mounting_id', type: 'number', isFk: true, references: 'Mounting.id' },
        { name: 'demounting_date', type: 'string' },
        { name: 'rtd_1_final', type: 'number' },
        { name: 'km_at_demounting', type: 'number' },
        { name: 'reason', type: 'string', notes: 'ROTATION | WEAR LIMIT | DAMAGE | RETREAD | SCRAP' },
        { name: 'next_status', type: 'string', notes: 'STOCK | REPAIR | SCRAP' },
        { name: 'demounted_by', type: 'number', isFk: true, references: 'User.id' }
      ]
    },
    {
      id: 'Repair',
      name: 'Repair / Vulkanisir Ban',
      category: 'maintenance',
      color: 'rose',
      x: 1280,
      y: 420,
      description: 'Perbaikan ban bocor samping, retread vulkanisir tapak baru, atau penambalan dinding ban.',
      fields: [
        { name: 'id', type: 'number', isPk: true },
        { name: 'tyre_id', type: 'string', isFk: true, references: 'Tyre.serial_number' },
        { name: 'repair_type', type: 'string', notes: 'RETREAD | VULCANIZING | dsb.' },
        { name: 'repair_date_in', type: 'string' },
        { name: 'repair_date_out', type: 'string' },
        { name: 'repair_cost', type: 'number' },
        { name: 'repair_status', type: 'string', notes: 'IN PROGRESS | COMPLETED | FAILED' },
        { name: 'repaired_by', type: 'number', isFk: true, references: 'User.id' }
      ]
    },
    {
      id: 'ScrapAnalysis',
      name: 'Scrap & Analisis Klaim',
      category: 'maintenance',
      color: 'rose',
      x: 1280,
      y: 840,
      description: 'Ban yang pecah, sobek, tipis total dibuang dan divalidasi kelayakannya untuk proses klaim garansi ke pabrikan semenjak v1.2.',
      fields: [
        { name: 'id', type: 'number', isPk: true },
        { name: 'tyre_id', type: 'string', isFk: true, references: 'Tyre.serial_number' },
        { name: 'scrap_date', type: 'string' },
        { name: 'scrap_reason', type: 'string' },
        { name: 'damage_category', type: 'string', notes: 'e.g. Burst, Separation, Cut, Tread Wear' },
        { name: 'damage_cause', type: 'string', notes: 'e.g. Road Hazard, Over Inflation, Under Inflation' },
        { name: 'rtd_1_final', type: 'number', notes: 'Sisa kembangan kembangan tapak (RTD) terakhir' },
        { name: 'total_lifetime_km', type: 'number', notes: 'Akumulasi jarak tempuh ban dalam KM' },
        { name: 'total_lifetime_hm', type: 'number', notes: 'Akumulasi jam kerja ban dalam HM' },
        { name: 'photo_1', type: 'string', notes: 'Dokumentasi foto fisik permukaan cacat' },
        { name: 'claim_eligible', type: 'boolean', notes: 'Klausul kelayakan garansi pabrik produsen' },
        { name: 'scrapped_by', type: 'number', isFk: true, references: 'User.id' },
        { name: 'notes', type: 'string', notes: 'Catatan autopsi inspektur lapangan' }
      ]
    },
    {
      id: 'AssetMigrationEvent',
      name: 'Asset Migration Event',
      category: 'maintenance',
      color: 'rose',
      x: 1280,
      y: 60,
      description: 'Audit jejak mutasi pemindahan unit equipment beserta 4-12 Ban serangkai dari satu site ke site lain.',
      fields: [
        { name: 'id', type: 'number', isPk: true },
        { name: 'migration_date', type: 'string' },
        { name: 'site_from_id', type: 'number', isFk: true, references: 'Company.id' },
        { name: 'site_to_id', type: 'number', isFk: true, references: 'Company.id' },
        { name: 'equipment_id', type: 'number', isFk: true, references: 'Equipment.id' },
        { name: 'tyres_migrated', type: 'string[]', notes: 'Daftar Serial Number ban' },
        { name: 'user_id', type: 'number', isFk: true, references: 'User.id' }
      ]
    },
    {
      id: 'WorkOrder',
      name: 'Work Order (SPK)',
      category: 'transactions',
      color: 'emerald',
      x: 880,
      y: 1260,
      description: 'Dokumen Surat Perintah Kerja (SPK) asinkron untuk otorisasi mekanik melakukan pergantian ban di lapangan dan dikonfirmasi setelah fisik selesai dikerjakan.',
      fields: [
        { name: 'id', type: 'string', isPk: true, notes: 'WO-YYYYMM-XXXX' },
        { name: 'company_name', type: 'string' },
        { name: 'date', type: 'string' },
        { name: 'equipment_id', type: 'number', isFk: true, references: 'Equipment.id' },
        { name: 'equipment_unit_number', type: 'string' },
        { name: 'site_id', type: 'number', isFk: true, references: 'Company.id' },
        { name: 'items', type: 'JSON[]', notes: 'Daftar instruksi tugas MOUNT / DEMOUNT' },
        { name: 'planner_name', type: 'string' },
        { name: 'tyreman_name', type: 'string' },
        { name: 'driver_name', type: 'string' },
        { name: 'status', type: 'string', notes: 'DRAFT | RELEASED | EXECUTED' },
        { name: 'created_at', type: 'string' }
      ]
    }
  ], []);

  // Hubungan antar tabel yang digambar dengan visual line connector map
  const relations = useMemo(() => [
    { from: 'Company', fromField: 'id', to: 'Company', toField: 'parent_id', type: '1:N' },
    { from: 'Company', fromField: 'id', to: 'User', toField: 'company_id', type: '1:N' },
    { from: 'Company', fromField: 'id', to: 'AuditLog', toField: 'company_id', type: '1:N' },
    { from: 'Company', fromField: 'id', to: 'Equipment', toField: 'site_id', type: '1:N' },
    { from: 'Company', fromField: 'id', to: 'Tyre', toField: 'company_id', type: '1:N' },
    { from: 'Company', fromField: 'id', to: 'Tyre', toField: 'site_id', type: '1:N' },
    { from: 'Company', fromField: 'id', to: 'WearLimit', toField: 'site_id', type: '1:N' },
    { from: 'Company', fromField: 'id', to: 'AssetMigrationEvent', toField: 'site_from_id', type: '1:N' },
    { from: 'Company', fromField: 'id', to: 'AssetMigrationEvent', toField: 'site_to_id', type: '1:N' },
    
    { from: 'User', fromField: 'id', to: 'AuditLog', toField: 'user_id', type: '1:N' },
    { from: 'User', fromField: 'id', to: 'Equipment', toField: 'created_by', type: '1:N' },
    { from: 'User', fromField: 'id', to: 'Tyre', toField: 'created_by', type: '1:N' },
    { from: 'User', fromField: 'id', to: 'Mounting', toField: 'mounted_by', type: '1:N' },
    { from: 'User', fromField: 'id', to: 'Inspection', toField: 'inspected_by', type: '1:N' },
    { from: 'User', fromField: 'id', to: 'Demounting', toField: 'demounted_by', type: '1:N' },
    { from: 'User', fromField: 'id', to: 'Repair', toField: 'repaired_by', type: '1:N' },
    { from: 'User', fromField: 'id', to: 'ScrapAnalysis', toField: 'scrapped_by', type: '1:N' },
    { from: 'User', fromField: 'id', to: 'AssetMigrationEvent', toField: 'user_id', type: '1:N' },

    { from: 'Equipment', fromField: 'id', to: 'Equipment', toField: 'active_head_id', type: '1:1' },
    { from: 'Equipment', fromField: 'id', to: 'Mounting', toField: 'equipment_id', type: '1:N' },
    { from: 'Equipment', fromField: 'id', to: 'AssetMigrationEvent', toField: 'equipment_id', type: '1:N' },

    { from: 'Tyre', fromField: 'serial_number', to: 'Mounting', toField: 'tyre_id', type: '1:N' },
    { from: 'Tyre', fromField: 'serial_number', to: 'Inspection', toField: 'tyre_id', type: '1:N' },
    { from: 'Tyre', fromField: 'serial_number', to: 'Demounting', toField: 'tyre_id', type: '1:N' },
    { from: 'Tyre', fromField: 'serial_number', to: 'Repair', toField: 'tyre_id', type: '1:N' },
    { from: 'Tyre', fromField: 'serial_number', to: 'ScrapAnalysis', toField: 'tyre_id', type: '1:N' },

    { from: 'Mounting', fromField: 'id', to: 'Inspection', toField: 'mounting_id', type: '1:N' },
    { from: 'Mounting', fromField: 'id', to: 'Demounting', toField: 'mounting_id', type: '1:1' },

    { from: 'Company', fromField: 'id', to: 'WorkOrder', toField: 'site_id', type: '1:N' },
    { from: 'Equipment', fromField: 'id', to: 'WorkOrder', toField: 'equipment_id', type: '1:N' }
  ], []);

  // Zoom manipulation
  const handleZoomIn = () => setZoom(prev => Math.min(2.0, prev + 0.1));
  const handleZoomOut = () => setZoom(prev => Math.max(0.3, prev - 0.1));
  const handleResetZoom = () => {
    setZoom(0.8);
    setPan({ x: 40, y: 80 });
    setSelectedTableId(null);
    setHighlightedCategory('all');
  };

  // Drag Canvas Panning
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.erd-node-card')) return; 
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    // Zoom on wheel (prevent default scrolling on page)
    e.preventDefault();
    const factor = e.deltaY < 0 ? 0.05 : -0.05;
    setZoom(prev => Math.min(2.0, Math.max(0.3, prev + factor)));
  };

  // Helper coordinate positions of anchors dynamically
  const getAnchorPos = (tableId: string, side: 'left' | 'right' | 'top' | 'bottom') => {
    const tbl = tables.find(t => t.id === tableId);
    if (!tbl) return { x: 0, y: 0 };
    const width = 280; // card standard width
    const height = 300; // estimated standard height
    
    if (side === 'right') return { x: tbl.x + width, y: tbl.y + 110 };
    if (side === 'left') return { x: tbl.x, y: tbl.y + 110 };
    if (side === 'top') return { x: tbl.x + width / 2, y: tbl.y };
    return { x: tbl.x + width / 2, y: tbl.y + 200 };
  };

  // Hitung spline paths line connector SVG cubic bezier curves secara estetik
  const drawConnectorBezier = (fromId: string, toId: string, key: string, label: string) => {
    const fromT = tables.find(t => t.id === fromId);
    const toT = tables.find(t => t.id === toId);
    if (!fromT || !toT) return null;

    // Tentukan side yang mana didasarkan koordinat relatif x
    let fromSide: 'left' | 'right' = 'right';
    let toSide: 'left' | 'right' = 'left';

    if (fromT.x > toT.x) {
      fromSide = 'left';
      toSide = 'right';
    }

    // Ambil koordinat anchor point
    const p1 = getAnchorPos(fromId, fromSide);
    const p2 = getAnchorPos(toId, toSide);

    // Hitung control points kurva
    const dx = Math.abs(p2.x - p1.x) * 0.45;
    const cp1x = p1.x + (fromSide === 'right' ? dx : -dx);
    const cp2x = p2.x + (toSide === 'right' ? dx : -dx);

    const isPathHighlighted = 
      selectedTableId === fromId || 
      selectedTableId === toId ||
      hoveredTableId === fromId ||
      hoveredTableId === toId;

    const strokeColor = isPathHighlighted
      ? '#f59e0b' // gold amber
      : '#cbd5e1'; // soft slate
    
    const strokeWidth = isPathHighlighted ? 3 : 1.5;
    const pathOpacity = selectedTableId || hoveredTableId 
      ? (isPathHighlighted ? 1.0 : 0.2) 
      : 0.65;

    return (
      <g key={key}>
        {/* Shadow Glow effect behind selected pathways */}
        {isPathHighlighted && (
          <path
            d={`M ${p1.x} ${p1.y} C ${cp1x} ${p1.y}, ${cp2x} ${p2.y}, ${p2.x} ${p2.y}`}
            fill="none"
            stroke="#fef3c7"
            strokeWidth={strokeWidth + 4}
            opacity="0.6"
          />
        )}
        <path
          d={`M ${p1.x} ${p1.y} C ${cp1x} ${p1.y}, ${cp2x} ${p2.y}, ${p2.x} ${p2.y}`}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={label === '1:1' ? '4,4' : undefined}
          opacity={pathOpacity}
          className="transition-all duration-300"
        />
        {/* Cardinality display bubble */}
        <circle 
          cx={(p1.x + p2.x) / 2} 
          cy={(p1.y + p2.y) / 2} 
          r="8" 
          fill={isPathHighlighted ? '#f59e0b' : '#f8fafc'}
          stroke={isPathHighlighted ? '#78350f' : '#64748b'}
          strokeWidth="1"
          opacity={pathOpacity}
        />
        <text 
          x={(p1.x + p2.x) / 2} 
          y={(p1.y + p2.y) / 2 + 3} 
          className="text-[8px] font-mono font-bold text-center select-none"
          fill={isPathHighlighted ? 'black' : '#475569'}
          textAnchor="middle"
          opacity={pathOpacity}
        >
          {label.substring(2)}
        </text>
      </g>
    );
  };

  // Searching field name matching highlights
  const isFieldMatching = (tableName: string, fieldName: string) => {
    if (!searchQuery) return false;
    const str = searchQuery.toLowerCase();
    return fieldName.toLowerCase().includes(str) || tableName.toLowerCase().includes(str);
  };

  const getFilteredTablesCount = () => {
    if (!searchQuery) return tables.length;
    return tables.filter(t => 
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      t.fields.some(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()))
    ).length;
  };

  return (
    <div className={isFullscreen ? "fixed inset-0 z-[100] bg-slate-100 flex flex-col p-6 overflow-hidden w-screen h-screen font-sans" : "space-y-6"}>
      
      {/* Upper header banner config */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm shrink-0">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="bg-amber-100 text-amber-800 text-[10px] font-black font-mono px-2 py-0.5 rounded-full uppercase tracking-wider">
              Data Schema Gateway
            </span>
            <span className="bg-indigo-100 text-indigo-800 text-[10px] font-black font-mono px-2 py-0.5 rounded-full uppercase tracking-wider">
              Drizzle ORM Mapping
            </span>
          </div>
          <h1 className="text-xl font-black text-slate-800 flex items-center gap-2 tracking-tight">
            <Database className="h-5.5 w-5.5 text-amber-500" />
            Entity Relationship Diagram (ERD) - Skema Database
          </h1>
          <p className="text-xs text-slate-400 font-medium font-sans">
            Diagram rancangan relasi basis data multi-site alat barat dan sensor vulkanisir. Geser kanvas untuk menelusuri & gunakan tombol kontrol untuk memperbesar.
          </p>
        </div>

        {/* Toolbar controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-slate-100 border border-slate-200 p-1 rounded-lg gap-1">
            <button
              onClick={handleZoomOut}
              className="p-1.5 hover:bg-white text-slate-600 rounded transition duration-200"
              title="Perkecil Diagram (Zoom Out)"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="text-xs font-bold font-mono text-slate-600 px-1 inline-block min-w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={handleZoomIn}
              className="p-1.5 hover:bg-white text-slate-600 rounded transition duration-200"
              title="Perbesar Diagram (Zoom In)"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              onClick={handleResetZoom}
              className="p-1.5 hover:bg-white text-indigo-600 font-bold text-xs rounded transition duration-200"
              title="Reset Zoom & Fit"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className={`p-1.5 px-3 border rounded-lg transition duration-200 flex items-center gap-1.5 text-xs font-black cursor-pointer shadow-sm ${
              isFullscreen 
                ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100' 
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
            title={isFullscreen ? "Keluar Layar Penuh" : "Tampilan Layar Penuh (Fullscreen)"}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-4 w-4 text-rose-500" />
                <span>Normal View</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4 text-indigo-500" />
                <span>Full Screen</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className={`grid grid-cols-1 xl:grid-cols-4 gap-6 ${isFullscreen ? 'flex-1 overflow-hidden min-h-0' : ''}`}>
        
        {/* Interactive sidebar schema finder (1/4 width) */}
        <div className={`xl:col-span-1 space-y-4 ${isFullscreen ? 'max-h-full overflow-y-auto pb-4 pr-1' : ''}`}>
          
          {/* Search box & group selector */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3.5">
            <div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1 font-mono">
                Pencarian Kolom & Tabel
              </span>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari kolom (misal: 'rtd', 'status')..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8.5 pr-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-505"
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
              {searchQuery && (
                <div className="text-[10px] text-slate-400 font-semibold font-mono mt-1 text-right">
                  Menemukan {getFilteredTablesCount()} Tabel Relevan
                </div>
              )}
            </div>

            {/* Filter categories */}
            <div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 font-mono">
                Saring Kategori Modul
              </span>
              <div className="flex flex-wrap gap-1">
                {[
                  { id: 'all', label: 'Semu' },
                  { id: 'hierarchy', label: 'Hirarki' },
                  { id: 'inventory', label: 'Master' },
                  { id: 'transactions', label: 'Transaksi' },
                  { id: 'maintenance', label: 'Scrap/Mutasi' }
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setHighlightedCategory(cat.id)}
                    className={`px-2 py-1 rounded text-[10px] font-bold transition cursor-pointer ${
                      highlightedCategory === cat.id 
                        ? 'bg-slate-900 text-white' 
                        : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Detailed Schema view metadata of Selected Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm min-h-[350px] flex flex-col justify-between">
            {selectedTableId ? (
              (() => {
                const activeT = tables.find(t => t.id === selectedTableId);
                if (!activeT) return null;
                return (
                  <div className="space-y-4">
                    
                    <div className="flex justify-between items-start pb-2 border-b border-slate-100">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase font-mono">
                          Tabel Terpilih
                        </span>
                        <h3 className="text-sm font-black text-slate-800 font-mono tracking-tight flex items-center gap-1">
                          <span className={`w-2.5 h-2.5 rounded-full bg-${activeT.color}-500 inline-block`} />
                          {activeT.name}
                        </h3>
                      </div>
                      <button
                        onClick={() => setSelectedTableId(null)}
                        className="text-slate-400 hover:text-slate-600 font-bold p-1 bg-slate-50 hover:bg-slate-100 rounded"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="text-[11px] leading-relaxed text-slate-500 font-sans">
                      {activeT.description}
                    </p>

                    <div className="space-y-2">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block font-mono">
                        Struktur & Definisi Kolom:
                      </span>
                      <div className="max-h-[300px] overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-lg pr-1">
                        {activeT.fields.map((field) => (
                          <div key={field.name} className="py-2.5 px-2 text-xs flex flex-col gap-0.5 hover:bg-slate-55/35">
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-slate-800 font-mono flex items-center gap-1">
                                {field.isPk && <span title="Primary Key">🔑</span>}
                                {field.isFk && <span title="Foreign Key">🗝️</span>}
                                {field.name}
                              </span>
                              <span className="text-[10px] font-semibold text-slate-400 font-mono bg-slate-100 px-1.5 py-0.5 rounded">
                                {field.type}
                              </span>
                            </div>
                            {field.notes && (
                              <span className="text-[10px] italic text-slate-400 leading-normal font-sans">
                                Atribut: {field.notes}
                              </span>
                            )}
                            {field.isFk && field.references && (
                              <span className="text-[9px] font-bold text-indigo-500 font-mono bg-indigo-50/50 p-1 rounded-sm mt-0.5">
                                Ref Relasi ➔ {field.references}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                );
              })()
            ) : (
              <div className="my-auto py-12 text-center space-y-3">
                <div className="w-10 h-10 bg-slate-50 border border-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400">
                  <Info className="h-5 w-5" />
                </div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono">
                  Sediakan Detail Skema
                </h4>
                <p className="text-[11px] text-slate-400 font-sans leading-normal max-w-[200px] mx-auto">
                  Klik salah satu tabel di dalam diagram kanvas untuk memunculkan detail struktur field, relasi foreign key, serta kegunaan tabel.
                </p>
              </div>
            )}

            {/* Instruction Footer Note */}
            <div className="pt-3 border-t border-slate-100 bg-slate-50 p-3 rounded-lg flex items-start gap-2 text-[10px] text-slate-400 leading-normal">
              <HelpCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <span>
                <strong>Petunjuk:</strong> Gunakan mouse/touchpad untuk menarik kanvas (Pan), tahan Ctrl + Scroll untuk zoom secara native, atau drag card untuk kelola space.
              </span>
            </div>

          </div>

        </div>

        {/* ERD Graphic Drag Panning Zoom Canvas (3/4 width) */}
        <div className={`xl:col-span-3 ${isFullscreen ? 'h-full flex flex-col' : ''}`}>
          <div 
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            className={`w-full bg-[#f8fafc] border border-slate-200 rounded-xl overflow-hidden shadow-sm relative cursor-grab active:cursor-grabbing select-none transition-all duration-300 ${
              isFullscreen ? 'flex-1 h-full min-h-[500px]' : 'h-[650px]'
            }`}
            style={{ 
              backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', 
              backgroundSize: '20px 20px',
              touchAction: 'none'
            }}
          >
            
            {/* Visual Compass Grid Overlay indicators */}
            <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur-sm p-2 rounded-lg text-[10px] font-mono text-slate-400 border border-slate-800 z-10 flex gap-2.5">
              <span>Zoom: {Math.round(zoom * 100)}%</span>
              <span>Pan X: {Math.round(pan.x)}px</span>
              <span>Pan Y: {Math.round(pan.y)}px</span>
              <span>Tabel: {tables.length}</span>
            </div>

            {/* Canvas Transformation Holder */}
            <div 
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: '0 0',
                transition: isDragging ? 'none' : 'transform 100ms cubic-bezier(0.25, 1, 0.5, 1)'
              }}
              className="absolute w-[1800px] h-[1600px]"
            >
              
              {/* Dynamic SVG Connection Link Pathways Overlay */}
              <svg 
                className="absolute inset-0 w-full h-full pointer-events-none"
                style={{ zIndex: 1 }}
              >
                {/* SVG Definitions for Arrowheads */}
                <defs>
                  <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
                  </marker>
                </defs>

                {/* Draw connection pathways dynamically from connections configurations */}
                {relations.map((rel, index) => {
                  const key = `connector-${rel.from}-${rel.to}-${index}`;
                  return drawConnectorBezier(rel.from, rel.to, key, rel.type);
                })}
              </svg>

              {/* Absolute coordinates positioned Table nodes */}
              <div className="absolute inset-0 font-sans" style={{ zIndex: 2 }}>
                {tables.map((tbl) => {
                  const isSelected = selectedTableId === tbl.id;
                  const isHovered = hoveredTableId === tbl.id;
                  
                  // Category Filtering check
                  const isCategoryFaded = highlightedCategory !== 'all' && tbl.category !== highlightedCategory;
                  
                  // Query filtering check
                  const isSearchUnrelated = searchQuery && !tbl.name.toLowerCase().includes(searchQuery.toLowerCase()) && !tbl.fields.some(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));

                  const opacityClass = (isCategoryFaded || isSearchUnrelated) 
                    ? 'opacity-25 scale-95 pointer-events-none' 
                    : 'opacity-100 scale-100';

                  const borderGlowColor = isSelected 
                    ? 'border-amber-500 shadow-xl shadow-amber-500/10 scale-[1.02] ring-2 ring-amber-500/10'
                    : (isHovered 
                      ? 'border-indigo-400 shadow-lg shadow-indigo-400/5 scale-[1.01]' 
                      : 'border-slate-200');

                  // Header banner background color
                  const bannerColor = tbl.category === 'hierarchy' 
                    ? 'bg-indigo-600' 
                    : (tbl.category === 'inventory' 
                      ? 'bg-amber-500' 
                      : (tbl.category === 'transactions' 
                        ? 'bg-emerald-600' 
                        : 'bg-rose-500'));

                  return (
                    <div
                      key={tbl.id}
                      onClick={() => setSelectedTableId(tbl.id)}
                      onMouseEnter={() => setHoveredTableId(tbl.id)}
                      onMouseLeave={() => setHoveredTableId(null)}
                      style={{ 
                        left: tbl.x, 
                        top: tbl.y, 
                        width: '280px'
                      }}
                      className={`absolute erd-node-card bg-white border rounded-xl overflow-hidden transition-all duration-300 shadow-sm cursor-pointer hover:shadow-md z-1 ${borderGlowColor} ${opacityClass}`}
                    >
                      {/* Node Header Banner */}
                      <div className={`p-3 text-white ${bannerColor} flex justify-between items-center`}>
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase font-mono font-bold tracking-widest text-white/80 block">
                            {tbl.category.toUpperCase()} MODULE
                          </span>
                          <h4 className="text-xs font-black font-mono tracking-wider">
                            {tbl.id}
                          </h4>
                        </div>
                        <Database className="h-4 w-4 opacity-75" />
                      </div>

                      {/* Search match highlight counter if searching */}
                      {searchQuery && tbl.fields.some(f => f.name.toLowerCase().includes(searchQuery.toLowerCase())) && (
                        <div className="bg-amber-100 text-amber-900 border-b border-amber-200 p-1 px-3 text-[10px] font-mono font-bold text-center">
                          Cocok: {tbl.fields.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase())).length} Kolom
                        </div>
                      )}

                      {/* Fields area schema container */}
                      <div className="p-3.5 space-y-1.5 text-xs">
                        {tbl.fields.slice(0, 7).map((f) => {
                          const isMatch = isFieldMatching(tbl.id, f.name);
                          return (
                            <div 
                              key={f.name} 
                              className={`flex justify-between items-center py-1 rounded px-1 transition duration-150 ${
                                isMatch 
                                  ? 'bg-amber-150 text-amber-950 font-black border-l-4 border-amber-500' 
                                  : 'text-slate-700'
                              }`}
                            >
                              <span className="font-mono flex items-center gap-1">
                                {f.isPk && <span title="Primary Key">🔑</span>}
                                {f.isFk && <span title="Foreign Key">🗝️</span>}
                                {f.name}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400">
                                {f.type}
                              </span>
                            </div>
                          );
                        })}

                        {tbl.fields.length > 7 && (
                          <div className="text-[10px] text-slate-400 font-bold font-sans italic text-center pt-1 border-t border-slate-100">
                            + {tbl.fields.length - 7} kolom lain...
                          </div>
                        )}
                      </div>

                      {/* Footer micro information */}
                      <div className="bg-slate-50 border-t border-slate-100 p-2.5 px-3.5 text-[10px] text-slate-400 font-sans truncate">
                        {tbl.fields.length} kolom | ID PK: {tbl.fields[0].name}
                      </div>

                    </div>
                  );
                })}
              </div>

            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
