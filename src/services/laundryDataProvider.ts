import {
  deleteApp,
  getApps,
  initializeApp,
  type FirebaseApp,
} from 'firebase/app';
import {
  addDoc,
  collection,
  doc,
  getFirestore,
  increment,
  onSnapshot,
  updateDoc,
  type Firestore,
} from 'firebase/firestore';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearSavedFirebaseConfig,
  isFirebaseConfigComplete,
  loadSavedFirebaseConfig,
  saveFirebaseConfigToStorage,
  SIMULATION_STORAGE_KEY,
} from '../config/firebaseConfig';
import {
  createInitialSimulationDataset,
  type SimulationDataset,
} from '../data/mockSimulation';
import type {
  CloudConnectionMode,
  CourierOrder,
  CourierOrderStatus,
  Customer,
  FirebaseConfigData,
  LaundryTransaction,
  Machine,
  MachineStatus,
  MachineType,
  ToastMessage,
} from '../types/laundry';
import { toTimestampMs } from '../utils/formatters';

function loadSimulationFromStorage(): SimulationDataset {
  try {
    const raw = localStorage.getItem(SIMULATION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SimulationDataset>;
      if (
        Array.isArray(parsed.customers) &&
        Array.isArray(parsed.machines) &&
        Array.isArray(parsed.courierOrders) &&
        Array.isArray(parsed.transactions)
      ) {
        return {
          customers: parsed.customers,
          machines: parsed.machines,
          courierOrders: parsed.courierOrders,
          transactions: parsed.transactions,
        };
      }
    }
  } catch {
    // Gunakan dataset awal jika storage belum ada atau corrupt
  }
  return createInitialSimulationDataset();
}

function saveSimulationToStorage(data: SimulationDataset): void {
  try {
    localStorage.setItem(SIMULATION_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Abaikan error penyimpanan
  }
}

function translateFirestoreError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes('permission-denied') || message.includes('Missing or insufficient permissions')) {
    return 'Akses ditolak oleh Firestore Security Rules (permission-denied). Periksa aturan keamanan proyek Firebase Anda.';
  }
  if (message.includes('unavailable') || message.includes('client is offline')) {
    return 'Klien Firestore sedang offline atau jaringan tidak dapat menjangkau server Firebase.';
  }
  if (message.includes('not-found') || message.includes('database')) {
    return 'Database Firestore tidak ditemukan. Pastikan Project ID dan Database ID sudah sesuai.';
  }
  if (message.includes('API key not valid') || message.includes('invalid-api-key')) {
    return 'API Key Firebase tidak valid. Periksa kembali konfigurasi Anda.';
  }
  return `Gagal terhubung ke Cloud Firestore: ${message}`;
}

export interface AddMachineInput {
  outletName: string;
  name: string;
  type: MachineType;
  qrCode: string;
  doorClosed: boolean;
  status: MachineStatus;
}

export function useLaundryData() {
  const [firebaseConfig, setFirebaseConfig] = useState<FirebaseConfigData>(() =>
    loadSavedFirebaseConfig()
  );
  const [connectionMode, setConnectionMode] = useState<CloudConnectionMode>(() =>
    isFirebaseConfigComplete(loadSavedFirebaseConfig()) ? 'CONNECTING' : 'LOCAL_SIMULATION'
  );
  const [connectionMessage, setConnectionMessage] = useState<string>(() =>
    isFirebaseConfigComplete(loadSavedFirebaseConfig())
      ? 'Menghubungkan ke Cloud Firestore...'
      : 'Konfigurasi Firebase belum diisi. Berjalan dalam Mode Simulasi Lokal.'
  );
  const [lastSyncAt, setLastSyncAt] = useState<number>(() => Date.now());
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(false);

  const [simData, setSimData] = useState<SimulationDataset>(() =>
    loadSimulationFromStorage()
  );
  const [liveData, setLiveData] = useState<SimulationDataset>({
    customers: [],
    machines: [],
    courierOrders: [],
    transactions: [],
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dbRef = useRef<Firestore | null>(null);
  const appRef = useRef<FirebaseApp | null>(null);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Simpan state simulasi lokal ke localStorage tiap berubah
  useEffect(() => {
    saveSimulationToStorage(simData);
  }, [simData]);

  // Timer hitung mundur real-time untuk mesin RUNNING di mode simulasi lokal
  useEffect(() => {
    if (connectionMode === 'LIVE_FIRESTORE') return;

    const timer = window.setInterval(() => {
      setSimData((prev) => {
        const hasRunning = prev.machines.some(
          (m) => m.status === 'RUNNING' && m.cycleSecondsLeft > 0
        );
        if (!hasRunning) return prev;

        const nextMachines = prev.machines.map((machine) => {
          if (machine.status !== 'RUNNING') return machine;
          const nextSeconds = Math.max(0, machine.cycleSecondsLeft - 1);
          if (nextSeconds === 0) {
            return {
              ...machine,
              status: machine.doorClosed ? ('AVAILABLE' as const) : ('DOOR_OPEN' as const),
              cycleSecondsLeft: 0,
              currentCustomerId: null,
              updatedAt: new Date().toISOString(),
            };
          }
          return {
            ...machine,
            cycleSecondsLeft: nextSeconds,
          };
        });

        return { ...prev, machines: nextMachines };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [connectionMode]);

  // Listener Cloud Firestore dinamis saat konfigurasi lengkap
  useEffect(() => {
    let isCancelled = false;
    const unsubscribers: Array<() => void> = [];

    const cleanupApps = async () => {
      dbRef.current = null;
      if (appRef.current) {
        try {
          await deleteApp(appRef.current);
        } catch {
          // Abaikan error saat cleanup
        }
        appRef.current = null;
      }
      const existing = getApps().filter((a) => a.name.startsWith('laundrykuy-admin-'));
      await Promise.all(existing.map((a) => deleteApp(a).catch(() => undefined)));
    };

    if (!isFirebaseConfigComplete(firebaseConfig)) {
      void cleanupApps();
      setConnectionMode('LOCAL_SIMULATION');
      setConnectionMessage(
        'Konfigurasi Firebase belum diisi. Berjalan dalam Mode Simulasi Lokal.'
      );
      setIsInitialLoading(false);
      return;
    }

    const connectToFirestore = async () => {
      setConnectionMode('CONNECTING');
      setConnectionMessage(`Menghubungkan ke proyek ${firebaseConfig.projectId}...`);
      setIsInitialLoading(true);

      await cleanupApps();
      if (isCancelled) return;

      try {
        const appName = `laundrykuy-admin-${Date.now()}`;
        const app = initializeApp(
          {
            apiKey: firebaseConfig.apiKey.trim(),
            authDomain: firebaseConfig.authDomain.trim() || undefined,
            projectId: firebaseConfig.projectId.trim(),
            storageBucket: firebaseConfig.storageBucket.trim() || undefined,
            messagingSenderId: firebaseConfig.messagingSenderId.trim() || undefined,
            appId: firebaseConfig.appId.trim(),
          },
          appName
        );
        appRef.current = app;

        const db = firebaseConfig.firestoreDatabaseId?.trim()
          ? getFirestore(app, firebaseConfig.firestoreDatabaseId.trim())
          : getFirestore(app);
        dbRef.current = db;

        let loadedCollections = 0;
        const markSynced = () => {
          loadedCollections += 1;
          if (!isCancelled) {
            setConnectionMode('LIVE_FIRESTORE');
            setConnectionMessage(
              `Terhubung real-time ke Cloud Firestore (${firebaseConfig.projectId})`
            );
            setLastSyncAt(Date.now());
            if (loadedCollections >= 4) {
              setIsInitialLoading(false);
            }
          }
        };

        const handleSnapError = (colName: string) => (err: unknown) => {
          if (isCancelled) return;
          const translated = translateFirestoreError(err);
          console.error(`[Firestore:${colName}]`, err);
          setConnectionMode('ERROR_FALLBACK');
          setConnectionMessage(`${translated} Menampilkan data simulasi lokal sementara.`);
          setIsInitialLoading(false);
        };

        unsubscribers.push(
          onSnapshot(
            collection(db, 'customers'),
            (snap) => {
              const rows: Customer[] = snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  name: String(data.name ?? data.fullName ?? data.displayName ?? d.id),
                  email: data.email ? String(data.email) : undefined,
                  phone: data.phone ? String(data.phone) : undefined,
                  balance: Number(data.balance ?? data.walletBalance ?? 0),
                  createdAt: data.createdAt,
                  updatedAt: data.updatedAt,
                };
              });
              setLiveData((prev) => ({ ...prev, customers: rows }));
              markSynced();
            },
            handleSnapError('customers')
          )
        );

        unsubscribers.push(
          onSnapshot(
            collection(db, 'transactions'),
            (snap) => {
              const rows: LaundryTransaction[] = snap.docs.map((d) => {
                const data = d.data();
                const rawType = String(data.type ?? 'TOPUP').toUpperCase();
                const type: LaundryTransaction['type'] =
                  rawType === 'MACHINE_CYCLE' || rawType === 'COURIER_ORDER'
                    ? rawType
                    : 'TOPUP';
                return {
                  id: d.id,
                  customerId: String(data.customerId ?? ''),
                  customerName: data.customerName ? String(data.customerName) : undefined,
                  type,
                  amount: Number(data.amount ?? 0),
                  description: data.description ? String(data.description) : undefined,
                  referenceId: data.referenceId ? String(data.referenceId) : undefined,
                  createdAt: data.createdAt ?? data.timestamp ?? Date.now(),
                };
              });
              setLiveData((prev) => ({ ...prev, transactions: rows }));
              markSynced();
            },
            handleSnapError('transactions')
          )
        );

        unsubscribers.push(
          onSnapshot(
            collection(db, 'machines'),
            (snap) => {
              const rows: Machine[] = snap.docs.map((d) => {
                const data = d.data();
                const rawType = String(data.type ?? 'WASHER').toUpperCase();
                const rawStatus = String(data.status ?? 'AVAILABLE').toUpperCase();
                const status: MachineStatus =
                  rawStatus === 'RUNNING' ||
                  rawStatus === 'DOOR_OPEN' ||
                  rawStatus === 'MAINTENANCE'
                    ? rawStatus
                    : 'AVAILABLE';
                return {
                  id: d.id,
                  outletName: String(data.outletName ?? 'Outlet Utama'),
                  name: data.name ? String(data.name) : d.id,
                  type: rawType === 'DRYER' ? 'DRYER' : 'WASHER',
                  qrCode: String(data.qrCode ?? d.id),
                  doorClosed: Boolean(data.doorClosed ?? true),
                  status,
                  cycleSecondsLeft: Number(data.cycleSecondsLeft ?? 0),
                  currentCustomerId: data.currentCustomerId
                    ? String(data.currentCustomerId)
                    : null,
                  updatedAt: data.updatedAt,
                };
              });
              setLiveData((prev) => ({ ...prev, machines: rows }));
              markSynced();
            },
            handleSnapError('machines')
          )
        );

        unsubscribers.push(
          onSnapshot(
            collection(db, 'courierOrders'),
            (snap) => {
              const rows: CourierOrder[] = snap.docs.map((d) => {
                const data = d.data();
                const rawStatus = String(data.status ?? 'MENUNGGU_KURIR').toUpperCase();
                const validStatuses: CourierOrderStatus[] = [
                  'MENUNGGU_KURIR',
                  'MENUJU_LOKASI',
                  'DIPROSES',
                  'DIANTAR_KEMBALI',
                  'SELESAI',
                ];
                const status: CourierOrderStatus = validStatuses.includes(
                  rawStatus as CourierOrderStatus
                )
                  ? (rawStatus as CourierOrderStatus)
                  : 'MENUNGGU_KURIR';

                return {
                  id: d.id,
                  customerId: String(data.customerId ?? ''),
                  customerName: data.customerName ? String(data.customerName) : undefined,
                  outletName: String(data.outletName ?? 'Outlet Utama'),
                  address: String(data.address ?? '-'),
                  weightKg: Number(data.weightKg ?? data.weight ?? 0),
                  amount: Number(data.amount ?? data.totalPrice ?? data.price ?? 0),
                  isPaid: Boolean(data.isPaid ?? false),
                  status,
                  notes: data.notes ? String(data.notes) : undefined,
                  createdAt: data.createdAt ?? Date.now(),
                  updatedAt: data.updatedAt,
                };
              });
              setLiveData((prev) => ({ ...prev, courierOrders: rows }));
              markSynced();
            },
            handleSnapError('courierOrders')
          )
        );
      } catch (err) {
        if (!isCancelled) {
          setConnectionMode('ERROR_FALLBACK');
          setConnectionMessage(translateFirestoreError(err));
          setIsInitialLoading(false);
        }
      }
    };

    void connectToFirestore();

    return () => {
      isCancelled = true;
      unsubscribers.forEach((unsub) => unsub());
      void cleanupApps();
    };
  }, [firebaseConfig]);

  const isLive = connectionMode === 'LIVE_FIRESTORE';
  const activeDataset = isLive ? liveData : simData;

  const customerMap = useMemo(() => {
    const map = new Map<string, Customer>();
    activeDataset.customers.forEach((c) => map.set(c.id, c));
    return map;
  }, [activeDataset.customers]);

  const sortedTransactions = useMemo(() => {
    return [...activeDataset.transactions].sort(
      (a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt)
    );
  }, [activeDataset.transactions]);

  const sortedCourierOrders = useMemo(() => {
    return [...activeDataset.courierOrders].sort(
      (a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt)
    );
  }, [activeDataset.courierOrders]);

  const kpis = useMemo(() => {
    const totalTopUp = activeDataset.transactions
      .filter((t) => t.type === 'TOPUP')
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    const totalRevenue = activeDataset.transactions
      .filter((t) => t.type === 'MACHINE_CYCLE' || t.type === 'COURIER_ORDER')
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    const activeMachinesCount = activeDataset.machines.filter(
      (m) => m.status === 'RUNNING'
    ).length;

    const totalMachinesCount = activeDataset.machines.length;

    const activeCourierOrdersCount = activeDataset.courierOrders.filter(
      (o) => o.status !== 'SELESAI'
    ).length;

    return {
      totalTopUp,
      totalRevenue,
      activeMachinesCount,
      totalMachinesCount,
      activeCourierOrdersCount,
      totalCustomersCount: activeDataset.customers.length,
    };
  }, [activeDataset]);

  // Pengaturan konfigurasi Firebase
  const applyFirebaseConfig = useCallback(
    (nextConfig: FirebaseConfigData) => {
      saveFirebaseConfigToStorage(nextConfig);
      setFirebaseConfig({ ...nextConfig });
      pushToast({
        type: 'info',
        title: 'Konfigurasi Firebase diperbarui',
        detail: isFirebaseConfigComplete(nextConfig)
          ? `Mencoba terhubung ke proyek ${nextConfig.projectId}...`
          : 'Beralih ke Mode Simulasi Lokal.',
      });
    },
    [pushToast]
  );

  const resetToLocalSimulation = useCallback(() => {
    clearSavedFirebaseConfig();
    const emptyCfg: FirebaseConfigData = {
      apiKey: '',
      authDomain: '',
      projectId: '',
      storageBucket: '',
      messagingSenderId: '',
      appId: '',
      firestoreDatabaseId: '',
    };
    setFirebaseConfig(emptyCfg);
    pushToast({
      type: 'info',
      title: 'Mode Simulasi Lokal aktif',
      detail: 'Koneksi Cloud Firestore dilepas dan menggunakan store simulasi lokal.',
    });
  }, [pushToast]);

  // Aksi Admin: Mesin & QR
  const addMachine = useCallback(
    async (input: AddMachineInput) => {
      const payload = {
        outletName: input.outletName.trim(),
        name: input.name.trim(),
        type: input.type,
        qrCode: input.qrCode.trim(),
        doorClosed: input.doorClosed,
        status: input.status,
        cycleSecondsLeft: 0,
        currentCustomerId: null,
        updatedAt: new Date().toISOString(),
      };

      if (isLive && dbRef.current) {
        try {
          await addDoc(collection(dbRef.current, 'machines'), payload);
          pushToast({
            type: 'success',
            title: 'Unit mesin ditambahkan ke Firestore',
            detail: `${payload.name} (${payload.outletName})`,
          });
        } catch (err) {
          pushToast({
            type: 'error',
            title: 'Gagal menambah mesin ke Firestore',
            detail: translateFirestoreError(err),
          });
        }
        return;
      }

      const id = `mch-${Date.now().toString(36)}`;
      setSimData((prev) => ({
        ...prev,
        machines: [{ id, ...payload }, ...prev.machines],
      }));
      pushToast({
        type: 'success',
        title: 'Unit mesin ditambahkan',
        detail: `${payload.name} · QR: ${payload.qrCode}`,
      });
    },
    [isLive, pushToast]
  );

  const updateMachineStatus = useCallback(
    async (machineId: string, nextStatus: MachineStatus) => {
      const updates: Partial<Machine> = {
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      };
      if (nextStatus === 'AVAILABLE' || nextStatus === 'MAINTENANCE') {
        updates.cycleSecondsLeft = 0;
        updates.currentCustomerId = null;
        if (nextStatus === 'AVAILABLE') {
          updates.doorClosed = true;
        }
      }

      if (isLive && dbRef.current) {
        try {
          await updateDoc(doc(dbRef.current, 'machines', machineId), updates);
          pushToast({
            type: 'success',
            title: 'Status mesin diperbarui',
            detail: `Status diubah menjadi ${nextStatus}`,
          });
        } catch (err) {
          pushToast({
            type: 'error',
            title: 'Gagal memperbarui mesin',
            detail: translateFirestoreError(err),
          });
        }
        return;
      }

      setSimData((prev) => ({
        ...prev,
        machines: prev.machines.map((m) =>
          m.id === machineId ? { ...m, ...updates } : m
        ),
      }));
      pushToast({
        type: 'success',
        title: 'Status mesin diperbarui',
        detail: `Status diubah menjadi ${nextStatus}`,
      });
    },
    [isLive, pushToast]
  );

  const toggleMachineDoor = useCallback(
    async (machineId: string, doorClosed: boolean) => {
      const target = activeDataset.machines.find((m) => m.id === machineId);
      const nextStatus: MachineStatus =
        target?.status === 'MAINTENANCE'
          ? 'MAINTENANCE'
          : target?.status === 'RUNNING'
            ? 'RUNNING'
            : doorClosed
              ? 'AVAILABLE'
              : 'DOOR_OPEN';

      const updates = {
        doorClosed,
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      };

      if (isLive && dbRef.current) {
        try {
          await updateDoc(doc(dbRef.current, 'machines', machineId), updates);
          pushToast({
            type: 'info',
            title: doorClosed ? 'Pintu mesin ditutup' : 'Pintu mesin dibuka',
          });
        } catch (err) {
          pushToast({
            type: 'error',
            title: 'Gagal mengubah sensor pintu',
            detail: translateFirestoreError(err),
          });
        }
        return;
      }

      setSimData((prev) => ({
        ...prev,
        machines: prev.machines.map((m) =>
          m.id === machineId ? { ...m, ...updates } : m
        ),
      }));
      pushToast({
        type: 'info',
        title: doorClosed ? 'Pintu mesin ditutup' : 'Pintu mesin dibuka',
      });
    },
    [activeDataset.machines, isLive, pushToast]
  );

  // Aksi Admin: Kurir Antar-Jemput
  const updateCourierOrderStatus = useCallback(
    async (orderId: string, nextStatus: CourierOrderStatus) => {
      const updates = {
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      };

      if (isLive && dbRef.current) {
        try {
          await updateDoc(doc(dbRef.current, 'courierOrders', orderId), updates);
          pushToast({
            type: 'success',
            title: `Pesanan ${orderId} diperbarui`,
            detail: `Tahap baru: ${nextStatus.replaceAll('_', ' ')}`,
          });
        } catch (err) {
          pushToast({
            type: 'error',
            title: 'Gagal memperbarui status kurir',
            detail: translateFirestoreError(err),
          });
        }
        return;
      }

      setSimData((prev) => ({
        ...prev,
        courierOrders: prev.courierOrders.map((o) =>
          o.id === orderId ? { ...o, ...updates } : o
        ),
      }));
      pushToast({
        type: 'success',
        title: `Pesanan ${orderId} diperbarui`,
        detail: `Tahap baru: ${nextStatus.replaceAll('_', ' ')}`,
      });
    },
    [isLive, pushToast]
  );

  // Alat Uji Simulasi (Simulasi aktivitas website pembeli)
  const simulateCustomerTopUp = useCallback(
    async (customerId: string, amount: number) => {
      const customer = activeDataset.customers.find((c) => c.id === customerId);
      if (!customer || amount <= 0) return;

      const nowIso = new Date().toISOString();
      const txPayload = {
        customerId,
        customerName: customer.name,
        type: 'TOPUP' as const,
        amount,
        description: 'Simulasi Top-Up Saldo via Aplikasi Pembeli',
        referenceId: `SIM-TOP-${Date.now().toString().slice(-5)}`,
        createdAt: nowIso,
      };

      if (isLive && dbRef.current) {
        try {
          await updateDoc(doc(dbRef.current, 'customers', customerId), {
            balance: increment(amount),
            updatedAt: nowIso,
          });
          await addDoc(collection(dbRef.current, 'transactions'), txPayload);
          pushToast({
            type: 'success',
            title: 'Simulasi Top-Up dikirim ke Firestore',
            detail: `${customer.name} +Rp ${amount.toLocaleString('id-ID')}`,
          });
        } catch (err) {
          pushToast({
            type: 'error',
            title: 'Gagal menulis simulasi ke Firestore',
            detail: translateFirestoreError(err),
          });
        }
        return;
      }

      setSimData((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === customerId
            ? { ...c, balance: c.balance + amount, updatedAt: nowIso }
            : c
        ),
        transactions: [
          { id: `TRX-${Date.now().toString().slice(-5)}`, ...txPayload },
          ...prev.transactions,
        ],
      }));
      pushToast({
        type: 'success',
        title: 'Simulasi Top-Up berhasil',
        detail: `${customer.name} menerima saldo +Rp ${amount.toLocaleString('id-ID')}`,
      });
    },
    [activeDataset.customers, isLive, pushToast]
  );

  const simulateMachineScanStart = useCallback(
    async (
      machineId: string,
      customerId: string,
      durationSeconds: number,
      cost: number
    ) => {
      const customer = activeDataset.customers.find((c) => c.id === customerId);
      const machine = activeDataset.machines.find((m) => m.id === machineId);
      if (!customer || !machine) return;

      if (customer.balance < cost) {
        pushToast({
          type: 'warning',
          title: 'Saldo pelanggan tidak mencukupi',
          detail: `Saldo ${customer.name} kurang dari Rp ${cost.toLocaleString('id-ID')}`,
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const txPayload = {
        customerId,
        customerName: customer.name,
        type: 'MACHINE_CYCLE' as const,
        amount: cost,
        description: `Scan QR ${machine.name ?? machine.id} (${machine.outletName})`,
        referenceId: machine.id,
        createdAt: nowIso,
      };

      if (isLive && dbRef.current) {
        try {
          await updateDoc(doc(dbRef.current, 'customers', customerId), {
            balance: increment(-cost),
            updatedAt: nowIso,
          });
          await updateDoc(doc(dbRef.current, 'machines', machineId), {
            doorClosed: true,
            status: 'RUNNING',
            cycleSecondsLeft: durationSeconds,
            currentCustomerId: customerId,
            updatedAt: nowIso,
          });
          await addDoc(collection(dbRef.current, 'transactions'), txPayload);
          pushToast({
            type: 'success',
            title: 'Simulasi scan QR dikirim ke Firestore',
            detail: `${machine.name ?? machine.id} mulai berjalan.`,
          });
        } catch (err) {
          pushToast({
            type: 'error',
            title: 'Gagal simulasi mesin di Firestore',
            detail: translateFirestoreError(err),
          });
        }
        return;
      }

      setSimData((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === customerId
            ? { ...c, balance: Math.max(0, c.balance - cost), updatedAt: nowIso }
            : c
        ),
        machines: prev.machines.map((m) =>
          m.id === machineId
            ? {
                ...m,
                doorClosed: true,
                status: 'RUNNING',
                cycleSecondsLeft: durationSeconds,
                currentCustomerId: customerId,
                updatedAt: nowIso,
              }
            : m
        ),
        transactions: [
          { id: `TRX-${Date.now().toString().slice(-5)}`, ...txPayload },
          ...prev.transactions,
        ],
      }));
      pushToast({
        type: 'success',
        title: 'Siklus mesin QR dimulai',
        detail: `${machine.name ?? machine.id} berjalan (${durationSeconds} detik) oleh ${customer.name}`,
      });
    },
    [activeDataset.customers, activeDataset.machines, isLive, pushToast]
  );

  const simulateCreateCourierOrder = useCallback(
    async (
      customerId: string,
      outletName: string,
      address: string,
      weightKg: number,
      amount: number
    ) => {
      const customer = activeDataset.customers.find((c) => c.id === customerId);
      if (!customer) return;

      if (customer.balance < amount) {
        pushToast({
          type: 'warning',
          title: 'Saldo pelanggan tidak cukup',
          detail: `Saldo ${customer.name} tidak mencukupi untuk pesanan ini.`,
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const orderCode = `ORD-${Math.floor(1000 + Math.random() * 8999)}`;
      const orderPayload = {
        customerId,
        customerName: customer.name,
        outletName,
        address,
        weightKg,
        amount,
        isPaid: true,
        status: 'MENUNGGU_KURIR' as const,
        notes: 'Pesanan dari simulasi website pembeli',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const txPayload = {
        customerId,
        customerName: customer.name,
        type: 'COURIER_ORDER' as const,
        amount,
        description: `Layanan Antar-Jemput ${weightKg} kg (${orderCode})`,
        referenceId: orderCode,
        createdAt: nowIso,
      };

      if (isLive && dbRef.current) {
        try {
          await updateDoc(doc(dbRef.current, 'customers', customerId), {
            balance: increment(-amount),
            updatedAt: nowIso,
          });
          await addDoc(collection(dbRef.current, 'courierOrders'), orderPayload);
          await addDoc(collection(dbRef.current, 'transactions'), txPayload);
          pushToast({
            type: 'success',
            title: 'Pesanan kurir simulasi dikirim ke Firestore',
            detail: `${customer.name} · ${outletName}`,
          });
        } catch (err) {
          pushToast({
            type: 'error',
            title: 'Gagal membuat pesanan kurir',
            detail: translateFirestoreError(err),
          });
        }
        return;
      }

      setSimData((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === customerId
            ? { ...c, balance: Math.max(0, c.balance - amount), updatedAt: nowIso }
            : c
        ),
        courierOrders: [{ id: orderCode, ...orderPayload }, ...prev.courierOrders],
        transactions: [
          { id: `TRX-${Date.now().toString().slice(-5)}`, ...txPayload },
          ...prev.transactions,
        ],
      }));
      pushToast({
        type: 'success',
        title: `Pesanan ${orderCode} dibuat`,
        detail: `${customer.name} · ${weightKg} kg (Lunas)`,
      });
    },
    [activeDataset.customers, isLive, pushToast]
  );

  const resetSimulationData = useCallback(() => {
    const fresh = createInitialSimulationDataset();
    setSimData(fresh);
    saveSimulationToStorage(fresh);
    pushToast({
      type: 'info',
      title: 'Data simulasi direset',
      detail: 'Seluruh data simulasi lokal dikembalikan ke kondisi awal.',
    });
  }, [pushToast]);

  return {
    firebaseConfig,
    connectionMode,
    connectionMessage,
    lastSyncAt,
    isInitialLoading,
    isLive,
    customers: activeDataset.customers,
    machines: activeDataset.machines,
    courierOrders: sortedCourierOrders,
    transactions: sortedTransactions,
    customerMap,
    kpis,
    toasts,
    dismissToast,
    applyFirebaseConfig,
    resetToLocalSimulation,
    addMachine,
    updateMachineStatus,
    toggleMachineDoor,
    updateCourierOrderStatus,
    simulateCustomerTopUp,
    simulateMachineScanStart,
    simulateCreateCourierOrder,
    resetSimulationData,
  };
}
