import { Cloud, Database, FileJson, RotateCcw, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  isFirebaseConfigComplete,
  parseFirebaseConfigInput,
} from '../config/firebaseConfig';
import type { CloudConnectionMode, FirebaseConfigData } from '../types/laundry';

interface FirebaseConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentConfig: FirebaseConfigData;
  connectionMode: CloudConnectionMode;
  connectionMessage: string;
  onSaveConfig: (config: FirebaseConfigData) => void;
  onResetLocal: () => void;
}

export const FirebaseConfigModal: React.FC<FirebaseConfigModalProps> = ({
  isOpen,
  onClose,
  currentConfig,
  connectionMode,
  connectionMessage,
  onSaveConfig,
  onResetLocal,
}) => {
  const [form, setForm] = useState<FirebaseConfigData>(currentConfig);
  const [pasteSnippet, setPasteSnippet] = useState('');
  const [parseError, setParseError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setForm(currentConfig);
      setPasteSnippet('');
      setParseError('');
    }
  }, [isOpen, currentConfig]);

  if (!isOpen) return null;

  const handleParseSnippet = () => {
    const parsed = parseFirebaseConfigInput(pasteSnippet);
    if (!parsed) {
      setParseError(
        'Format tidak dikenali. Tempelkan objek JSON atau snippet const firebaseConfig = { ... } dari Firebase Console.'
      );
      return;
    }
    setParseError('');
    setForm((prev) => ({
      ...prev,
      ...parsed,
      firestoreDatabaseId: parsed.firestoreDatabaseId || prev.firestoreDatabaseId || '',
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFirebaseConfigComplete(form)) {
      setParseError('Field apiKey, projectId, dan appId wajib diisi untuk terhubung ke Firestore.');
      return;
    }
    onSaveConfig(form);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="firebase-config-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Cloud className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="firebase-config-title"
                className="font-display font-bold text-slate-900 text-base"
              >
                Pengaturan Koneksi Firebase &amp; Cloud Firestore
              </h2>
              <p className="text-xs text-slate-500">
                Hubungkan ke proyek Firebase yang sama dengan website pembeli
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900">Status Saat Ini</span>
              <span className="font-mono text-slate-600">{connectionMode}</span>
            </div>
            <p className="text-slate-600 leading-relaxed">{connectionMessage}</p>
            <p className="text-slate-500 pt-1">
              Koleksi Firestore yang disinkronkan: <span className="font-mono text-slate-700">customers</span>,{' '}
              <span className="font-mono text-slate-700">transactions</span>,{' '}
              <span className="font-mono text-slate-700">machines</span>,{' '}
              <span className="font-mono text-slate-700">courierOrders</span>.
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="firebase-snippet"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <FileJson className="w-3.5 h-3.5 text-slate-500" />
              <span>Tempel Cepat Konfigurasi (Opsional)</span>
            </label>
            <textarea
              id="firebase-snippet"
              rows={3}
              value={pasteSnippet}
              onChange={(e) => setPasteSnippet(e.target.value)}
              placeholder='Tempel JSON atau snippet Firebase SDK, mis. { "apiKey": "...", "projectId": "...", "appId": "..." }'
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleParseSnippet}
                className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap"
              >
                Ekstrak ke Formulir
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                API Key <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={form.apiKey}
                onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                placeholder="AIzaSy..."
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Project ID <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                placeholder="laundrykuy-cloud"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                App ID <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={form.appId}
                onChange={(e) => setForm({ ...form, appId: e.target.value })}
                placeholder="1:123456789:web:abcdef"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Auth Domain
              </label>
              <input
                type="text"
                value={form.authDomain}
                onChange={(e) => setForm({ ...form, authDomain: e.target.value })}
                placeholder="laundrykuy-cloud.firebaseapp.com"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Storage Bucket
              </label>
              <input
                type="text"
                value={form.storageBucket}
                onChange={(e) => setForm({ ...form, storageBucket: e.target.value })}
                placeholder="laundrykuy-cloud.appspot.com"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Messaging Sender ID
              </label>
              <input
                type="text"
                value={form.messagingSenderId}
                onChange={(e) => setForm({ ...form, messagingSenderId: e.target.value })}
                placeholder="123456789012"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Firestore Database ID (Kosongkan jika menggunakan database default)
              </label>
              <input
                type="text"
                value={form.firestoreDatabaseId ?? ''}
                onChange={(e) =>
                  setForm({ ...form, firestoreDatabaseId: e.target.value })
                }
                placeholder="(default)"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          {parseError && (
            <p className="text-xs font-medium text-rose-600" role="alert">
              {parseError}
            </p>
          )}

          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onResetLocal();
                onClose();
              }}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Gunakan Simulasi Lokal</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Simpan &amp; Hubungkan</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
