/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Equipment, Company, Tyre, User, Mounting } from '../types';
import { TrendingUp, ArrowRight, ShieldAlert, CheckCircle2, RefreshCw, AlertCircle } from 'lucide-react';

interface AssetMigrationProps {
  equipment: Equipment[];
  companies: Company[];
  tyres: Tyre[];
  mountings: Mounting[];
  currentUser: User;
  onMigrateAsset: (equipmentId: number, targetSiteId: number) => void;
}

export default function AssetMigration({
  equipment,
  companies,
  tyres,
  mountings,
  currentUser,
  onMigrateAsset
}: AssetMigrationProps) {
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>('');
  const [targetSiteId, setTargetSiteId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [migrationStatus, setMigrationStatus] = useState<string | null>(null);

  const isSuper = currentUser.role === 'super_admin';
  const isCompanyAdmin = currentUser.role === 'company_admin';

  // Check role eligibility (MIG-007)
  const isEligible = isSuper || isCompanyAdmin;

  // Determine current admin's holding company context
  const adminCompany = companies.find((c) => c.id === currentUser.company_id);
  const adminHoldingId = isCompanyAdmin ? (adminCompany?.parent_id || adminCompany?.id || null) : null;

  // Filter equipment that the user is allowed to migrate
  const eligibleEquipment = equipment.filter((eq) => {
    if (eq.status !== 'ACTIVE') return false; // cannot migrate retired units
    if (isSuper) return true;
    if (isCompanyAdmin) {
      // Must belong to the admin's holding company group
      const eqSite = companies.find((c) => c.id === eq.site_id);
      return eqSite?.parent_id === adminHoldingId || eqSite?.id === adminHoldingId;
    }
    return false; // site users are locked
  });

  const selectedUnit = eligibleEquipment.find((eq) => eq.id === Number(selectedEquipmentId));
  const currentUnitSite = selectedUnit ? companies.find((c) => c.id === selectedUnit.site_id) : null;

  // Get list of target sites that are valid migration destinations (MIG-002: same parent holding)
  const getEligibleTargetSites = () => {
    if (!selectedUnit) return [];

    const originSite = companies.find((c) => c.id === selectedUnit.site_id);
    if (!originSite) return [];

    const originParentId = originSite.parent_id || originSite.id;

    return companies.filter((c) => {
      // Must be a level 2 site (has a parent)
      if (c.parent_id === null) return false;
      // Must not be the origin site
      if (c.id === selectedUnit.site_id) return false;

      if (isSuper) {
        // Super admin can migrate to any other site under the SAME holding as the origin unit
        return c.parent_id === originParentId;
      }
      if (isCompanyAdmin) {
        // Company admin can migrate within their active holding group
        return c.parent_id === adminHoldingId;
      }
      return false;
    });
  };

  const targetSitesOptions = getEligibleTargetSites();

  // Find mounted tires of the selected equipment to show in preview index
  const getAttachedTyres = () => {
    if (!selectedUnit) return [];
    // dynamically find all tires with status MOUNTED that have an active mounting on this equipment unit
    const activeMounts = mountings.filter((m) => m.equipment_id === selectedUnit.id && !m.is_archived);
    return tyres.filter((t) => t.status === 'MOUNTED' && activeMounts.some((m) => m.tyre_id === t.serial_number));
  };

  const attachedTyres = getAttachedTyres();

  const handleMigrationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEquipmentId || !targetSiteId) {
      alert('Pilih unit dan tujuan site terlebih dahulu!');
      return;
    }

    const unitId = Number(selectedEquipmentId);
    const destId = Number(targetSiteId);

    const unit = equipment.find((x) => x.id === unitId);
    const destSite = companies.find((x) => x.id === destId);
    if (!unit || !destSite) return;

    // Perform validation check again (MIG-002)
    const currentSite = companies.find((c) => c.id === unit.site_id);
    const checkOriginParent = currentSite?.parent_id || currentSite?.id;
    const checkDestParent = destSite.parent_id || destSite.id;

    if (checkOriginParent !== checkDestParent) {
      alert('⛔ BLOCK SEC MIGRATION!\nPerpindahan aset lintas induk perusahaan dilarang. Unit induk wajib sama (MIG-002).');
      return;
    }

    setLoading(true);
    setMigrationStatus(null);

    setTimeout(() => {
      onMigrateAsset(unitId, destId);
      setLoading(false);
      setMigrationStatus(`Konfirmasi Migrasi Sukses! Nomor Unit ${unit.unit_number} beserta ${attachedTyres.length} Ban yang terpasang telah dipindahkan secara atomic ke ${destSite.name}.`);
      setSelectedEquipmentId('');
      setTargetSiteId('');
    }, 1200);
  };

  return (
    <div id="asset-migration" className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <TrendingUp className="h-5.5 w-5.5 text-amber-500" />
            Migrasi Aset Antar Site Anak Perusahaan
          </h1>
          <p className="text-xs text-slate-400 font-medium font-sans">
            Transfer unit alat berat beserta seluruh ban mounted secara atomic tanpa perlu melepas ban sasis satu per satu (MIG-001).
          </p>
        </div>

        <div className="bg-slate-100 text-slate-700 px-3 py-1.5 rounded text-[10px] font-mono font-bold uppercase tracking-wide">
          Standard MIG v1.1
        </div>
      </div>

      {!isEligible ? (
        /* Site user block (MIG-007) */
        <div className="bg-red-50 border border-red-200 p-5 rounded-xl flex items-center gap-3 text-red-800">
          <ShieldAlert className="h-8 w-8 text-red-600 shrink-0" />
          <div className="text-xs">
            <p className="font-bold uppercase tracking-wider">Akses Terblokir (Hak Akses Terbatas)</p>
            <p className="mt-1 font-medium">
              Sesuai aturan keamanan <strong>MIG-007</strong>, hanya <strong>Super Admin</strong> dan <strong>Company Admin HO</strong> Kantor Pusat yang diberikan autorisasi untuk memindahkan aset antar site operasional. Site User (Teknisi) hanya memiliki penugasan lokal.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Form and Selection inputs */}
          <form onSubmit={handleMigrationSubmit} className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Formulir Transfer Aset</h3>
                <p className="text-xs text-slate-500 font-semibold font-sans mb-3">
                  Pilih unit yang siap dipindahkan. Sistem akan memuat ban mounted pendukung otomatis.
                </p>
              </div>

              {/* Select Active Equipment */}
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Pilih Unit Tambang Berpindah *</label>
                <select
                  value={selectedEquipmentId}
                  onChange={(e) => {
                    setSelectedEquipmentId(e.target.value);
                    setTargetSiteId('');
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:outline-none"
                  required
                >
                  <option value="">-- Pilih Unit Rangka --</option>
                  {eligibleEquipment.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      🚜 {eq.unit_number} — {eq.brand} {eq.model} (Site Origin: {getSiteName(eq.site_id)})
                    </option>
                  ))}
                </select>
              </div>

              {selectedUnit && (
                <div className="space-y-4 animate-fade-in">
                  {/* Origin Visual bar */}
                  <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-150">
                    <div className="text-xs shrink-0 font-medium text-slate-500">Asal Unit:</div>
                    <div className="text-xs font-bold text-slate-800">{currentUnitSite?.name}</div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                    <div className="text-xs shrink-0 font-medium text-slate-500">Target Site:</div>
                    <select
                      value={targetSiteId}
                      onChange={(e) => setTargetSiteId(e.target.value)}
                      className="bg-white border border-slate-205 rounded text-xs px-2 py-0.5 focus:outline-none"
                      required
                    >
                      <option value="">-- Pilih Site Sister --</option>
                      {targetSitesOptions.map((trg) => (
                        <option key={trg.id} value={trg.id}>{trg.name} ({trg.code})</option>
                      ))}
                    </select>
                  </div>
                  {targetSitesOptions.length === 0 && (
                    <p className="text-[10px] text-red-650 font-bold flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      MIG-002: Tidak ada site sister lain dalam grup induk holding '{adminCompany?.name}' untuk dijadikan tujuan migrasi.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Migration visual status prompt */}
            {migrationStatus && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-xs leading-relaxed font-semibold flex items-start gap-2">
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{migrationStatus}</span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 mt-6 md:mt-0 shrink-0">
              <button
                type="submit"
                disabled={loading || !selectedEquipmentId || !targetSiteId}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-extrabold rounded-lg text-xs shadow transition cursor-pointer flex items-center gap-1"
              >
                {loading && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                Luncurkan Migrasi Atomic
              </button>
            </div>
          </form>

          {/* Atomic Preview window */}
          <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-150">
              MIG-008: Preview Detail Sebelum Eksekusi Transfer
            </h3>

            {selectedUnit ? (
              <div className="space-y-4 animate-fade-in">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-sm font-bold text-slate-800">{selectedUnit.unit_number}</div>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                    Merek: {selectedUnit.brand} {selectedUnit.model} ({selectedUnit.year}) | Roda: {selectedUnit.tyre_count} slots
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-655 uppercase tracking-wide">
                     Daftar {attachedTyres.length} Ban Terpasang yang Ikut Bermigrasi:
                  </div>

                  {attachedTyres.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">
                      Tidak ada ban berstatus MOUNTED pada unit ini. Rangka kosong akan dipindahkan sendiri.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {attachedTyres.map((t, i) => (
                        <div key={t.serial_number} className="flex justify-between items-center bg-blue-50/50 p-2 rounded border border-blue-105">
                          <div className="flex items-center gap-2">
                            <span className="bg-blue-100 text-blue-820 font-bold font-mono text-[10px] px-1.5 py-0.5 rounded">
                              Roda {i === 0 ? 'H1' : 'H2'}
                            </span>
                            <span className="font-mono font-bold text-slate-800 text-xs">{t.serial_number}</span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-500">
                             {t.size} {t.manufacture} ({t.rtd_1} mm)
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-3 bg-amber-50 border border-amber-205 text-amber-900 rounded-lg text-xs leading-relaxed flex items-start gap-2 font-medium">
                  <AlertCircle className="h-4.5 w-4.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>PENTING:</strong> Sesuai mandate <strong>MIG-003</strong>, saat migrasi ini diklik, sistem database secara atomic akan memperbarui regional ID: <code>site_id</code> pada unit, seluruh ban mounted di atas, dan seluruh slot transaksi mounting aktif sekaligus dalam satu relasi tertutup.
                  </span>
                </div>
              </div>
            ) : (
              <div className="py-16 text-center text-slate-400 text-xs italic flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-100 rounded-lg">
                <AlertCircle className="h-6 w-6 text-slate-350" />
                <span>Pilih unit pada form migrasi kiri untuk meluncurkan preview audit.</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function getSiteName(id: number) {
  if (id === 1) return 'Holding HQ';
  if (id === 2) return 'Samboja';
  if (id === 3) return 'Berau';
  if (id === 5) return 'Lahat';
  return `Site #${id}`;
}
