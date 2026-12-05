import { Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import React, { useState } from 'react';
import {
  ADMIN_PIN_STORAGE_KEY,
  DEFAULT_ADMIN_PIN,
} from '../config/firebaseConfig';

interface PinLoginGateProps {
  onUnlock: () => void;
}

export function getStoredAdminPin(): string {
  try {
    const saved = localStorage.getItem(ADMIN_PIN_STORAGE_KEY);
    if (saved && saved.trim().length >= 4) {
      return saved.trim();
    }
  } catch {
    // Abaikan error storage
  }
  return DEFAULT_ADMIN_PIN;
}

export const PinLoginGate: React.FC<PinLoginGateProps> = ({ onUnlock }) => {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');

  const expectedPin = getStoredAdminPin();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() === expectedPin) {
      setError('');
      onUnlock();
      return;
    }
    setError('PIN admin tidak sesuai. Periksa kembali PIN Anda.');
  };

  const handleDigitClick = (digit: string) => {
    if (pin.length >= 8) return;
    setError('');
    setPin((prev) => prev + digit);
  };

  const handleBackspace = () => {
    setError('');
    setPin((prev) => prev.slice(0, -1));
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center font-display font-bold text-lg">
              L
            </div>
            <div>
              <p className="font-display font-bold text-slate-900 text-lg leading-tight">
                Laundrykuy
              </p>
              <p className="text-xs text-slate-500">
                Konsol Admin &amp; Operasional Cloud
              </p>
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
            <Lock className="w-4 h-4" />
          </div>
        </div>

        <h1 className="font-display text-xl font-bold text-slate-900 mb-1.5">
          Verifikasi PIN Admin
        </h1>
        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
          Masukkan PIN akses untuk membuka pemantauan saldo, kontrol mesin QR,
          dan pengelolaan kurir antar-jemput.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-pin-input"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              PIN Keamanan
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <KeyRound className="w-4 h-4" />
              </div>
              <input
                id="admin-pin-input"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoFocus
                value={pin}
                onChange={(e) => {
                  setError('');
                  setPin(e.target.value.replace(/\s+/g, ''));
                }}
                placeholder="Masukkan 6 digit PIN"
                className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-mono tracking-widest text-slate-900 placeholder:tracking-normal placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700"
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {error && (
              <p className="mt-2 text-xs font-medium text-rose-600" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigitClick(digit)}
                className="h-10 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 active:bg-slate-200 text-sm font-mono font-semibold text-slate-800 transition-colors"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setPin('');
                setError('');
              }}
              className="h-10 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 transition-colors"
            >
              Bersihkan
            </button>
            <button
              type="button"
              onClick={() => handleDigitClick('0')}
              className="h-10 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 active:bg-slate-200 text-sm font-mono font-semibold text-slate-800 transition-colors"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className="h-10 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 transition-colors"
            >
              Hapus
            </button>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Masuk ke Konsol</span>
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>PIN standar pengujian</span>
          <button
            type="button"
            onClick={() => {
              setPin(expectedPin);
              setError('');
            }}
            className="font-mono font-semibold text-blue-600 hover:text-blue-700 hover:underline"
          >
            Isi {expectedPin}
          </button>
        </div>
      </div>
    </div>
  );
};
