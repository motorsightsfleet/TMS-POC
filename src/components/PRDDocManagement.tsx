/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import DOMPurify from 'dompurify';
import { 
  FileText, 
  Download, 
  Printer, 
  CheckCircle2, 
  Layers, 
  ShieldCheck, 
  Settings, 
  BookOpen, 
  Activity, 
  ArrowRight,
  TrendingUp,
  LineChart,
  HelpCircle,
  Truck,
  Trash2
} from 'lucide-react';

export default function PRDDocManagement() {
  const [activeSection, setActiveSection] = useState<string>('intro');

  const docTitle = "PRODUCT REQUIREMENT DOCUMENT (PRD) & TECHNICAL SPECIFICATION - TYRE MANAGEMENT SYSTEM (TMS)";
  const lastUpdated = "2026-06-12 (v1.3 SPK Update & Usability Fixes)";
  const author = "PT VBS Tyre Specialist Technical Architecture Team";

  // Raw HTML/text structure of the complete PRD for Word Export compiled beautifully
  const sections = [
    {
      id: 'intro',
      title: '1. Ringkasan Eksekutif, Nilai Bisnis, & KPI Utama',
      icon: BookOpen,
      content: `
        <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">1.1 Latar Belakang & Masalah Bisnis</h2>
        <p style="margin-bottom: 1rem; line-height: 1.6; color: #334155; font-family: sans-serif; text-align: justify;">
          Ban (Tyre) merupakan salah satu komponen biaya variabel (variable operational cost) terbesar kedua setelah bahan bakar pada industri pertambangan, logistik, dan infrastruktur alat berat. Tanpa pencatatan histori yang presisi, performa ban (tread wear rate), lifetime unit (KM/HM), dan alasan kerusakan (scrap analysis) seringkali tidak terukur dengan baik. Hal ini menyebabkan kebocoran anggaran operasional (TCO) akibat ban terbuang prematur tanpa pengajuan klaim garansi yang optimal ke produsen.
        </p>
        <p style="margin-bottom: 1rem; line-height: 1.6; color: #334155; font-family: sans-serif; text-align: justify;">
          <strong>Tyre Management System (TMS)</strong> dirancang khusus untuk menyelesaikan tantangan ini dengan mendigitalkan seluruh siklus hidup ban, mencakup pelacakan rotasi kepala-ekor trailer secara serempak, proses audit operasional ban baru, hingga analisis mutasi aset multi-site.
        </p>
        
        <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">1.2 Penghematan Biaya & Estimasi ROI (Poin Utama Nilai Bisnis)</h2>
        <ul style="margin-bottom: 1.5rem; padding-left: 1.5rem; list-style-type: disc; line-height: 1.6; color: #334155; font-family: sans-serif;">
          <li style="margin-bottom: 0.5rem;"><strong>Minimalisasi Ban Scrap Prematur (Meningkatkan Lifetime 15-25%):</strong> Melalui inspeksi tekanan (cold pressure) dan kedalaman kembangan (RTD) terjadwal, potensi kerusakan fatal seperti <em>separation</em> atau pelapis kawat hancur dapat dicegah dini dengan rotasi roda yang tepat atau perbaikan tambal ban tepat waktu.</li>
          <li style="margin-bottom: 0.5rem;"><strong>Otomatisasi Lolos Uji Klaim Pabrikan (Claim Recovery):</strong> Sistem mendeteksi ban pecah prematur akibat defect pabrik vs kelalaian operasional secara akurat, meningkatkan rasio keberhasilan klaim garansi yang bernilai jutaan rupiah per unit ban berdimensi besar (OTR).</li>
          <li style="margin-bottom: 0.5rem;"><strong>Optimalisasi Layanan Vulkanisir (Retread Yield):</strong> Memastikan pencopotan ban dilakukan tepat waktu sewaktu tapak menyentuh batas aman (misal 5-8 mm), sehingga casing carcass ban masih aman untuk proyeksi proses retreading sampai 2 kali siklus pakai ulang.</li>
        </ul>

        <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">1.3 Key Performance Indicators (KPI) yang Dimonitor</h2>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 1.5rem; font-family: sans-serif; font-size: 0.8rem; border: 1px solid #cbd5e1; text-align: left;">
          <thead>
            <tr style="background-color: #f8fafc; border-bottom: 2px solid #cbd5e1;">
              <th style="padding: 0.6rem; border: 1px solid #cbd5e1;">Metrik KPI</th>
              <th style="padding: 0.6rem; border: 1px solid #cbd5e1;">Rumus Logis Kontrol</th>
              <th style="padding: 0.6rem; border: 1px solid #cbd5e1;">Target Standar Industri</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1; font-weight: bold;">Tread Wear Rate (TWR)</td>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1;">(OTD - RTD Berjalan) / (KM Tempuh Aktif / 1000)</td>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1;">&lt; 0.15 mm per 1000 KM (Sangat Bagus)</td>
            </tr>
            <tr style="background-color: #f8fafc;">
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1; font-weight: bold;">TKPH (Ton-Kilometer per Hour)</td>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1;">Beban Rata-rata Unit (Ton) x Kecepatan Unit (KM/Jam)</td>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1;">Di bawah batas limit rekomendasi panas pabrik ban</td>
            </tr>
            <tr>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1; font-weight: bold;">Rasio Kegagalan Prematur (Premature Scrap Rate)</td>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1;">Jumlah Ban Scrap dengan Sisa Wear &lt; 70% / Total Ban Scrap</td>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1;">&lt; 10% dari total penarikan operasional</td>
            </tr>
          </tbody>
        </table>
      `
    },
    {
      id: 'hierarchy',
      title: '2. Hirarki Kontrol Perusahaan, Site Tenant, & RBAC',
      icon: Layers,
      content: `
        <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">2.1 Kebijakan Isolasi Data Sektor (Site Isolation Policy)</h2>
        <p style="margin-bottom: 1rem; line-height: 1.6; color: #334155; font-family: sans-serif; text-align: justify;">
          Untuk mendukung kolaborasi multi-kontraktor di satu wilayah pertambangan tanpa kebocoran kerahasiaan operasional, sistem mengisolasi data transaksi ban pada tingkat <strong>Site</strong> secara penuh.
        </p>
        <p style="margin-bottom: 1rem; line-height: 1.6; color: #334155; font-family: sans-serif; text-align: justify;">
          Pengguna yang login di bawah otoritas Perusahaan Kontraktor Site Samboja tidak diizinkan untuk memodifikasi atau mengakses inventaris unit ban milik Site Morowali, menjaga transparansi audit finansial secara mandiri.
        </p>

        <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">2.2 Rincian Hak Akses Berjenjang (RBAC Framework)</h2>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 1.5rem; font-family: sans-serif; font-size: 0.8rem; border: 1px solid #cbd5e1; text-align: left;">
          <thead>
            <tr style="background-color: #f8fafc; border-bottom: 2px solid #cbd5e1;">
              <th style="padding: 0.6rem; border: 1px solid #cbd5e1;">Tingkat Peran</th>
              <th style="padding: 0.6rem; border: 1px solid #cbd5e1;">Ruang Lingkup Validasi Operasi</th>
              <th style="padding: 0.6rem; border: 1px solid #cbd5e1;">Wewenang Istimewa (Permissions)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1; font-weight: bold;">Super Admin (Holdings)</td>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1;">Akses Global Multi-Tenant</td>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1;">Manajemen Perusahaan, User, Audit log security master, PRD update, persetujuan pembatalan slip penagihan.</td>
            </tr>
            <tr style="background-color: #f8fafc;">
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1; font-weight: bold;">Company Admin</td>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1;">Satu Organisasi Utama (Multi-site internal)</td>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1;">Registrasi ban baru, integrasi master trailer, pemosisian rotasi, pembersihan log sisa unit terpakai.</td>
            </tr>
            <tr>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1; font-weight: bold;">Site User (Inspector)</td>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1;">Satu Lokasi Kerja Spesifik</td>
              <td style="padding: 0.6rem; border: 1px solid #cbd5e1;">Pengukuran RTD harian, pencatatan tekanan angin, melengkapi foto autopsi ban scrap (Tidak bisa hapus data).</td>
            </tr>
          </tbody>
        </table>
      `
    },
    {
      id: 'registry',
      title: '3. Registrasi Ban, OTD, RTD & Master Unit (Phase 2)',
      icon: Settings,
      content: `
        <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">3.1 Atribut Wajib Registrasi Ban</h2>
        <p style="margin-bottom: 1rem; line-height: 1.6; color: #334155; font-family: sans-serif; text-align: justify;">
          Pencatatan data ban mewajibkan penginputan parameter teknis presisi berikut:
        </p>
        <ul style="margin-bottom: 1.5rem; padding-left: 1.5rem; list-style-type: circle; line-height: 1.6; color: #334155; font-family: sans-serif;">
          <li style="margin-bottom: 0.4rem;"><strong>OTD (Original Tread Depth):</strong> Ketebalan karet kembangan orisinal saat baru keluar dari pabrik (diukur dalam mm, berkisar antara 45 mm s.d 80 mm untuk ban dump truck pertambangan raksasa).</li>
          <li style="margin-bottom: 0.4rem;"><strong>RTD (Remaining Tread Depth):</strong> Sisa ketebalan tapak berjalan aktual yang dipantau berkala untuk mendeteksi wear limit ban.</li>
          <li style="margin-bottom: 0.4rem;"><strong>Ukuran & Jenis (Size & Pattern):</strong> Misal 27.00R49 dengan klasifikasi pattern E-4 (tapak bebatuan tajam) guna mencocokkan traksi kelayakan unit berat di medan batubara.</li>
        </ul>

         <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">3.2 Konfigurasi Axle & Traksi Unit Alat Berat</h2>
         <p style="margin-bottom: 1rem; line-height: 1.6; color: #334155; font-family: sans-serif; text-align: justify;">
          Sistem mendukung pemetaan visual sumbu ban (axle mapping) mulai dari dump truck engkel, tronton, hingga trailer pengangkut logistik berkekuatan 12 s.d 24 roda untuk memastikan penagihan dan rotasi ban dilakukan pada titik roda yang tepat.
         </p>
      `
    },
    {
      id: 'transactions',
      title: '4. Transaksi Transaksional Ban, SPK & Migrasi Antar Site',
      icon: Activity,
      content: `
        <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">4.1 Aturan Pergantian Ban (Mounting & Demounting Rules)</h2>
        <p style="margin-bottom: 1rem; line-height: 1.6; color: #334155; font-family: sans-serif; text-align: justify;">
          Untuk menjaga integritas data riwayat kilometer berjalan:
        </p>
        <ul style="margin-bottom: 1.5rem; padding-left: 1.5rem; list-style-type: decimal; line-height: 1.6; color: #334155; font-family: sans-serif;">
          <li style="margin-bottom: 0.4rem;">Sistem membatasi pemasangan ban (mounting) hanya jika ban target berstatus <strong>STOCK</strong> di gudang internal site yang sama.</li>
          <li style="margin-bottom: 0.4rem;">Pelepasan ban (demounting) mewajibkan input Odometer Unit Akhir, sisa kembangan (RTD), serta penentuan status akhir ban apakah layak disimpan di gudang (Spare), masuk antrean retread untuk vulkanisir, atau dibuang langsung (Scrap).</li>
        </ul>

         <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">4.2 Manajemen SPK (Work Order) Fleksibel</h2>
         <p style="margin-bottom: 1rem; line-height: 1.6; color: #334155; font-family: sans-serif; text-align: justify;">
          Penerbitan Surat Perintah Kerja (SPK) untuk otorisasi mekanik mencakup seluruh perubahan rotasi ban. Manajemen SPK <strong>tidak lagi dieksekusi secara otomatis</strong> ke inventaris pada saat rilis SPK, melainkan memberikan kendali asinkron penuh kepada Tyre Planner:
         </p>
         <ul style="margin-bottom: 1.5rem; padding-left: 1.5rem; list-style-type: decimal; line-height: 1.6; color: #334155; font-family: sans-serif;">
           <li style="margin-bottom: 0.4rem;"><strong>Edit & Hapus SPK:</strong> Formulir SPK yang berstatus RELEASED dapat diedit komponen detailnya atau dibatalkan (Delete) demi mencegah kesalahan pencatatan tanpa menyisakan <i>garbage data</i>.</li>
           <li style="margin-bottom: 0.4rem;"><strong>Penyelesaian Manual (Tandai Selesai):</strong> SPK yang surat perintah lapangannya telah dikerjakan fisik oleh mekanik dicentang selesai (EXECUTED) melalui sistem.</li>
         </ul>

         <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">4.3 Peningkatan UI/UX Detail</h2>
         <p style="margin-bottom: 1rem; line-height: 1.6; color: #334155; font-family: sans-serif; text-align: justify;">
          Modal dialog pelacakan seri riwayat detail untuk satu nomor seri ban dilengkapi dengan pembatasan maksimal tinggi proporsional dan overflow dinamis dinavigasi ke sumbu vertikal. Hal ini memastikan UI tidak terpotong (cut-off) pada layar panel instrumen HD resolusi standar.
         </p>

         <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">4.4 Migrasi Aset Lintas Sister-Site</h2>
         <p style="margin-bottom: 1rem; line-height: 1.6; color: #334155; font-family: sans-serif; text-align: justify;">
          Aset ban atau satu unit kendaraan penuh dapat dipindahkan tugasnya ke site berbeda melalui modul migrasi. Sistem mengunci data mutasi, membekukan riwayat di site asal, dan secara dinamis membuka otorisasi kontrol harian di site penerima dengan menginstansiasi log audit penugasan baru.
         </p>
      `
    },
    {
      id: 'enhanced',
      title: '5. Sinkronisasi Serentak Trailer Swap & Rotasi Gandengan',
      icon: Truck,
      content: `
        <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">5.1 Kompleksitas Gandengan Tanpa Odometer Mesin</h2>
        <p style="margin-bottom: 1rem; line-height: 1.6; color: #334155; font-family: sans-serif; text-align: justify;">
          Unit gandengan (trailer) tidak memiliki mesin pendorong ataupun dashboard odometer mandiri, namun ban di ekor gandengan tetap menguras karet kembangan akibat traksi gesekan aspal. Gandengan ini ditarik oleh kepala penggerak (prime mover) yang bergonta-ganti dengan cepat di lapangan pertambangan.
        </p>

        <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">5.2 Protokol Mesin Trailer Swap (Simultaneous Delta Injector)</h2>
        <ul style="margin-bottom: 1.5rem; padding-left: 1.5rem; list-style-type: decimal; line-height: 1.6; color: #334155; font-family: sans-serif;">
          <li style="margin-bottom: 0.4rem;"><strong>Fase Tempel (Pairing):</strong> Gandengan didaftarkan menempel pada Kepala Unit A, mengunci odometer awal Kepala Unit A.</li>
          <li style="margin-bottom: 0.4rem;"><strong>Fase Pelepasan (Uncoupling):</strong> Operator menginput Odometer Akhir Kepala Unit A saat trailer dilepaskan.</li>
          <li style="margin-bottom: 0.4rem;"><strong>Injeksi Distribusi Jarak Tempuh:</strong> Sistem otomatis menghitung selisih <strong>Odo_Akhir - Odo_Awal</strong>, lalu menyuntikkan angka delta KM/HM tersebut kepada seluruh ban yang terpasang di gandengan tersebut sekaligus, tanpa memodifikasi log ban kepala traktor secara keliru.</li>
          <li style="margin-bottom: 0.4rem;"><strong>Fase Penugasan Baru:</strong> Trailer siap disambungkan kembali ke Kepala Unit B dan siklus otomatisasi jarak kerja diulang secara berkelanjutan.</li>
        </ul>
      `
    },
    {
      id: 'analytics',
      title: '6. Berita Acara Billing Ban & PDF Otorisasi Finansial',
      icon: FileText,
      content: `
        <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">6.1 otomatisasi Rekonsiliasi Billing Ban Baru</h2>
        <p style="margin-bottom: 1rem; line-height: 1.6; color: #334155; font-family: sans-serif; text-align: justify;">
          Untuk mempercepat cashflow penagihan atas jasa monitoring ban ataupun pengadaan unit baru, sistem menyediakan modul **Cost & Billing Reconciliation**. Laporan ini mendokumentasikan nilai moneter pengadaan ban baru, alokasi anggaran tambal ban (repair), serta retreading secara transparan untuk rentang waktu bulanan maupun kustomisasi kalender.
        </p>

        <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">6.2 Validitas Dokumen Otorisasi Berita Acara (.PDF)</h2>
        <p style="margin-bottom: 1rem; line-height: 1.6; color: #334155; font-family: sans-serif; text-align: justify;">
          Sistem mengintegrasikan generator PDF standar korporat menggunakan modul **jsPDF** & **jspdf-autotable**. Dokumen yang diunduh langsung diformat rapi dengan kop berita acara sah, pencatatan tanggal cetak otomatis, nama petugas otorisasi, tabel rincian transaksi ban baru yang menjadi dasar penagihan, serta kartu penandatanganan tiga arah:
        </p>
        <ol style="margin-bottom: 1.5rem; padding-left: 1.5rem; list-style-type: decimal; line-height: 1.6; color: #334155; font-family: sans-serif;">
          <li><strong>Dibuat Oleh:</strong> Tyre Coordinator / Planner kontraktor pelaksana.</li>
          <li><strong>Diperiksa Oleh:</strong> Site Administrator Supervisor perwakilan armada.</li>
          <li><strong>Disetujui & Diterima Oleh:</strong> Client Representative Finance atau Project Manager Site.</li>
        </ol>
      `
    },
    {
      id: 'scrapanalytics',
      title: '7. Analisis Autopsi Kegagalan & Dashboard Scrap (v1.2 Terbaru)',
      icon: Trash2,
      content: `
        <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">7.1 Konsep Autopsi Kegagalan Ban (Failure Diagnosis)</h2>
        <p style="margin-bottom: 1rem; line-height: 1.6; color: #334155; font-family: sans-serif; text-align: justify;">
          Setelah ban dinyatakan mangkrak (Scrap), tim foreman wajib melakukan autopsi kerusakan fisik. Sistem menyediakan form isian dokumentasi foto bukti kerusakan, alasan pemicu (road hazard, improper inflation, run-flat, dll.), klasifikasi kerusakan (seperti dinding ban robek, bead pecah, tapak terkikis habis), tebal tapak ban sisa harian terkecil, serta sisa wear aktual saat dibuang.
        </p>

        <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">7.2 Fitur Unggulan Dashboard Analisis Scrap</h2>
        <ul style="margin-bottom: 1.5rem; padding-left: 1.5rem; list-style-type: disc; line-height: 1.6; color: #334155; font-family: sans-serif;">
          <li style="margin-bottom: 0.4rem;"><strong>Rata-rata Tingkat Keausan (Wear %):</strong> Menganalisis seberapa efisien ban digunakan sebelum hancur. Jika rata-rata wear % di bawah 70% dan ban sudah discrap, sistem memberikan label peringatan kerusakan dini (premature failure alert).</li>
          <li style="margin-bottom: 0.4rem;"><strong>Tren Bulanan Kerusakan (Monthly Timeline):</strong> Visualisasi linier Recharts melacak tren penumpukan limbah ban per periode satu tahun berjalan demi mendeteksi kondisi jalan tambang terburuk musiman (misalnya saat musim hujan memicu batuan andesit tajam longsor).</li>
          <li style="margin-bottom: 0.4rem;"><strong>Distribusi Atribut Ban Cacat:</strong> Pengelompokan interaktif kerusakan berdasarkan Ukuran Ban, Merk Produsen, Desain Tapak (Pattern), serta Sebab Utama Kegagalan untuk dasar evaluasi procurement berikutnya.</li>
          <li style="margin-bottom: 0.4rem;"><strong>Sistem Validasi Klaim Garansi:</strong> Memfilter secara instan ban scrap akibat cacat manufaktur yang layak diajukan ganti rugi (eligible claim tracking) untuk memulihkan kerugian operasional site.</li>
        </ul>
      `
    },
    {
      id: 'roadmap',
      title: '8. Roadmap Pengembangan & Integrasi Masa Depan',
      icon: TrendingUp,
      content: `
        <h2 style="font-size: 1.3rem; color: #0f172a; margin-top: 1.5rem; margin-bottom: 0.5rem; font-family: sans-serif; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.3rem;">8.1 Rencana Pengembangan Masa Depan (Future Roadmap)</h2>
        <ul style="margin-bottom: 1.5rem; padding-left: 1.5rem; list-style-type: decimal; line-height: 1.6; color: #334155; font-family: sans-serif;">
          <li style="margin-bottom: 0.5rem;"><strong>Fase 1 - Integrasi Sensor nirkabel TPMS (Tyre Pressure Monitoring System):</strong> Pemasangan sensor tekanan digital nirkabel di katup udara ban untuk mengirim telemetri tekanan & suhu ban real-time langsung ke kabin operator dan server TMS melalui koneksi IoT LoRaWAN di site tambang. Hal ini akan mencegah overheat ban penyebab ledakan instan di jalan hauling.</li>
          <li style="margin-bottom: 0.5rem;"><strong>Fase 2 - Peta Integrasi ERP Korporat (SAP / Oracle Financials):</strong> Penyelarasan mutasi biaya ban baru secara asinkron dengan modul persediaan gudang ERP milik klien utama, meniadakan selisih administrasi stok logistik di akhir bulan.</li>
          <li style="margin-bottom: 0.5rem;"><strong>Fase 3 - Machine Learning Wear Rate Prediction:</strong> Algoritma prediktif cerdas memprediksi sisa hari pakai ban berdasarkan histori gaya berkendara operator, beban muatan tonase dump truck, dan temperatur harian daerah operasional.</li>
        </ul>
      `
    }
  ];

  // Export to standard Word HTML Blob format using XML namespace configurations.
  // Microsoft Word handles this perfectly when downloaded as .doc extension.
  const exportToWord = () => {
    let htmlContent = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <title>PRD Tyre Management System</title>
        <style>
          body { font-family: 'Arial', sans-serif; line-height: 1.6; color: #1e293b; padding: 20px; }
          h1 { color: #0f172a; text-align: center; border-bottom: 3px double #94a3b8; padding-bottom: 15px; margin-bottom: 30px; font-size: 24pt; }
          h2 { color: #1e293b; border-bottom: 1px solid #cbd5e1; padding-bottom: 5px; margin-top: 25px; font-size: 16pt; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th { background-color: #f1f5f9; padding: 10px; border: 1px solid #cbd5e1; font-weight: bold; }
          td { padding: 10px; border: 1px solid #cbd5e1; }
          p { margin-bottom: 15px; text-align: justify; }
          ul, ol { margin-bottom: 20px; padding-left: 20px; }
          li { margin-bottom: 8px; }
          .meta-box { border: 1px solid #e2e8f0; background-color: #f8fafc; padding: 15px; margin-bottom: 30px; border-radius: 8px; }
          .meta-item { font-size: 10pt; color: #475569; margin-bottom: 5px; }
        </style>
      </head>
      <body>
        <h1>${docTitle}</h1>
        <div class="meta-box">
          <div class="meta-item"><strong>Judul:</strong> Dokumen Persyaratan Produk (PRD) Tambang</div>
          <div class="meta-item"><strong>Tanggal Pembuatan:</strong> 2026-06-12</div>
          <div class="meta-item"><strong>Versi Dokumen:</strong> v1.3 SPK Update (Sistem Otomasi Gantengan & Work Order)</div>
          <div class="meta-item"><strong>Penyunting Dokumen:</strong> ${author}</div>
          <div class="meta-item"><strong>Status:</strong> Disetujui & Diimplementasikan (PROD)</div>
        </div>
    `;

    // Concat all sections
    sections.forEach((sec) => {
      htmlContent += `
        <div style="page-break-after: always; margin-bottom: 40px;">
          <h1 style="font-size: 18pt; text-align: left; border-bottom: 2px solid #475569; padding-bottom: 5px; margin-bottom: 15px; color: #020617;">
            ${sec.title}
          </h1>
          ${sec.content}
        </div>
      `;
    });

    htmlContent += `
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff' + htmlContent], {
      type: 'application/msword;charset=utf-8'
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'PRD_TYRE_MANAGEMENT_SYSTEM_VBSYSTEM.doc';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Printing styling trigger which automatically selects just the paperwork class & launches native window.print()
  const handlePrint = () => {
    window.print();
  };

  const getSectionIcon = (id: string, IconComponent: any) => {
    return <IconComponent className={`h-4 w-4 ${activeSection === id ? 'text-slate-950' : 'text-slate-500'}`} />;
  };

  return (
    <div className="space-y-6">
      
      {/* Upper header banner dashboard config */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="bg-amber-100 text-amber-800 text-[10px] font-black font-mono px-2 py-0.5 rounded-full uppercase tracking-wider">
              Super Admin Gateway Key
            </span>
          </div>
          <h1 className="text-xl font-black text-slate-800 flex items-center gap-2 tracking-tight">
            <FileText className="h-5.5 w-5.5 text-amber-500" />
            Product Requirement Document (PRD) & Technical Spec
          </h1>
          <p className="text-xs text-slate-400 font-medium">
            Arsip dokumen lengkap desain aplikasi, alur fungsional, dan skema validasi audit korporasi ban tambang.
          </p>
        </div>

        {/* Toolbar export buttons */}
        <div className="flex flex-wrap items-center gap-2">
          
          <button
            type="button"
            onClick={exportToWord}
            className="px-3.5 py-1.5 bg-indigo-600 text-white font-bold text-xs rounded-lg hover:bg-indigo-700 transition flex items-center gap-1.5 cursor-pointer shadow"
          >
            <Download className="h-4 w-4" />
            Unduh Dokumen Word (.doc)
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-1.5 bg-slate-800 text-white font-bold text-xs rounded-lg hover:bg-slate-900 transition flex items-center gap-1.5 cursor-pointer shadow"
          >
            <Printer className="h-4 w-4" />
            Cetak PDF / Print
          </button>
        </div>
      </div>

      {/* Screen layout divided content reading */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Table of contents panel (Left width: 1/4) */}
        <div className="lg:col-span-1 space-y-4 print:hidden">
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden p-4">
            <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-3 font-mono">
              Daftar Bab Spesifikasi
            </span>

            <div className="space-y-1">
              {sections.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-left rounded-lg transition text-xs font-semibold ${
                    activeSection === sec.id
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10'
                      : 'hover:bg-slate-50 text-slate-600 hover:text-slate-800'
                  }`}
                >
                  {getSectionIcon(sec.id, sec.icon)}
                  <span className="truncate">{sec.title.substring(3)}</span>
                </button>
              ))}
            </div>

            <div className="border-t border-slate-100 mt-4 pt-4 space-y-2">
              <div className="bg-slate-50 rounded-lg p-3 text-[11px] border border-slate-200/50 leading-relaxed text-slate-500">
                <div className="font-mono font-bold text-slate-700 uppercase mb-1">Status Dokumen:</div>
                <div className="flex items-center gap-1.5 text-emerald-600 font-bold font-sans">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Disetujui (Approved)
                </div>
                <div className="mt-2 text-slate-400 text-[10px] font-mono">
                  Selesai diuji coba & dipasangkan pada modul dashboard & pertukaran trailer.
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Content Viewer (Right width: 3/4) */}
        <div id="prd-printable-sheet" className="lg:col-span-3 bg-white border border-slate-200 rounded-xl shadow-sm p-6 sm:p-8 space-y-6 print:border-none print:shadow-none print:p-0">
          
          {/* Document Masthead Frame */}
          <div className="border-b-2 border-slate-800/80 pb-6">
            <div className="text-center space-y-2">
              <h2 className="text-lg font-black text-slate-900 uppercase font-sans tracking-tight">
                {docTitle}
              </h2>
              <p className="text-xs text-slate-500 font-medium font-sans">
                Dokumen Resmi Spesifikasi Rekayasa Perangkat Lunak Operasional Tambang
              </p>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4 text-[10px] font-mono text-slate-500 max-w-2xl mx-auto border-t border-slate-100 mt-4">
                <div className="bg-slate-50 p-1.5 rounded text-center">
                  <div className="font-bold text-slate-400">STATUS</div>
                  <div className="text-slate-800 font-bold">APPROVED DEPLOY</div>
                </div>
                <div className="bg-slate-50 p-1.5 rounded text-center">
                  <div className="font-bold text-slate-400">PEMBUATAN</div>
                  <div className="text-slate-800 font-bold">2026-06-12</div>
                </div>
                <div className="bg-slate-50 p-1.5 rounded text-center">
                  <div className="font-bold text-slate-400">VERSI</div>
                  <div className="text-indigo-600 font-bold">v1.3 ENHANCED</div>
                </div>
                <div className="bg-slate-50 p-1.5 rounded text-center">
                  <div className="font-bold text-slate-400">AUTHORID</div>
                  <div className="text-slate-800 font-bold">VBSYSTEM DEPT</div>
                </div>
              </div>

            </div>
          </div>

          {/* Core Content Body (Rendered seamlessly) */}
          <div className="print:hidden prose prose-slate max-w-none text-slate-700">
            {/* Display active highlighted interactive section */}
            {sections.map((sec) => (
              sec.id === activeSection && (
                <div key={sec.id} className="animate-fade-in space-y-4 font-sans">
                  <h3 className="text-lg font-black text-slate-900 border-b pb-2 mb-4">
                    {sec.title}
                  </h3>
                  <div 
                    className="text-xs leading-relaxed font-sans font-medium text-slate-600 space-y-4"
                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(sec.content) }} 
                  />
                </div>
              )
            ))}
          </div>

          {/* Printable Layout Output (Only visible under native print/PDF compilation!) */}
          <div className="hidden print:block space-y-8 font-sans">
            {sections.map((sec) => (
              <div key={sec.id} className="page-break-after-always space-y-4 font-sans">
                <h3 className="text-md font-bold text-slate-900 border-b border-slate-350 pb-1 mb-3">
                  {sec.title}
                </h3>
                <div 
                  className="text-xs leading-relaxed font-sans font-medium text-slate-600 space-y-4"
                  dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(sec.content) }} 
                />
              </div>
            ))}
          </div>

        </div>

      </div>

    </div>
  );
}
