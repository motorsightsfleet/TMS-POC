import React, { useState, useEffect } from 'react';
import { X, ShieldAlert, Lock, Unlock, AlertTriangle, Hammer, Trash2 } from 'lucide-react';

interface SafetyConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  actionText?: string;
  severity?: 'warning' | 'danger' | 'info';
  requireSlider?: boolean;
  requireTypedWord?: string;
}

export default function SafetyConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  actionText = 'Konfirmasi',
  severity = 'warning',
  requireSlider = true,
  requireTypedWord
}: SafetyConfirmModalProps) {
  const [sliderValue, setSliderValue] = useState(0);
  const [typedValue, setTypedValue] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSliderValue(0);
      setTypedValue('');
      setIsUnlocked(false);
    }
  }, [isOpen]);

  useEffect(() => {
    let unlocked = true;
    if (requireSlider && sliderValue < 100) {
      unlocked = false;
    }
    if (requireTypedWord && typedValue.trim().toUpperCase() !== requireTypedWord.toUpperCase()) {
      unlocked = false;
    }
    setIsUnlocked(unlocked);
  }, [sliderValue, typedValue, requireSlider, requireTypedWord]);

  if (!isOpen) return null;

  const severityStyles = {
    danger: {
      iconBg: 'bg-red-500/10 text-red-500 border border-red-500/20',
      buttonBg: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
      bannerBg: 'bg-red-950/20 border-red-500/30'
    },
    warning: {
      iconBg: 'bg-amber-500/10 text-amber-500 border border-amber-500/20',
      buttonBg: 'bg-amber-500 hover:bg-amber-600 focus:ring-amber-500 text-slate-950 font-bold',
      bannerBg: 'bg-amber-950/20 border-amber-500/30'
    },
    info: {
      iconBg: 'bg-blue-500/10 text-blue-500 border border-blue-500/20',
      buttonBg: 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500',
      bannerBg: 'bg-blue-950/20 border-blue-500/30'
    }
  }[severity];

  const handleConfirm = () => {
    if (isUnlocked) {
      onConfirm();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs select-none">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Glow decoration */}
        <div className={`absolute -top-24 -left-24 w-48 h-48 rounded-full blur-3xl opacity-13 ${
          severity === 'danger' ? 'bg-red-500' : severity === 'warning' ? 'bg-amber-500' : 'bg-blue-500'
        }`} />

        {/* Header */}
        <div className="flex items-start justify-between mb-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${severityStyles.iconBg}`}>
              {severity === 'danger' ? (
                <Trash2 className="h-5 w-5" />
              ) : severity === 'warning' ? (
                <ShieldAlert className="h-5 w-5" />
              ) : (
                <AlertTriangle className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-100 uppercase tracking-widest font-mono">
                {title}
              </h3>
              <p className="text-[10px] text-slate-500 font-mono tracking-wider uppercase mt-0.5">
                Proteksi Human-Error Lapangan
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 transition"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Message body */}
        <div className="space-y-4 mb-6 relative z-10">
          <div className={`p-3.5 rounded-xl border ${severityStyles.bannerBg} text-[11.5px] text-slate-300 leading-relaxed font-sans`}>
            {message}
          </div>

          {/* Word Verification Input */}
          {requireTypedWord && (
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Ketik Kata Kunci <span className="text-amber-500 font-mono font-black">"{requireTypedWord}"</span> untuk verifikasi:
              </label>
              <input
                type="text"
                value={typedValue}
                onChange={(e) => setTypedValue(e.target.value)}
                placeholder={`Ketik "${requireTypedWord}"`}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:border-amber-500/50 outline-none text-center"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
              />
            </div>
          )}

          {/* Slider Gesture */}
          {requireSlider && (
            <div className="space-y-2">
              <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <span>Konfirmasi Geser Lapangan</span>
                <span className="font-mono flex items-center gap-1">
                  {sliderValue >= 100 ? (
                    <span className="text-emerald-400 font-black flex items-center gap-1">
                      <Unlock className="h-3 w-3" /> TERBUKA
                    </span>
                  ) : (
                    <span className="text-slate-500 flex items-center gap-1">
                      <Lock className="h-3 w-3" /> TERKUNCI ({sliderValue}%)
                    </span>
                  )}
                </span>
              </div>
              
              <div className="relative h-11 bg-slate-950 rounded-xl border border-slate-800 overflow-hidden flex items-center p-1 cursor-pointer">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={sliderValue}
                  onChange={(e) => setSliderValue(Number(e.target.value))}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
                />
                
                {/* Visual Track Slider */}
                <div 
                  className="h-full bg-amber-500/10 border-r border-amber-500/20 rounded-lg transition-all duration-75 flex items-center justify-end px-3"
                  style={{ width: `${Math.max(sliderValue, 12)}%` }}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
                </div>

                <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-[10.5px] font-bold font-mono tracking-widest text-slate-500">
                  {sliderValue >= 100 ? 'LEPASKAN SLIDER UNTUK MEMBUKA' : 'GESER DI SINI KE KANAN ➔'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex gap-2.5 relative z-10">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-slate-200 border border-slate-800 hover:bg-slate-800 transition cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!isUnlocked}
            onClick={handleConfirm}
            className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${severityStyles.buttonBg}`}
          >
            <span>{actionText}</span>
          </button>
        </div>

      </div>
    </div>
  );
}
