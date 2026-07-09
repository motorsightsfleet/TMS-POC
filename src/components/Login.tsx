/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User, Company } from '../types';
import { Lock, Mail, LogIn, KeyRound, Eye, EyeOff, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';

interface LoginProps {
  users: User[];
  companies: Company[];
  onLoginSuccess: (user: User) => void;
  onUpdateUserPassword: (userId: number, newPass: string) => void;
  onUpdateUsersList?: (updatedUsers: User[]) => void;
  onLogAudit?: (action: string, targetType: string, targetId: string | number, values?: any, actorUser?: User) => void;
}

export default function Login({
  users,
  companies,
  onLoginSuccess,
  onUpdateUserPassword,
  onUpdateUsersList,
  onLogAudit
}: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Password reset section state
  const [isResetMode, setIsResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetStep, setResetStep] = useState<1 | 2>(1); // 1: find email, 2: enter new password
  const [targetResetUser, setTargetResetUser] = useState<User | null>(null);

  // Find company of user
  const getUserCompanyCode = (user: User) => {
    const comp = companies.find(c => c.id === user.company_id);
    return comp ? comp.code : 'UNKNOWN';
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const emailTrimmed = email.trim();
    const passwordRaw = password;

    if (!emailTrimmed || !passwordRaw) {
      setError('Email/Username dan Password wajib diisi!');
      return;
    }

    try {
      const existingSessionId = localStorage.getItem('tms_session_id');
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailTrimmed,
          password: passwordRaw,
          sessionId: existingSessionId || undefined
        })
      });

      const resData = await response.json();

      if (resData.success) {
        setSuccess(`Selamat datang kembali, ${resData.user.name}!`);
        
        if (resData.sessionId) {
          localStorage.setItem('tms_session_id', resData.sessionId);
        }

        // Trigger dynamic user list sync to keep the local memory in-sync with DB counters (lockouts, sessions, etc.)
        if (onUpdateUsersList) {
          fetch('/api/data/users')
            .then(res => res.json())
            .then(resJson => {
              if (resJson.success && Array.isArray(resJson.data)) {
                onUpdateUsersList(resJson.data);
              }
            })
            .catch(e => console.error("Error refreshing users cache list after login:", e));
        }

        setTimeout(() => {
          onLoginSuccess(resData.user);
        }, 800);
      } else {
        setError(resData.error || 'Autentikasi gagal.');

        // Trigger audit logs and status updates
        const foundUser = users.find(u => 
          u.email.toLowerCase() === emailTrimmed.toLowerCase() || 
          (u.username && u.username.toLowerCase() === emailTrimmed.toLowerCase())
        );

        if (resData.locked) {
          if (onLogAudit && foundUser) {
            onLogAudit('USER_ACCOUNT_LOCKED', 'user', foundUser.id, undefined, foundUser);
          }
        } else {
          if (onLogAudit) {
            onLogAudit('USER_LOGIN_FAILED', 'session', emailTrimmed, undefined, foundUser);
          }
        }

        // Trigger user listing refresh to reflect state change
        if (onUpdateUsersList) {
          fetch('/api/data/users')
            .then(res => res.json())
            .then(resJson => {
              if (resJson.success && Array.isArray(resJson.data)) {
                onUpdateUsersList(resJson.data);
              }
            })
            .catch(e => console.error("Error updating lock states:", e));
        }
      }
    } catch (err: any) {
      console.error("Login request error:", err);
      setError('Koneksi jaringan gagal. Mohon periksa koneksi internet Anda.');
    }
  };

  const handleDemoLogin = (user: User) => {
    setEmail(user.email);
    if (user.email.toLowerCase() === 'management@vbsystem.net') {
      setPassword('Smkn1Blitar!');
    } else {
      setPassword('admin123');
    }
    setError(null);
  };

  // Process Password Reset Flow (Solves "reset password tidak bisa")
  const handleCheckResetEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!resetEmail.trim()) {
      setError('Masukkan email Anda untuk memulihkan sandi.');
      return;
    }

    const found = users.find(u => u.email.toLowerCase() === resetEmail.trim().toLowerCase());
    if (!found) {
      setError('Email tidak terdaftar sebagai pengguna TMS.');
      return;
    }

    setTargetResetUser(found);
    setResetStep(2);
  };

  const handleSetNewPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!targetResetUser) return;

    if (newPassword.length < 6) {
      setError('Sandi baru harus minimal 6 karakter demi standar keamanan (SEC-008).');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError('Konformasi sandi tidak cocok dengan sandi baru.');
      return;
    }

    // Call state modifier to update password persistently
    onUpdateUserPassword(targetResetUser.id, newPassword);

    setSuccess(`Kredensial berhasil diperbarui untuk ${targetResetUser.name}! Silakan login menggunakan sandi baru.`);
    
    // Back to standard mode
    setTimeout(() => {
      setEmail(targetResetUser.email);
      setPassword(newPassword);
      setIsResetMode(false);
      setResetStep(1);
      setTargetResetUser(null);
      setNewPassword('');
      setConfirmNewPassword('');
      setResetEmail('');
      setSuccess(null);
    }, 2500);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center font-sans text-slate-100 p-4 md:p-8 selection:bg-amber-500 selection:text-slate-950">
      <div className="w-full max-w-5xl bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        
        {/* Left Side: Brand Accent */}
        <div className="lg:col-span-5 bg-gradient-to-br from-amber-500 to-amber-700 p-8 md:p-12 flex flex-col justify-between text-slate-950 relative overflow-hidden">
          {/* Subtle grid pattern background */}
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#000_1px,transparent_1px)] [background-size:16px_16px]"></div>
          
          <div className="relative z-10 space-y-4">
            <div className="space-y-1">
              <h1 className="text-2xl md:text-3xl font-black tracking-tight leading-none text-slate-900">
                VrindoLink
              </h1>
              <p className="text-xs font-semibold tracking-wider font-mono uppercase text-amber-950">
                Driving Efficiency, Ensuring safety.
              </p>
            </div>
          </div>

          <div className="relative z-10 space-y-4 my-8 lg:my-0">
            <blockquote className="text-sm font-medium leading-relaxed italic text-amber-950/90 border-l-2 border-amber-900 pl-4">
              "Accurate data. Smarter decisions.<br />
              One platform to monitor, manage, and optimize tyre operations across all sites."
            </blockquote>
            

          </div>

          <div className="relative z-10 text-[10px] text-amber-950/80 font-mono">
            © 2026 VrindoLink. Seluruh hak cipta dilindungi.
          </div>
        </div>

        {/* Right Side: Login & Reset Password Forms */}
        <div className="lg:col-span-7 p-8 md:p-12 flex flex-col justify-center bg-slate-800/50 balance-container">
          
          {/* Status alerts */}
          {error && (
            <div className="mb-6 p-4 bg-red-500/15 border border-red-500/30 text-red-200 rounded-lg text-xs flex items-start gap-2.5 animate-fadeIn">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Gagal:</span> {error}
              </div>
            </div>
          )}

          {success && (
            <div className="mb-6 p-4 bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 rounded-lg text-xs flex items-start gap-2.5 animate-fadeIn">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Sukses:</span> {success}
              </div>
            </div>
          )}

          {!isResetMode ? (
            /* Login Form */
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                  <LogIn className="h-5 w-5 text-amber-500" /> Masuk ke Dashboard
                </h2>
                <p className="text-xs text-slate-400">
                  Masukkan e-mail atau username serta sandi akses Anda.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                    E-mail atau Username
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400">
                      <Mail className="h-4 w-4" />
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="Masukkan alamat email atau username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 pl-10 pr-4 text-xs font-medium text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                      Kata Sandi (Password)
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsResetMode(true)}
                      className="text-[10px] text-amber-500 font-bold hover:underline"
                    >
                      Reset Sandi?
                    </button>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400">
                      <Lock className="h-4 w-4" />
                    </span>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="Masukkan sandi akses"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 pl-10 pr-10 text-xs font-medium text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all font-mono"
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

                <button
                  type="submit"
                  className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition-all shadow-md active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 mt-2"
                >
                  <LogIn className="h-4 w-4" />
                  Masuk Sekarang
                </button>
              </form>

              {/* Quick Select Demo Accounts (Hidden per User Request) */}
              {false && (
                <div className="border-t border-slate-700/60 pt-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Pilih Profil Simulasi Instan (Role Demo)
                    </span>
                    <span className="text-[9px] bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded font-mono font-bold">
                      PRESETS
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                    {users.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => handleDemoLogin(u)}
                        className={`text-left p-2.5 rounded-lg border text-xs transition duration-200 cursor-pointer ${
                          email.toLowerCase() === u.email.toLowerCase()
                            ? 'bg-amber-500/10 border-amber-500 text-amber-200 shadow-sm'
                            : 'bg-slate-900/60 border-slate-700/80 text-slate-300 hover:bg-slate-900 hover:border-slate-600'
                        }`}
                      >
                        <div className="font-bold flex items-center justify-between">
                          <span>{u.name}</span>
                          <span className={`text-[8px] px-1 rounded font-mono uppercase font-bold tracking-tight ${
                            u.role === 'super_admin' ? 'bg-red-500/20 text-red-400' :
                            u.role === 'company_admin' ? 'bg-indigo-500/20 text-indigo-400' :
                            u.role === 'site_admin' ? 'bg-amber-500/20 text-amber-400' :
                            'bg-emerald-500/20 text-emerald-400'
                          }`}>
                            {u.role.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono mt-1 break-all select-all flex justify-between">
                          <span>{u.email}</span>
                          <span className="text-slate-500 opacity-60">Sandi: admin123</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Reset Password Form (Fully functioning with state updating) */
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                  <KeyRound className="h-5 w-5 text-amber-500" /> Pemulihan Sandi Mandiri
                </h2>
                <p className="text-xs text-slate-400">
                  Kemudahan setel ulang sandi secara instan dengan verifikasi e-mail terdaftar.
                </p>
              </div>

              {resetStep === 1 ? (
                /* Step 1: E-mail Check */
                <form onSubmit={handleCheckResetEmail} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                      Masukkan E-mail Akun Anda
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400">
                        <Mail className="h-4 w-4" />
                      </span>
                      <input
                        type="email"
                        required
                        placeholder="contoh: ho_admin@bukit.com"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 pl-10 pr-4 text-xs font-medium text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsResetMode(false);
                        setError(null);
                      }}
                      className="w-1/3 py-2 bg-slate-900 hover:bg-slate-950 border border-slate-700 text-slate-300 font-bold text-xs rounded-lg transition-all"
                    >
                      Kembali Log In
                    </button>
                    <button
                      type="submit"
                      className="w-2/3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition-all"
                    >
                      Verifikasi & Lanjutkan
                    </button>
                  </div>
                </form>
              ) : (
                /* Step 2: Set New Password */
                <form onSubmit={handleSetNewPassword} className="space-y-4 font-sans">
                  <div className="bg-slate-900/80 border border-slate-700 p-3 rounded-lg text-xs space-y-1">
                    <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">ID AKUN TERVERIFIKASI:</div>
                    <div className="font-bold text-slate-200">{targetResetUser?.name}</div>
                    <div className="font-mono text-[10px] text-slate-400">{targetResetUser?.email}</div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                      Kata Sandi Baru (New Password)
                    </label>
                    <div className="relative font-mono">
                      <span className="absolute left-3 top-2.5 text-slate-400">
                        <Lock className="h-4 w-4" />
                      </span>
                      <input
                        type="password"
                        required
                        placeholder="Minimal 6 karakter"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 pl-10 pr-4 text-xs font-medium text-slate-100 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 font-sans">
                    <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                      Konfirmasi Kata Sandi Baru
                    </label>
                    <div className="relative font-mono">
                      <span className="absolute left-3 top-2.5 text-slate-400">
                        <Lock className="h-4 w-4" />
                      </span>
                      <input
                        type="password"
                        required
                        placeholder="Ulangi sandi baru"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 pl-10 pr-4 text-xs font-medium text-slate-100 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 font-sans pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setResetStep(1);
                        setTargetResetUser(null);
                        setError(null);
                      }}
                      className="w-1/3 py-2 bg-slate-900 hover:bg-slate-950 border border-slate-700 text-slate-300 font-bold text-xs rounded-lg transition-all"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="w-2/3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition-all"
                    >
                      Simpan & Update Sandi
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
          
        </div>
      </div>
    </div>
  );
}
