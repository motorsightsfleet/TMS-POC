import React, { useState } from 'react';
import { Company, User, ScrapGuide } from '../types';
import { Plus, Trash2, Edit2, ShieldAlert, BookOpen, AlertCircle, Save, X, ChevronLeft, ChevronRight } from 'lucide-react';

interface ScrapGuideManagementProps {
  companies: Company[];
  currentUser: User;
  scrapGuides: ScrapGuide[];
  onUpdateGuides: (guides: ScrapGuide[]) => void;
}

export default function ScrapGuideManagement({
  companies,
  currentUser,
  scrapGuides,
  onUpdateGuides
}: ScrapGuideManagementProps) {
  // If user is site user/admin, their scope is restricted to their parent company
  const userCompany = companies.find((c) => c.id === currentUser.company_id);
  const holdingCompanyId = userCompany?.parent_id || currentUser.company_id;

  // Check if they are allowed to manage/edit (super_admin, company_admin)
  const canManage = currentUser.role === 'super_admin' || currentUser.role === 'company_admin';

  // Filter existing guides based on the holding company id, unless super_admin
  const filteredGuides = currentUser.role === 'super_admin'
    ? scrapGuides
    : scrapGuides.filter((sg) => sg.company_id === holdingCompanyId);

  const [formVisible, setFormVisible] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    company_id: currentUser.role === 'super_admin' ? 1 : holdingCompanyId, // default 1 or holding
    scrap_code: '',
    category: 'Operational',
    definition: ''
  });

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const totalPages = Math.ceil(filteredGuides.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const paginatedGuides = filteredGuides.slice(indexOfFirstItem, indexOfLastItem);

  const categories = ['Operational', 'Maintenance', 'Product', 'Limit'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;

    if (editingId) {
      const updated = scrapGuides.map((sg) => 
        sg.id === editingId 
          ? { ...sg, ...formData, category: formData.category as any } 
          : sg
      );
      onUpdateGuides(updated);
    } else {
      const newGuide: ScrapGuide = {
        id: Date.now(),
        company_id: Number(formData.company_id),
        scrap_code: formData.scrap_code,
        category: formData.category as any,
        definition: formData.definition
      };
      onUpdateGuides([...scrapGuides, newGuide]);
    }
    
    setFormVisible(false);
    setEditingId(null);
    setFormData({
      company_id: currentUser.role === 'super_admin' ? 1 : holdingCompanyId,
      scrap_code: '',
      category: 'Operational',
      definition: ''
    });
  };

  const handleEdit = (guide: ScrapGuide) => {
    if (!canManage) return;
    setFormData({
      company_id: guide.company_id,
      scrap_code: guide.scrap_code,
      category: guide.category,
      definition: guide.definition
    });
    setEditingId(guide.id);
    setFormVisible(true);
  };

  const handleDelete = (id: number) => {
    if (!canManage) return;
    if (window.confirm("Hapus panduan scrap ini? Operasi ini tidak dapat dibatalkan.")) {
      const updated = scrapGuides.filter((sg) => sg.id !== id);
      onUpdateGuides(updated);
      
      // Handle pagination when deleting last item on page
      if (paginatedGuides.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      }
    }
  };

  const cancelEdit = () => {
    setFormVisible(false);
    setEditingId(null);
    setFormData({
      company_id: currentUser.role === 'super_admin' ? 1 : holdingCompanyId,
      scrap_code: '',
      category: 'Operational',
      definition: ''
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Master Database Scrap</h1>
          <p className="text-slate-500 font-medium mt-1">Panduan & referensi asalan kerusakan (scrap) sebagai standar referensi operasional di satu naungan perusahaan.</p>
        </div>
        {canManage && (
          <button
            onClick={() => { setFormVisible(!formVisible); setEditingId(null); }}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold transition-all shadow-sm ${
              formVisible 
                ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' 
                : 'bg-emerald-600 text-white hover:bg-emerald-700 hover:shadow-md'
            }`}
          >
            {formVisible ? (
              <><X className="h-5 w-5" /> Batalkan</>
            ) : (
              <><Plus className="h-5 w-5" /> Tambah Panduan</>
            )}
          </button>
        )}
      </div>

      {!canManage && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-amber-800">Akses Hanya Baca (Read-Only)</h4>
            <p className="text-sm text-amber-700 font-medium">Anda adalah Site Admin / Site User. Standar master data scrap ini dikelola secara terpusat oleh Company Admin (Area Pusat). Anda dapat menggunakan data ini sebagai referensi untuk pelaporan tanpa hak mengubah.</p>
          </div>
        </div>
      )}

      {formVisible && canManage && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-md">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-200">
            <h3 className="font-bold flex items-center gap-2 text-slate-800">
              <BookOpen className="h-5 w-5 text-amber-500" />
              {editingId ? 'Edit Panduan Kerusakan' : 'Tambah Panduan Kerusakan'}
            </h3>
          </div>
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {currentUser.role === 'super_admin' && (
                <div className="space-y-1 md:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Holding Company (Admin Only)</label>
                  <select
                    required
                    value={formData.company_id}
                    onChange={(e) => setFormData({...formData, company_id: Number(e.target.value)})}
                    className="w-full bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-xl text-sm focus:bg-white focus:border-amber-500 outline-none"
                  >
                    <option value="" disabled>Pilih Perusahaan...</option>
                    {companies.filter(c => c.parent_id === null).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Nama/Kode Scrap</label>
                <input
                  type="text"
                  required
                  value={formData.scrap_code}
                  onChange={(e) => setFormData({...formData, scrap_code: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-xl text-sm focus:bg-white focus:border-amber-500 outline-none"
                  placeholder="Contoh: Cut, Burst, Sidewall Separation..."
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Kategori Kerusakan</label>
                <select
                  required
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value as any})}
                  className="w-full bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-xl text-sm focus:bg-white focus:border-amber-500 outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Definisi Singkat</label>
                <textarea
                  required
                  rows={3}
                  value={formData.definition}
                  onChange={(e) => setFormData({...formData, definition: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-xl text-sm focus:bg-white focus:border-amber-500 outline-none resize-none"
                  placeholder="Jelaskan definisi mengenai kerusakan ini (Misal: Keretakan pada area tapak akibat benturan benda tajam seperti batuan tajam / blasting miss, yang menembus lapisan kanvas)."
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={cancelEdit}
                className="px-6 py-2 rounded-xl text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-xl text-sm font-bold text-white bg-amber-500 hover:bg-amber-600 flex items-center gap-2 shadow-sm"
              >
                <Save className="h-4 w-4" /> Simpan Data
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tables of references */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 font-bold">
              <tr>
                <th className="py-4 px-6 w-10">No</th>
                {currentUser.role === 'super_admin' && <th className="py-4 px-6">Holding Company</th>}
                <th className="py-4 px-6 border-l border-slate-200">Nama / Kode Kerusakan (Scrap)</th>
                <th className="py-4 px-6 border-l border-slate-200">Kategori</th>
                <th className="py-4 px-6 border-l w-1/2 border-slate-200">Definisi & Indikasi Visual</th>
                {canManage && <th className="py-4 px-6 border-l border-slate-200 w-24 text-center">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {paginatedGuides.length === 0 ? (
                <tr>
                  <td colSpan={currentUser.role === 'super_admin' ? 6 : 5} className="py-12 text-center text-slate-400 italic">
                    Belum ada Master Database Scrap yang dimasukkan.
                  </td>
                </tr>
              ) : (
                paginatedGuides.map((sg, index) => (
                  <tr key={sg.id} className="hover:bg-slate-50/50">
                    <td className="py-4 px-6 text-slate-400 font-mono text-[11px]">{indexOfFirstItem + index + 1}</td>
                    {currentUser.role === 'super_admin' && (
                      <td className="py-4 px-6 text-slate-600 font-bold">
                        {companies.find(c => c.id === sg.company_id)?.name || 'Unknown'}
                      </td>
                    )}
                    <td className="py-4 px-6 text-amber-600 font-bold border-l border-slate-100">{sg.scrap_code}</td>
                    <td className="py-4 px-6 border-l border-slate-100">
                      <span className={`px-2 py-1 text-[10px] font-bold uppercase rounded-md ${
                        sg.category === 'Operational' ? 'bg-amber-100 text-amber-700' :
                        sg.category === 'Maintenance' ? 'bg-blue-100 text-blue-700' :
                        sg.category === 'Product' ? 'bg-purple-100 text-purple-700' :
                        'bg-rose-100 text-rose-700'
                      }`}>
                        {sg.category}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-600 leading-relaxed border-l border-slate-100">{sg.definition}</td>
                    {canManage && (
                      <td className="py-4 px-6 border-l border-slate-100">
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => handleEdit(sg)}
                            disabled={currentUser.role !== 'super_admin' && sg.company_id !== holdingCompanyId}
                            className={`p-1.5 rounded-lg ${
                              currentUser.role !== 'super_admin' && sg.company_id !== holdingCompanyId 
                              ? 'text-slate-300' 
                              : 'text-amber-500 hover:bg-amber-50'
                            }`}
                            title="Edit"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(sg.id)}
                            disabled={currentUser.role !== 'super_admin' && sg.company_id !== holdingCompanyId}
                            className={`p-1.5 rounded-lg ${
                              currentUser.role !== 'super_admin' && sg.company_id !== holdingCompanyId 
                              ? 'text-slate-300' 
                              : 'text-rose-500 hover:bg-rose-50'
                            }`}
                            title="Hapus"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">
              Menampilkan {indexOfFirstItem + 1} - {Math.min(indexOfLastItem, filteredGuides.length)} dari {filteredGuides.length} panduan
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1 rounded bg-white border border-slate-200 text-slate-500 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  // Logic to show a window of pages around current page
                  let pageNum = i + 1;
                  if (totalPages > 5) {
                    if (currentPage > 3) {
                      pageNum = currentPage - 2 + i;
                    }
                    if (pageNum > totalPages - 4 && currentPage > totalPages - 3) {
                      pageNum = totalPages - 4 + i;
                    }
                  }
                  
                  if (pageNum <= totalPages) {
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-7 h-7 rounded text-xs font-bold transition-colors ${
                          currentPage === pageNum
                            ? 'bg-amber-500 text-white border border-amber-600'
                            : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  }
                  return null;
                })}
              </div>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1 rounded bg-white border border-slate-200 text-slate-500 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
