import { ArrowRight, CheckCircle2, MapPin, Search, Truck } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type {
  CourierOrder,
  CourierOrderStatus,
  Customer,
} from '../types/laundry';
import {
  COURIER_STATUS_FLOW,
  COURIER_STATUS_META,
  formatDateTime,
  formatRupiah,
  getNextCourierStatus,
} from '../utils/formatters';

interface CourierOrdersViewProps {
  orders: CourierOrder[];
  customerMap: Map<string, Customer>;
  onUpdateStatus: (orderId: string, nextStatus: CourierOrderStatus) => Promise<void>;
}

export const CourierOrdersView: React.FC<CourierOrdersViewProps> = ({
  orders,
  customerMap,
  onUpdateStatus,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | CourierOrderStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: orders.length };
    COURIER_STATUS_FLOW.forEach((s) => {
      counts[s] = orders.filter((o) => o.status === s).length;
    });
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'ALL' && order.status !== statusFilter) return false;
      if (!q) return true;
      const custName = (
        order.customerName ??
        customerMap.get(order.customerId)?.name ??
        ''
      ).toLowerCase();
      return (
        order.id.toLowerCase().includes(q) ||
        order.customerId.toLowerCase().includes(q) ||
        custName.includes(q) ||
        order.outletName.toLowerCase().includes(q) ||
        order.address.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, searchQuery, customerMap]);

  return (
    <div className="space-y-6">
      {/* Filter Tahap Kurir & Pencarian */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari ID pesanan, pelanggan, outlet, atau alamat..."
              className="pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg w-full sm:w-80 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            Menampilkan {filteredOrders.length} dari {orders.length} pesanan
          </span>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              statusFilter === 'ALL'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua ({statusCounts.ALL})
          </button>
          {COURIER_STATUS_FLOW.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {COURIER_STATUS_META[status].label} ({statusCounts[status] ?? 0})
            </button>
          ))}
        </div>
      </div>

      {/* Tabel Pesanan Kurir Antar-Jemput */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="p-12 text-center">
            <Truck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-display font-semibold text-sm text-slate-900">
              Tidak ada pesanan kurir ditemukan
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Pesanan baru dari website pembeli akan langsung muncul secara real-time di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">ID &amp; Waktu</th>
                  <th className="py-3 px-4">Pelanggan</th>
                  <th className="py-3 px-4">Outlet &amp; Alamat</th>
                  <th className="py-3 px-4 text-right">Berat &amp; Biaya</th>
                  <th className="py-3 px-4">Pembayaran</th>
                  <th className="py-3 px-4">Status Saat Ini</th>
                  <th className="py-3 px-4 text-right">Perbarui Tahap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredOrders.map((order) => {
                  const meta = COURIER_STATUS_META[order.status];
                  const nextStatus = getNextCourierStatus(order.status);
                  const cust = customerMap.get(order.customerId);

                  return (
                    <tr key={order.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-semibold text-slate-900">
                          {order.id}
                        </div>
                        <div className="text-slate-500 mt-0.5 tabular-nums">
                          {formatDateTime(order.createdAt)}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">
                          {order.customerName ?? cust?.name ?? 'Pelanggan'}
                        </div>
                        <div className="font-mono text-slate-500 mt-0.5">
                          {order.customerId}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-medium text-slate-800">
                          {order.outletName}
                        </div>
                        <div className="text-slate-600 mt-0.5 flex items-start gap-1 leading-relaxed">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span>{order.address}</span>
                        </div>
                        {order.notes && (
                          <div className="text-slate-500 italic mt-1">
                            Catatan: {order.notes}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-slate-900">
                          {formatRupiah(order.amount)}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          {order.weightKg} kg
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-medium ${
                            order.isPaid
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-rose-50 text-rose-800 border-rose-200'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{order.isPaid ? 'Lunas (Saldo)' : 'Belum Lunas'}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-medium ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex flex-col items-end gap-1.5">
                          {nextStatus && (
                            <button
                              type="button"
                              onClick={() => void onUpdateStatus(order.id, nextStatus)}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                            >
                              <span>{meta.nextLabel}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <select
                            aria-label={`Ubah status pesanan ${order.id}`}
                            value={order.status}
                            onChange={(e) =>
                              void onUpdateStatus(
                                order.id,
                                e.target.value as CourierOrderStatus
                              )
                            }
                            className="px-2 py-1 text-[11px] font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                          >
                            {COURIER_STATUS_FLOW.map((st) => (
                              <option key={st} value={st}>
                                {COURIER_STATUS_META[st].label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
