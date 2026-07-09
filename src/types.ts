/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Phase 1 - Authentication & Multi-Company Hierarchy
export type Role = 'super_admin' | 'company_admin' | 'site_admin' | 'site_user';

export interface Company {
  id: number;
  parent_id: number | null; // null for holding company, number for site/branch
  name: string;
  code: string;
  industry_type: 'mining' | 'fleet' | 'construction' | 'other';
  address: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface User {
  id: number;
  company_id: number; // reference to parent holding or active site
  name: string;
  email: string;
  role: Role;
  phone?: string;
  is_active: boolean;
  login_attempts?: number;
  locked_until?: string | null;
  last_login_at?: string;
  password_changed_at?: string;
  password?: string;
  username?: string;
  verification_token?: string;
  token_expires_at?: string;
  created_by?: number;
  created_at: string;
  updated_at?: string;
  allowed_menus?: string[];
  active_sessions?: string[];
}

export interface AuditLog {
  id: number;
  user_id: number | null;
  user_name: string;
  company_id: number | null;
  action: string;
  target_type: string;
  target_id: string | number;
  old_value?: string;
  new_value?: string;
  ip_address: string;
  created_at: string;
}

// Phase 2 - Master Equipment, Unit, Wear Limits
export interface Equipment {
  id: number;
  site_id: number; // site ID (parent child of holding)
  unit_number: string; // e.g. DT-001, ADT-023
  unit_type: 'Rigid Dump Truck' | 'Articulated Dump Truck' | 'Excavator' | 'Grader' | 'Other';
  brand: string; // e.g. Caterpillar, Komatsu, Volvo
  model: string; // e.g. 793F, HD785, A40G
  year?: number;
  tyre_count: number; // 4, 6, 8, 10, 12 etc.
  position_prefix: 'H' | 'T';
  lifetime_tracking: ('KM' | 'HM')[]; // ['KM'] or ['HM'] or ['KM', 'HM']
  current_km: number;
  current_hm: number;
  status: 'ACTIVE' | 'INACTIVE' | 'MIGRATED';
  notes?: string;
  created_by: number;
  created_at: string;
  updated_at?: string;
  active_head_id?: number | null;
  paired_head_km?: number;
  paired_head_hm?: number;
  total_offset_km?: number;
  total_offset_hm?: number;
  is_archived?: boolean;
  rtd_tolerance_dual?: number; // threshold difference between inner and outer duals (mm)
}

export interface WearLimit {
  id: number;
  site_id: number;
  tyre_size: string; // e.g. 27.00R49, 18.00R33
  pattern?: string; // empty means applies to all patterns
  wear_limit_rtd: number; // mm
  warning_rtd: number; // mm
  effective_date: string;
  notes?: string;
}

export interface Tyre {
  serial_number: string; // Primary key/SN
  size: string; // e.g. 27.00R49
  manufacture: string; // Brand e.g. Bridgestone, Michelin
  pattern: string; // e.g. VLTS, XRSD
  type: string; // Radial or Bias
  otd: number; // Original Tread Depth (mm)
  rtd_1: number; // Remaining depth groove 1
  rtd_2?: number; // Remaining depth groove 2
  rtd_3?: number; // Remaining depth groove 3
  purchase_date: string;
  condition: 'NEW' | 'RETREAD' | 'USED';
  company_id: number; // parent holding company ID
  site_id: number; // active site assignment
  status: 'STOCK' | 'MOUNTED' | 'REPAIR' | 'SCRAP';
  notes?: string;
  created_by: number;
  created_at: string;
  updated_at?: string;
  purchase_cost?: number;
  accumulated_km_prior?: number;
  accumulated_hm_prior?: number;
  is_archived?: boolean;
}

// Phase 3 & 4 - Transactions
export interface Mounting {
  id: number;
  tyre_id: string; // Serial Number
  equipment_id: number;
  axle_position: string; // e.g., H1, H2, H3, H4, ...
  mounting_date: string;
  hm_at_mounting?: number;
  km_at_mounting?: number;
  cold_inflation_pressure: number; // PSI
  mounted_by: number;
  notes?: string;
  is_archived?: boolean;
}

export interface Inspection {
  id: number;
  tyre_id: string;
  mounting_id: number;
  inspection_date: string;
  rtd_1: number;
  rtd_2?: number;
  rtd_3?: number;
  inflation_pressure: number; // PSI
  recommended_pressure: number; // PSI
  visual_condition: 'GOOD' | 'MINOR DAMAGE' | 'MAJOR DAMAGE' | 'CRITICAL';
  damage_type?: string;
  hm_at_inspection?: number;
  km_at_inspection?: number;
  virtual_hm_at_inspection?: number;
  virtual_km_at_inspection?: number;
  inspected_by: number;
  photo_path?: string;
  notes?: string;
  is_archived?: boolean;
}

export interface Demounting {
  id: number;
  tyre_id: string;
  mounting_id: number;
  demounting_date: string;
  rtd_1_final: number;
  rtd_2_final?: number;
  rtd_3_final?: number;
  hm_at_demounting?: number;
  km_at_demounting?: number;
  reason: 'ROTATION' | 'WEAR LIMIT' | 'DAMAGE' | 'RETREAD' | 'SCRAP';
  next_status: 'STOCK' | 'REPAIR' | 'SCRAP';
  demounted_by: number;
  notes?: string;
  is_archived?: boolean;
}

export interface Repair {
  id: number;
  tyre_id: string;
  repair_type: 'PUNCTURE REPAIR' | 'RETREAD' | 'VULCANIZING' | 'OTHER';
  damage_description: string;
  repair_date_in: string;
  repair_date_out?: string;
  repair_vendor?: string;
  repair_cost?: number;
  rtd_after_repair?: number;
  repair_status: 'IN PROGRESS' | 'COMPLETED' | 'FAILED' | 'SCRAPPED';
  photo_before?: string;
  photo_after?: string;
  repaired_by: number;
  notes?: string;
  pattern_retread?: string;
  is_archived?: boolean;
}

export interface ScrapGuide {
  id: number;
  company_id: number;
  scrap_code: string;
  category: 'Operational' | 'Maintenance' | 'Product' | 'Limit';
  definition: string;
}

export interface ScrapAnalysis {
  id: number;
  tyre_id: string;
  scrap_date: string;
  scrap_reason: string;
  scrap_code?: string;
  damage_category: string; // e.g., Puncture, Cut, Burst, Separation
  damage_cause: string;
  rtd_1_final: number;
  rtd_2_final?: number;
  rtd_3_final?: number;
  total_lifetime_km: number;
  total_lifetime_hm: number;
  photo_1: string; // required
  photo_2?: string;
  photo_3?: string;
  claim_eligible: boolean;
  scrapped_by: number;
  notes?: string;
  is_archived?: boolean;
}

export interface AssetMigrationEvent {
  id: number;
  migration_date: string;
  site_from_id: number;
  site_to_id: number;
  equipment_id: number;
  tyres_migrated: string[]; // List of serial numbers that migrated with the equipment
  user_id: number;
}

export interface Budget {
  id: number;
  site_id: number;
  year: number;
  month: number; // 1-12
  unit_type: 'Rigid Dump Truck' | 'Articulated Dump Truck' | 'Excavator' | 'Grader' | 'Other';
  plan_amount: number;
}

export interface BudgetLog {
  id: number;
  budget_id: number;
  date: string;
  action: 'CREATE' | 'TOP_UP' | 'UPDATE';
  amount: number;
  notes?: string;
}

export interface ProductionLog {
  id: number;
  date: string;
  equipment_id: number;
  unit_number: string;
  load_ton: number;
  distance_pp_km: number;
  total_pp: number;
  total_production_ton: number;
  total_distance_km: number;
  mounted_tyres: string[]; // serial numbers of tyres active during this run
  tyre_count: number;
  site_id: number;
  is_archived?: boolean;
}

export interface TkphLog {
  id: number;
  date: string;
  equipment_id: number;
  unit_number: string;
  load_tyre_empty_kg: number;
  load_tyre_loaded_kg: number;
  round_trip_dist_km: number;
  cycles_per_shift: number;
  shift_hours: number;
  mean_tyre_load_ton: number;
  avg_speed_kmh: number;
  result_tkph: number;
  max_tyre_tkph_rating: number;
  status: 'SAFE' | 'WARNING' | 'CRITICAL';
  site_id: number;
  is_archived?: boolean;
}

export interface PriceListItem {
  id: number;
  site_id: number;
  tyre_size: string;
  brand: string;
  type: string; // "Radial" | "Bias"
  price: number;
  pattern?: string;
  otd?: number;
}

export interface WorkOrderItem {
  type: 'MOUNT' | 'DEMOUNT';
  axle_position: string;
  tyre_id: string; // Serial Number
  size: string;
  manufacture: string;
  pattern: string;
  rtd_1: number;
  rtd_2?: number;
  rtd_3?: number;
  reason: string;
  next_status?: string; // for demount
  cold_inflation_pressure?: number; // for mounting
}

export interface WorkOrder {
  id: string; // WO-YYYYMM-XXXX
  company_name: string;
  date: string;
  equipment_id: number;
  equipment_unit_number?: string;
  site_id: number;
  items: WorkOrderItem[];
  planner_name: string;
  tyreman_name: string;
  driver_name: string;
  status: 'DRAFT' | 'RELEASED' | 'EXECUTED';
  created_at: string;
  updated_at?: string;
  is_archived?: boolean;
}

export interface DualPairIssue {
  id: number;
  equipment_id: number;
  unit_number: string;
  site_id: number;
  slotLeft: string;
  slotRight: string;
  warnings: string[];
  t1_sn: string;
  t1_manufacture: string;
  t1_pattern: string;
  t1_rtd: number;
  t2_sn: string;
  t2_manufacture: string;
  t2_pattern: string;
  t2_rtd: number;
  status: 'UNRESOLVED' | 'RESOLVED';
  detected_at: string;
  resolved_at?: string | null;
  resolution_duration?: string | null;
}

export interface WOAttribute {
  id: number;
  company_id: number;
  category: 'ALASAN_PASANG' | 'ALASAN_LEPAS' | 'TUJUAN_AKHIR';
  value: string;
  system_value?: string;
  created_at: string;
}



