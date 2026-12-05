import { ReceiptText, Search, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type {
  Customer,
  LaundryTransaction,
  TransactionType,
} from '../types/laundry';
import {
  formatDateTime,
  formatRupiah,
  TRANSACTION_TYPE_META,
} from '../utils/formatters';

interface TransactionsViewProps {
  transactions: LaundryTransaction[];
  customerMap: Map<string, Customer>;
  initialSearchQuery?: string;
  onClearInitialSearch?: () => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  transactions,
  customerMap,
  initialSearchQuery = '',
  onClearInitialSearch,
}) => {
  const [typeFilter, setTypeFilter] = useState<'ALL' | TransactionType>('ALL');
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);

  React.useEffect(() => {
    setSearchQuery(initialSearchQuery);
  }, [initialSearchQuery]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (!q) return true;
      const custName = (
        tx.customerName ??
        customerMap.get(tx.customerId)?.name ??
        ''
      ).toLowerCase();
      return (
        tx.id.toLowerCase().includes(q) ||
        tx.customerId.toLowerCase().includes(q) ||
        custName.includes(q) ||
        (tx.description ?? '').toLowerCase().includes(q) ||
        (tx.referenceId ?? '').toLowerCase().includes(q)
      );
    });
  }, [transactions, typeFilter, searchQuery, customerMap]);

  const filteredNominalSum = useMemo(
    () =>
      filteredTransactions.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0),
    [filteredTransactions]
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!e.target.value && onClearInitialSearch) {
                  onClearInitialSearch();
                }
              }}
              placeholder="Cari nama pelanggan, ID pelanggan, atau ID transaksi..."
              className="pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg w-72 sm:w-80 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => {
                  setSearchQuery('');
                  onClearInitialSearch?.();
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(
              [
                ['ALL', 'Semua Tipe'],
                ['TOPUP', 'TOPUP'],
                ['MACHINE_CYCLE', 'MACHINE_CYCLE'],
                ['COURIER_ORDER', 'COURIER_ORDER'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTypeFilter(key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  typeFilter === key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-600 whitespace-nowrap">
          <span>
            <strong className="font-mono text-slate-900">
              {filteredTransactions.length}
            </strong>{' '}
            catatan
          </span>
          <span className="text-slate-300">|</span>
          <span>
            Total:{' '}
            <strong className="font-mono text-slate-900 tabular-nums">
              {formatRupiah(filteredNominalSum)}
            </strong>
          </span>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredTransactions.length === 0 ? (
          <div className="p-12 text-center">
            <ReceiptText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-display font-semibold text-sm text-slate-900">
              Tidak ada log transaksi yang cocok
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Sesuaikan filter tipe transaksi atau kata kunci pencarian.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">ID Transaksi</th>
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-4">Pelanggan</th>
                  <th className="py-3 px-4">Tipe</th>
                  <th className="py-3 px-4">Keterangan &amp; Referensi</th>
                  <th className="py-3 px-4 text-right">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredTransactions.map((tx) => {
                  const meta = TRANSACTION_TYPE_META[tx.type];
                  const cust = customerMap.get(tx.customerId);
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-900 whitespace-nowrap">
                        {tx.id}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                        {formatDateTime(tx.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">
                          {tx.customerName ?? cust?.name ?? 'Pelanggan'}
                        </div>
                        <div className="font-mono text-slate-500 mt-0.5">
                          {tx.customerId}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-medium ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        <div>{tx.description ?? '-'}</div>
                        {tx.referenceId && (
                          <div className="font-mono text-slate-500 mt-0.5">
                            Ref: {tx.referenceId}
                          </div>
                        )}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono font-bold whitespace-nowrap tabular-nums ${meta.amountClass}`}
                      >
                        {meta.sign}
                        {formatRupiah(tx.amount)}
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
