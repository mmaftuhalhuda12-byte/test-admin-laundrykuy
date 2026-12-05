import {
  FlaskConical,
  QrCode,
  RotateCcw,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { Customer, Machine } from '../types/laundry';
import { formatRupiah } from '../utils/formatters';

interface SimulatorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isLive: boolean;
  customers: Customer[];
  machines: Machine[];
  onSimulateTopUp: (customerId: string, amount: number) => Promise<void>;
  onSimulateMachineScan: (
    machineId: string,
    customerId: string,
    durationSeconds: number,
    cost: number
  ) => Promise<void>;
  onSimulateCourierOrder: (
    customerId: string,
    outletName: string,
    address: string,
    weightKg: number,
    amount: number
  ) => Promise<void>;
  onResetSimulation: () => void;
}

type SimulatorTab = 'topup' | 'machine' | 'courier';

export const SimulatorDrawer: React.FC<SimulatorDrawerProps> = ({
  isOpen,
  onClose,
  isLive,
  customers,
  machines,
  onSimulateTopUp,
  onSimulateMachineScan,
  onSimulateCourierOrder,
  onResetSimulation,
}) => {
  const [activeTab, setActiveTab] = useState<SimulatorTab>('topup');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [topUpAmount, setTopUpAmount] = useState<number>(50000);

  const [selectedMachineId, setSelectedMachineId] = useState<string>('');
  const [cycleDuration, setCycleDuration] = useState<number>(45);
  const [cycleCost, setCycleCost] = useState<number>(20000);

  const [courierOutlet, setCourierOutlet] = useState<string>('Laundrykuy Sudirman Hub');
  const [courierAddress, setCourierAddress] = useState<string>(
    'Jl. Senopati No. 88, Kebayoran Baru, Jakarta Selatan'
  );
  const [courierWeight, setCourierWeight] = useState<number>(4.5);

  const availableMachines = machines.filter(
    (m) => m.status === 'AVAILABLE' || m.status === 'DOOR_OPEN'
  );

  useEffect(() => {
    if (!selectedCustomerId && customers.length > 0) {
      setSelectedCustomerId(customers[0].id);
    }
  }, [customers, selectedCustomerId]);

  useEffect(() => {
    if (
      (!selectedMachineId || !availableMachines.some((m) => m.id === selectedMachineId)) &&
      availableMachines.length > 0
    ) {
      setSelectedMachineId(availableMachines[0].id);
    }
  }, [availableMachines, selectedMachineId]);

  if (!isOpen) return null;

  const computedCourierCost = Math.round(courierWeight * 8000);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/30 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="simulator-drawer-title"
    >
      <div className="bg-white border-l border-slate-200 w-full max-w-md h-full flex flex-col shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <FlaskConical className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="simulator-drawer-title"
                className="font-display font-bold text-slate-900 text-base"
              >
                Alat Uji Simulasi Pembeli
              </h2>
              <p className="text-xs text-slate-500">
                {isLive
                  ? 'Mode Live Firestore · Aksi akan menulis dokumen uji'
                  : 'Mode Simulasi Lokal · Uji aliran saldo & mesin'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel simulasi"
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('topup')}
              className={`py-2 px-2 rounded-md text-xs font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'topup'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>Top-Up</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('machine')}
              className={`py-2 px-2 rounded-md text-xs font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'machine'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Scan QR</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('courier')}
              className={`py-2 px-2 rounded-md text-xs font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'courier'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Order Kurir</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {customers.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
              Belum ada data pelanggan di koleksi <span className="font-mono">customers</span>.
              Tambahkan dokumen pelanggan dari website pembeli terlebih dahulu.
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Pilih Akun Pelanggan
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({formatRupiah(c.balance)})
                    </option>
                  ))}
                </select>
              </div>

              {activeTab === 'topup' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Nominal Top-Up (Rp)
                    </label>
                    <div className="grid grid-cols-3 gap-2 mb-2.5">
                      {[25000, 50000, 100000].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setTopUpAmount(preset)}
                          className={`py-2 px-2 rounded-lg border text-xs font-mono font-medium transition-colors ${
                            topUpAmount === preset
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {formatRupiah(preset)}
                        </button>
                      ))}
                    </div>
                    <input
                      type="number"
                      min={5000}
                      step={5000}
                      value={topUpAmount}
                      onChange={(e) => setTopUpAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void onSimulateTopUp(selectedCustomerId, topUpAmount)
                    }
                    className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors"
                  >
                    Simulasikan Top-Up Pembeli
                  </button>
                </div>
              )}

              {activeTab === 'machine' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Pilih Mesin yang Tersedia
                    </label>
                    {availableMachines.length === 0 ? (
                      <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                        Semua mesin sedang berjalan atau dalam perawatan.
                      </p>
                    ) : (
                      <select
                        value={selectedMachineId}
                        onChange={(e) => setSelectedMachineId(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      >
                        {availableMachines.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name ?? m.id} — {m.outletName}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Durasi Siklus (Detik)
                      </label>
                      <input
                        type="number"
                        min={10}
                        max={3600}
                        value={cycleDuration}
                        onChange={(e) => setCycleDuration(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Biaya Siklus (Rp)
                      </label>
                      <input
                        type="number"
                        min={5000}
                        step={1000}
                        value={cycleCost}
                        onChange={(e) => setCycleCost(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={availableMachines.length === 0}
                    onClick={() =>
                      void onSimulateMachineScan(
                        selectedMachineId,
                        selectedCustomerId,
                        cycleDuration,
                        cycleCost
                      )
                    }
                    className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-sm font-semibold rounded-lg transition-colors"
                  >
                    Mulai Siklus Mesin via QR
                  </button>
                </div>
              )}

              {activeTab === 'courier' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Outlet Tujuan
                    </label>
                    <input
                      type="text"
                      value={courierOutlet}
                      onChange={(e) => setCourierOutlet(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Alamat Penjemputan
                    </label>
                    <textarea
                      rows={2}
                      value={courierAddress}
                      onChange={(e) => setCourierAddress(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Perkiraan Berat (kg)
                      </label>
                      <input
                        type="number"
                        min={1}
                        step={0.5}
                        value={courierWeight}
                        onChange={(e) => setCourierWeight(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Total Biaya (Rp 8rb/kg)
                      </label>
                      <div className="px-3 py-2 text-sm font-mono font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg tabular-nums">
                        {formatRupiah(computedCourierCost)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void onSimulateCourierOrder(
                        selectedCustomerId,
                        courierOutlet,
                        courierAddress,
                        courierWeight,
                        computedCourierCost
                      )
                    }
                    className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors"
                  >
                    Buat Pesanan Kurir Pembeli
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {!isLive && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
            <span className="text-xs text-slate-600">
              Kembalikan data uji lokal ke kondisi awal
            </span>
            <button
              type="button"
              onClick={onResetSimulation}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Data</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
