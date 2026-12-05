import {
  AlertTriangle,
  ArrowRight,
  Cloud,
  CloudOff,
  Cpu,
  RefreshCw,
  Settings,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import React from 'react';
import type {
  CloudConnectionMode,
  CourierOrder,
  Customer,
  LaundryTransaction,
  Machine,
} from '../types/laundry';
import {
  COURIER_STATUS_META,
  formatCountdown,
  formatDateTime,
  formatRupiah,
  MACHINE_STATUS_META,
  MACHINE_TYPE_LABEL,
  TRANSACTION_TYPE_META,
} from '../utils/formatters';

export type NavSection =
  | 'overview'
  | 'machines'
  | 'courier'
  | 'customers'
  | 'transactions';

interface OverviewViewProps {
  connectionMode: CloudConnectionMode;
  connectionMessage: string;
  projectId: string;
  lastSyncAt: number;
  kpis: {
    totalTopUp: number;
    totalRevenue: number;
    activeMachinesCount: number;
    totalMachinesCount: number;
    activeCourierOrdersCount: number;
    totalCustomersCount: number;
  };
  machines: Machine[];
  courierOrders: CourierOrder[];
  transactions: LaundryTransaction[];
  customerMap: Map<string, Customer>;
  onNavigate: (section: NavSection) => void;
  onOpenFirebaseModal: () => void;
  onOpenSimulator: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  connectionMode,
  connectionMessage,
  projectId,
  lastSyncAt,
  kpis,
  machines,
  courierOrders,
  transactions,
  customerMap,
  onNavigate,
  onOpenFirebaseModal,
  onOpenSimulator,
}) => {
  const isLive = connectionMode === 'LIVE_FIRESTORE';
  const isError = connectionMode === 'ERROR_FALLBACK';
  const isConnecting = connectionMode === 'CONNECTING';

  const activeCourierList = courierOrders
    .filter((o) => o.status !== 'SELESAI')
    .slice(0, 5);
  const recentTransactions = transactions.slice(0, 6);
  const highlightedMachines = machines.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Status Koneksi Cloud */}
      <div
        className={`rounded-xl border p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 ${
          isLive
            ? 'bg-emerald-50/70 border-emerald-200'
            : isError
              ? 'bg-rose-50/70 border-rose-200'
              : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              isLive
                ? 'bg-emerald-100 text-emerald-700'
                : isError
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-amber-100 text-amber-700'
            }`}
          >
            {isLive ? (
              <Cloud className="w-5 h-5" />
            ) : isError ? (
              <AlertTriangle className="w-5 h-5" />
            ) : isConnecting ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              <CloudOff className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display font-semibold text-sm text-slate-900">
                {isLive
                  ? 'Terhubung Real-Time ke Cloud Firestore'
                  : isError
                    ? 'Koneksi Firestore Bermasalah (Fallback Lokal)'
                    : isConnecting
                      ? 'Menghubungkan ke Cloud Firestore...'
                      : 'Mode Simulasi Lokal Aktif'}
              </h2>
              <span className="text-xs text-slate-500">·</span>
              <span className="text-xs font-mono text-slate-600">
                {projectId ? `Proyek: ${projectId}` : 'Konfigurasi Firebase belum ditautkan'}
              </span>
              <span className="text-xs text-slate-500">·</span>
              <span className="text-xs text-slate-500 tabular-nums">
                Sinkronisasi {formatDateTime(lastSyncAt)}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {connectionMessage}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSimulator}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            Uji Simulasi Pembeli
          </button>
          <button
            type="button"
            onClick={onOpenFirebaseModal}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>{isLive ? 'Ubah Config Firebase' : 'Hubungkan Firebase'}</span>
          </button>
        </div>
      </div>

      {/* 4 Kartu KPI Real-Time */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-medium text-slate-500">
              Total Saldo Top-Up Masuk
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums tracking-tight">
            {formatRupiah(kpis.totalTopUp)}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Akumulasi transaksi bertipe TOPUP
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-medium text-slate-500">
              Pendapatan Layanan
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums tracking-tight">
            {formatRupiah(kpis.totalRevenue)}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Siklus mesin QR + pesanan kurir
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-medium text-slate-500">
              Mesin Cuci &amp; Pengering Aktif
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {kpis.activeMachinesCount}
            </p>
            <span className="text-sm font-mono text-slate-500 tabular-nums">
              / {kpis.totalMachinesCount} unit
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Unit berstatus RUNNING saat ini
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-medium text-slate-500">
              Pesanan Kurir Berjalan
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {kpis.activeCourierOrdersCount}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Pesanan kurir belum SELESAI
          </p>
        </div>
      </div>

      {/* Ringkasan Operasional 2 Kolom */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Status Mesin Terkini */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-display font-semibold text-sm text-slate-900">
                Pemantauan Unit Mesin
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Status siklus dan sensor pintu mesin
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('machines')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1 whitespace-nowrap"
            >
              <span>Kelola Mesin</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {highlightedMachines.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Belum ada unit mesin terdaftar.
              </div>
            ) : (
              highlightedMachines.map((machine) => {
                const statusMeta = MACHINE_STATUS_META[machine.status];
                const activeCustomer = machine.currentCustomerId
                  ? customerMap.get(machine.currentCustomerId)
                  : null;
                return (
                  <div
                    key={machine.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {machine.name ?? machine.id}
                        </p>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-xs text-slate-500 whitespace-nowrap">
                          {MACHINE_TYPE_LABEL[machine.type]}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {machine.outletName}
                        {activeCustomer ? ` · Dipakai ${activeCustomer.name}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {machine.status === 'RUNNING' && (
                        <span className="font-mono text-xs font-semibold text-sky-700 tabular-nums">
                          {formatCountdown(machine.cycleSecondsLeft)}
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Antrean Kurir Berjalan */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-display font-semibold text-sm text-slate-900">
                Antrean Pesanan Kurir Aktif
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pesanan antar-jemput yang membutuhkan tindak lanjut
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('courier')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1 whitespace-nowrap"
            >
              <span>Semua Pesanan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {activeCourierList.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Seluruh pesanan kurir telah berstatus SELESAI.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">ID &amp; Pelanggan</th>
                    <th className="py-2.5 px-4">Outlet</th>
                    <th className="py-2.5 px-4 text-right">Berat / Nominal</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {activeCourierList.map((order) => {
                    const meta = COURIER_STATUS_META[order.status];
                    const cust = customerMap.get(order.customerId);
                    return (
                      <tr key={order.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">
                            {order.customerName ?? cust?.name ?? order.customerId}
                          </div>
                          <div className="font-mono text-slate-500 mt-0.5">
                            {order.id}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          <div className="font-medium text-slate-700">
                            {order.outletName}
                          </div>
                          <div className="truncate max-w-[200px] text-slate-500">
                            {order.address}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          <div className="font-semibold text-slate-900">
                            {formatRupiah(order.amount)}
                          </div>
                          <div className="text-slate-500">{order.weightKg} kg</div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Log Transaksi Terakhir */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-display font-semibold text-sm text-slate-900">
              Mutasi Saldo Terbaru
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pantauan langsung aktivitas TOPUP, siklus mesin QR, dan pesanan kurir
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1 whitespace-nowrap"
          >
            <span>Lihat Semua Log</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Waktu</th>
                <th className="py-2.5 px-4">Pelanggan</th>
                <th className="py-2.5 px-4">Tipe Transaksi</th>
                <th className="py-2.5 px-4">Keterangan</th>
                <th className="py-2.5 px-4 text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {recentTransactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Belum ada transaksi tercatat.
                  </td>
                </tr>
              ) : (
                recentTransactions.map((tx) => {
                  const meta = TRANSACTION_TYPE_META[tx.type];
                  const cust = customerMap.get(tx.customerId);
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                        {formatDateTime(tx.createdAt)}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {tx.customerName ?? cust?.name ?? tx.customerId}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-md truncate">
                        {tx.description ?? tx.referenceId ?? '-'}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-semibold whitespace-nowrap tabular-nums ${meta.amountClass}`}
                      >
                        {meta.sign}
                        {formatRupiah(tx.amount)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
