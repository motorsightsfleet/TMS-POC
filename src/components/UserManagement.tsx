/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User, Company, Role } from '../types';
import { Users, Plus, ShieldAlert, Key, UserCheck, UserX, Mail, Phone, Building2, Copy, Check, Info, AlertTriangle, CheckCircle2, Pencil, Trash2 } from 'lucide-react';

interface UserManagementProps {
  users: User[];
  companies: Company[];
  currentUser: User;
  onAddUser: (u: any, sendInvite?: boolean) => void;
  onUpdateUser: (u: User) => void;
  onDeleteUser?: (id: number) => void;
  onAddCompany?: (comp: Omit<Company, 'id' | 'created_at'> & { id?: number; created_at?: string }) => void;
}

export const ALL_MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard KPI', category: 'DASHBOARD & ANALISIS' },
  { id: 'forecast', label: 'Forecast & Planning', category: 'DASHBOARD & ANALISIS' },
  { id: 'costs', label: 'Dashboard Cost Report', category: 'DASHBOARD & ANALISIS' },
  { id: 'perform', label: 'Perform Lifetime Ban', category: 'DASHBOARD & ANALISIS' },
  { id: 'history', label: 'Timeline & History SN', category: 'DASHBOARD & ANALISIS' },
  { id: 'inspection_monitoring', label: 'Inspeksi & Monitoring RTD', category: 'DASHBOARD & ANALISIS' },
  { id: 'prod_cost_dashboard', label: 'Dashboard Analisis Ton/KM', category: 'DASHBOARD & ANALISIS' },
  { id: 'scrap_dashboard', label: 'Dashboard Analisis Scrap', category: 'DASHBOARD & ANALISIS' },
  { id: 'budget', label: 'Budget Monitoring', category: 'DASHBOARD & ANALISIS' },
  { id: 'companies', label: 'Perusahaan & Site', category: 'STRUKTUR & ASET MASTER' },
  { id: 'users', label: 'Manajemen User', category: 'STRUKTUR & ASET MASTER' },
  { id: 'equipment', label: 'Master Unit (Equipment)', category: 'STRUKTUR & ASET MASTER' },
  { id: 'tyres', label: 'Registrasi Ban (Tyre)', category: 'STRUKTUR & ASET MASTER' },
  { id: 'scrap_guide', label: 'Master Kerusakan Scrap', category: 'STRUKTUR & ASET MASTER' },
  { id: 'transactions', label: 'Transaksi Operasional', category: 'OPERASIONAL & TRANSAKSI' },
  { id: 'trailers', label: 'Swap Ekor / Trailer', category: 'OPERASIONAL & TRANSAKSI' },
  { id: 'production', label: 'Pencatatan Ton / KM', category: 'OPERASIONAL & TRANSAKSI' },
  { id: 'tkph', label: 'Kalkulasi & Batas TKPH', category: 'OPERASIONAL & TRANSAKSI' },
  { id: 'migration', label: 'Migrasi Aset Site', category: 'OPERASIONAL & TRANSAKSI' },
  { id: 'audit', label: 'Audit Log & Keamanan', category: 'AUDIT & DOKUMEN TEKNIS' },
  { id: 'user_kpi', label: 'KPI & Aktivitas User', category: 'AUDIT & DOKUMEN TEKNIS' },
  { id: 'prd', label: 'PRD Dokumen Aplikasi', category: 'AUDIT & DOKUMEN TEKNIS' },
  { id: 'erd', label: 'ERD Skema Relasi', category: 'AUDIT & DOKUMEN TEKNIS' },
  { id: 'notes', label: 'Catatan & Dokumentasi', category: 'AUDIT & DOKUMEN TEKNIS' }
];

export const getDefaultMenusForRole = (role: Role): string[] => {
  const super_admin_menus = [
    'dashboard', 'forecast', 'costs', 'perform', 'history', 'inspection_monitoring', 
    'prod_cost_dashboard', 'scrap_dashboard', 'budget', 'companies', 'users', 
    'equipment', 'tyres', 'scrap_guide', 'transactions', 'trailers', 'production', 'tkph', 
    'migration', 'audit', 'user_kpi', 'prd', 'erd', 'notes'
  ];
  if (role === 'super_admin') return super_admin_menus;
  if (role === 'company_admin') {
    return super_admin_menus.filter(m => m !== 'prd' && m !== 'notes' && m !== 'erd');
  }
  if (role === 'site_admin') {
    return super_admin_menus.filter(m => !['prd', 'notes', 'erd', 'companies', 'migration', 'audit'].includes(m));
  }
  // site_user
  const company_admin_only = ['budget', 'companies', 'users', 'migration', 'audit', 'user_kpi', 'erd'];
  return super_admin_menus.filter(m => m !== 'prd' && m !== 'notes' && m !== 'erd' && !company_admin_only.includes(m));
};

export default function UserManagement({
  users,
  companies,
  currentUser,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  onAddCompany
}: UserManagementProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Role>('site_user');
  const [companyId, setCompanyId] = useState<string>('');
  const [sendInvite, setSendInvite] = useState(true);
  const [manualDate, setManualDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  // Edit user state hooks
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editRole, setEditRole] = useState<Role>('site_user');
  const [editCompanyId, setEditCompanyId] = useState<string>('');
  const [editAllowedMenus, setEditAllowedMenus] = useState<string[]>([]);
  const [editLoginAttempts, setEditLoginAttempts] = useState<number>(0);
  const [editLockedUntil, setEditLockedUntil] = useState<string | null>(null);

  // Delete user confirmation dialog state hooks
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  // Custom Modal feedback states
  const [inviteStatus, setInviteStatus] = useState<'idle' | 'sending' | 'success' | 'failed'>('idle');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteSuccessMsg, setInviteSuccessMsg] = useState<string | null>(null);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [resendingUserId, setResendingUserId] = useState<number | null>(null);

  // Inline dynamic company/branch creator states
  const [showAddCompanyForm, setShowAddCompanyForm] = useState(false);
  const [newCompName, setNewCompName] = useState('');
  const [newCompCode, setNewCompCode] = useState('');
  const [newCompLevel, setNewCompLevel] = useState<'HO' | 'SITE'>('SITE');
  const [newCompParentId, setNewCompParentId] = useState<string>('');

  const [filterRole, setFilterRole] = useState<string>('all');
  const [filterActive, setFilterActive] = useState<string>('all');

  const isSuper = currentUser.role === 'super_admin';
  const isCompanyAdmin = currentUser.role === 'company_admin';
  const isSiteAdmin = currentUser.role === 'site_admin';
  const targetHoldingId = isCompanyAdmin ? currentUser.company_id : null;

  // Get users within current admin's scope (Section 4.1 & 4.2 data isolation)
  const finalUsers = users.filter((u) => {
    if (isSuper) return true;
    if (u.role === 'super_admin') return false; // Company admins/site users cannot see super admins
    if (isCompanyAdmin) {
      // Company Admin sees all users belonging to their parent holding and its sites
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
    return u.id === currentUser.id; // Site user can only see themselves
  });

  // Apply filters on the list
  const filteredUsers = finalUsers.filter((u) => {
    const roleMatch = filterRole === 'all' || u.role === filterRole;
    const activeMatch =
      filterActive === 'all' ||
      (filterActive === '1' && u.is_active) ||
      (filterActive === '0' && !u.is_active);
    return roleMatch && activeMatch;
  });

  // Get allowed companies to assign user based on admin scope
  const getAllowedCompaniesToAssign = () => {
    if (isSuper) return companies;
    if (isCompanyAdmin) {
      // Can assign to their parent holding or child sites
      return companies.filter((c) => c.id === currentUser.company_id || c.parent_id === currentUser.company_id);
    }
    if (isSiteAdmin) {
      return companies.filter((c) => c.id === currentUser.company_id);
    }
    return [companies.find((c) => c.id === currentUser.company_id)].filter((x): x is Company => x !== undefined);
  };

  const allowedCompanies = getAllowedCompaniesToAssign();

  const handleCopyLink = () => {
    if (!generatedLink) return;
    navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegisterOfflineFallback = () => {
    onAddUser({
      company_id: Number(companyId),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone || undefined,
      role,
      is_active: true,
      created_by: currentUser.id,
      created_at: new Date(manualDate).toISOString()
    }, false);

    // Reset fields
    setName('');
    setEmail('');
    setPhone('');
    setRole('site_user');
    setCompanyId('');
    setManualDate(new Date().toISOString().split('T')[0]);
    setSendInvite(true);
    setInviteStatus('idle');
    setShowAddForm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !companyId) {
      alert('Nama, Email dan Afiliasi Unit Wajib diisi!');
      return;
    }

    // Email duplicate verification
    const emailExist = users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (emailExist) {
      alert(`Email '${email}' sudah digunakan oleh pengguna lain!`);
      return;
    }

    const payload = {
      company_id: Number(companyId),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone || null,
      role,
      is_active: sendInvite ? false : true,
      created_by: currentUser.id,
      created_at: new Date(manualDate).toISOString()
    };

    if (sendInvite) {
      setInviteStatus('sending');
      setInviteError(null);
      setInviteSuccessMsg(null);
      setGeneratedLink(null);

      try {
        const response = await fetch('/api/auth/register-operator', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await response.json();
        
        if (data.success) {
          setInviteStatus('success');
          setInviteSuccessMsg(data.message || 'Operator baru berhasil didaftarkan!');
          
          let origin = window.location.origin;
          if (data.user?.verification_token) {
            setGeneratedLink(`${origin}/setup-password?token=${data.user.verification_token}`);
          }
          
          onAddUser(data.user, false);
        } else {
          setInviteStatus('failed');
          setInviteError(data.error || 'Gagal mengirim email undangan.');
        }
      } catch (err: any) {
        setInviteStatus('failed');
        setInviteError(err.message || 'Gagal terhubung ke server.');
      }
    } else {
      onAddUser({
        ...payload,
        is_active: true
      }, false);

      // Reset fields
      setName('');
      setEmail('');
      setPhone('');
      setRole('site_user');
      setCompanyId('');
      setManualDate(new Date().toISOString().split('T')[0]);
      setSendInvite(true);
      setShowAddForm(false);
    }
  };

  const handleCreateCompanyInline = () => {
    if (!newCompName.trim() || !newCompCode.trim()) {
      alert('Nama Kantor/Site dan Kode Unik wajib diisi!');
      return;
    }

    const uppercaseCode = newCompCode.trim().toUpperCase();

    // Verify duplicate code
    const isCodeDuplicated = companies.some((c) => c.code.toLowerCase() === uppercaseCode.toLowerCase());
    if (isCodeDuplicated) {
      alert(`Kode Kantor/Site '${uppercaseCode}' sudah terdaftar! Harap gunakan kode unik.`);
      return;
    }

    const parent_id = newCompLevel === 'HO' ? null : (newCompParentId ? Number(newCompParentId) : null);

    if (onAddCompany) {
      // Generate a secure, unique 16-digit BIGINT ID for company that works flawlessly with MySQL primary keys
      const companyIdNum = Date.now() * 1000 + Math.floor(Math.random() * 1000);

      onAddCompany({
        id: companyIdNum,
        parent_id,
        name: newCompName.trim(),
        code: uppercaseCode,
        industry_type: 'mining',
        address: newCompLevel === 'HO' ? 'Kantor Pusat / Head Office' : 'Kantor Site Cabang',
        is_active: true
      });

      // Auto-select the newly added company
      setCompanyId(String(companyIdNum));

      // Reset inline form fields
      setNewCompName('');
      setNewCompCode('');
      setNewCompParentId('');
      setNewCompLevel('SITE');
      setShowAddCompanyForm(false);
    } else {
      alert('Aksi onAddCompany tidak terdefinisi.');
    }
  };

  const toggleUserStatus = (selectedUser: User) => {
    if (selectedUser.id === currentUser.id) {
      alert('Anda tidak bisa menonaktifkan akun Anda sendiri!');
      return;
    }
    const updated = { ...selectedUser, is_active: !selectedUser.is_active };
    onUpdateUser(updated);
  };

  const simulateResetPassword = (selectedUser: User) => {
    const newPass = prompt(`Setel ulang kata sandi untuk ${selectedUser.name}:\n(Kosongkan untuk menyetel ulang ke default: 'admin123')`, 'admin123');
    if (newPass === null) return; // cancelled
    
    const targetPass = newPass.trim() || 'admin123';
    if (targetPass.length < 6) {
      alert('Sandi baru harus minimal 6 karakter demi standar keamanan (SEC-008).');
      return;
    }
    
    const updated = { 
      ...selectedUser, 
      password: targetPass, 
      password_changed_at: new Date().toISOString() 
    };
    onUpdateUser(updated);
    alert(`Kata sandi untuk ${selectedUser.name} berhasil disetel ulang menjadi: '${targetPass}'`);
  };

  const handleResendEmail = async (targetUser: User) => {
    if (resendingUserId !== null) return;
    setResendingUserId(targetUser.id);
    try {
      const response = await fetch('/api/auth/resend-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: targetUser.id })
      });
      const data = await response.json();
      if (data.success) {
        if (data.setupLink) {
          try {
            await navigator.clipboard.writeText(data.setupLink);
            alert(`Sukses! E-mail undangan setup baru berhasil dikirm ke: ${targetUser.email}.\n\nCadangan: Tautan setup mandiri juga telah disalin ke clipboard Anda secara otomatis. Anda dapat mengirimkannya via WhatsApp/Telegram.`);
          } catch {
            alert(`Sukses! E-mail undangan setup baru berhasil dikirm ke: ${targetUser.email}.\n\nTautan Setup:\n${data.setupLink}`);
          }
        } else {
          alert(`Sukses! E-mail undangan setup akun berhasil dikirim ulang ke: ${targetUser.email}`);
        }
      } else {
        alert(`Gagal mengirim ulang email: ${data.error || 'Terjadi kesalahan SMTP'}`);
      }
    } catch (err: any) {
      alert(`Error: ${err?.message || 'Gagal terhubung ke server.'}`);
    } finally {
      setResendingUserId(null);
    }
  };

  const startEditUser = (u: User) => {
    setEditingUser(u);
    setEditName(u.name);
    setEditEmail(u.email);
    setEditPhone(u.phone || '');
    setEditRole(u.role);
    setEditCompanyId(String(u.company_id));
    setEditAllowedMenus(u.allowed_menus || getDefaultMenusForRole(u.role));
    setEditLoginAttempts(u.login_attempts || 0);
    setEditLockedUntil(u.locked_until || null);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (!editName.trim() || !editEmail.trim() || !editCompanyId) {
      alert('Nama, Email dan Afiliasi Unit Wajib diisi!');
      return;
    }

    const emailExist = users.some(
      (u) => u.id !== editingUser.id && u.email.toLowerCase() === editEmail.toLowerCase().trim()
    );
    if (emailExist) {
      alert(`Email '${editEmail}' sudah digunakan oleh pengguna lain!`);
      return;
    }

    const updated: User = {
      ...editingUser,
      name: editName.trim(),
      email: editEmail.toLowerCase().trim(),
      phone: editPhone.trim() || undefined,
      role: editRole,
      company_id: Number(editCompanyId),
      allowed_menus: editAllowedMenus,
      login_attempts: editLoginAttempts,
      locked_until: editLockedUntil,
    };

    onUpdateUser(updated);
    setEditingUser(null);
  };

  return (
    <div id="user-mgmt" className="space-y-6">
      {/* Title & Action */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Users className="h-5.5 w-5.5 text-amber-500" />
            Manajemen Akun Pengguna & Personel
          </h1>
          <p className="text-xs text-slate-400 font-medium font-sans">
            Penugasan teknisi lapangan (Site Users), HO Manager, kualifikasi akses RBAC, dan audit status keamanan.
          </p>
        </div>

        {(isSuper || isCompanyAdmin || isSiteAdmin) && (
          <button
            onClick={() => {
              if (allowedCompanies.length > 0) {
                // Pre-select first allowed company
                setCompanyId(String(allowedCompanies[0].id));
              }
              setShowAddForm(!showAddForm);
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-amber-500 hover:bg-amber-600 font-semibold text-slate-950 rounded-lg text-xs shadow-sm transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Buat Akun Baru
          </button>
        )}
      </div>

      {/* Add User Form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm animate-fade-in space-y-4">
          <h3 className="text-sm font-bold text-slate-700 uppercase tracking-widest border-b border-slate-100 pb-2">
            Registrasi Akun Operator Baru
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Tanggal Registrasi *</label>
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
              <label className="text-xs font-semibold text-slate-600 block mb-1">Nama Lengkap *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="cth: Budi Setiawan"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">E-mail Login (Username * )</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="cth: budi@site.com"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Nomor Telepon Opsional</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="cth: +62812345678"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Role Akun & Hak Klik (RBAC)</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
              >
                {isSuper && <option value="super_admin">⚡ Super Admin (Kunci Multi-Company)</option>}
                {(isSuper || isCompanyAdmin) && <option value="company_admin">🏢 Company Admin (Manajer HO Kantor Pusat)</option>}
                {(isSuper || isCompanyAdmin || isSiteAdmin) && <option value="site_admin">📍 Site Admin (Admin Unit Kerja Site/Cabang)</option>}
                <option value="site_user">🔩 Site User (Teknisi Ban / Admin Site)</option>
              </select>
            </div>

            <div className="md:col-span-2 space-y-3">
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-semibold text-slate-600 block">Afiliasi Penempatan Unit / Kantor Site *</label>
                {(isSuper || isCompanyAdmin) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isCompanyAdmin && targetHoldingId) {
                        setNewCompLevel('SITE');
                        setNewCompParentId(String(targetHoldingId));
                      }
                      setShowAddCompanyForm(!showAddCompanyForm);
                    }}
                    className="text-[10px] font-bold text-amber-600 hover:text-amber-700 hover:underline flex items-center gap-1"
                  >
                    + Tambah HO / Site Baru
                  </button>
                )}
              </div>
              <select
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                required
              >
                <option value="">-- Pilih afiliasi unit / site operasional --</option>
                {allowedCompanies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.parent_id === null ? '🏢 [HO - Holding / Kantor Pusat] ' : '📍 [Site - Cabang Regional] '}
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>

              {/* Inline Expandable Company / Site Creator */}
              {showAddCompanyForm && (
                <div className="bg-amber-50/40 border border-amber-200/50 rounded-xl p-4 mt-2 space-y-3 animate-fade-in text-left">
                  <div className="flex justify-between items-center border-b border-amber-200/20 pb-1.5">
                    <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-amber-600" />
                      Registrasi Kantor HO / Cabang Baru
                    </h4>
                    <button
                      type="button"
                      onClick={() => setShowAddCompanyForm(false)}
                      className="text-[10px] font-bold text-slate-400 hover:text-slate-600"
                    >
                      Tutup [x]
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Nama Kantor / Nama Site *</label>
                      <input
                        type="text"
                        value={newCompName}
                        onChange={(e) => setNewCompName(e.target.value)}
                        placeholder="cth: Kantor Pusat Jakarta / Site Kutai Barat"
                        className="w-full bg-white border border-slate-200 rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Kode Unik Kantor * (UPPERCASE)</label>
                      <input
                        type="text"
                        value={newCompCode}
                        onChange={(e) => setNewCompCode(e.target.value)}
                        placeholder="cth: HO-JKT atau KT-BERAU"
                        className="w-full bg-white border border-slate-200 rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Level Hierarki</label>
                      <select
                        value={newCompLevel}
                        onChange={(e) => {
                          const level = e.target.value as 'HO' | 'SITE';
                          setNewCompLevel(level);
                          if (level === 'HO') {
                            setNewCompParentId('');
                          }
                        }}
                        disabled={isCompanyAdmin} // Company admin is locked to creating sites under their parent holding
                        className="w-full bg-white border border-slate-200 rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                      >
                        {isSuper && <option value="HO">🏢 Head Office (HO) - Kantor Pusat Level 1</option>}
                        <option value="SITE">📍 Site Regional - Area Operasional Level 2</option>
                      </select>
                    </div>

                    {newCompLevel === 'SITE' && (
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Induk Holding HO *</label>
                        <select
                          value={newCompParentId}
                          onChange={(e) => setNewCompParentId(e.target.value)}
                          disabled={isCompanyAdmin} // pre-assigned for company admin
                          className="w-full bg-white border border-slate-200 rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                        >
                          <option value="">-- Pilih Induk HO --</option>
                          {companies.filter(c => c.parent_id === null).map((h) => (
                            <option key={h.id} value={h.id}>
                              {h.name} ({h.code})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-1.5 pt-1.5 border-t border-amber-200/20">
                    <button
                      type="button"
                      onClick={() => {
                        setNewCompName('');
                        setNewCompCode('');
                        setShowAddCompanyForm(false);
                      }}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold rounded text-[10px] transition"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleCreateCompanyInline}
                      className="px-3 py-1 bg-amber-500 hover:bg-amber-600 font-bold text-slate-950 rounded text-[10px] transition"
                    >
                      + Simpan & Pilih HO/Site
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Invitation Checkbox Controls */}
          <div className="bg-amber-50/40 border border-amber-200/50 rounded-xl p-4 flex items-start gap-3 text-left animate-fade-in md:col-span-2">
            <input
              type="checkbox"
              id="sendInvite"
              checked={sendInvite}
              onChange={(e) => setSendInvite(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500 accent-amber-500"
            />
            <div className="text-xs">
              <label htmlFor="sendInvite" className="font-bold text-slate-800 block mb-0.5">
                Kirim Undangan Verifikasi E-mail & Setup Sandi Mandiri
              </label>
              <p className="text-slate-500 text-[11px] leading-relaxed">
                Rekomendasi Keamanan: Operator didaftarkan dengan status non-aktif <strong>(is_active = 0)</strong>. Sistem otomatis mengirimkan tautan konfirmasi pendaftaran aman ke e-mail pengguna di atas. Pengguna tersebut akan menyetel Username dan Password pribadi mereka sendiri sebelum dapat mengakses sistem.
              </p>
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
              Daftarkan Akun
            </button>
          </div>
        </form>
      )}

      {/* Filter Controls */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-wrap gap-4 items-center justify-between shadow-sm">
        <span className="text-xs font-bold text-slate-600 uppercase tracking-widest block">Daftar Pengguna ({filteredUsers.length})</span>
        <div className="flex gap-2">
          {/* Role Filter */}
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="bg-white border border-slate-200 text-xs rounded px-2.5 py-1 text-slate-600 focus:outline-none"
          >
            <option value="all">Semua Peran (Roles)</option>
            {isSuper && <option value="super_admin">Super Admin</option>}
            {(isSuper || isCompanyAdmin) && <option value="company_admin">Company Admin</option>}
            <option value="site_admin">Site Admin</option>
            <option value="site_user">Site User</option>
          </select>

          {/* Active status filter */}
          <select
            value={filterActive}
            onChange={(e) => setFilterActive(e.target.value)}
            className="bg-white border border-slate-200 text-xs rounded px-2.5 py-1 text-slate-600 focus:outline-none"
          >
            <option value="all">Semua Status</option>
            <option value="1">Aktif Saja</option>
            <option value="0">Suspended / Non-aktif</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-mono text-[10px]">
                <th className="py-3 px-4">Informasi Pengguna</th>
                <th className="py-3 px-4">Kontak / Kredensial</th>
                <th className="py-3 px-4">Perusahaan / Site Kerja</th>
                <th className="py-3 px-4 text-center">Hak Akses</th>
                <th className="py-3 px-4 text-center">Keamanan Akun</th>
                <th className="py-3 px-4 text-right">Opsi Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 font-medium">
                    Tidak ada personel yang sesuai kriteria ini.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const company = companies.find((c) => c.id === user.company_id);
                  return (
                    <tr key={user.id} className="hover:bg-slate-50/50">
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-800 text-sm leading-tight">{user.name}</div>
                        <div className="flex flex-col gap-0.5 mt-0.5">
                          <span className="text-[10px] text-slate-400 font-mono">UID: 00{user.id}</span>
                          <span className="text-[9px] text-slate-400 font-mono">Reg: {new Date(user.created_at).toLocaleString('id-ID')}</span>
                          {user.updated_at && <span className="text-[9px] text-slate-400 font-mono">Edit: {new Date(user.updated_at).toLocaleString('id-ID')}</span>}
                        </div>
                      </td>
                      <td className="py-4 px-4 space-y-0.5">
                        <div className="flex items-center gap-1.5 text-slate-600 font-mono">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          <span>{user.email}</span>
                        </div>
                        {user.phone && (
                          <div className="flex items-center gap-1.5 text-slate-500 font-mono">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            <span>{user.phone}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 font-sans font-medium text-slate-705">
                        {company ? (
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1.5">
                              {company.parent_id === null ? (
                                <span className="bg-blue-50 text-blue-700 text-[8px] font-bold font-mono px-1 rounded border border-blue-200 uppercase whitespace-nowrap">
                                  🏢 HO / Pusat
                                </span>
                              ) : (
                                <span className="bg-amber-50 text-amber-700 text-[8px] font-bold font-mono px-1 rounded border border-amber-200 uppercase whitespace-nowrap">
                                  📍 Site Regional
                                </span>
                              )}
                              <span className="font-bold text-slate-800">{company.name}</span>
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono block uppercase">({company.code})</span>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-0.5">
                            <span className="bg-slate-150 text-slate-600 text-[8px] font-bold font-mono px-1.5 py-0.5 rounded border border-slate-200 w-fit uppercase">
                              🏢 HO / Holding
                            </span>
                            <span className="font-semibold text-slate-500">Holding Pusat</span>
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded ${
                          user.role === 'super_admin' ? 'bg-purple-100 text-purple-700' :
                          user.role === 'company_admin' ? 'bg-blue-100 text-blue-700' :
                          user.role === 'site_admin' ? 'bg-amber-100 text-amber-700' :
                          'bg-emerald-100 text-emerald-700'
                        }`}>
                          {user.role.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full ${
                          user.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-105 text-red-700'
                        }`}>
                          {user.is_active ? '● Aktif' : '● Terkunci'}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right space-x-1 shrink-0">
                        {/* Only super and company/site admin can trigger resets (USR-006) */}
                        {(isSuper || isCompanyAdmin || isSiteAdmin) && (
                          <>
                            <button
                              onClick={() => handleResendEmail(user)}
                              disabled={resendingUserId === user.id}
                              className="p-1 px-2 border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 disabled:opacity-50 w-fit rounded text-[10px] font-semibold transition"
                              title="Kirim ulang link setup password via email"
                            >
                              <Mail className="h-3 w-3 inline mr-1 text-sky-600" />
                              {resendingUserId === user.id ? 'Mengirim...' : 'Kirim Ulang'}
                            </button>

                            {user.verification_token && !user.is_active && (
                              <button
                                onClick={async () => {
                                  const origin = window.location.origin;
                                  const link = `${origin}/setup-password?token=${user.verification_token}`;
                                  try {
                                    await navigator.clipboard.writeText(link);
                                    alert(`Tautan Setup Mandiri untuk ${user.name} berhasil disalin ke clipboard:\n\n${link}`);
                                  } catch (err) {
                                    alert(`Tautan Setup Mandiri:\n\n${link}`);
                                  }
                                }}
                                className="p-1 px-2 border border-amber-200 bg-amber-50 text-amber-805 hover:bg-amber-100 w-fit rounded text-[10px] font-bold transition"
                                title="Salin tautan setup mandiri untuk dikirim via WhatsApp/Telegram"
                              >
                                <Copy className="h-3 w-3 inline mr-1 text-amber-600" />
                                Salin Link
                              </button>
                            )}

                            <button
                              onClick={() => startEditUser(user)}
                              className="p-1 px-2 border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 w-fit rounded text-[10px] font-semibold transition"
                              title="Edit Detail & Akses Pengguna"
                            >
                              <Pencil className="h-3 w-3 inline mr-1 text-emerald-600" /> Edit
                            </button>

                            <button
                              onClick={() => simulateResetPassword(user)}
                              className="p-1 px-2 border border-slate-20 bg-slate-50 text-slate-700 hover:bg-slate-100 w-fit rounded text-[10px] font-semibold transition"
                              title="Reset pass token email"
                            >
                              <Key className="h-3 w-3 inline mr-1" /> Reset Pass
                            </button>

                            <button
                              onClick={() => toggleUserStatus(user)}
                              disabled={user.id === currentUser.id}
                              className={`p-1 px-2 rounded text-[10px] font-bold text-white transition ${
                                user.is_active
                                  ? 'bg-amber-600 hover:bg-amber-700 disabled:bg-slate-350'
                                  : 'bg-emerald-600 hover:bg-emerald-700'
                              }`}
                              title={user.is_active ? 'Suspend Akun' : 'Aktifkan Akun'}
                            >
                              {user.is_active ? <UserX className="h-3 w-3 inline mr-1" /> : <UserCheck className="h-3 w-3 inline mr-1" />}
                              {user.is_active ? 'Suspend' : 'Aktif'}
                            </button>

                            {isSuper && (
                              <button
                                onClick={() => setUserToDelete(user)}
                                disabled={user.id === currentUser.id}
                                className="p-1 px-2 border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-50 w-fit rounded text-[10px] font-semibold transition animate-fade-in"
                                title="Hapus Akun Pengguna Permanen"
                              >
                                <Trash2 className="h-3 w-3 inline mr-1 text-rose-600" />
                                Hapus
                              </button>
                            )}
                          </>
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

      {/* RENDER CUSTOM INLINE INVITE STATUS MODALS (SEC-008 SECURE INTERACTIVE WORKFLOWS) */}
      {inviteStatus !== 'idle' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm bg-slate-900/60 transition-all duration-300">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform scale-100 transition-all">
            
            {/* Status Sending */}
            {inviteStatus === 'sending' && (
              <div className="p-8 text-center space-y-4">
                <div className="relative flex justify-center">
                  <div className="h-16 w-16 bg-amber-50 rounded-full flex items-center justify-center text-amber-500 border border-amber-200/50">
                    <Mail className="h-8 w-8 animate-bounce" />
                  </div>
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                    <div className="h-20 w-20 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin"></div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-slate-800">Mengirim Undangan Akun</h3>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                    Sedang mendaftarkan operator ke database pusat dan mencoba mengirimkan email konfirmasi terenkripsi ke <strong className="text-slate-800 font-semibold">{email}</strong>.
                  </p>
                </div>
              </div>
            )}

            {/* Status Success */}
            {inviteStatus === 'success' && (
              <div className="p-6 md:p-8 space-y-6 text-left">
                <div className="text-center space-y-2">
                  <div className="inline-flex h-12 w-12 bg-emerald-50 rounded-full items-center justify-center text-emerald-600 border border-emerald-200">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800">Undangan Berhasil Dikirim!</h3>
                  <p className="text-xs text-slate-500">
                    Akun non-aktif dibuat. Tautan verifikasi setup sandi mandiri berhasil dikirim ke <strong className="text-slate-800 font-semibold">{email}</strong>.
                  </p>
                </div>

                {generatedLink && (
                  <div className="bg-slate-50 rounded-lg p-3.5 border border-slate-200/60 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Link Aktivasi Backup</span>
                      <span className="text-[9px] text-amber-600 font-bold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">Bisa Dikirim Manual</span>
                    </div>
                    <p className="text-[10.5px] text-slate-400 leading-relaxed">
                      Jika operator tidak menerima e-mail atau server SMTP Anda lambat, silakan salin link aktivasi aman di bawah dan kirim langsung via Telegram/WhatsApp:
                    </p>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        readOnly
                        value={generatedLink}
                        className="w-full bg-white border border-slate-200 rounded-md px-2.5 py-1 text-[10.5px] font-mono text-slate-600 focus:outline-none"
                      />
                      <button
                        onClick={handleCopyLink}
                        className="p-1.5 px-3 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-md font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap min-w-[90px] justify-center transition"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Tersalin
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Salin
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    // Reset fields and close
                    setName('');
                    setEmail('');
                    setPhone('');
                    setRole('site_user');
                    setCompanyId('');
                    setSendInvite(true);
                    setInviteStatus('idle');
                    setShowAddForm(false);
                  }}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg transition"
                >
                  Selesai & Tutup Form
                </button>
              </div>
            )}

            {/* Status Failed */}
            {inviteStatus === 'failed' && (
              <div className="p-6 md:p-8 space-y-5 text-left">
                <div className="flex items-start gap-4">
                  <div className="h-10 w-10 bg-red-50 rounded-full flex items-center justify-center text-red-600 shrink-0 border border-red-200">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Registrasi via E-mail Gagal</h3>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Sistem gagal mengirimkan email undangan dengan detail kesalahan:<br/>
                      <span className="font-mono text-red-600 font-semibold bg-red-50 p-1 py-0.5 rounded text-[10px] mt-1 display: block border border-red-100">
                        {inviteError || 'SMTP Connection Error'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="bg-amber-50/40 border border-amber-200 p-3.5 rounded-lg text-xs leading-relaxed">
                  <span className="font-bold text-amber-800 block mb-0.5">💡 Alternatif Keamanan Terpadu:</span>
                  Anda dapat tetap mendaftarkan akun operator ini secara langsung secara <strong>Lokal & Offline</strong>. Pengguna akan langsung aktif dengan menggunakan Kata Sandi default: <span className="font-mono bg-amber-100 px-1 font-bold text-amber-900">admin123</span>.
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleRegisterOfflineFallback}
                    className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg transition shadow-sm cursor-pointer"
                  >
                    Daftarkan Offline Saja (Sandi: admin123)
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setInviteStatus('idle')}
                      className="w-1/2 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs rounded-lg transition"
                    >
                      Kembali Koreksi Data
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setInviteStatus('idle');
                        setShowAddForm(false);
                      }}
                      className="w-1/2 py-2 text-slate-400 hover:text-slate-600 font-semibold text-xs rounded-lg transition"
                    >
                      Batal Registrasi
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      )}

      {/* EDIT USER ACCOUNT MODAL OVERLAY */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm bg-slate-900/60 animate-fade-in animate-duration-200">
          <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-left flex flex-col">
            <div className="p-4 bg-slate-950 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-amber-500 font-mono">Panel Administrasi</span>
                <h3 className="text-sm font-black flex items-center gap-1.5 mt-0.5">
                  <Pencil className="h-4.5 w-4.5 text-amber-400" />
                  Edit Akun Pengguna — {editingUser.name}
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => setEditingUser(null)} 
                className="text-white/60 hover:text-white transition cursor-pointer text-lg p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Left Column: Account details */}
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">Nama Lengkap *</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">E-mail Login *</label>
                    <input
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">Nomor Telepon</label>
                    <input
                      type="text"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">Role Akun (RBAC)</label>
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value as Role)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                    >
                      {isSuper && <option value="super_admin">⚡ Super Admin</option>}
                      {(isSuper || isCompanyAdmin) && <option value="company_admin">🏢 Company Admin (HO)</option>}
                      {(isSuper || isCompanyAdmin || isSiteAdmin) && <option value="site_admin">📍 Site Admin</option>}
                      <option value="site_user">🔩 Site User (Teknisi)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">Afiliasi Unit / Site Kerja *</label>
                    <select
                      value={editCompanyId}
                      onChange={(e) => setEditCompanyId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none animate-none"
                      required
                    >
                      <option value="">-- Pilih Penempatan --</option>
                      {allowedCompanies.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.parent_id === null ? '🏢 [HO] ' : '📍 [Site] '}
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Anti-Bruteforce Lockout Status Details & Quick Action */}
                  {(editLoginAttempts >= 5 || (editLockedUntil && new Date(editLockedUntil) > new Date())) && (
                    <div className="bg-red-50 border border-red-200 p-3 rounded-lg text-[11px] space-y-1.5 animate-fadeIn">
                      <div className="font-bold flex items-center gap-1.5 text-red-800">
                        <Lock className="h-3.5 w-3.5 text-red-600" />
                        <span>Keamanan: Akun Terkunci (Anti-Bruteforce)</span>
                      </div>
                      <p className="text-slate-600 line-clamp-2">
                        Akun ini dikunci sementara karena terdeteksi {editLoginAttempts} kegagalan sandi beruntun. {editLockedUntil && `Batas kunci: ${new Date(editLockedUntil).toLocaleTimeString()}`}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditLoginAttempts(0);
                          setEditLockedUntil(null);
                        }}
                        className="py-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] rounded shadow-sm hover:shadow transition-all cursor-pointer self-start"
                      >
                        Reset Kunci & Buka Akses Akun
                      </button>
                    </div>
                  )}
                </div>

                {/* Right Column: Custom Menu Access Checklist */}
                <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50 flex flex-col h-[320px]">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200 shrink-0">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      🔑 Atur Hak Akses Menu
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditAllowedMenus(getDefaultMenusForRole(editRole))}
                      className="text-[10px] font-bold text-amber-700 hover:text-amber-800 hover:underline px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 transition cursor-pointer"
                      title="Kembalikan semua menu yang diaktifkan sesuai aturan dasar level akun (Default RBAC)"
                    >
                      Reset Default Role
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 custom-scrollbar">
                    {Array.from(new Set(ALL_MENU_ITEMS.filter(it => !['prd', 'erd', 'notes'].includes(it.id)).map(item => item.category))).map((catName) => (
                      <div key={catName} className="space-y-1.5">
                        <span className="text-[9.5px] uppercase font-bold text-slate-500 tracking-wider block bg-slate-200/60 px-1.5 py-0.5 rounded select-none">
                          {catName}
                        </span>
                        <div className="space-y-1 pl-1">
                          {ALL_MENU_ITEMS.filter(it => it.category === catName && !['prd', 'erd', 'notes'].includes(it.id)).map((it) => {
                            const isChecked = editAllowedMenus.includes(it.id);
                            return (
                              <label 
                                key={it.id} 
                                className="flex items-center gap-2 py-1 px-1.5 rounded hover:bg-slate-100 transition cursor-pointer select-none"
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setEditAllowedMenus([...editAllowedMenus, it.id]);
                                    } else {
                                      setEditAllowedMenus(editAllowedMenus.filter(id => id !== it.id));
                                    }
                                  }}
                                  className="rounded border-slate-300 text-amber-600 focus:ring-amber-500 h-3.5 w-3.5 cursor-pointer"
                                />
                                <span className="text-xs text-slate-700 font-semibold">{it.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-705 font-semibold rounded-lg text-xs transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 font-bold text-white rounded-lg text-xs transition cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE USER CONFIRMATION MODAL OVERLAY */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm bg-slate-900/60 animate-fade-in animate-duration-200">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-left flex flex-col">
            <div className="p-4 bg-rose-950 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-rose-400 font-mono">Tindakan Destruktif</span>
                <h3 className="text-sm font-black flex items-center gap-1.5 mt-0.5">
                  <Trash2 className="h-4.5 w-4.5 text-rose-400" />
                  Hapus Permanen Akun Pengguna?
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => setUserToDelete(null)} 
                className="text-white/60 hover:text-white transition cursor-pointer text-lg p-1"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-start gap-3 bg-rose-50 border border-rose-200 p-3.5 rounded-xl">
                <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="text-xs text-rose-905 leading-relaxed">
                  <strong className="block mb-1">Peringatan Penghapusan Akun!</strong>
                  Menghapus akun <strong className="font-bold underline">{userToDelete.name}</strong> ({userToDelete.email}) akan menghapus hak akses masuknya ke sistem secara permanen. Tindakan ini tidak dapat dibatalkan.
                </div>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                Untuk menjaga integritas data log transaksi ban historis yang pernah dicatat oleh personel ini, sistem menyarankan Anda menggunakan opsi <strong>Suspend / Kunci Akun</strong> sebagai gantinya. 
                <br /><br />
                Tetapi jika Anda tetap ingin menghapusnya secara permanen, silakan klik tombol konfirmasi di bawah.
              </p>

              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setUserToDelete(null)}
                  className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-705 font-bold rounded-lg text-xs transition cursor-pointer text-center"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onDeleteUser) {
                      onDeleteUser(userToDelete.id);
                    }
                    setUserToDelete(null);
                  }}
                  className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs transition cursor-pointer text-center"
                >
                  Hapus Permanen
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
