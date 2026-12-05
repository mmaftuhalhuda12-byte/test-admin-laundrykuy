export type TransactionType = 'TOPUP' | 'MACHINE_CYCLE' | 'COURIER_ORDER';

export type MachineType = 'WASHER' | 'DRYER';

export type MachineStatus = 'AVAILABLE' | 'RUNNING' | 'DOOR_OPEN' | 'MAINTENANCE';

export type CourierOrderStatus =
  | 'MENUNGGU_KURIR'
  | 'MENUJU_LOKASI'
  | 'DIPROSES'
  | 'DIANTAR_KEMBALI'
  | 'SELESAI';

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  balance: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LaundryTransaction {
  id: string;
  customerId: string;
  customerName?: string;
  type: TransactionType;
  amount: number;
  description?: string;
  referenceId?: string;
  createdAt: unknown;
}

export interface Machine {
  id: string;
  outletName: string;
  name?: string;
  type: MachineType;
  qrCode: string;
  doorClosed: boolean;
  status: MachineStatus;
  cycleSecondsLeft: number;
  currentCustomerId: string | null;
  updatedAt?: unknown;
}

export interface CourierOrder {
  id: string;
  customerId: string;
  customerName?: string;
  outletName: string;
  address: string;
  weightKg: number;
  amount: number;
  isPaid: boolean;
  status: CourierOrderStatus;
  notes?: string;
  createdAt: unknown;
  updatedAt?: unknown;
}

export interface FirebaseConfigData {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId?: string;
}

export type CloudConnectionMode =
  | 'LOCAL_SIMULATION'
  | 'CONNECTING'
  | 'LIVE_FIRESTORE'
  | 'ERROR_FALLBACK';

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  detail?: string;
}
