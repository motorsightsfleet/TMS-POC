import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import fs from "fs";
import crypto from "crypto";
import nodemailer from "nodemailer";
import dns from "dns";
import bcrypt from "bcryptjs";

// Force IPv4 DNS resolution first to prevent Hostinger Remote MySQL IPv6 block
dns.setDefaultResultOrder("ipv4first");

dotenv.config();

const app = express();

// Ensure uploads directory exists on server boot
const UPLOADS_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Serve /uploads statically for uploaded photos
app.use("/uploads", express.static(UPLOADS_DIR));

// Increase JSON max body size to 50MB to support secure proxy photo uploads
app.use(express.json({ limit: "50mb" }));

// In-memory locks to serialize concurrent database writes per key (OWASP Race Conditions prevention)
const writeLocks: { [key: string]: Promise<any> } = {};

async function acquireLock(key: string): Promise<() => void> {
  let release: () => void = () => {};
  const nextLockPromise = new Promise<void>((resolve) => {
    release = resolve;
  });
  const currentLockPromise = writeLocks[key] || Promise.resolve();
  writeLocks[key] = currentLockPromise.then(() => nextLockPromise, () => nextLockPromise);
  await currentLockPromise;
  return release;
}

const JWT_SECRET = process.env.JWT_SECRET || "tms_super_secret_jwt_k3y_9837424";

function signJwt(payload: any): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", JWT_SECRET)
    .update(`${header}.${body}`)
    .digest("base64url");
  return `${header}.${body}.${signature}`;
}

function verifyJwt(token: string): any {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, body, signature] = parts;
    const expectedSignature = crypto.createHmac("sha256", JWT_SECRET)
      .update(`${header}.${body}`)
      .digest("base64url");
    if (signature !== expectedSignature) return null;
    const decoded = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (decoded.exp && decoded.exp < Date.now() / 1000) return null;
    return decoded;
  } catch (err) {
    return null;
  }
}

function getCookieValue(cookieHeader: string | undefined, cookieName: string): string | null {
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(";");
  for (let c of cookies) {
    c = c.trim();
    if (c.startsWith(`${cookieName}=`)) {
      return decodeURIComponent(c.substring(cookieName.length + 1));
    }
  }
  return null;
}

function getAuthToken(req: express.Request): string | null {
  const cookieToken = getCookieValue(req.headers.cookie, "tms_session_token");
  if (cookieToken) return cookieToken;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.substring(7).trim();
  }

  const customHeader = req.headers["x-access-token"] || req.headers["x-session-token"] || req.headers["x-session-id"];
  if (typeof customHeader === "string") return customHeader;

  return null;
}

const verifyTokenMiddleware = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  // Publicly allowed paths that skip JWT verification
  const publicPaths = [
    "/api/auth/login",
    "/api/auth/verify-setup-password",
    "/api/db-status",
    "/api/db-test",
    "/api/logo"
  ];

  const fullPath = req.baseUrl + req.path;

  if (publicPaths.includes(fullPath) || (fullPath === "/api/logo" && req.method === "GET")) {
    return next();
  }

  const token = getAuthToken(req);
  if (!token) {
    return res.status(401).json({ success: false, error: "Authentication required. Please login first." });
  }

  const decoded = verifyJwt(token);
  if (!decoded) {
    return res.status(401).json({ success: false, error: "Invalid or expired session token. Please re-login." });
  }

  (req as any).user = decoded;

  const pathLower = fullPath.toLowerCase();
  const method = req.method.toUpperCase();

  // Protect DB Administration endpoints
  if (pathLower.includes("/api/admin/db-cleanup") || pathLower.includes("/api/admin/db-stats")) {
    if (decoded.role !== "super_admin") {
      return res.status(403).json({ success: false, error: "Access Denied: Only super_admin role can perform database administrative operations." });
    }
  }

  // Protect Operator Registrations
  if (pathLower.includes("/api/auth/register-operator") || pathLower.includes("/api/auth/resend-invite")) {
    if (decoded.role !== "super_admin" && decoded.role !== "company_admin" && decoded.role !== "site_admin") {
      return res.status(403).json({ success: false, error: "Access Denied: Only Administrator or Super Admin can register or invite operators." });
    }
  }

  // Privilege Escalation protection on Users creation/updates
  if (pathLower === "/api/data/users" && method === "POST") {
    if (decoded.role !== "super_admin" && decoded.role !== "company_admin" && decoded.role !== "site_admin") {
      return res.status(403).json({ success: false, error: "Access Denied: You do not have permissions to modify the user directory." });
    }
    
    if (decoded.role !== "super_admin") {
      const payload = req.body;
      if (Array.isArray(payload)) {
        try {
          const isConnected = await checkAndInitializeDb();
          if (isConnected && pool) {
            const [existingRows]: any = await pool.query("SELECT id, role, email, username FROM users WHERE role = 'super_admin'");
            const existingSuperAdminMap = new Map();
            for (const r of existingRows) {
              existingSuperAdminMap.set(Number(r.id), r);
            }

            for (const item of payload) {
              const itemId = Number(item.id);
              const isSubmittedAsSuperAdmin = item.role === "super_admin";
              const wasSuperAdminInDb = existingSuperAdminMap.has(itemId);

              // Case 1.a: Site Admin attempting privilege escalation to Company Admin
              if (decoded.role === "site_admin" && item.role === "company_admin") {
                return res.status(403).json({ 
                  success: false, 
                  error: "Access Denied: You cannot create or promote users to Company Admin.",
                  message: "Access Denied: You cannot create or promote users to Company Admin."
                });
              }

              // Case 1.b: Attempting privilege escalation (assigning super_admin role to a non-super_admin)
              if (isSubmittedAsSuperAdmin && !wasSuperAdminInDb) {
                return res.status(403).json({ 
                  success: false, 
                  error: "Access Denied: You cannot promote users to Super Admin.",
                  message: "Access Denied: You cannot promote users to Super Admin."
                });
              }

              // Case 2: Attempting to modify values of an existing Super Admin profile
              if (wasSuperAdminInDb) {
                const dbSuperAdmin = existingSuperAdminMap.get(itemId);
                const isEmailChanged = item.email && item.email.toLowerCase().trim() !== dbSuperAdmin.email.toLowerCase().trim();
                const isUsernameChanged = (item.username || '').trim() !== (dbSuperAdmin.username || '').trim();
                const isRoleChanged = item.role !== "super_admin"; // trying to demote a super_admin!

                if (isEmailChanged || isUsernameChanged || isRoleChanged) {
                  return res.status(403).json({ 
                    success: false, 
                    error: "Access Denied: Only a Super Admin is allowed to modify other Super Admin profiles.",
                    message: "Access Denied: Only a Super Admin is allowed to modify other Super Admin profiles."
                  });
                }
              }
            }
          } else {
            // Fallback safe check if DB is offline/unavailable
            const containsSuperAdmin = payload.some((u: any) => u.role === "super_admin");
            if (containsSuperAdmin) {
              return res.status(403).json({ success: false, error: "Access Denied: Only a Super Admin is allowed to modify other Super Admin profiles." });
            }
          }
        } catch (e: any) {
          console.error("[MIDDLEWARE ROLE CHECK ERROR] fallback safe check:", e);
          const containsSuperAdmin = payload.some((u: any) => u.role === "super_admin");
          if (containsSuperAdmin) {
            return res.status(403).json({ success: false, error: "Access Denied: Only a Super Admin is allowed to modify other Super Admin profiles." });
          }
        }
      }
    }
  }

  next();
};

app.use("/api", verifyTokenMiddleware);

const PORT = Number(process.env.PORT || 3000);

// Hostinger/Niagahoster MySQL Configurations
const dbConfig = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || "3306"),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  connectTimeout: 8000, // 8 seconds connection timeout
};

// Lazy initialization of MySQL connection pool
let pool: mysql.Pool | null = null;
let dbInitialized = false;
let dbInitializationError: string | null = null;

function getDbPool(): mysql.Pool {
  if (!dbConfig.host || !dbConfig.database || !dbConfig.user || !dbConfig.password) {
    throw new Error(
      "Database credentials (DB_HOST, DB_NAME, DB_USER, or DB_PASSWORD) are not fully configured in your environment variables (.env)."
    );
  }
  if (!pool) {
    pool = mysql.createPool({
      ...dbConfig,
      waitForConnections: true,
      connectionLimit: 15,
      queueLimit: 0,
    });
  }
  return pool;
}

// Helper to safely parse JSON strings
function parseJSON(str: any, fallback: any) {
  if (typeof str !== 'string') return str || fallback;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

// RELATIONAL ENTITY SCHEMA MAPPING & ADAPTERS
const TABLE_MAPPING: Record<string, {
  table: string;
  columns: string[];
  mapToDb: (item: any) => any;
  mapFromDb: (row: any) => any;
}> = {
  companies: {
    table: 'companies',
    columns: ['id', 'parent_id', 'name', 'code', 'industry_type', 'address', 'is_active', 'created_at'],
    mapToDb: (item) => ({ 
      id: Number(item.id),
      parent_id: item.parent_id ? Number(item.parent_id) : null,
      name: item.name || '',
      code: item.code || '',
      industry_type: item.industry_type || 'other',
      address: item.address || '',
      is_active: item.is_active === false ? 0 : 1,
      created_at: item.created_at || new Date().toISOString()
    }),
    mapFromDb: (row) => ({ ...row, parent_id: row.parent_id || null, is_active: Boolean(row.is_active) })
  },
  users: {
    table: 'users',
    columns: ['id', 'company_id', 'name', 'username', 'email', 'role', 'phone', 'is_active', 'login_attempts', 'locked_until', 'last_login_at', 'password_changed_at', 'password', 'verification_token', 'token_expires_at', 'created_by', 'created_at', 'active_sessions', 'allowed_menus'],
    mapToDb: (item) => ({ 
      id: Number(item.id),
      company_id: Number(item.company_id),
      name: item.name || '',
      username: item.username || null,
      email: item.email || '',
      role: item.role || 'site_user',
      phone: item.phone || null,
      is_active: item.is_active === false ? 0 : 1,
      login_attempts: Number(item.login_attempts ?? 0),
      locked_until: item.locked_until || null,
      last_login_at: item.last_login_at || null,
      password_changed_at: item.password_changed_at || null,
      password: item.password || null,
      verification_token: item.verification_token || null,
      token_expires_at: item.token_expires_at || null,
      created_by: item.created_by ? Number(item.created_by) : null,
      created_at: item.created_at || new Date().toISOString(),
      active_sessions: item.active_sessions ? JSON.stringify(item.active_sessions) : null,
      allowed_menus: item.allowed_menus ? JSON.stringify(item.allowed_menus) : null
    }),
    mapFromDb: (row) => {
      let parsedSessions = [];
      try {
         parsedSessions = row.active_sessions ? JSON.parse(row.active_sessions) : [];
      } catch (e) { }
      let parsedMenus = null;
      try {
         parsedMenus = row.allowed_menus ? JSON.parse(row.allowed_menus) : null;
      } catch (e) { }
      return { 
        ...row, 
        is_active: Boolean(row.is_active),
        username: row.username || null,
        verification_token: row.verification_token || null,
        token_expires_at: row.token_expires_at || null,
        active_sessions: parsedSessions,
        allowed_menus: parsedMenus,
        password: "$OMITTED$"
      };
    }
  },
  wearLimits: {
    table: 'wear_limits',
    columns: ['id', 'site_id', 'tyre_size', 'pattern', 'wear_limit_rtd', 'warning_rtd', 'effective_date', 'notes'],
    mapToDb: (item) => ({
      id: item.id ? Number(item.id) : null,
      site_id: Number(item.site_id),
      tyre_size: item.tyre_size || '',
      pattern: item.pattern || null,
      wear_limit_rtd: Number(item.wear_limit_rtd ?? 0),
      warning_rtd: Number(item.warning_rtd ?? 0),
      effective_date: item.effective_date || new Date().toISOString(),
      notes: item.notes || null
    }),
    mapFromDb: (row) => row
  },
  equipment: {
    table: 'equipment',
    columns: ['id', 'site_id', 'unit_number', 'unit_type', 'brand', 'model', 'year', 'tyre_count', 'position_prefix', 'lifetime_tracking', 'current_km', 'current_hm', 'status', 'notes', 'created_by', 'created_at', 'active_head_id', 'paired_head_km', 'paired_head_hm', 'total_offset_km', 'total_offset_hm', 'is_archived'],
    mapToDb: (item) => ({ 
      id: Number(item.id),
      site_id: Number(item.site_id),
      unit_number: item.unit_number || '',
      unit_type: item.unit_type || 'Other',
      brand: item.brand || '',
      model: item.model || '',
      year: item.year ? Number(item.year) : null,
      tyre_count: Number(item.tyre_count ?? 6),
      position_prefix: item.position_prefix || 'H',
      lifetime_tracking: Array.isArray(item.lifetime_tracking) ? JSON.stringify(item.lifetime_tracking) : String(item.lifetime_tracking || "[]"),
      current_km: Number(item.current_km ?? 0),
      current_hm: Number(item.current_hm ?? 0),
      status: item.status || 'ACTIVE',
      notes: item.notes || null,
      created_by: Number(item.created_by ?? 1),
      created_at: item.created_at || new Date().toISOString(),
      active_head_id: item.active_head_id ? Number(item.active_head_id) : null,
      paired_head_km: item.paired_head_km !== undefined ? Number(item.paired_head_km) : null,
      paired_head_hm: item.paired_head_hm !== undefined ? Number(item.paired_head_hm) : null,
      total_offset_km: Number(item.total_offset_km ?? 0),
      total_offset_hm: Number(item.total_offset_hm ?? 0),
      is_archived: item.is_archived ? 1 : 0
    }),
    mapFromDb: (row) => ({ 
      ...row, 
      lifetime_tracking: parseJSON(row.lifetime_tracking, []),
      total_offset_km: Number(row.total_offset_km ?? 0),
      total_offset_hm: Number(row.total_offset_hm ?? 0),
      is_archived: Boolean(row.is_archived)
    })
  },
  equipmentMeterResets: {
    table: 'equipment_meter_resets',
    columns: ['id', 'equipment_id', 'reset_type', 'last_physical_value', 'new_physical_value', 'reset_date', 'reason', 'changed_by'],
    mapToDb: (item) => ({
      id: item.id ? Number(item.id) : null,
      equipment_id: Number(item.equipment_id),
      reset_type: item.reset_type || 'KM',
      last_physical_value: Number(item.last_physical_value ?? 0),
      new_physical_value: Number(item.new_physical_value ?? 0),
      reset_date: item.reset_date || new Date().toISOString(),
      reason: item.reason || null,
      changed_by: Number(item.changed_by ?? 1)
    }),
    mapFromDb: (row) => row
  },
  tyres: {
    table: 'tyres',
    columns: ['serial_number', 'size', 'manufacture', 'pattern', 'type', 'otd', 'rtd_1', 'rtd_2', 'rtd_3', 'purchase_date', 'condition', 'company_id', 'site_id', 'status', 'notes', 'created_by', 'created_at', 'purchase_cost', 'accumulated_km_prior', 'accumulated_hm_prior', 'is_archived'],
    mapToDb: (item) => ({
      serial_number: item.serial_number || '',
      size: item.size || '',
      manufacture: item.manufacture || '',
      pattern: item.pattern || '',
      type: item.type || 'Radial',
      otd: Number(item.otd ?? 0),
      rtd_1: Number(item.rtd_1 ?? 0),
      rtd_2: item.rtd_2 !== undefined ? Number(item.rtd_2) : null,
      rtd_3: item.rtd_3 !== undefined ? Number(item.rtd_3) : null,
      purchase_date: item.purchase_date || new Date().toISOString(),
      condition: item.condition || 'NEW',
      company_id: Number(item.company_id),
      site_id: Number(item.site_id),
      status: item.status || 'STOCK',
      notes: item.notes || null,
      created_by: Number(item.created_by ?? 1),
      created_at: item.created_at || new Date().toISOString(),
      purchase_cost: item.purchase_cost !== undefined ? Number(item.purchase_cost) : null,
      accumulated_km_prior: item.accumulated_km_prior !== undefined ? Number(item.accumulated_km_prior) : null,
      accumulated_hm_prior: item.accumulated_hm_prior !== undefined ? Number(item.accumulated_hm_prior) : null,
      is_archived: item.is_archived ? 1 : 0
    }),
    mapFromDb: (row) => ({ ...row, is_archived: Boolean(row.is_archived) })
  },
  mountings: {
    table: 'mountings',
    columns: ['id', 'tyre_id', 'equipment_id', 'axle_position', 'mounting_date', 'hm_at_mounting', 'km_at_mounting', 'cold_inflation_pressure', 'mounted_by', 'notes', 'is_archived'],
    mapToDb: (item) => ({
      id: Number(item.id),
      tyre_id: item.tyre_id || '',
      equipment_id: Number(item.equipment_id),
      axle_position: item.axle_position || '',
      mounting_date: item.mounting_date || new Date().toISOString(),
      hm_at_mounting: item.hm_at_mounting !== undefined ? Number(item.hm_at_mounting) : null,
      km_at_mounting: item.km_at_mounting !== undefined ? Number(item.km_at_mounting) : null,
      cold_inflation_pressure: Number(item.cold_inflation_pressure ?? 0),
      mounted_by: Number(item.mounted_by ?? 1),
      notes: item.notes || null,
      is_archived: item.is_archived ? 1 : 0
    }),
    mapFromDb: (row) => ({ ...row, is_archived: Boolean(row.is_archived) })
  },
  inspections: {
    table: 'inspections',
    columns: ['id', 'tyre_id', 'mounting_id', 'inspection_date', 'rtd_1', 'rtd_2', 'rtd_3', 'inflation_pressure', 'recommended_pressure', 'visual_condition', 'damage_type', 'hm_at_inspection', 'inspected_by', 'photo_path', 'notes', 'is_archived'],
    mapToDb: (item) => ({
      id: Number(item.id),
      tyre_id: item.tyre_id || '',
      mounting_id: Number(item.mounting_id),
      inspection_date: item.inspection_date || new Date().toISOString(),
      rtd_1: Number(item.rtd_1 ?? 0),
      rtd_2: item.rtd_2 !== undefined ? Number(item.rtd_2) : null,
      rtd_3: item.rtd_3 !== undefined ? Number(item.rtd_3) : null,
      inflation_pressure: Number(item.inflation_pressure ?? 0),
      recommended_pressure: Number(item.recommended_pressure ?? 0),
      visual_condition: item.visual_condition || 'GOOD',
      damage_type: item.damage_type || null,
      hm_at_inspection: item.hm_at_inspection !== undefined ? Number(item.hm_at_inspection) : null,
      inspected_by: Number(item.inspected_by ?? 1),
      photo_path: item.photo_path || null,
      notes: item.notes || null,
      is_archived: item.is_archived ? 1 : 0
    }),
    mapFromDb: (row) => ({ ...row, is_archived: Boolean(row.is_archived) })
  },
  repairs: {
    table: 'repairs',
    columns: ['id', 'tyre_id', 'repair_type', 'damage_description', 'repair_date_in', 'repair_date_out', 'repair_vendor', 'repair_cost', 'rtd_after_repair', 'repair_status', 'photo_before', 'photo_after', 'repaired_by', 'notes', 'is_archived'],
    mapToDb: (item) => ({
      id: Number(item.id),
      tyre_id: item.tyre_id || '',
      repair_type: item.repair_type || 'PUNCTURE REPAIR',
      damage_description: item.damage_description || '',
      repair_date_in: item.repair_date_in || new Date().toISOString(),
      repair_date_out: item.repair_date_out || null,
      repair_vendor: item.repair_vendor || null,
      repair_cost: item.repair_cost !== undefined ? Number(item.repair_cost) : null,
      rtd_after_repair: item.rtd_after_repair !== undefined ? Number(item.rtd_after_repair) : null,
      repair_status: item.repair_status || 'IN PROGRESS',
      photo_before: item.photo_before || null,
      photo_after: item.photo_after || null,
      repaired_by: Number(item.repaired_by ?? 1),
      notes: item.notes || null,
      is_archived: item.is_archived ? 1 : 0
    }),
    mapFromDb: (row) => ({ ...row, is_archived: Boolean(row.is_archived) })
  },
  scrapAnalyses: {
    table: 'scrap_analyses',
    columns: ['id', 'tyre_id', 'scrap_date', 'scrap_reason', 'damage_category', 'damage_cause', 'rtd_1_final', 'rtd_2_final', 'rtd_3_final', 'total_lifetime_km', 'total_lifetime_hm', 'photo_1', 'photo_2', 'photo_3', 'claim_eligible', 'scrapped_by', 'notes', 'is_archived'],
    mapToDb: (item) => ({
      id: Number(item.id),
      tyre_id: item.tyre_id || '',
      scrap_date: item.scrap_date || new Date().toISOString(),
      scrap_reason: item.scrap_reason || '',
      damage_category: item.damage_category || 'Other',
      damage_cause: item.damage_cause || '',
      rtd_1_final: Number(item.rtd_1_final ?? 0),
      rtd_2_final: item.rtd_2_final !== undefined ? Number(item.rtd_2_final) : null,
      rtd_3_final: item.rtd_3_final !== undefined ? Number(item.rtd_3_final) : null,
      total_lifetime_km: Number(item.total_lifetime_km ?? 0),
      total_lifetime_hm: Number(item.total_lifetime_hm ?? 0),
      photo_1: item.photo_1 || '',
      photo_2: item.photo_2 || null,
      photo_3: item.photo_3 || null,
      claim_eligible: item.claim_eligible ? 1 : 0,
      scrapped_by: Number(item.scrapped_by ?? 1),
      notes: item.notes || null,
      is_archived: item.is_archived ? 1 : 0
    }),
    mapFromDb: (row) => ({ ...row, claim_eligible: Boolean(row.claim_eligible), is_archived: Boolean(row.is_archived) })
  },
  productionLogs: {
    table: 'production_logs',
    columns: ['id', 'date', 'equipment_id', 'unit_number', 'load_ton', 'distance_pp_km', 'total_pp', 'total_production_ton', 'total_distance_km', 'mounted_tyres', 'tyre_count', 'site_id', 'is_archived'],
    mapToDb: (item) => ({
      id: Number(item.id),
      date: item.date || new Date().toISOString(),
      equipment_id: Number(item.equipment_id),
      unit_number: item.unit_number || '',
      load_ton: Number(item.load_ton ?? 0),
      distance_pp_km: Number(item.distance_pp_km ?? 0),
      total_pp: Number(item.total_pp ?? 0),
      total_production_ton: Number(item.total_production_ton ?? 0),
      total_distance_km: Number(item.total_distance_km ?? 0),
      mounted_tyres: Array.isArray(item.mounted_tyres) ? JSON.stringify(item.mounted_tyres) : String(item.mounted_tyres || "[]"),
      tyre_count: Number(item.tyre_count ?? 6),
      site_id: Number(item.site_id),
      is_archived: item.is_archived ? 1 : 0
    }),
    mapFromDb: (row) => ({ 
      ...row, 
      mounted_tyres: parseJSON(row.mounted_tyres, []),
      is_archived: Boolean(row.is_archived)
    })
  },
  priceList: {
    table: 'price_list',
    columns: ['id', 'site_id', 'tyre_size', 'brand', 'type', 'price', 'pattern', 'otd'],
    mapToDb: (item) => ({
      id: Number(item.id),
      site_id: Number(item.site_id ?? 1),
      tyre_size: item.tyre_size || '',
      brand: item.brand || '',
      type: item.type || '',
      price: Number(item.price ?? 0),
      pattern: item.pattern || null,
      otd: item.otd !== undefined && item.otd !== null ? Number(item.otd) : null
    }),
    mapFromDb: (row) => ({
      ...row,
      id: Number(row.id),
      site_id: Number(row.site_id ?? 1),
      price: Number(row.price ?? 0),
      otd: row.otd !== undefined && row.otd !== null ? Number(row.otd) : undefined,
      pattern: row.pattern || undefined
    })
  },
  auditLogs: {
    table: 'audit_logs',
    columns: ['id', 'user_id', 'user_name', 'company_id', 'action', 'target_type', 'target_id', 'old_value', 'new_value', 'ip_address', 'created_at'],
    mapToDb: (item) => ({
      id: Number(item.id),
      user_id: item.user_id ? Number(item.user_id) : null,
      user_name: item.user_name || 'System',
      company_id: item.company_id ? Number(item.company_id) : null,
      action: item.action || '',
      target_type: item.target_type || '',
      target_id: String(item.target_id || ''),
      old_value: item.old_value || null,
      new_value: item.new_value || null,
      ip_address: item.ip_address || '127.0.0.1',
      created_at: item.created_at || new Date().toISOString()
    }),
    mapFromDb: (row) => row
  },
  tkphLogs: {
    table: 'tkph_logs',
    columns: ['id', 'date', 'equipment_id', 'unit_number', 'load_tyre_empty_kg', 'load_tyre_loaded_kg', 'round_trip_dist_km', 'cycles_per_shift', 'shift_hours', 'mean_tyre_load_ton', 'avg_speed_kmh', 'result_tkph', 'max_tyre_tkph_rating', 'status', 'site_id', 'is_archived'],
    mapToDb: (item) => ({
      id: Number(item.id),
      date: item.date || new Date().toISOString(),
      equipment_id: Number(item.equipment_id),
      unit_number: item.unit_number || '',
      load_tyre_empty_kg: Number(item.load_tyre_empty_kg ?? 0),
      load_tyre_loaded_kg: Number(item.load_tyre_loaded_kg ?? 0),
      round_trip_dist_km: Number(item.round_trip_dist_km ?? 0),
      cycles_per_shift: Number(item.cycles_per_shift ?? 0),
      shift_hours: Number(item.shift_hours ?? 0),
      mean_tyre_load_ton: Number(item.mean_tyre_load_ton ?? 0),
      avg_speed_kmh: Number(item.avg_speed_kmh ?? 0),
      result_tkph: Number(item.result_tkph ?? 0),
      max_tyre_tkph_rating: Number(item.max_tyre_tkph_rating ?? 0),
      status: item.status || 'SAFE',
      site_id: Number(item.site_id),
      is_archived: item.is_archived ? 1 : 0
    }),
    mapFromDb: (row) => ({ ...row, is_archived: Boolean(row.is_archived) })
  },
  sizes: {
    table: 'sizes',
    columns: ['name'],
    mapToDb: (item) => (typeof item === 'string' ? { name: item } : { name: item.name }),
    mapFromDb: (row) => row.name
  },
  brands: {
    table: 'brands',
    columns: ['name'],
    mapToDb: (item) => (typeof item === 'string' ? { name: item } : { name: item.name }),
    mapFromDb: (row) => row.name
  },
  patterns: {
    table: 'patterns',
    columns: ['name'],
    mapToDb: (item) => (typeof item === 'string' ? { name: item } : { name: item.name }),
    mapFromDb: (row) => row.name
  },
  scrapGuides: {
    table: 'scrap_guides',
    columns: ['id', 'company_id', 'scrap_code', 'category', 'definition'],
    mapToDb: (item) => ({
      id: Number(item.id) || null,
      company_id: Number(item.company_id),
      scrap_code: item.scrap_code || '',
      category: item.category || 'Operational',
      definition: item.definition || ''
    }),
    mapFromDb: (row) => row
  }
};

// Helper to safely create an index if it does not already exist with precise column mapping
async function createIndexSafely(connection: any, tableName: string, indexName: string, columnsSql: string) {
  try {
    const [rows]: any = await connection.query(`
      SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ?
      LIMIT 1
    `, [dbConfig.database, tableName, indexName]);
    
    if (rows && rows.length === 0) {
      console.log(`[INDEX AUTO-SETUP] Creating index '${indexName}' on table '${tableName}'(${columnsSql})...`);
      await connection.query(`CREATE INDEX \`${indexName}\` ON \`${tableName}\` (${columnsSql})`);
    }
  } catch (error: any) {
    console.warn(`[INDEX AUTO-SETUP WARNING] Skipping index '${indexName}' on table '${tableName}':`, error?.message);
  }
}

// Helper to safely add a column if it does not already exist
async function addColumnSafely(connection: any, tableName: string, columnName: string, sqlDefinition: string) {
  try {
    const [rows]: any = await connection.query(`
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?
      LIMIT 1
    `, [dbConfig.database, tableName, columnName]);
    
    if (rows && rows.length === 0) {
      console.log(`[COLUMN AUTO-SETUP] Adding column '${columnName}' to table '${tableName}'...`);
      await connection.query(`ALTER TABLE \`${tableName}\` ADD COLUMN \`${columnName}\` ${sqlDefinition}`);
    }
  } catch (error: any) {
    console.warn(`[COLUMN AUTO-SETUP WARNING] Skipping column '${columnName}' on table '${tableName}':`, error?.message);
  }
}

// Check database connection and run relational schema auto-migrations
async function checkAndInitializeDb() {
  if (dbInitialized) return true;
  try {
    const currentPool = getDbPool();
    // Test connection
    const connection = await currentPool.getConnection();
    console.log("Connected to MySQL Database: " + dbConfig.host);

    // Check if we need to upgrade schema from INT to BIGINT
    const [tables]: any = await connection.query("SHOW TABLES LIKE 'audit_logs'");
    if (tables && tables.length > 0) {
      const [columns]: any = await connection.query("SHOW COLUMNS FROM audit_logs LIKE 'id'");
      if (columns && columns.length > 0 && columns[0].Type.toLowerCase().startsWith('int')) {
        console.log("Upgrading database schema from legacy INT to professional BIGINT using ALTER TABLE...");
        await connection.query("SET FOREIGN_KEY_CHECKS = 0;");
        const alterStatements = [
          "ALTER TABLE companies MODIFY COLUMN id BIGINT",
          "ALTER TABLE companies MODIFY COLUMN parent_id BIGINT",
          "ALTER TABLE users MODIFY COLUMN id BIGINT",
          "ALTER TABLE users MODIFY COLUMN company_id BIGINT",
          "ALTER TABLE users MODIFY COLUMN created_by BIGINT",
          "ALTER TABLE wear_limits MODIFY COLUMN id BIGINT AUTO_INCREMENT",
          "ALTER TABLE wear_limits MODIFY COLUMN site_id BIGINT",
          "ALTER TABLE equipment MODIFY COLUMN id BIGINT",
          "ALTER TABLE equipment MODIFY COLUMN site_id BIGINT",
          "ALTER TABLE equipment_meter_resets MODIFY COLUMN id BIGINT AUTO_INCREMENT",
          "ALTER TABLE equipment_meter_resets MODIFY COLUMN equipment_id BIGINT",
          "ALTER TABLE mountings MODIFY COLUMN id BIGINT",
          "ALTER TABLE mountings MODIFY COLUMN equipment_id BIGINT",
          "ALTER TABLE inspections MODIFY COLUMN id BIGINT",
          "ALTER TABLE inspections MODIFY COLUMN mounting_id BIGINT",
          "ALTER TABLE repairs MODIFY COLUMN id BIGINT",
          "ALTER TABLE scrap_analyses MODIFY COLUMN id BIGINT",
          "ALTER TABLE production_logs MODIFY COLUMN id BIGINT",
          "ALTER TABLE production_logs MODIFY COLUMN equipment_id BIGINT",
          "ALTER TABLE price_list MODIFY COLUMN id BIGINT",
          "ALTER TABLE audit_logs MODIFY COLUMN id BIGINT",
          "ALTER TABLE audit_logs MODIFY COLUMN user_id BIGINT",
          "ALTER TABLE audit_logs MODIFY COLUMN company_id BIGINT",
          "ALTER TABLE tkph_logs MODIFY COLUMN id BIGINT",
          "ALTER TABLE tkph_logs MODIFY COLUMN equipment_id BIGINT"
        ];
        for (const statement of alterStatements) {
          try {
            await connection.query(statement);
          } catch (e: any) {
            console.warn(`[ALTER SCHEMA WARNING] Failed statement '${statement}':`, e?.message);
          }
        }
        await connection.query("SET FOREIGN_KEY_CHECKS = 1;");
      }
    }

    // Turn off FKey safeguards for initialization updates
    await connection.query("SET FOREIGN_KEY_CHECKS = 0;");

    // Create legacy fallback key-value store first
    await connection.query(`
      CREATE TABLE IF NOT EXISTS tms_store (
        data_key VARCHAR(100) PRIMARY KEY,
        data_value LONGTEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 1. Create companies
    await connection.query(`
      CREATE TABLE IF NOT EXISTS companies (
        id BIGINT PRIMARY KEY,
        parent_id BIGINT NULL,
        name VARCHAR(255) NOT NULL,
        code VARCHAR(50) NOT NULL,
        industry_type VARCHAR(50) NOT NULL,
        address TEXT NOT NULL,
        is_active TINYINT NOT NULL DEFAULT 1,
        created_at VARCHAR(100) NOT NULL,
        FOREIGN KEY (parent_id) REFERENCES companies(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 2. Create users
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id BIGINT PRIMARY KEY,
        company_id BIGINT NOT NULL,
        name VARCHAR(255) NOT NULL,
        username VARCHAR(150) NULL UNIQUE,
        email VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL,
        phone VARCHAR(50) NULL,
        is_active TINYINT NOT NULL DEFAULT 1,
        login_attempts INT NOT NULL DEFAULT 0,
        locked_until VARCHAR(100) NULL,
        last_login_at VARCHAR(100) NULL,
        password_changed_at VARCHAR(100) NULL,
        password VARCHAR(255) NULL,
        verification_token VARCHAR(255) NULL,
        token_expires_at VARCHAR(100) NULL,
        created_by BIGINT NULL,
        created_at VARCHAR(100) NOT NULL,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Run dynamic migrations to ensure existing tables get these columns
    await addColumnSafely(connection, 'users', 'username', 'VARCHAR(150) NULL UNIQUE');
    await addColumnSafely(connection, 'users', 'verification_token', 'VARCHAR(255) NULL');
    await addColumnSafely(connection, 'users', 'token_expires_at', 'VARCHAR(100) NULL');
    await addColumnSafely(connection, 'users', 'active_sessions', 'TEXT NULL');
    await addColumnSafely(connection, 'users', 'allowed_menus', 'TEXT NULL');

    // 3. Create wearLimits
    await connection.query(`
      CREATE TABLE IF NOT EXISTS wear_limits (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        site_id BIGINT NOT NULL,
        tyre_size VARCHAR(50) NOT NULL,
        pattern VARCHAR(100) NULL,
        wear_limit_rtd DOUBLE NOT NULL,
        warning_rtd DOUBLE NOT NULL,
        effective_date VARCHAR(100) NOT NULL,
        notes TEXT NULL,
        FOREIGN KEY (site_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 4. Create equipment
    await connection.query(`
      CREATE TABLE IF NOT EXISTS equipment (
        id BIGINT PRIMARY KEY,
        site_id BIGINT NOT NULL,
        unit_number VARCHAR(100) NOT NULL,
        unit_type VARCHAR(100) NOT NULL,
        brand VARCHAR(100) NOT NULL,
        model VARCHAR(100) NOT NULL,
        year INT NULL,
        tyre_count INT NOT NULL,
        position_prefix VARCHAR(10) NOT NULL,
        lifetime_tracking VARCHAR(255) NOT NULL,
        current_km DOUBLE NOT NULL DEFAULT 0,
        current_hm DOUBLE NOT NULL DEFAULT 0,
        status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
        notes TEXT NULL,
        created_by BIGINT NOT NULL,
        created_at VARCHAR(100) NOT NULL,
        active_head_id BIGINT NULL,
        paired_head_km DOUBLE NULL,
        paired_head_hm DOUBLE NULL,
        total_offset_km DOUBLE NOT NULL DEFAULT 0,
        total_offset_hm DOUBLE NOT NULL DEFAULT 0,
        FOREIGN KEY (site_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Safe migrations for equipment offsets
    await addColumnSafely(connection, 'equipment', 'total_offset_km', 'DOUBLE NOT NULL DEFAULT 0');
    await addColumnSafely(connection, 'equipment', 'total_offset_hm', 'DOUBLE NOT NULL DEFAULT 0');

    // Create equipment_meter_resets to track manual meter overrides
    await connection.query(`
      CREATE TABLE IF NOT EXISTS equipment_meter_resets (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        equipment_id BIGINT NOT NULL,
        reset_type VARCHAR(50) NOT NULL,
        last_physical_value DOUBLE NOT NULL,
        new_physical_value DOUBLE NOT NULL,
        reset_date VARCHAR(100) NOT NULL,
        reason TEXT NULL,
        changed_by BIGINT NOT NULL,
        FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 5. Create tyres
    await connection.query(`
      CREATE TABLE IF NOT EXISTS tyres (
        serial_number VARCHAR(100) PRIMARY KEY,
        size VARCHAR(50) NOT NULL,
        manufacture VARCHAR(100) NOT NULL,
        pattern VARCHAR(100) NOT NULL,
        type VARCHAR(50) NOT NULL,
        otd DOUBLE NOT NULL,
        rtd_1 DOUBLE NOT NULL,
        rtd_2 DOUBLE NULL,
        rtd_3 DOUBLE NULL,
        purchase_date VARCHAR(100) NOT NULL,
        \`condition\` VARCHAR(50) NOT NULL,
        company_id BIGINT NOT NULL,
        site_id BIGINT NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'STOCK',
        notes TEXT NULL,
        created_by BIGINT NOT NULL,
        created_at VARCHAR(100) NOT NULL,
        purchase_cost DOUBLE NULL,
        accumulated_km_prior DOUBLE NULL,
        accumulated_hm_prior DOUBLE NULL,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
        FOREIGN KEY (site_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 6. Create mountings
    await connection.query(`
      CREATE TABLE IF NOT EXISTS mountings (
        id BIGINT PRIMARY KEY,
        tyre_id VARCHAR(100) NOT NULL,
        equipment_id BIGINT NOT NULL,
        axle_position VARCHAR(50) NOT NULL,
        mounting_date VARCHAR(100) NOT NULL,
        hm_at_mounting DOUBLE NULL,
        km_at_mounting DOUBLE NULL,
        cold_inflation_pressure DOUBLE NOT NULL,
        mounted_by BIGINT NOT NULL,
        notes TEXT NULL,
        FOREIGN KEY (tyre_id) REFERENCES tyres(serial_number) ON DELETE CASCADE,
        FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 7. Create inspections
    await connection.query(`
      CREATE TABLE IF NOT EXISTS inspections (
        id BIGINT PRIMARY KEY,
        tyre_id VARCHAR(100) NOT NULL,
        mounting_id BIGINT NOT NULL,
        inspection_date VARCHAR(100) NOT NULL,
        rtd_1 DOUBLE NOT NULL,
        rtd_2 DOUBLE NULL,
        rtd_3 DOUBLE NULL,
        inflation_pressure DOUBLE NOT NULL,
        recommended_pressure DOUBLE NOT NULL,
        visual_condition VARCHAR(50) NOT NULL,
        damage_type VARCHAR(100) NULL,
        hm_at_inspection DOUBLE NULL,
        inspected_by BIGINT NOT NULL,
        photo_path TEXT NULL,
        notes TEXT NULL,
        FOREIGN KEY (tyre_id) REFERENCES tyres(serial_number) ON DELETE CASCADE,
        FOREIGN KEY (mounting_id) REFERENCES mountings(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 8. Create repairs
    await connection.query(`
      CREATE TABLE IF NOT EXISTS repairs (
        id BIGINT PRIMARY KEY,
        tyre_id VARCHAR(100) NOT NULL,
        repair_type VARCHAR(50) NOT NULL,
        damage_description TEXT NOT NULL,
        repair_date_in VARCHAR(100) NOT NULL,
        repair_date_out VARCHAR(100) NULL,
        repair_vendor VARCHAR(255) NULL,
        repair_cost DOUBLE NULL,
        rtd_after_repair DOUBLE NULL,
        repair_status VARCHAR(50) NOT NULL DEFAULT 'IN PROGRESS',
        photo_before TEXT NULL,
        photo_after TEXT NULL,
        repaired_by BIGINT NOT NULL,
        notes TEXT NULL,
        FOREIGN KEY (tyre_id) REFERENCES tyres(serial_number) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 9. Create scrapAnalyses
    await connection.query(`
      CREATE TABLE IF NOT EXISTS scrap_analyses (
        id BIGINT PRIMARY KEY,
        tyre_id VARCHAR(100) NOT NULL,
        scrap_date VARCHAR(100) NOT NULL,
        scrap_reason TEXT NOT NULL,
        damage_category VARCHAR(100) NOT NULL,
        damage_cause TEXT NOT NULL,
        rtd_1_final DOUBLE NOT NULL,
        rtd_2_final DOUBLE NULL,
        rtd_3_final DOUBLE NULL,
        total_lifetime_km DOUBLE NOT NULL,
        total_lifetime_hm DOUBLE NOT NULL,
        photo_1 TEXT NOT NULL,
        photo_2 TEXT NULL,
        photo_3 TEXT NULL,
        claim_eligible TINYINT NOT NULL DEFAULT 0,
        scrapped_by BIGINT NOT NULL,
        notes TEXT NULL,
        FOREIGN KEY (tyre_id) REFERENCES tyres(serial_number) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 10. Create productionLogs
    await connection.query(`
      CREATE TABLE IF NOT EXISTS production_logs (
        id BIGINT PRIMARY KEY,
        \`date\` VARCHAR(100) NOT NULL,
        equipment_id BIGINT NOT NULL,
        unit_number VARCHAR(100) NOT NULL,
        load_ton DOUBLE NOT NULL,
        distance_pp_km DOUBLE NOT NULL,
        total_pp INT NOT NULL,
        total_production_ton DOUBLE NOT NULL,
        total_distance_km DOUBLE NOT NULL,
        mounted_tyres TEXT NOT NULL,
        tyre_count INT NOT NULL,
        site_id BIGINT NOT NULL,
        FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE,
        FOREIGN KEY (site_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 11. Create priceList
    await connection.query(`
      CREATE TABLE IF NOT EXISTS price_list (
        id BIGINT PRIMARY KEY,
        site_id BIGINT NOT NULL DEFAULT 1,
        tyre_size VARCHAR(50) NOT NULL,
        brand VARCHAR(100) NOT NULL,
        \`type\` VARCHAR(50) NOT NULL,
        price DOUBLE NOT NULL,
        pattern VARCHAR(100) NULL,
        otd DOUBLE NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await addColumnSafely(connection, 'price_list', 'site_id', 'BIGINT NOT NULL DEFAULT 1');
    await addColumnSafely(connection, 'price_list', 'pattern', 'VARCHAR(100) NULL');
    await addColumnSafely(connection, 'price_list', 'otd', 'DOUBLE NULL');

    await connection.query(`
      CREATE TABLE IF NOT EXISTS scrap_guides (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        company_id BIGINT NOT NULL,
        scrap_code VARCHAR(100) NOT NULL,
        category VARCHAR(50) NOT NULL,
        definition TEXT NOT NULL,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 12. Create auditLogs
    await connection.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id BIGINT PRIMARY KEY,
        user_id BIGINT NULL,
        user_name VARCHAR(255) NOT NULL,
        company_id BIGINT NULL,
        action VARCHAR(100) NOT NULL,
        target_type VARCHAR(100) NOT NULL,
        target_id VARCHAR(100) NOT NULL,
        old_value LONGTEXT NULL,
        new_value LONGTEXT NULL,
        ip_address VARCHAR(50) NOT NULL,
        created_at VARCHAR(100) NOT NULL,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 13. Create tkphLogs
    await connection.query(`
      CREATE TABLE IF NOT EXISTS tkph_logs (
        id BIGINT PRIMARY KEY,
        \`date\` VARCHAR(100) NOT NULL,
        equipment_id BIGINT NOT NULL,
        unit_number VARCHAR(100) NOT NULL,
        load_tyre_empty_kg DOUBLE NOT NULL,
        load_tyre_loaded_kg DOUBLE NOT NULL,
        round_trip_dist_km DOUBLE NOT NULL,
        cycles_per_shift INT NOT NULL,
        shift_hours DOUBLE NOT NULL,
        mean_tyre_load_ton DOUBLE NOT NULL,
        avg_speed_kmh DOUBLE NOT NULL,
        result_tkph DOUBLE NOT NULL,
        max_tyre_tkph_rating DOUBLE NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'SAFE',
        site_id BIGINT NOT NULL,
        FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE,
        FOREIGN KEY (site_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 14. Create lookup sizes, brands, patterns
    await connection.query(`
      CREATE TABLE IF NOT EXISTS sizes (
        name VARCHAR(100) PRIMARY KEY
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    await connection.query(`
      CREATE TABLE IF NOT EXISTS brands (
        name VARCHAR(100) PRIMARY KEY
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    await connection.query(`
      CREATE TABLE IF NOT EXISTS patterns (
        name VARCHAR(100) PRIMARY KEY
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // --- DATABASE INDEXES FOR PERFORMANCE OPTIMIZATION ---
    console.log("Setting up database indexes for system performance optimization...");
    await createIndexSafely(connection, 'companies', 'idx_companies_parent', 'parent_id');
    await createIndexSafely(connection, 'users', 'idx_users_company', 'company_id');
    await createIndexSafely(connection, 'users', 'idx_users_email', 'email');
    await createIndexSafely(connection, 'wear_limits', 'idx_wear_limits_site', 'site_id');
    await createIndexSafely(connection, 'equipment', 'idx_equipment_site', 'site_id');
    await createIndexSafely(connection, 'equipment', 'idx_equipment_status', 'status');
    await createIndexSafely(connection, 'equipment', 'idx_equipment_unit', 'unit_number');
    await createIndexSafely(connection, 'tyres', 'idx_tyres_company', 'company_id');
    await createIndexSafely(connection, 'tyres', 'idx_tyres_site', 'site_id');
    await createIndexSafely(connection, 'tyres', 'idx_tyres_status', 'status');
    await createIndexSafely(connection, 'tyres', 'idx_tyres_size', 'size');
    await createIndexSafely(connection, 'tyres', 'idx_tyres_pattern', 'pattern');
    await createIndexSafely(connection, 'tyres', 'idx_tyres_type', 'type');
    await createIndexSafely(connection, 'mountings', 'idx_mountings_tyre', 'tyre_id');
    await createIndexSafely(connection, 'mountings', 'idx_mountings_equipment', 'equipment_id');
    await createIndexSafely(connection, 'inspections', 'idx_inspections_tyre', 'tyre_id');
    await createIndexSafely(connection, 'inspections', 'idx_inspections_mounting', 'mounting_id');
    await createIndexSafely(connection, 'inspections', 'idx_inspections_date', 'inspection_date');
    await createIndexSafely(connection, 'repairs', 'idx_repairs_tyre', 'tyre_id');
    await createIndexSafely(connection, 'scrap_analyses', 'idx_scrap_analyses_tyre', 'tyre_id');
    await createIndexSafely(connection, 'production_logs', 'idx_production_logs_equipment', 'equipment_id');
    await createIndexSafely(connection, 'production_logs', 'idx_production_logs_site', 'site_id');
    await createIndexSafely(connection, 'production_logs', 'idx_production_logs_date', '`date`');
    await createIndexSafely(connection, 'audit_logs', 'idx_audit_logs_company', 'company_id');
    await createIndexSafely(connection, 'audit_logs', 'idx_audit_logs_created', 'created_at');
    await createIndexSafely(connection, 'tkph_logs', 'idx_tkph_logs_equipment', 'equipment_id');
    await createIndexSafely(connection, 'tkph_logs', 'idx_tkph_logs_site', 'site_id');

    // Add is_archived columns for transaction tables for softdelete archiving
    await addColumnSafely(connection, 'mountings', 'is_archived', 'TINYINT NOT NULL DEFAULT 0');
    await addColumnSafely(connection, 'inspections', 'is_archived', 'TINYINT NOT NULL DEFAULT 0');
    await addColumnSafely(connection, 'repairs', 'is_archived', 'TINYINT NOT NULL DEFAULT 0');
    await addColumnSafely(connection, 'scrap_analyses', 'is_archived', 'TINYINT NOT NULL DEFAULT 0');

    // Add photo columns in case tables were initialized without them in old versions
    await addColumnSafely(connection, 'scrap_analyses', 'photo_1', 'TEXT NULL');
    await addColumnSafely(connection, 'scrap_analyses', 'photo_2', 'TEXT NULL');
    await addColumnSafely(connection, 'scrap_analyses', 'photo_3', 'TEXT NULL');
    await addColumnSafely(connection, 'repairs', 'photo_before', 'TEXT NULL');
    await addColumnSafely(connection, 'repairs', 'photo_after', 'TEXT NULL');

    // Add is_archived columns for master data and other data that needs to be preserved
    await addColumnSafely(connection, 'tyres', 'is_archived', 'TINYINT NOT NULL DEFAULT 0');
    await addColumnSafely(connection, 'equipment', 'is_archived', 'TINYINT NOT NULL DEFAULT 0');
    await addColumnSafely(connection, 'production_logs', 'is_archived', 'TINYINT NOT NULL DEFAULT 0');
    await addColumnSafely(connection, 'tkph_logs', 'is_archived', 'TINYINT NOT NULL DEFAULT 0');

    await connection.query("SET FOREIGN_KEY_CHECKS = 1;");

    connection.release();
    dbInitialized = true;
    dbInitializationError = null;
    return true;
  } catch (error: any) {
    const errMsg = error?.message || String(error);
    console.warn("MySQL Relational DB Initialization Warning (Fallback Mode Active):", errMsg);
    
    let innodbStatus = "";
    try {
      if (pool) {
        const testConn = await pool.getConnection();
        const [statusRows]: any = await testConn.query("SHOW ENGINE INNODB STATUS;");
        if (statusRows && statusRows.length > 0) {
          innodbStatus = statusRows[0].Status || statusRows[0].status || "";
        }
        testConn.release();
      }
    } catch (statusErr) {
      innodbStatus = "Could not fetch INNODB status: " + String(statusErr);
    }

    try {
      fs.writeFileSync('db_error.txt', `INITIALIZATION EXCEPTION FAILED:\n${error?.stack || errMsg}\n\n=== INNODB ENGINE STATUS ===\n${innodbStatus}`);
    } catch {}
    try {
      if (pool) {
        const testConn = await pool.getConnection();
        await testConn.query("SET FOREIGN_KEY_CHECKS = 1;");
        testConn.release();
      }
    } catch {}
    dbInitializationError = errMsg;
    return false;
  }
}

// Initialize on server start (non-blocking)
checkAndInitializeDb();

// Securely extract, save base64 image strings to physical files, and return the web relative path
function saveBase64ImageIfPresent(val: string): string {
  if (typeof val === "string" && val.startsWith("data:image/") && val.includes(";base64,")) {
    try {
      const matches = val.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        const ext = matches[1] === "jpeg" ? "jpg" : matches[1];
        const base64Data = matches[2];
        
        // Generate sha256 hash to keep filenames unique and deterministic per file content to avoid duplicates
        const hash = crypto.createHash("sha256").update(base64Data).digest("hex").slice(0, 16);
        const fileName = `img_${hash}_${Date.now()}.${ext}`;
        const filePath = path.join(process.cwd(), "uploads", fileName);
        
        fs.writeFileSync(filePath, Buffer.from(base64Data, "base64"));
        return `/uploads/${fileName}`;
      }
    } catch (err) {
      console.error("Failed to decode or save base64 image:", err);
    }
  }
  return val;
}

// Recursively traverse payload to convert any nested raw base64 data to relative file paths
function extractAndSaveBase64Images(obj: any): any {
  if (!obj) return obj;

  if (Array.isArray(obj)) {
    return obj.map(item => extractAndSaveBase64Images(item));
  } else if (typeof obj === "object") {
    const newObj: any = {};
    for (const key of Object.keys(obj)) {
      const val = obj[key];
      if (typeof val === "string" && val.startsWith("data:image/") && val.includes(";base64,")) {
        newObj[key] = saveBase64ImageIfPresent(val);
      } else {
        newObj[key] = extractAndSaveBase64Images(val);
      }
    }
    return newObj;
  }
  return obj;
}

// Relational Save Parser
async function saveRelationalData(key: string, items: any[]): Promise<boolean> {
  const isOk = await checkAndInitializeDb();
  if (!isOk || !pool) return false;

  const mapping = TABLE_MAPPING[key];
  if (!mapping) return false;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query("SET FOREIGN_KEY_CHECKS = 0;");

    const { table, columns, mapToDb } = mapping;

    // We no longer flush existing values (Removed DELETE FROM) to ensure safe dual-syncing without dataloss.

    const primaryKeyCol = columns[0];
    const finalItems: any[] = [];

    // 2. Perform batched transactional upsert (INSERT ... ON DUPLICATE KEY UPDATE)
    if (items && items.length > 0) {
      const placeholders = columns.map(() => '?').join(', ');
      
      const updateClauses = columns
        // We update everything on duplicate EXCEPT the primary key (usually columns[0]) to avoid index constraint errors
        .filter((_, idx) => idx !== 0) 
        .map(c => `\`${c}\`=VALUES(\`${c}\`)`).join(', ');
        
      const sql = `INSERT INTO \`${table}\` (${columns.map(c => `\`${c}\``).join(', ')}) VALUES (${placeholders}) ON DUPLICATE KEY UPDATE ${updateClauses || `\`${columns[0]}\`=\`${columns[0]}\``}`;

      // Prepare unique items list filtered by primary key to prevent duplicate index crash
      const seenPks = new Set<string>();

      for (const item of items) {
        const mapped = mapToDb(item);
        const pkValue = String(mapped[primaryKeyCol] ?? '');
        if (pkValue && seenPks.has(pkValue)) {
          console.warn(`[DUPLICATE FILTER] Skipping duplicate in '${table}': PK '${pkValue}'`);
          continue;
        }
        seenPks.add(pkValue);
        finalItems.push(mapped);
      }

      for (const mapped of finalItems) {
        const values = columns.map(col => mapped[col] !== undefined ? mapped[col] : null);
        await connection.query(sql, values);
      }
    }

    // 3. Synchronize Deletions: Remove or archive elements from the relational MySQL table that are not in the payload
    const incomingKeys = finalItems.length > 0 
      ? finalItems.map(item => item[primaryKeyCol]).filter(v => v !== null && v !== undefined && v !== "")
      : [];

    const hasArchivedCol = columns.includes('is_archived');

    if (incomingKeys.length > 0) {
      const deletePlaceholders = incomingKeys.map(() => '?').join(', ');
      if (hasArchivedCol) {
        const softDeleteSql = `UPDATE \`${table}\` SET \`is_archived\` = 1 WHERE \`${primaryKeyCol}\` NOT IN (${deletePlaceholders})`;
        await connection.query(softDeleteSql, incomingKeys);
      } else {
        const hardDeleteSql = `DELETE FROM \`${table}\` WHERE \`${primaryKeyCol}\` NOT IN (${deletePlaceholders})`;
        await connection.query(hardDeleteSql, incomingKeys);
      }
    } else {
      // The payload is empty - either fresh clean or cleared entirely
      if (hasArchivedCol) {
        const softDeleteAllSql = `UPDATE \`${table}\` SET \`is_archived\` = 1`;
        await connection.query(softDeleteAllSql);
      } else {
        const hardDeleteAllSql = `DELETE FROM \`${table}\``;
        await connection.query(hardDeleteAllSql);
      }
    }

    await connection.query("SET FOREIGN_KEY_CHECKS = 1;");
    await connection.commit();
    return true;
  } catch (error) {
    await connection.query("SET FOREIGN_KEY_CHECKS = 1;");
    await connection.rollback();
    console.error(`Relational Save Transaction Failure for '${key}':`, error);
    throw error;
  } finally {
    connection.release();
  }
}

// Static & Relational Data Caching Provider
interface CacheEntry {
  data: any;
  timestamp: number;
}
const apiCacheStore: Record<string, CacheEntry> = {};
// List of keys that are highly static or lookup configurations
const STATIC_CACHE_KEYS = ["sizes", "brands", "patterns", "wearLimits", "priceList", "companies"];
const CACHE_TTL_STATIC = 5 * 60 * 1000;  // 5 minutes TTL for configuration / static tables
const CACHE_TTL_DYNAMIC = 15 * 1000;     // 15 seconds Cache TTL to prevent redundant DB roundtrips for transactional tables

function invalidateCache(baseKey: string) {
  let invalidatedCount = 0;
  for (const storeKey in apiCacheStore) {
    if (storeKey === baseKey || storeKey.startsWith(`${baseKey}_`)) {
      delete apiCacheStore[storeKey];
      invalidatedCount++;
    }
  }
  if (invalidatedCount > 0) {
    console.log(`[CACHE INVALIDATE] Successfully invalidated ${invalidatedCount} cache variation(s) for base key: ${baseKey}`);
  }
}

// REST API ROUTES

// Endpoint to process physical vehicle odometer resets (virtual offsets)
app.post("/api/equipment/reset-meter", async (req, res) => {
  const { equipment_id, reset_type, last_physical_value, new_physical_value, reason, changed_by } = req.body;

  if (!equipment_id || !reset_type || last_physical_value === undefined || new_physical_value === undefined) {
    return res.status(400).json({ success: false, error: "Parameter tidak lengkap (equipment_id, reset_type, last_physical_value, new_physical_value diperlukan)" });
  }

  const isConnected = await checkAndInitializeDb();
  if (!isConnected || !pool) {
    return res.status(200).json({ success: false, error: "MySQL database is not connected.", fallback: true });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Fetch current equipment data
    const [eqRows]: any = await connection.query("SELECT total_offset_km, total_offset_hm, current_km, current_hm FROM equipment WHERE id = ?", [equipment_id]);
    if (eqRows.length === 0) {
      connection.release();
      return res.status(404).json({ success: false, error: "Unit Truk tidak ditemukan" });
    }

    const eq = eqRows[0];
    const old_offset_km = Number(eq.total_offset_km ?? 0);
    const old_offset_hm = Number(eq.total_offset_hm ?? 0);

    let new_offset_km = old_offset_km;
    let new_offset_hm = old_offset_hm;
    let updated_physical_km = Number(eq.current_km ?? 0);
    let updated_physical_hm = Number(eq.current_hm ?? 0);

    // Difference = prior physical value - replacement physical value (usually 0)
    const diffValue = Number(last_physical_value) - Number(new_physical_value);

    if (reset_type === 'KM') {
      new_offset_km = old_offset_km + diffValue;
      updated_physical_km = Number(new_physical_value);
    } else if (reset_type === 'HM') {
      new_offset_hm = old_offset_hm + diffValue;
      updated_physical_hm = Number(new_physical_value);
    } else {
      connection.release();
      return res.status(400).json({ success: false, error: "Tipe reset tidak valid (harus KM atau HM)" });
    }

    // 2. Update equipment offsets and physical current meters
    await connection.query(
      "UPDATE equipment SET total_offset_km = ?, total_offset_hm = ?, current_km = ?, current_hm = ? WHERE id = ?",
      [new_offset_km, new_offset_hm, updated_physical_km, updated_physical_hm, equipment_id]
    );

    // 3. Log the action inside equipment_meter_resets
    const reset_date = new Date().toISOString();
    await connection.query(
      "INSERT INTO equipment_meter_resets (equipment_id, reset_type, last_physical_value, new_physical_value, reset_date, reason, changed_by) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [equipment_id, reset_type, Number(last_physical_value), Number(new_physical_value), reset_date, reason || null, changed_by ? Number(changed_by) : 1]
    );

    // 4. Invalidate API caching to ensure active state refresh
    invalidateCache('equipment');
    invalidateCache('equipmentMeterResets');

    // 5. Build dynamic dual-write backup sync for tms_store
    const [allEqRows]: any = await connection.query("SELECT * FROM equipment");
    const mappedEq = allEqRows.map((r: any) => TABLE_MAPPING.equipment.mapFromDb(r));
    const serialized = JSON.stringify(mappedEq);
    await connection.query(
      "INSERT INTO tms_store (data_key, data_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE data_value = ?",
      ['equipment', serialized, serialized]
    );

    await connection.commit();
    connection.release();

    return res.json({ 
      success: true, 
      message: "Reset meter virtual berhasil diproses",
      total_offset_km: new_offset_km,
      total_offset_hm: new_offset_hm
    });
  } catch (err: any) {
    await connection.rollback();
    connection.release();
    console.error("Critical error in reset-meter API:", err);
    return res.status(500).json({ success: false, error: err?.message || "Internal server error" });
  }
});

// 1. Get database connectivity and individual relational table counts
app.get("/api/db-status", async (req, res) => {
  const isConnected = await checkAndInitializeDb();
  const summary: Record<string, number> = {};
  
  if (isConnected && pool) {
    try {
      for (const key of Object.keys(TABLE_MAPPING)) {
        const mapping = TABLE_MAPPING[key];
        const [rows]: any = await pool.query(`SELECT COUNT(*) as count FROM \`${mapping.table}\``);
        summary[key] = rows[0]?.count || 0;
      }
    } catch (e) {
      console.error("Error querying summary weights:", e);
    }
  }

  res.json({
    status: isConnected ? "connected" : "error",
    config: {
      host: dbConfig.host,
      database: dbConfig.database,
      username: dbConfig.user,
      port: dbConfig.port
    },
    error: dbInitializationError,
    tableSummary: summary,
    instructions: {
      title: "Konfigurasi Relasional MySQL hPanel Selesai!",
      steps: [
        "Seluruh 15 tabel entitas relasional telah dimigrasi secara otomatis.",
        "Kompatibilitas dual-write dengan tms_store dipertahankan secara dinamis.",
        "Mengakses menu 'Master Attributes' & 'Transactions' akan menyinkronisasikan baris data ke database Anda."
      ]
    }
  });
});

// Proxy Image Uploads to external Hostinger PHP handler to fully bypass browser CORS policies
app.post("/api/proxy-upload", async (req, res) => {
  const { photo, hostingerUploadUrl, hostingerSecret } = req.body;
  
  if (!photo || !hostingerUploadUrl || !hostingerSecret) {
    return res.status(400).json({ 
      success: false, 
      error: "Missing required parameters: photo, hostingerUploadUrl, or hostingerSecret" 
    });
  }

  try {
    const matches = photo.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      return res.status(400).json({ 
        success: false, 
        error: "Format foto tidak didukung. Harus berupa data URI Base64." 
      });
    }

    const ext = matches[1];
    const mimeType = `image/${ext === 'jpg' ? 'jpeg' : ext}`;
    const base64Data = matches[2];
    const buffer = Buffer.from(base64Data, "base64");

    // Convert to web Blob and create FormData
    const blob = new Blob([buffer], { type: mimeType });
    const formData = new FormData();
    formData.append("photo", blob, `upload_${Date.now()}.${ext === 'jpeg' ? 'jpg' : ext}`);
    formData.append("secret", hostingerSecret);

    console.log(`[PROXY UPLOAD] Relay photo upload fetch to Hostinger URL: ${hostingerUploadUrl}`);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000); // 20s network timeout

    const fetchResponse = await fetch(hostingerUploadUrl, {
      method: "POST",
      headers: {
        "X-Upload-Secret": hostingerSecret
      },
      body: formData,
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!fetchResponse.ok) {
      const textError = await fetchResponse.text();
      console.error(`[PROXY UPLOAD] Hostinger server returned status: ${fetchResponse.status}, body: ${textError}`);
      return res.status(502).json({ 
        success: false, 
        error: `Server Hostinger merespon dengan status error HTTP ${fetchResponse.status}` 
      });
    }

    const resJson: any = await fetchResponse.json();
    return res.json(resJson);
  } catch (err: any) {
    console.error("[PROXY UPLOAD] Error proxying upload to Hostinger:", err);
    let errorMsg = err.message || "Gagal menghubungi server Hostinger.";
    if (err.name === 'AbortError') {
      errorMsg = "Koneksi timeout. Server Hostinger terlalu lama memproses foto.";
    }
    return res.status(500).json({ 
      success: false, 
      error: errorMsg 
    });
  }
});

// Logo Storage API routes
app.get("/api/logo", async (req, res) => {
  const isConnected = await checkAndInitializeDb();
  if (!isConnected || !pool) return res.json({ success: true, logoText: 'TMS-WEB', logoUrl: '', logoIcon: 'ShieldCheck' }); // Default values if DB fails
  
  try {
    const [rows]: any = await pool.query("SELECT data_value FROM tms_store WHERE data_key = 'app_logo'");
    if (rows.length > 0) {
      return res.json({ success: true, ...parseJSON(rows[0].data_value, {}) });
    }
    return res.json({ success: true, logoText: 'TMS-WEB', logoUrl: '', logoIcon: 'ShieldCheck' });
  } catch (e) {
    return res.json({ success: true, logoText: 'TMS-WEB', logoUrl: '', logoIcon: 'ShieldCheck' });
  }
});

app.post("/api/logo", async (req, res) => {
  let { logoText, logoUrl, logoIcon } = req.body;
  const isConnected = await checkAndInitializeDb();
  if (!isConnected || !pool) return res.status(500).json({ success: false, error: "Database not connected" });
  
  try {
    if (logoUrl) {
      try {
        logoUrl = saveBase64ImageIfPresent(logoUrl);
      } catch (err) {
        console.error("Error offline extracting logo base64 image:", err);
      }
    }

    const data = JSON.stringify({ logoText, logoUrl, logoIcon });
    await pool.query(
      "INSERT INTO tms_store (data_key, data_value) VALUES ('app_logo', ?) ON DUPLICATE KEY UPDATE data_value = ?",
      [data, data]
    );
    return res.json({ success: true });
  } catch (e) {
    return res.status(500).json({ success: false, error: "Failed to save logo" });
  }
});

const ADMIN_TABLES = [
  { key: 'users', table: 'users', label: 'Pengguna (Users)' },
  { key: 'companies', table: 'companies', label: 'Perusahaan (Companies)' },
  { key: 'workOrders', table: 'tms_store', label: 'Surat Perintah Kerja (SPK / Work Order)' },
  { key: 'tyres', table: 'tyres', label: 'Ban (Tyres)' },
  { key: 'equipment', table: 'equipment', label: 'Alat Berat (Equipment)' },
  { key: 'mountings', table: 'mountings', label: 'Pemasangan Ban (Mountings)' },
  { key: 'inspections', table: 'inspections', label: 'Inspeksi Ban (Inspections)' },
  { key: 'repairs', table: 'repairs', label: 'Perbaikan Ban (Repairs)' },
  { key: 'scrapAnalyses', table: 'scrap_analyses', label: 'Analisis Ban Afkir (Scrap)' },
  { key: 'productionLogs', table: 'production_logs', label: 'Log Produksi (Production)' },
  { key: 'tkphLogs', table: 'tkph_logs', label: 'Log TKPH (TKPH)' },
  { key: 'auditLogs', table: 'audit_logs', label: 'Audit Trail Logs' },
  { key: 'wearLimits', table: 'wear_limits', label: 'Batas Keausan (Wear Limits)' },
  { key: 'priceList', table: 'price_list', label: 'Daftar Harga (Price List)' },
  { key: 'sizes', table: 'sizes', label: 'Ukuran Ban (Sizes)' },
  { key: 'brands', table: 'brands', label: 'Merek Ban (Brands)' },
  { key: 'patterns', table: 'patterns', label: 'Pola Kembangan (Patterns)' },
  { key: 'equipmentMeterResets', table: 'equipment_meter_resets', label: 'Odometer Resets' }
];

// Secure Admin DB Stats
app.get("/api/admin/db-stats", async (req, res) => {
  const isConnected = await checkAndInitializeDb();
  if (!isConnected || !pool) {
    return res.status(200).json({ success: false, error: "Database MySQL tidak terhubung." });
  }

  try {
    const stats: Record<string, number> = {};
    for (const item of ADMIN_TABLES) {
      try {
        if (item.table === 'tms_store') {
          const [rows]: any = await pool.query("SELECT data_value FROM tms_store WHERE data_key = ?", [item.key]);
          if (rows && rows[0]) {
            try {
              const parsed = JSON.parse(rows[0].data_value);
              stats[item.key] = Array.isArray(parsed) ? parsed.length : 1;
            } catch {
              stats[item.key] = 1;
            }
          } else {
            stats[item.key] = 0;
          }
        } else {
          const [rows]: any = await pool.query(`SELECT COUNT(*) as count FROM \`${item.table}\``);
          stats[item.key] = rows && rows[0] ? rows[0].count : 0;
        }
      } catch (err) {
        stats[item.key] = 0;
      }
    }

    let tmsStoreCount = 0;
    try {
      const [rows]: any = await pool.query("SELECT COUNT(*) as count FROM tms_store");
      tmsStoreCount = rows && rows[0] ? rows[0].count : 0;
    } catch {}

    return res.json({
      success: true,
      stats,
      tmsStoreCount,
      tables: ADMIN_TABLES
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error?.message });
  }
});

// Secure Admin DB selective empty - DISABLE PERMANENTLY FOR SECURITY
app.post("/api/admin/db-cleanup", async (req, res) => {
  return res.status(403).json({
    success: false,
    error: "Fitur pembersihan database fisik (MySQL Purge) telah dinonaktifkan secara permanen demi keamanan integritas data."
  });
});

// 2. Fetch specific key with automated on-the-fly migration and caching fallback
app.get("/api/data/:key", async (req, res) => {
  const { key } = req.params;

  // Cache Provider optimization layer
  const now = Date.now();
  
  // Use a unique cache key that includes pagination parameters to prevent cross-contamination
  const cacheKey = `${key}_${req.query.limit || 'all'}_${req.query.page || '1'}`;
  const cached = apiCacheStore[cacheKey];
  const ttl = STATIC_CACHE_KEYS.includes(key) ? CACHE_TTL_STATIC : CACHE_TTL_DYNAMIC;
  if (cached && (now - cached.timestamp < ttl)) {
    console.log(`[CACHE HIT] Delivering cached payload for key '${cacheKey}' (Age: ${Math.round((now - cached.timestamp) / 1000)}s)`);
    return res.json({ success: true, data: cached.data, cached: true });
  }

  const isConnected = await checkAndInitializeDb();
  
  if (!isConnected || !pool) {
    return res.status(200).json({ 
      success: false, 
      error: "MySQL database is not connected. Under fallback mode.", 
      fallback: true,
      data: null 
    });
  }

  const mapping = TABLE_MAPPING[key];
  if (!mapping) {
    // Fallback directly to simple store if no relational definition exists
    try {
      const [rows]: any = await pool.query("SELECT data_value FROM tms_store WHERE data_key = ?", [key]);
      if (rows.length > 0) {
        const parsed = parseJSON(rows[0].data_value, null);
        // Cache simple store fetch
        apiCacheStore[cacheKey] = { data: parsed, timestamp: Date.now() };
        return res.json({ success: true, data: parsed });
      } else {
        return res.json({ success: true, data: null });
      }
    } catch (e: any) {
      return res.json({ success: false, error: e?.message });
    }
  }

  // Support Pagination params if requested (Backward compatible)
  const limit = req.query.limit ? Number(req.query.limit) : null;
  const page = req.query.page ? Number(req.query.page) : 1;
  const offset = limit ? (page - 1) * limit : 0;

  // Handle mapped relational tables
  try {
    const { table, mapFromDb } = mapping;
    
    let queryStr = `SELECT * FROM \`${table}\``;
    const queryParams: any[] = [];
    
    if (limit) {
      queryStr += ` LIMIT ? OFFSET ?`;
      queryParams.push(limit, offset);
    }
    
    const [rows]: any = await pool.query(queryStr, queryParams);

    if (rows && rows.length > 0) {
      // Professional relational data returning beautifully
      const formatted = rows.map((r: any) => mapFromDb(r));
      apiCacheStore[cacheKey] = { data: formatted, timestamp: Date.now() };
      return res.json({ success: true, data: formatted, source: "relational" });
    }

    // AUTO-MIGRATION IN ACTION: Mapped relational table is currently empty.
    // Let's check our fallback tms_store for previous JSON data.
    const [legacyRows]: any = await pool.query("SELECT data_value FROM tms_store WHERE data_key = ?", [key]);
    if (legacyRows && legacyRows.length > 0) {
      const parsedLegacy = parseJSON(legacyRows[0].data_value, []);
      if (Array.isArray(parsedLegacy) && parsedLegacy.length > 0) {
        console.log(`Auto migrating legacy '${key}' data to professional relational formatting...`);
        await saveRelationalData(key, parsedLegacy);
        apiCacheStore[cacheKey] = { data: parsedLegacy, timestamp: Date.now() };
        return res.json({ success: true, data: parsedLegacy, source: "auto-migration-fallback" });
      }
    }

    // Both relational and fallback are empty, return success but with empty list
    apiCacheStore[cacheKey] = { data: [], timestamp: Date.now() };
    return res.json({ success: true, data: [], message: "Table empty" });
  } catch (error: any) {
    console.error(`Fetch logic error for key '${key}':`, error);
    // If relational query has errors, try legacy tms_store as absolute safest insurance!
    try {
      const [legacyRows]: any = await pool.query("SELECT data_value FROM tms_store WHERE data_key = ?", [key]);
      if (legacyRows && legacyRows.length > 0) {
        const parsed = parseJSON(legacyRows[0].data_value, []);
        apiCacheStore[cacheKey] = { data: parsed, timestamp: Date.now() };
        return res.json({ success: true, data: parsed, warning: error?.message });
      }
    } catch {}
    
    return res.status(200).json({ 
      success: false, 
      error: error?.message || "SQL Relational Fetch Error", 
      fallback: true,
      data: null 
    });
  }
});

// 3. Save specific key to SQL Relational Tables + Dual-Write to tms_store for safety backing
app.post("/api/data/:key", async (req, res) => {
  const { key } = req.params;
  const releaseLock = await acquireLock(key);

  try {
    let payload = req.body;

    // Protect database from heavy image strings by writing base64 strings to disk
    try {
      payload = extractAndSaveBase64Images(payload);
    } catch (err) {
      console.error("Failed in automatic payload base64 images extraction:", err);
    }

    // Invalidate any existing query cache instantly on change
    invalidateCache(key);

    const isConnected = await checkAndInitializeDb();

    if (!isConnected || !pool) {
      return res.status(200).json({ 
        success: false, 
        error: "MySQL database is not connected. Saved to browser LocalStorage instead.", 
        fallback: true 
      });
    }

    // Preprocess user passwords securely with bcrypt and merge database hashes if unchanged
    if (key === 'users' && Array.isArray(payload)) {
      try {
        const [existingRows]: any = await pool.query("SELECT id, password FROM users");
        const existingPasswordMap = new Map<number, string>();
        for (const r of existingRows) {
          if (r.password) existingPasswordMap.set(Number(r.id), r.password);
        }
        
        for (const item of payload) {
          const userId = Number(item.id);
          const existingPw = existingPasswordMap.get(userId);
          
          if (!item.password || item.password === "$OMITTED$" || item.password === "$PROTECTED$") {
            item.password = existingPw || null;
          } else {
            const plainPassword = String(item.password).trim();
            if (!plainPassword.startsWith("$2a$") && !plainPassword.startsWith("$2b$") && !plainPassword.startsWith("$2y$")) {
              item.password = await bcrypt.hash(plainPassword, 10);
            }
          }
        }
      } catch (e) {
        console.error("Error preprocessing users payload with bcrypt:", e);
      }
    }

    const mapping = TABLE_MAPPING[key];
    
    // 1. Dual-Write to tms_store backup in parallel so we never lose historical client states
    const serialized = JSON.stringify(payload);
    await pool.query(
      "INSERT INTO tms_store (data_key, data_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE data_value = ?",
      [key, serialized, serialized]
    );

    // 2. Professional relational write if mapped
    if (mapping && Array.isArray(payload)) {
      await saveRelationalData(key, payload);
      return res.json({ success: true, relational: true, data_synced: payload.length });
    }

    return res.json({ success: true, backup_only: true });
  } catch (error: any) {
    console.error(`Save logic error for key '${key}':`, error);
    return res.status(200).json({ 
      success: false, 
      error: error?.message || "SQL Save Sync Error", 
      fallback: true 
    });
  } finally {
    releaseLock();
  }
});

// 4. Test on-demand connection
app.post("/api/db-test", async (req, res) => {
  const { host, port, database, user, password } = req.body;
  try {
    const testPool = mysql.createPool({
      host: host || dbConfig.host,
      port: Number(port || dbConfig.port),
      database: database || dbConfig.database,
      user: user || dbConfig.user,
      password: password || dbConfig.password,
      connectTimeout: 4000,
    });
    
    const conn = await testPool.getConnection();
    conn.release();
    await testPool.end();

    return res.json({ success: true, message: "Koneksi ke database MySQL Hostinger berhasil!" });
  } catch (err: any) {
    return res.json({ success: false, error: err?.message || String(err) });
  }
});

// Secure Backend Authentication API (OWASP compliant)
app.post("/api/auth/login", async (req, res) => {
  const { email, password, sessionId } = req.body;
  if (!email || !password) {
    return res.status(200).json({ success: false, error: "Email/Username dan Password wajib diisi!" });
  }

  const isConnected = await checkAndInitializeDb();
  if (!isConnected || !pool) {
    return res.status(200).json({ success: false, error: "Database offline. Login tidak dapat diproses." });
  }

  try {
    const term = String(email).trim().toLowerCase();
    const [rows]: any = await pool.query(
      "SELECT * FROM users WHERE LOWER(email) = ? OR LOWER(username) = ?",
      [term, term]
    );

    if (rows.length === 0) {
      return res.status(200).json({ success: false, error: "Akun tidak ditemukan. Harap periksa kembali e-mail atau username Anda." });
    }

    const user = rows[0];

    // Check if account active
    if (!user.is_active) {
      if (user.verification_token) {
        return res.status(200).json({ success: false, error: "Akun Anda belum aktif. Harap periksa e-mail Anda untuk memverifikasi pendaftaran serta menyetel username & password mandiri." });
      } else {
        return res.status(200).json({ success: false, error: "Akun Anda dinonaktifkan (Suspended). Harap hubungi administrator." });
      }
    }

    // Anti-Bruteforce lockout check
    if (user.locked_until) {
      const lockTime = new Date(user.locked_until).getTime();
      const now = Date.now();
      if (lockTime > now) {
        const diffMs = lockTime - now;
        const totalSecs = Math.ceil(diffMs / 1000);
        const mins = Math.floor(totalSecs / 60);
        const secs = totalSecs % 60;
        const countdownText = mins > 0 ? `${mins} menit ${secs} detik` : `${secs} detik`;
        return res.status(200).json({
          success: false,
          locked: true,
          error: `Akun Anda terkunci sementara demi keamanan karena 5 kali kegagalan masuk berturut-turut. Silakan coba lagi dalam ${countdownText}.`
        });
      } else {
        // Lock expired - reset attempts
        await pool.query("UPDATE users SET login_attempts = 0, locked_until = NULL WHERE id = ?", [user.id]);
        user.login_attempts = 0;
        user.locked_until = null;
      }
    }

    // Password validation - default is "admin123" if missing
    const activePassword = user.password || 'admin123';
    let isMatch = false;

    if (activePassword.startsWith("$2a$") || activePassword.startsWith("$2b$") || activePassword.startsWith("$2y$")) {
      isMatch = await bcrypt.compare(password, activePassword);
    } else {
      isMatch = password === activePassword;
      if (isMatch) {
        // Auto-hash and migrate legacy plain-text password to bcrypt instantly!
        try {
          const hashed = await bcrypt.hash(password, 10);
          await pool.query("UPDATE users SET password = ? WHERE id = ?", [hashed, user.id]);
          user.password = hashed;
          console.log(`[PASS AUTO-MIGRATION] User ID ${user.id} legacy plain-text password migrated to bcrypt format.`);
        } catch (e) {
          console.error("Failed to auto-migrate password to bcrypt:", e);
        }
      }
    }

    if (isMatch) {
      // Manage multi-device sessions
      let sessions = [];
      try {
        sessions = user.active_sessions ? JSON.parse(user.active_sessions) : [];
      } catch (e) {}

      const newSessionId = sessionId || (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2));
      sessions.push(newSessionId);
      if (sessions.length > 2) {
        sessions = sessions.slice(sessions.length - 2);
      }

      const sessionStr = JSON.stringify(sessions);
      await pool.query(
        "UPDATE users SET login_attempts = 0, locked_until = NULL, last_login_at = ?, active_sessions = ? WHERE id = ?",
        [new Date().toISOString(), sessionStr, user.id]
      );

      invalidateCache("users");

      // Build safe user profile (excluding secret password)
      const { password: pwCol, ...safeUser } = user;

      const tokenPayload = {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        name: user.name,
        company_id: user.company_id,
        sessionId: newSessionId,
        exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 hours expiry
      };

      const token = signJwt(tokenPayload);

      res.cookie("tms_session_token", token, {
        httpOnly: true,
        secure: false, // development containers use standard HTTP under reverse proxies
        path: "/",
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
      });

      return res.status(200).json({
        success: true,
        user: {
          ...safeUser,
          is_active: true,
          active_sessions: sessions,
          allowed_menus: user.allowed_menus ? JSON.parse(user.allowed_menus) : null
        },
        sessionId: newSessionId,
        token: token
      });
    } else {
      // Handle login failure count and anti-bruteforce lock triggers
      const attempts = (user.login_attempts || 0) + 1;
      let lockedUntilTime: string | null = null;
      let errMsg = `Kata sandi salah. Sisa percobaan: ${5 - attempts} kali sebelum terkunci.`;

      if (attempts >= 5) {
        lockedUntilTime = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        errMsg = "Kata sandi salah. Anda telah melampaui batas percobaan masuk berturut-turut. Akun Anda telah terkunci selama 15 menit demi keamanan.";
        await pool.query(
          "UPDATE users SET login_attempts = ?, locked_until = ? WHERE id = ?",
          [attempts, lockedUntilTime, user.id]
        );
      } else {
        await pool.query(
          "UPDATE users SET login_attempts = ? WHERE id = ?",
          [attempts, user.id]
        );
      }

      invalidateCache("users");

      return res.status(200).json({
        success: false,
        locked: attempts >= 5,
        error: errMsg,
        attempts,
        locked_until: lockedUntilTime
      });
    }
  } catch (error: any) {
    console.error("Secure login API failure:", error);
    return res.status(200).json({ success: false, error: "Gagal memproses autentikasi peladen." });
  }
});

// 5. Register operator with e-mail verification token and nodemailer invite
app.post("/api/auth/register-operator", async (req, res) => {
  const { id, company_id, name, email, role, phone, created_by } = req.body;
  if (!email || !name) {
    return res.status(200).json({ success: false, error: "Nama dan Email wajib diisi." });
  }

  const isConnected = await checkAndInitializeDb();
  if (!isConnected || !pool) {
    return res.status(200).json({ 
      success: false, 
      error: "Database offline. Pendaftaran operator membutuhkan koneksi MySQL aktif." 
    });
  }

  try {
    const token = crypto.randomBytes(32).toString('hex');
    const tokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    // Check duplicate email
    const [existing]: any = await pool.query("SELECT id FROM users WHERE LOWER(email) = ?", [email.toLowerCase().trim()]);
    if (existing && existing.length > 0) {
      return res.status(200).json({ success: false, error: `Email '${email}' sudah digunakan pengguna lain.` });
    }

    const userId = id ? Number(id) : Math.floor(Math.random() * 100000000);
    const createdAt = new Date().toISOString();

    // Ensure company_id exists in companies table (self-healing relational safeguard)
    const [compCheck]: any = await pool.query("SELECT id FROM companies WHERE id = ?", [Number(company_id)]);
    if (!compCheck || compCheck.length === 0) {
      console.log(`[SELF-HEALING] Company ID ${company_id} not found in relational table. Querying backup...`);
      const [legacyComp]: any = await pool.query("SELECT data_value FROM tms_store WHERE data_key = 'companies'");
      let compToInsert = null;
      if (legacyComp && legacyComp.length > 0) {
        try {
          const parsedLegacy = JSON.parse(legacyComp[0].data_value);
          if (Array.isArray(parsedLegacy)) {
            compToInsert = parsedLegacy.find((c: any) => Number(c.id) === Number(company_id));
          }
        } catch (e) {
          console.error("Failed parsing legacy companies", e);
        }
      }
      
      if (compToInsert) {
        await pool.query(
          `INSERT INTO companies (id, parent_id, name, code, industry_type, address, is_active, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            Number(compToInsert.id),
            compToInsert.parent_id ? Number(compToInsert.parent_id) : null,
            compToInsert.name || "Afiliasi Unit Auto-Created",
            compToInsert.code || "UNIT-AUTO",
            compToInsert.industry_type || "mining",
            compToInsert.address || "Kantor Cabang",
            compToInsert.is_active ? 1 : 0,
            compToInsert.created_at || new Date().toISOString()
          ]
        );
        console.log(`[SELF-HEALING] Auto-restored missing company ID ${company_id} to MySQL to prevent FK failure.`);
      } else {
        await pool.query(
          `INSERT INTO companies (id, parent_id, name, code, industry_type, address, is_active, created_at)
           VALUES (?, NULL, ?, ?, 'mining', 'Auto-created Placeholder', 1, ?)`,
          [
            Number(company_id),
            `Afiliasi Unit #${company_id}`,
            `UNIT-${company_id}`,
            new Date().toISOString()
          ]
        );
        console.log(`[SELF-HEALING] Created fallback placeholder company ID ${company_id} to satisfy users FK constraint.`);
      }
      invalidateCache("companies");
    }

    // Insert user with status is_active = 0
    await pool.query(
      `INSERT INTO users (id, company_id, name, email, role, phone, is_active, verification_token, token_expires_at, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`,
      [userId, Number(company_id), name, email.toLowerCase().trim(), role, phone || null, token, tokenExpiresAt, created_by ? Number(created_by) : null, createdAt]
    );

    invalidateCache("users");

    // Re-sync tms_store representation
    const [allUsersRows]: any = await pool.query("SELECT * FROM users");
    const mappedUsers = allUsersRows.map((r: any) => TABLE_MAPPING.users.mapFromDb(r));
    await pool.query(
      "INSERT INTO tms_store (data_key, data_value) VALUES ('users', ?) ON DUPLICATE KEY UPDATE data_value = ?",
      [JSON.stringify(mappedUsers), JSON.stringify(mappedUsers)]
    );

    // Get Origin for link construction
    let origin = process.env.APP_URL || req.get("origin") || req.get("referer") || "";
    if (origin) {
      try {
        const url = new URL(origin);
        origin = url.origin;
      } catch (e) {
        origin = "";
      }
    }
    if (!origin) {
      const proto = req.headers["x-forwarded-proto"] || req.protocol;
      const host = req.headers["x-forwarded-host"] || req.get("host");
      origin = `${proto}://${host}`;
    }
    if (origin.endsWith("/")) {
      origin = origin.substring(0, origin.length - 1);
    }
    const setupLink = `${origin}/setup-password?token=${token}`;

    // Mailer configuration
    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_PASS;

    if (!emailUser || !emailPass) {
      console.warn("[SMTP CONFIG CHECK] EMAIL_USER and EMAIL_PASS are not configured in system environment variables. Invitation email dispatch skipped.");
      return res.json({ 
        success: true, 
        message: "Akun operator berhasil didaftarkan! Namun, e-mail verifikasi tidak dapat dikirim karena SMTP belum dikonfigurasi.",
        email_not_sent: true,
        user: {
          id: userId,
          company_id: Number(company_id),
          name,
          email: email.toLowerCase().trim(),
          role,
          is_active: 0,
          verification_token: token,
          token_expires_at: tokenExpiresAt
        }
      });
    }

    let emailHost = process.env.EMAIL_HOST || "smtp.gmail.com";
    emailHost = emailHost.trim();
    // Replace any leading protocols or slashes like http://, https://, smtp://, smtps://, or //
    emailHost = emailHost.replace(/^(?:[a-zA-Z]+:)?\/\/+/i, "");
    // Remove any trailing slashes/paths just in case
    emailHost = emailHost.split("/")[0];

    if (emailHost.toLowerCase() === "gmail.com" || emailHost.toLowerCase() === "smtp.gmail.com") {
      emailHost = "smtp.gmail.com";
    }

    const emailPort = Number(process.env.EMAIL_PORT || 465);
    const secure = emailPort === 465;

    const transporter = nodemailer.createTransport({
      host: emailHost,
      port: emailPort,
      secure: secure,
      auth: {
        user: emailUser,
        pass: emailPass,
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    const mailOptions = {
      from: `"VrindoLink Management System" <${emailUser}>`,
      to: email,
      subject: "Konfirmasi Registrasi Operator & Setup Sandi - VrindoLink",
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e2e8f0; border-radius: 12px; color: #1e293b; background-color: #ffffff;">
          <h2 style="color: #0284c7; border-bottom: 2px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 20px;">Pembuatan Akun Operator VrindoLink</h2>
          <p>Halo, <strong>${name}</strong>,</p>
          <p>Anda telah terdaftar sebagai operator dengan peran <strong>${role.replace('_', ' ').toUpperCase()}</strong> di platform <strong>VrindoLink - Tyre Management System</strong>.</p>
          <p>Silakan klik tombol di bawah ini untuk mengonfirmasi akun Anda serta membuat <strong>Username</strong> dan <strong>Password</strong> pribadi Anda:</p>
          
          <div style="text-align: center; margin: 35px 0;">
            <a href="${setupLink}" style="background-color: #0284c7; color: white; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 14px; display: inline-block; box-shadow: 0 4px 6px rgba(2, 132, 199, 0.2);">
              Setup Akun & Kata Sandi Mandiri
            </a>
          </div>

          <p style="font-size: 11px; color: #64748b; background-color: #f8fafc; padding: 12px; border-radius: 6px; border: 1px dashed #cbd5e1; font-family: sans-serif;">
            Link di atas berlaku selama <strong>24 jam</strong>. Jika link tidak dapat diklik, silakan salin URL berikut ke alamat browser Anda:<br/>
            <span style="font-family: monospace; word-break: break-all; color: #0284c7; display: block; margin-top: 5px;">${setupLink}</span>
          </p>

          <footer style="margin-top: 35px; border-top: 1px solid #e2e8f0; padding-top: 15px; font-size: 11px; color: #94a3b8; text-align: center;">
            <p>Email ini dikirim secara otomatis oleh VrindoLink IT Security. Jangan membalas email ini.</p>
            <p>© 2026 VrindoLink. Seluruh hak cipta dilindungi.</p>
          </footer>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log(`[EMAIL COMPLETED] Invitation email successfully sent to: ${email}`);

    return res.json({ 
      success: true, 
      message: "Akun operator berhasil didaftarkan dan e-mail verifikasi berhasil dikirim!",
      user: {
        id: userId,
        company_id: Number(company_id),
        name,
        email: email.toLowerCase().trim(),
        role,
        is_active: 0,
        verification_token: token,
        token_expires_at: tokenExpiresAt
      }
    });

  } catch (error: any) {
    console.error("Error registering operator email:", error);
    return res.status(200).json({ success: false, error: `Gagal mengirim email: ${error?.message || 'SMTP Error. Harap cek kredensial email Anda.'}` });
  }
});

// Endpoint to resend invitation setup email for existing user
app.post("/api/auth/resend-invite", async (req, res) => {
  const { userId } = req.body;
  if (!userId) {
    return res.status(400).json({ success: false, error: "userId diperlukan." });
  }

  const isConnected = await checkAndInitializeDb();
  if (!isConnected || !pool) {
    return res.status(200).json({ success: false, error: "Database offline. Gagal menghubungi database." });
  }

  try {
    const [users]: any = await pool.query("SELECT * FROM users WHERE id = ?", [Number(userId)]);
    if (!users || users.length === 0) {
      return res.status(444).json({ success: false, error: "Pengguna tidak ditemukan." });
    }

    const user = users[0];
    const token = crypto.randomBytes(32).toString('hex');
    const tokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    // Update token
    await pool.query(
      "UPDATE users SET verification_token = ?, token_expires_at = ? WHERE id = ?",
      [token, tokenExpiresAt, Number(userId)]
    );

    invalidateCache("users");

    // Re-sync tms_store representation
    const [allUsersRows]: any = await pool.query("SELECT * FROM users");
    const mappedUsers = allUsersRows.map((r: any) => TABLE_MAPPING.users.mapFromDb(r));
    await pool.query(
      "INSERT INTO tms_store (data_key, data_value) VALUES ('users', ?) ON DUPLICATE KEY UPDATE data_value = ?",
      [JSON.stringify(mappedUsers), JSON.stringify(mappedUsers)]
    );

    // Get Origin for link construction
    let origin = process.env.APP_URL || req.get("origin") || req.get("referer") || "";
    if (origin) {
      try {
        const url = new URL(origin);
        origin = url.origin;
      } catch (e) {
        origin = "";
      }
    }
    if (!origin) {
      const proto = req.headers["x-forwarded-proto"] || req.protocol;
      const host = req.headers["x-forwarded-host"] || req.get("host");
      origin = `${proto}://${host}`;
    }
    if (origin.endsWith("/")) {
      origin = origin.substring(0, origin.length - 1);
    }
    const setupLink = `${origin}/setup-password?token=${token}`;

    // Mailer configuration
    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_PASS;

    if (!emailUser || !emailPass) {
      console.warn("[SMTP CONFIG CHECK] EMAIL_USER and EMAIL_PASS are not configured in system environment variables. Invitation email dispatch skipped.");
      return res.json({ 
        success: true, 
        message: "Link undangan berhasil diperbarui secara lokal! Namun, email tidak dapat dikirim karena SMTP belum dikonfigurasi. Silakan salin tautan undangan secara manual di dashboard pengguna.",
        setupLink
      });
    }

    let emailHost = process.env.EMAIL_HOST || "smtp.gmail.com";
    emailHost = emailHost.trim();
    emailHost = emailHost.replace(/^(?:[a-zA-Z]+:)?\/\/+/i, "");
    emailHost = emailHost.split("/")[0];

    if (emailHost.toLowerCase() === "gmail.com" || emailHost.toLowerCase() === "smtp.gmail.com") {
      emailHost = "smtp.gmail.com";
    }

    const emailPort = Number(process.env.EMAIL_PORT || 465);
    const secure = emailPort === 465;

    const transporter = nodemailer.createTransport({
      host: emailHost,
      port: emailPort,
      secure: secure,
      auth: {
        user: emailUser,
        pass: emailPass,
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    const mailOptions = {
      from: `"VrindoLink Management System" <${emailUser}>`,
      to: user.email,
      subject: "Ulangi Konfirmasi Registrasi & Setup Sandi - VrindoLink",
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e2e8f0; border-radius: 12px; color: #1e293b; background-color: #ffffff;">
          <h2 style="color: #0284c7; border-bottom: 2px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 20px;">Kirim Ulang Setup Akun VrindoLink</h2>
          <p>Halo, <strong>${user.name}</strong>,</p>
          <p>Kami mengirim ulang e-mail undangan registrasi Anda sebagai operator di platform <strong>VrindoLink - Tyre Management System</strong>.</p>
          <p>Silakan klik tombol di bawah ini untuk memulai setup <strong>Username</strong> dan <strong>Password</strong> pribadi Anda:</p>
          
          <div style="text-align: center; margin: 35px 0;">
            <a href="${setupLink}" style="background-color: #0284c7; color: white; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 14px; display: inline-block; box-shadow: 0 4px 6px rgba(2, 132, 199, 0.2);">
              Setup Akun & Kata Sandi Mandiri
            </a>
          </div>

          <p style="font-size: 11px; color: #64748b; background-color: #f8fafc; padding: 12px; border-radius: 6px; border: 1px dashed #cbd5e1; font-family: sans-serif;">
            Link di atas berlaku selama <strong>24 jam</strong>. Jika link tidak dapat diklik, silakan salin URL berikut ke alamat browser Anda:<br/>
            <span style="font-family: monospace; word-break: break-all; color: #0284c7; display: block; margin-top: 5px;">${setupLink}</span>
          </p>

          <footer style="margin-top: 35px; border-top: 1px solid #e2e8f0; padding-top: 15px; font-size: 11px; color: #94a3b8; text-align: center;">
            <p>Email ini dikirim secara otomatis oleh VrindoLink IT Security. Jangan membalas email ini.</p>
            <p>© 2026 VrindoLink. Seluruh hak cipta dilindungi.</p>
          </footer>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log(`[RESEND EMAIL SUCCESS] Successfully resent setup invitation email to: ${user.email}`);

    return res.json({ success: true, message: "Email undangan berhasil dikirim ulang!", setupLink });
  } catch (error: any) {
    console.error("Error resending setup invitation email:", error);
    return res.status(200).json({ success: false, error: `Gagal mengirim ulang email: ${error?.message || 'SMTP Error.'}` });
  }
});

// 6. Verify and Setup username & password mandiri
app.post("/api/auth/verify-setup-password", async (req, res) => {
  const { token, username, password } = req.body;
  if (!token || !username || !password) {
    return res.status(200).json({ success: false, error: "Token verifikasi, username, dan password wajib diisi." });
  }

  const isConnected = await checkAndInitializeDb();
  if (!isConnected || !pool) {
    return res.status(200).json({ success: false, error: "Database offline. Gagal menghubungi database." });
  }

  try {
    // Check if token exists
    const [users]: any = await pool.query("SELECT * FROM users WHERE verification_token = ?", [token]);
    if (!users || users.length === 0) {
      return res.status(200).json({ success: false, error: "Tautan konfirmasi tidak valid atau telah digunakan sebelumnya." });
    }

    const targetUser = users[0];
    
    // Check expiration
    if (targetUser.token_expires_at) {
      const expires = new Date(targetUser.token_expires_at);
      if (Date.now() > expires.getTime()) {
        return res.status(200).json({ success: false, error: "Tautan konfirmasi Anda telah kedaluwarsa (Batas waktu 24 jam). Silakan minta Administrator mengirim ulang undangan." });
      }
    }

    // Check duplicate username (unique check)
    const [dupUser]: any = await pool.query("SELECT id FROM users WHERE LOWER(username) = ?", [username.toLowerCase().trim()]);
    if (dupUser && dupUser.length > 0) {
      return res.status(200).json({ success: false, error: `Username '${username}' sudah digunakan pengguna lain. Silakan pilih username lain.` });
    }

    // Hash password securely with bcrypt before saving to DB
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update username, password, active state, and purge invitation tokens
    await pool.query(
      `UPDATE users 
       SET username = ?, password = ?, is_active = 1, verification_token = NULL, token_expires_at = NULL, password_changed_at = ? 
       WHERE id = ?`,
      [username.trim(), hashedPassword, new Date().toISOString(), targetUser.id]
    );

    invalidateCache("users");

    // Dual-write sync update
    const [allUsersRows]: any = await pool.query("SELECT * FROM users");
    const mappedUsers = allUsersRows.map((r: any) => TABLE_MAPPING.users.mapFromDb(r));
    await pool.query(
      "INSERT INTO tms_store (data_key, data_value) VALUES ('users', ?) ON DUPLICATE KEY UPDATE data_value = ?",
      [JSON.stringify(mappedUsers), JSON.stringify(mappedUsers)]
    );

    console.log(`[USER SETUP COMPLETED] User id ${targetUser.id} (${username}) has activated their account.`);

    return res.json({ 
      success: true, 
      message: "Akun Anda berhasil divalidasi dan diaktifkan! Silakan melakukan login.",
      user: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email,
        username: username.trim(),
        role: targetUser.role,
        is_active: 1
      }
    });

  } catch (error: any) {
    console.error("Setup password exception:", error);
    return res.status(200).json({ success: false, error: error?.message || "Internal password setup error." });
  }
});

// Catatan & Dokumentasi Endpoints
const notesFilePath = path.join(process.cwd(), "docs", "notes.json");

app.get("/api/notes", async (req, res) => {
  try {
    if (fs.existsSync(notesFilePath)) {
      const content = await fs.promises.readFile(notesFilePath, "utf8");
      return res.json({ success: true, data: JSON.parse(content) });
    }
    const defaultData = [
      {
        id: "dashboard",
        title: "Dashboard & Overview",
        content: "# Dashboard Analytics\n\nMenampilkan ringkasan metrik ban aktif, status persentase keausan, peringatan dini (early warning) untuk ban yang mendekati wear limit, serta distribusi ban di berbagai site."
      },
      {
        id: "master-data",
        title: "Manajemen Master Data",
        content: "# Manajemen Master Data\n\nModul ini adalah pusat pengaturan data dasar yang dibutuhkan agar sistem berjalan:\n\n- **Perusahaan / Site**: Struktur organisasi dan lokasi operasional.\n- **Users**: Manajemen role akses (Super Admin, Company Admin, Planner, Tyreman).\n- **Equipment**: Data unit kendaraan/alat berat, tipe as roda, dan tracking odometer/HM.\n- **Tyres**: Inventori ban dengan serial number, ukuran, brand, dan pattern."
      },
      {
        id: "transaksi",
        title: "Transaksi Operasional",
        content: "# Transaksi (Mount / Demount)\n\nModul ini mencatat aktivitas pergerakan fisik ban:\n\n- **Mounting**: Pemasangan ban dari gudang ke unit (axle tertentu).\n- **Demounting**: Pelepasan ban dari unit dengan pencatatan sisa alur (RTD).\n- **Surat Perintah Kerja (SPK)**: Instrumen dokumen untuk penugasan ke Tyreman sebelum fisik ban dipasang/dilepas di lapangan."
      },
      {
        id: "trailer",
        title: "Manajemen Trailer / Gandengan",
        content: "# Manajemen Trailer\n\nSistem pencatatan bongkar-pasang kepala truk (Prime Mover) dengan ekor gandengan (Trailer). Modul ini menyesuaikan beban matriks ban berdasarkan beban kombo yang sedang berjalan."
      },
      {
        id: "monitoring",
        title: "Inspeksi & Pemantauan",
        content: "# Inspeksi Rutin\n\nPencatatan ketebalan tapak (RTD) secara berkala (misal mingguan/bulanan). Sistem akan memantau batas keausan (Wear Limit) dan akan memicu status `OVERDUE` atau memberi peringatan dini jika ban perlu segera dilepas."
      },
      {
        id: "reporting",
        title: "Laporan & Analisis",
        content: "# Laporan & Analitik Biaya\n\nMenyajikan berbagai data olahan untuk pengambilan keputusan:\n\n- **Forecast**: Perkiraan jumlah kebutuhan ban berdasarkan tren keausan bulanan.\n- **Estimasi Biaya (CPK/CPH)**: Analisis Cost Per Kilometer atau Cost Per Hour masing-masing merk dan pattern.\n- **Performa Umur Ban**: Evaluasi ketahanan ban hingga mencapai batas akhir pakai (Scrap)."
      },
      {
        id: "system",
        title: "Sistem & Security",
        content: "# Sistem & Audit\n\n- **Log Audit**: Rekam jejak seluruh aktivitas kritis pengguna (CRUD) demi keamanan data.\n- **Sinkronisasi Migrasi**: Memungkinkan pemindahan ban secara aman antar site yang terdaftar di aplikasi."
      }
    ];
    return res.json({ success: true, data: defaultData });
  } catch (error: any) {
    console.error("Failed to read notes:", error);
    return res.status(500).json({ success: false, error: "Failed to read notes." });
  }
});

app.post("/api/notes", async (req, res) => {
  try {
    const { data } = req.body;
    if (!data || !Array.isArray(data)) {
      return res.status(400).json({ success: false, error: "Invalid data format." });
    }
    
    const docsDir = path.dirname(notesFilePath);
    if (!fs.existsSync(docsDir)) {
      await fs.promises.mkdir(docsDir, { recursive: true });
    }
    
    await fs.promises.writeFile(notesFilePath, JSON.stringify(data, null, 2), "utf8");
    return res.json({ success: true, message: "Notes updated successfully." });
  } catch (error: any) {
    console.error("Failed to write notes:", error);
    return res.status(500).json({ success: false, error: "Failed to write notes." });
  }
});

// VITE MIDDLEWARE SETUP FOR DEV/PROD
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
