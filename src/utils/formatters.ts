import type {
  CourierOrderStatus,
  MachineStatus,
  MachineType,
  TransactionType,
} from '../types/laundry';

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe);
}

export function toTimestampMs(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'object') {
    const maybeTs = value as { toDate?: () => Date; seconds?: number; nanoseconds?: number };
    if (typeof maybeTs.toDate === 'function') {
      return maybeTs.toDate().getTime();
    }
    if (typeof maybeTs.seconds === 'number') {
      return maybeTs.seconds * 1000 + Math.floor((maybeTs.nanoseconds ?? 0) / 1e6);
    }
  }
  return 0;
}

export function formatDateTime(value: unknown): string {
  const ms = toTimestampMs(value);
  if (!ms) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms));
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const COURIER_STATUS_FLOW: CourierOrderStatus[] = [
  'MENUNGGU_KURIR',
  'MENUJU_LOKASI',
  'DIPROSES',
  'DIANTAR_KEMBALI',
  'SELESAI',
];

export const COURIER_STATUS_META: Record<
  CourierOrderStatus,
  { label: string; nextLabel?: string; badgeClass: string; dotClass: string }
> = {
  MENUNGGU_KURIR: {
    label: 'Menunggu Kurir',
    nextLabel: 'Berangkat ke Lokasi',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  MENUJU_LOKASI: {
    label: 'Menuju Lokasi',
    nextLabel: 'Mulai Proses Cuci',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    dotClass: 'bg-sky-500',
  },
  DIPROSES: {
    label: 'Sedang Diproses',
    nextLabel: 'Antar Kembali',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  DIANTAR_KEMBALI: {
    label: 'Diantar Kembali',
    nextLabel: 'Tandai Selesai',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    dotClass: 'bg-blue-600',
  },
  SELESAI: {
    label: 'Selesai',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600',
  },
};

export function getNextCourierStatus(current: CourierOrderStatus): CourierOrderStatus | null {
  const index = COURIER_STATUS_FLOW.indexOf(current);
  if (index === -1 || index >= COURIER_STATUS_FLOW.length - 1) {
    return null;
  }
  return COURIER_STATUS_FLOW[index + 1];
}

export const MACHINE_STATUS_META: Record<
  MachineStatus,
  { label: string; badgeClass: string }
> = {
  AVAILABLE: {
    label: 'Tersedia',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  RUNNING: {
    label: 'Berjalan',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  DOOR_OPEN: {
    label: 'Pintu Terbuka',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  MAINTENANCE: {
    label: 'Perawatan',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};

export const MACHINE_TYPE_LABEL: Record<MachineType, string> = {
  WASHER: 'Mesin Cuci',
  DRYER: 'Pengering',
};

export const TRANSACTION_TYPE_META: Record<
  TransactionType,
  { label: string; sign: '+' | '-'; badgeClass: string; amountClass: string }
> = {
  TOPUP: {
    label: 'Top-Up Saldo',
    sign: '+',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    amountClass: 'text-emerald-700',
  },
  MACHINE_CYCLE: {
    label: 'Siklus Mesin QR',
    sign: '-',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    amountClass: 'text-slate-900',
  },
  COURIER_ORDER: {
    label: 'Pesanan Kurir',
    sign: '-',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    amountClass: 'text-slate-900',
  },
};
