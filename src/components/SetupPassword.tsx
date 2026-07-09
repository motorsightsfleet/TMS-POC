import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, Lock, User, CheckCircle2, AlertCircle, KeyRound, ArrowRight } from 'lucide-react';

interface SetupPasswordProps {
  token: string;
  onSuccess: (updatedUser: any) => void;
}

export default function SetupPassword({ token, onSuccess }: SetupPasswordProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Auto-fill some suggestions based on token or username if possible
  const handleVerifyAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Client-side validations
    const cleanUsername = username.trim();
    if (cleanUsername.length < 3) {
      setError('Username minimal harus berisi 3 karakter.');
      return;
    }
    if (password.length < 6) {
      setError('Password baru minimal harus berisi 6 karakter demi aspek keamanan tinggi (SEC-008).');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konformasi password tidak cocok. Harap periksa kembali.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/verify-setup-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          username: cleanUsername,
          password
        })
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(data.message || 'Akun Anda berhasil divalidasi dan diaktifkan!');
        setTimeout(() => {
          onSuccess(data.user);
        }, 3000);
      } else {
        setError(data.error || 'Gagal memverifikasi token pendaftaran.');
      }
    } catch (err: any) {
      setError(`Gagal terhubung ke server: ${err.message || 'Timeout'}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center font-sans text-slate-100 p-4 md:p-8 selection:bg-amber-500 selection:text-slate-950">
      <div className="w-full max-w-lg bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 overflow-hidden p-6 md:p-10 space-y-6 balance-container">
        
        {/* Header Branding */}
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 bg-amber-500/10 text-amber-500 rounded-full mb-2 border border-amber-500/20">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">Setup Kredensial Mandiri</h1>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Selamat datang! Silakan tentukan Username unik dan Password rahasia Anda sendiri untuk mengaktifkan akses Anda ke VrindoLink.
          </p>
        </div>

        {/* State Alerts */}
        {error && (
          <div className="p-4 bg-red-500/15 border border-red-500/30 text-red-200 rounded-lg text-xs flex items-start gap-2.5 animate-fadeIn">
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Gagal mendaftar:</span> {error}
            </div>
          </div>
        )}

        {success && (
          <div className="p-4 bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 rounded-lg text-xs flex items-start gap-2.5 animate-fadeIn">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Sukses:</span> {success}
              <p className="text-[10px] text-emerald-400/80 mt-1">Mengalihkan Anda ke halaman login utama...</p>
            </div>
          </div>
        )}

        {!success && (
          <form onSubmit={handleVerifyAndSubmit} className="space-y-4">
            {/* Token Info indicator (read-only validation proof) */}
            <div className="bg-slate-900/60 border border-slate-700/50 rounded-lg p-3 text-left">
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block mb-0.5">Kode Token Anda</span>
              <span className="text-[10px] font-mono text-amber-500/80 truncate block">{token}</span>
            </div>

            {/* Username Input */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                Username Pilihan *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400">
                  <User className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  required
                  placeholder="Masukkan username unik (cth: budi_ops)"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/\s+/g, '').toLowerCase())}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 pl-10 pr-4 text-xs font-semibold text-slate-100 placeholder-slate-550 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all font-mono"
                />
              </div>
              <span className="text-[9px] text-slate-400 block pl-1">
                Tanpa spasi, akan otomatis diubah menjadi huruf kecil.
              </span>
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                Kata Sandi Baru (Password) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Masukkan password Anda (min. 6 karakter)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 pl-10 pr-10 text-xs font-medium text-slate-100 placeholder-slate-550 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password Input */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                Konfirmasi Kata Sandi *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Ketik ulang password baru Anda"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 pl-10 pr-4 text-xs font-medium text-slate-100 placeholder-slate-550 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all font-mono"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition-all shadow-md active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 mt-4"
            >
              {isLoading ? (
                <>
                  <div className="h-3 w-3 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                  Memproses Aktifasi...
                </>
              ) : (
                <>
                  Simpan & Aktifkan Akun Saya
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}

        <div className="text-center pt-2">
          <a
            href="/"
            className="text-[10px] text-slate-500 hover:text-amber-500 font-bold hover:underline"
          >
            Kembali ke Halaman Login Utama
          </a>
        </div>

      </div>
    </div>
  );
}
