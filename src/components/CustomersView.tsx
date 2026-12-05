import { ArrowUpRight, Search, Users } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { Customer, LaundryTransaction } from '../types/laundry';
import { formatDateTime, formatRupiah } from '../utils/formatters';

interface CustomersViewProps {
  customers: Customer[];
  transactions: LaundryTransaction[];
  onInspectCustomerTransactions: (customerId: string) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  transactions,
  onInspectCustomerTransactions,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const txStatsByCustomer = useMemo(() => {
    const map = new Map<string, { count: number; totalTopUp: number; totalSpent: number }>();
    transactions.forEach((tx) => {
      const current = map.get(tx.customerId) ?? {
        count: 0,
        totalTopUp: 0,
        totalSpent: 0,
      };
      current.count += 1;
      if (tx.type === 'TOPUP') {
        current.totalTopUp += Number(tx.amount) || 0;
      } else {
        current.totalSpent += Number(tx.amount) || 0;
      }
      map.set(tx.customerId, current);
    });
    return map;
  }, [transactions]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = [...customers].sort((a, b) => b.balance - a.balance);
    if (!q) return list;
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q) ||
        (c.phone ?? '').toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  const totalCustomerBalance = useMemo(
    () => customers.reduce((sum, c) => sum + (Number(c.balance) || 0), 0),
    [customers]
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, ID pelanggan, email, atau nomor HP..."
            className="pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg w-full sm:w-80 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span>
            Total Akun: <strong className="font-mono text-slate-900">{customers.length}</strong>
          </span>
          <span className="text-slate-300">|</span>
          <span>
            Akumulasi Saldo Mengendap:{' '}
            <strong className="font-mono text-slate-900 tabular-nums">
              {formatRupiah(totalCustomerBalance)}
            </strong>
          </span>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredCustomers.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-display font-semibold text-sm text-slate-900">
              Data pelanggan tidak ditemukan
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Akun pembeli yang mendaftar di website pembeli akan tampil di koleksi customers.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Pelanggan</th>
                  <th className="py-3 px-4">Kontak</th>
                  <th className="py-3 px-4 text-right">Saldo Terkini</th>
                  <th className="py-3 px-4 text-right">Total Top-Up</th>
                  <th className="py-3 px-4 text-right">Total Pemakaian</th>
                  <th className="py-3 px-4">Pembaruan Terakhir</th>
                  <th className="py-3 px-4 text-right">Riwayat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredCustomers.map((customer) => {
                  const stats = txStatsByCustomer.get(customer.id) ?? {
                    count: 0,
                    totalTopUp: 0,
                    totalSpent: 0,
                  };
                  return (
                    <tr key={customer.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">
                          {customer.name}
                        </div>
                        <div className="font-mono text-slate-500 mt-0.5">
                          {customer.id}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <div>{customer.email ?? '-'}</div>
                        <div className="font-mono text-slate-500 mt-0.5">
                          {customer.phone ?? '-'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatRupiah(customer.balance)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-emerald-700 tabular-nums whitespace-nowrap">
                        {formatRupiah(stats.totalTopUp)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                        {formatRupiah(stats.totalSpent)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDateTime(customer.updatedAt ?? customer.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onInspectCustomerTransactions(customer.id)}
                          className="px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors inline-flex items-center gap-1"
                        >
                          <span>{stats.count} Log</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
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
