import {
  Check,
  Copy,
  DoorClosed,
  DoorOpen,
  Plus,
  QrCode,
  Search,
  Wrench,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import React, { useMemo, useState } from 'react';
import type { AddMachineInput } from '../services/laundryDataProvider';
import type {
  Customer,
  Machine,
  MachineStatus,
  MachineType,
} from '../types/laundry';
import {
  formatCountdown,
  MACHINE_STATUS_META,
  MACHINE_TYPE_LABEL,
} from '../utils/formatters';

interface MachinesViewProps {
  machines: Machine[];
  customerMap: Map<string, Customer>;
  onAddMachine: (input: AddMachineInput) => Promise<void>;
  onUpdateStatus: (machineId: string, nextStatus: MachineStatus) => Promise<void>;
  onToggleDoor: (machineId: string, doorClosed: boolean) => Promise<void>;
}

export const MachinesView: React.FC<MachinesViewProps> = ({
  machines,
  customerMap,
  onAddMachine,
  onUpdateStatus,
  onToggleDoor,
}) => {
  const [outletFilter, setOutletFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | MachineStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newOutletName, setNewOutletName] = useState('Laundrykuy Sudirman Hub');
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<MachineType>('WASHER');
  const [newQrCode, setNewQrCode] = useState('');
  const [newStatus, setNewStatus] = useState<MachineStatus>('AVAILABLE');
  const [formError, setFormError] = useState('');

  const outlets = useMemo(() => {
    const unique = Array.from(new Set(machines.map((m) => m.outletName))).sort();
    return unique;
  }, [machines]);

  const filteredMachines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return machines.filter((m) => {
      if (outletFilter !== 'ALL' && m.outletName !== outletFilter) return false;
      if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (m.name ?? '').toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.outletName.toLowerCase().includes(q) ||
        m.qrCode.toLowerCase().includes(q)
      );
    });
  }, [machines, outletFilter, statusFilter, searchQuery]);

  const openAddModal = () => {
    const codeSuffix = `${newType === 'WASHER' ? 'W' : 'D'}${String(
      machines.length + 1
    ).padStart(2, '0')}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    setNewName(
      `${newType === 'WASHER' ? 'Washer' : 'Dryer'} Unit ${machines.length + 1}`
    );
    setNewQrCode(`LAUNDRYKUY:MACHINE:${codeSuffix}`);
    setNewStatus('AVAILABLE');
    setFormError('');
    setIsAddModalOpen(true);
  };

  const handleCopyQr = async (machine: Machine) => {
    try {
      await navigator.clipboard.writeText(machine.qrCode);
      setCopiedId(machine.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Abaikan jika clipboard ditolak browser
    }
  };

  const handleCreateMachine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOutletName.trim() || !newName.trim() || !newQrCode.trim()) {
      setFormError('Nama outlet, nama unit mesin, dan kode QR wajib diisi.');
      return;
    }
    await onAddMachine({
      outletName: newOutletName,
      name: newName,
      type: newType,
      qrCode: newQrCode,
      doorClosed: true,
      status: newStatus,
    });
    setIsAddModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Bilah Filter & Tombol Tambah */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari mesin, outlet, atau kode QR..."
              className="pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg w-64 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <select
            value={outletFilter}
            onChange={(e) => setOutletFilter(e.target.value)}
            aria-label="Filter Outlet"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          >
            <option value="ALL">Semua Outlet ({outlets.length})</option>
            {outlets.map((outlet) => (
              <option key={outlet} value={outlet}>
                {outlet}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(
              [
                ['ALL', 'Semua'],
                ['AVAILABLE', 'Tersedia'],
                ['RUNNING', 'Berjalan'],
                ['DOOR_OPEN', 'Pintu Terbuka'],
                ['MAINTENANCE', 'Perawatan'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Unit Mesin</span>
        </button>
      </div>

      {/* Grid Unit Mesin dengan Layar Mini QR */}
      {filteredMachines.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <QrCode className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display font-semibold text-sm text-slate-900">
            Tidak ada unit mesin yang sesuai
          </h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Ubah filter pencarian atau tambahkan unit mesin cuci dan pengering baru.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Unit Pertama</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredMachines.map((machine) => {
            const statusMeta = MACHINE_STATUS_META[machine.status];
            const customer = machine.currentCustomerId
              ? customerMap.get(machine.currentCustomerId)
              : null;

            return (
              <article
                key={machine.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                {/* Header Unit */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-base text-slate-900 truncate">
                      {machine.name ?? machine.id}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                      <span className="truncate">{machine.outletName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="whitespace-nowrap font-medium text-slate-700">
                        {MACHINE_TYPE_LABEL[machine.type]}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 ${statusMeta.badgeClass}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>

                {/* Layar Mini Perangkat Mesin + QR Code */}
                <div className="bg-slate-900 rounded-lg p-3.5 text-slate-100 flex items-center gap-3.5">
                  <div className="bg-white p-1.5 rounded-md shrink-0">
                    <QRCodeSVG
                      value={machine.qrCode}
                      size={76}
                      level="M"
                      includeMargin={false}
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-400">
                        Layar Mesin QR
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyQr(machine)}
                        className="text-[11px] text-sky-300 hover:text-sky-200 flex items-center gap-1 whitespace-nowrap"
                      >
                        {copiedId === machine.id ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Salin QR</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="font-mono text-[11px] text-slate-200 truncate">
                      {machine.qrCode}
                    </p>

                    <div className="pt-1 border-t border-slate-800 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">
                        {machine.status === 'RUNNING' ? 'Sisa Siklus' : 'Sensor Pintu'}
                      </span>
                      {machine.status === 'RUNNING' ? (
                        <span className="font-mono text-sm font-bold text-sky-300 tabular-nums">
                          {formatCountdown(machine.cycleSecondsLeft)}
                        </span>
                      ) : (
                        <span
                          className={`text-xs font-medium ${
                            machine.doorClosed ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {machine.doorClosed ? 'Tertutup' : 'Terbuka'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Info Pelanggan Aktif & ID */}
                <div className="text-xs text-slate-600 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">ID Dokumen</span>
                    <span className="font-mono text-slate-800">{machine.id}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Pengguna Aktif</span>
                    <span className="font-medium text-slate-800 truncate max-w-[180px]">
                      {machine.currentCustomerId
                        ? customer
                          ? `${customer.name} (${machine.currentCustomerId})`
                          : machine.currentCustomerId
                        : 'Tidak ada'}
                    </span>
                  </div>
                </div>

                {/* Tombol Kontrol Admin */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => void onToggleDoor(machine.id, !machine.doorClosed)}
                    disabled={machine.status === 'RUNNING'}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {machine.doorClosed ? (
                      <>
                        <DoorOpen className="w-3.5 h-3.5" />
                        <span>Buka Pintu</span>
                      </>
                    ) : (
                      <>
                        <DoorClosed className="w-3.5 h-3.5" />
                        <span>Tutup Pintu</span>
                      </>
                    )}
                  </button>

                  {machine.status === 'MAINTENANCE' ? (
                    <button
                      type="button"
                      onClick={() => void onUpdateStatus(machine.id, 'AVAILABLE')}
                      className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap"
                    >
                      Aktifkan (Tersedia)
                    </button>
                  ) : machine.status === 'RUNNING' ? (
                    <button
                      type="button"
                      onClick={() => void onUpdateStatus(machine.id, 'AVAILABLE')}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap"
                    >
                      Selesaikan Siklus
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void onUpdateStatus(machine.id, 'MAINTENANCE')}
                      className="px-3 py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>Set Perawatan</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Tambah Unit Mesin Baru */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-machine-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3
                id="add-machine-modal-title"
                className="font-display font-bold text-base text-slate-900"
              >
                Tambah Unit Mesin &amp; QR Code
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateMachine(e)} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Outlet
                </label>
                <input
                  type="text"
                  list="outlet-suggestions"
                  value={newOutletName}
                  onChange={(e) => setNewOutletName(e.target.value)}
                  placeholder="Laundrykuy Sudirman Hub"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
                <datalist id="outlet-suggestions">
                  {outlets.map((o) => (
                    <option key={o} value={o} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama / Label Mesin
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Washer Pro 03"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tipe Mesin
                  </label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as MachineType)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  >
                    <option value="WASHER">WASHER (Mesin Cuci)</option>
                    <option value="DRYER">DRYER (Pengering)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  String QR Code Layar Mesin
                </label>
                <input
                  type="text"
                  value={newQrCode}
                  onChange={(e) => setNewQrCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div className="flex items-center gap-4 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                <div className="bg-white p-1.5 rounded border border-slate-200 shrink-0">
                  <QRCodeSVG
                    value={newQrCode || 'LAUNDRYKUY'}
                    size={64}
                    level="M"
                  />
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <p className="font-semibold text-slate-800">
                    Pratinjau Layar Mini QR
                  </p>
                  <p>
                    Kode QR ini akan langsung tersimpan di koleksi{' '}
                    <span className="font-mono text-slate-800">machines</span> dan
                    siap dipindai oleh website pembeli.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Status Awal
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as MachineStatus)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  <option value="AVAILABLE">AVAILABLE (Tersedia)</option>
                  <option value="MAINTENANCE">MAINTENANCE (Perawatan)</option>
                </select>
              </div>

              {formError && (
                <p className="text-xs font-medium text-rose-600" role="alert">
                  {formError}
                </p>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  Simpan Unit Mesin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
