/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Company, User } from '../types';
import { Building2, Plus, Edit, CheckCircle, Ban, MapPin, Tag, Trash2 } from 'lucide-react';

interface CompanyManagementProps {
  companies: Company[];
  currentUser: User;
  onAddCompany: (comp: Omit<Company, 'id' | 'created_at'> & { id?: number; created_at?: string }) => void;
  onUpdateCompany: (comp: Company) => void;
  onDeleteCompany: (id: number) => void;
}

export default function CompanyManagement({
  companies,
  currentUser,
  onAddCompany,
  onUpdateCompany,
  onDeleteCompany
}: CompanyManagementProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingCompanyId, setEditingCompanyId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [parentId, setParentId] = useState<string>('');
  const [industryType, setIndustryType] = useState<'mining' | 'fleet' | 'construction' | 'other'>('mining');
  const [address, setAddress] = useState('');
  const [manualDate, setManualDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  const isSuper = currentUser.role === 'super_admin';
  const isCompanyAdmin = currentUser.role === 'company_admin';

  // Get active holding company context
  const targetHoldingId = isCompanyAdmin ? currentUser.company_id : null;

  // Filter based on hierarchy rules (Section 3.4 & 4.2)
  const availableHoldings = companies.filter((c) => c.parent_id === null);

  const finalCompanies = companies.filter((c) => {
    if (isSuper) return true; // Super admin sees all records
    if (isCompanyAdmin) {
      // Company Admin sees their parent holding and its child sites
      return c.id === targetHoldingId || c.parent_id === targetHoldingId;
    }
    return false; // site users shouldn't have access to this tab
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !code) {
      alert('Nama dan Kode Wajib diisi!');
      return;
    }

    // Custom validations (exclude the one currently being edited)
    const isCodeDuplicated = companies.some((c) => c.id !== editingCompanyId && c.code.toLowerCase() === code.toLowerCase());
    if (isCodeDuplicated) {
      alert(`Kode Perusahaan/Site '${code}' sudah terdaftar! Harap gunakan kode unik.`);
      return;
    }

    if (editingCompanyId !== null) {
      const orig = companies.find((c) => c.id === editingCompanyId);
      if (orig) {
        onUpdateCompany({
          ...orig,
          parent_id: parentId === '' ? null : Number(parentId),
          name,
          code: code.toUpperCase(),
          industry_type: industryType,
          address
        });
        alert('Data Perusahaan/Site berhasil diperbarui!');
      }
      setEditingCompanyId(null);
    } else {
      const companyIdNum = Date.now() * 1000 + Math.floor(Math.random() * 1000);
      onAddCompany({
        id: companyIdNum,
        parent_id: parentId === '' ? null : Number(parentId),
        name,
        code: code.toUpperCase(),
        industry_type: industryType,
        address,
        is_active: true,
        created_at: new Date(manualDate).toISOString()
      });
      alert('Perusahaan/Site baru berhasil didaftarkan!');
    }

    // Reset Form
    setName('');
    setCode('');
    setParentId('');
    setAddress('');
    setManualDate(new Date().toISOString().split('T')[0]);
    setShowAddForm(false);
  };

  const handleCancel = () => {
    setName('');
    setCode('');
    setParentId('');
    setAddress('');
    setEditingCompanyId(null);
    setShowAddForm(false);
  };

  const toggleStatus = (comp: Company) => {
    if (comp.id === currentUser.company_id && !isSuper) {
      alert('Anda tidak bisa menonaktifkan perusahaan/holding aktif Anda sendiri!');
      return;
    }
    const updated = { ...comp, is_active: !comp.is_active };
    onUpdateCompany(updated);
  };

  return (
    <div id="company-mgmt" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Building2 className="h-5.5 w-5.5 text-amber-500" />
            Manajemen Perusahaan & Site Operasional
          </h1>
          <p className="text-xs text-slate-400 font-medium font-sans">
            Konfigurasi hierarki induk holdings perusahaan (Level 1) dan stasiun anak site tambang (Level 2).
          </p>
        </div>

        {/* Action Button: only allowed for Head Office & Super admin (PRD Section 4.2 COMP-001 / COMP-002) */}
        {(isSuper || isCompanyAdmin) && (
          <button
            onClick={() => {
              if (editingCompanyId !== null) {
                setEditingCompanyId(null);
                setName('');
                setCode('');
                setParentId(isCompanyAdmin ? String(targetHoldingId) : '');
                setIndustryType('mining');
                setAddress('');
                setShowAddForm(true);
              } else {
                if (isCompanyAdmin) {
                  setParentId(String(targetHoldingId));
                }
                setShowAddForm(!showAddForm);
              }
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-amber-500 hover:bg-amber-600 font-semibold text-slate-950 rounded-lg text-xs shadow-sm transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Tambah Unit / Site baru
          </button>
        )}
      </div>

      {/* Add Company Form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm animate-fade-in space-y-4">
          <h3 className="text-sm font-bold text-slate-700 uppercase tracking-widest border-b border-slate-100 pb-2">
            {editingCompanyId !== null ? 'Perbarui Data Perusahaan / Site' : `Registrasi ${isCompanyAdmin ? 'Anak Perusahaan / Site Baru' : 'Holding / Site Baru'}`}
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
              <label className="text-xs font-semibold text-slate-600 block mb-1">Nama Perusahaan / Site *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="cth: PT Bukit Samboja Pratama atau Site Kutai-A"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Kode Unik Perusahaan * (UPPERCASE)</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="cth: VRINDO-SAM2"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Hierarki Induk Holding</label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                disabled={isCompanyAdmin} // pre-assigned for company admin
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
              >
                {isSuper && <option value="">-- Set Sebagai Induk Holding (Level 1) --</option>}
                {availableHoldings.map((h) => (
                  <option key={h.id} value={h.id}>
                    Induk Holding: {h.name} ({h.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Jenis Industri tambang</label>
              <select
                value={industryType}
                onChange={(e) => setIndustryType(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
              >
                <option value="mining">Pertambangan (Mining)</option>
                <option value="fleet">Armada Niaga (Fleet / Logistik)</option>
                <option value="construction">Konstruksi Sipil</option>
                <option value="other">Lainnya</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="text-xs font-semibold text-slate-600 block mb-1">Alamat Kantor / Site Koordinat</label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Sebutkan alamat lengkap operasional..."
                rows={2}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleCancel}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs transition"
            >
              Batalkan
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 font-bold text-slate-950 rounded-lg text-xs transition"
            >
              {editingCompanyId !== null ? 'Perbarui' : 'Simpan Perusahaan'}
            </button>
          </div>
        </form>
      )}

      {/* Directory Hierarchy List */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-widest">
          Silsilah Organisasi & Isolasi Regional (Multi-Company)
        </div>

        <div className="divide-y divide-slate-100">
          {finalCompanies
            .filter((c) => c.parent_id === null) // Start with holding companies
            .map((holding) => {
              const children = finalCompanies.filter((c) => c.parent_id === holding.id);
              return (
                <div key={holding.id} className="p-5 space-y-4">
                  {/* Parent Holding (Level 1) */}
                  <div className="flex justify-between items-start bg-slate-50/50 p-3 rounded-lg border border-slate-200/60">
                    <div className="flex items-start gap-3">
                      <div className="bg-slate-900 text-amber-500 p-2 rounded-lg font-mono font-bold text-xs shrink-0">
                        {holding.code}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-800 text-sm leading-none">{holding.name}</h3>
                          <span className="bg-purple-50 text-purple-700 text-[9px] font-bold font-mono px-1 rounded border border-purple-200 uppercase">
                            Level 1 - Holding Induk
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-semibold font-mono mt-1 flex items-center gap-1">
                          <Tag className="h-3 w-3" />
                          Sektor: {holding.industry_type.toUpperCase()}
                        </p>
                        <div className="text-[10px] text-slate-400 font-mono mt-1 flex flex-col gap-0.5">
                          <span>Didaftarkan: {new Date(holding.created_at).toLocaleString('id-ID')}</span>
                          {holding.updated_at && <span>Diedit: {new Date(holding.updated_at).toLocaleString('id-ID')}</span>}
                        </div>
                        {holding.address && (
                          <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-0.5">
                            <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                            {holding.address}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                        holding.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                      }`}>
                        {holding.is_active ? '● Aktif' : '● Nonaktif'}
                      </span>
                      {isSuper && (
                        <div className="flex items-center gap-1 border-l pl-2 border-slate-200">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCompanyId(holding.id);
                              setName(holding.name);
                              setCode(holding.code);
                              setParentId(holding.parent_id !== null ? String(holding.parent_id) : '');
                              setIndustryType(holding.industry_type);
                              setAddress(holding.address || '');
                              setShowAddForm(true);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="p-1 rounded text-amber-600 hover:bg-amber-50 hover:text-amber-700 transition"
                            title="Edit Holding"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCompany(holding.id)}
                            className="p-1 rounded text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition"
                            title="Hapus Holding"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => toggleStatus(holding)}
                            className={`p-1 rounded hover:bg-slate-200 transition text-xs ${
                              holding.is_active ? 'text-red-600' : 'text-emerald-650'
                            }`}
                            title={holding.is_active ? 'Nonaktifkan Holding' : 'Aktifkan Holding'}
                          >
                            {holding.is_active ? <Ban className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Operational Sites (Level 2) */}
                  {children.length > 0 ? (
                    <div className="pl-6 md:pl-10 space-y-3 relative border-l-2 border-slate-200/60 ml-4 py-1">
                      {children.map((site) => (
                        <div
                          key={site.id}
                          className="flex justify-between items-start bg-white p-3 rounded-lg border border-slate-200 hover:border-slate-350 transition relative"
                        >
                          {/* visual timeline connector point */}
                          <div className="absolute right-full top-6 w-4 border-t-2 border-slate-200/60" style={{ right: '100%', width: '16px' }} />

                          <div className="flex items-start gap-3">
                            <div className="bg-slate-100 text-slate-700 p-2 rounded-lg font-mono font-bold text-xs shrink-0">
                              {site.code}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-slate-705 text-xs">{site.name}</h4>
                                <span className="bg-slate-100 text-slate-600 text-[8px] font-mono font-semibold px-1 rounded uppercase">
                                  Level 2 - Site Operasional
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 font-mono mt-0.5 flex flex-col gap-0.5">
                                <span>Regional ID Key: <span className="font-bold text-slate-500">site_id: {site.id}</span></span>
                                <span>Didaftarkan: {new Date(site.created_at).toLocaleString('id-ID')}</span>
                                {site.updated_at && <span>Diedit: {new Date(site.updated_at).toLocaleString('id-ID')}</span>}
                              </p>
                              {site.address && (
                                <p className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-0.5">
                                  <MapPin className="h-2.5 w-2.5 text-slate-400 shrink-0" />
                                  {site.address}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                              site.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                            }`}>
                              {site.is_active ? '● Aktif' : '● Suspended'}
                            </span>
                            {isSuper && (
                              <div className="flex items-center gap-1 border-l pl-2 border-slate-200">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCompanyId(site.id);
                                    setName(site.name);
                                    setCode(site.code);
                                    setParentId(site.parent_id !== null ? String(site.parent_id) : '');
                                    setIndustryType(site.industry_type);
                                    setAddress(site.address || '');
                                    setShowAddForm(true);
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }}
                                  className="p-1 rounded text-amber-600 hover:bg-amber-50 hover:text-amber-700 transition"
                                  title="Edit Site"
                                >
                                  <Edit className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteCompany(site.id)}
                                  className="p-1 rounded text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition"
                                  title="Hapus Site"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                            {(isSuper || isCompanyAdmin) && (
                              <button
                                onClick={() => toggleStatus(site)}
                                className={`p-1 rounded hover:bg-slate-200 transition text-xs ${
                                  site.is_active ? 'text-red-600' : 'text-emerald-650'
                                }`}
                                title={site.is_active ? 'Suspend Site' : 'Aktifkan Site'}
                              >
                                {site.is_active ? <Ban className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="pl-12 text-slate-400 text-xs py-2 italic">
                      Belum mendaftarkan stasiun regional / site di bawah holding ini.
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
