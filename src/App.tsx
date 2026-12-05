import {
  AlertTriangle,
  Cloud,
  CloudOff,
  Cpu,
  FlaskConical,
  LayoutDashboard,
  Lock,
  Menu,
  ReceiptText,
  Settings,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { CourierOrdersView } from './components/CourierOrdersView';
import { CustomersView } from './components/CustomersView';
import { FirebaseConfigModal } from './components/FirebaseConfigModal';
import { MachinesView } from './components/MachinesView';
import { OverviewView, type NavSection } from './components/OverviewView';
import { PinLoginGate } from './components/PinLoginGate';
import { SimulatorDrawer } from './components/SimulatorDrawer';
import { ToastContainer } from './components/ToastContainer';
import { TransactionsView } from './components/TransactionsView';
import { ADMIN_SESSION_KEY } from './config/firebaseConfig';
import { useLaundryData } from './services/laundryDataProvider';

const SECTION_META: Record<
  NavSection,
  { title: string; subtitle: string }
> = {
  overview: {
    title: 'Ringkasan Operasional',
    subtitle: 'KPI real-time, status Cloud Firestore, dan pemantauan lintas layanan',
  },
  machines: {
    title: 'Outlet, Mesin & QR Code',
    subtitle: 'Pantau status pintu, timer siklus berjalan, dan layar QR tiap unit mesin',
  },
  courier: {
    title: 'Pesanan Kurir Antar-Jemput',
    subtitle: 'Kelola progres penjemputan, pencucian, dan pengantaran ke pelanggan',
  },
  customers: {
    title: 'Daftar Pelanggan',
    subtitle: 'Pantau saldo dompet cloud dan histori pemakaian akun pembeli',
  },
  transactions: {
    title: 'Log Transaksi Saldo',
    subtitle: 'Audit seluruh mutasi TOPUP, siklus mesin QR, dan pembayaran kurir',
  },
};

export default function App() {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isFirebaseModalOpen, setIsFirebaseModalOpen] = useState(false);
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [txInitialSearch, setTxInitialSearch] = useState('');

  const laundry = useLaundryData();

  const handleUnlock = () => {
    try {
      sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    } catch {
      // Abaikan error sessionStorage
    }
    setIsUnlocked(true);
  };

  const handleLockConsole = () => {
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Abaikan error sessionStorage
    }
    setIsUnlocked(false);
  };

  const handleInspectCustomerTransactions = (customerId: string) => {
    setTxInitialSearch(customerId);
    setActiveSection('transactions');
  };

  if (!isUnlocked) {
    return <PinLoginGate onUnlock={handleUnlock} />;
  }

  const navItems: Array<{
    id: NavSection;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
    {
      id: 'machines',
      label: 'Mesin & QR',
      icon: Cpu,
      badge: laundry.kpis.activeMachinesCount || undefined,
    },
    {
      id: 'courier',
      label: 'Pesanan Kurir',
      icon: Truck,
      badge: laundry.kpis.activeCourierOrdersCount || undefined,
    },
    { id: 'customers', label: 'Pelanggan', icon: Users },
    { id: 'transactions', label: 'Log Transaksi', icon: ReceiptText },
  ];

  const currentMeta = SECTION_META[activeSection];

  const connectionPill =
    laundry.connectionMode === 'LIVE_FIRESTORE' ? (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-medium whitespace-nowrap">
        <Cloud className="w-3.5 h-3.5" />
        <span>Live Firestore</span>
      </span>
    ) : laundry.connectionMode === 'ERROR_FALLBACK' ? (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-rose-200 bg-rose-50 text-rose-800 text-xs font-medium whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5" />
        <span>Fallback Lokal</span>
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-amber-200 bg-amber-50 text-amber-800 text-xs font-medium whitespace-nowrap">
        <CloudOff className="w-3.5 h-3.5" />
        <span>Simulasi Lokal</span>
      </span>
    );

  const sidebarContent = (
    <div className="h-full flex flex-col bg-white border-r border-slate-200">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-display font-bold text-sm shrink-0">
            L
          </div>
          <div className="min-w-0">
            <p className="font-display font-bold text-slate-900 text-sm leading-tight whitespace-nowrap">
              Laundrykuy
            </p>
            <p className="text-[11px] text-slate-500 whitespace-nowrap">
              Admin &amp; Operations
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsMobileSidebarOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
          aria-label="Tutup menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Menu Utama">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSection(item.id);
                setIsMobileSidebarOpen(false);
              }}
              className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium flex items-center justify-between gap-2 transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-blue-600' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </span>
              {typeof item.badge === 'number' && (
                <span
                  className={`font-mono text-xs px-1.5 py-0.5 rounded tabular-nums ${
                    isActive
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 space-y-1.5">
        <button
          type="button"
          onClick={() => {
            setIsSimulatorOpen(true);
            setIsMobileSidebarOpen(false);
          }}
          className="w-full px-3 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-2.5 transition-colors whitespace-nowrap"
        >
          <FlaskConical className="w-4 h-4 text-slate-500 shrink-0" />
          <span>Alat Uji Simulasi</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsFirebaseModalOpen(true);
            setIsMobileSidebarOpen(false);
          }}
          className="w-full px-3 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-2.5 transition-colors whitespace-nowrap"
        >
          <Settings className="w-4 h-4 text-slate-500 shrink-0" />
          <span>Pengaturan Firebase</span>
        </button>

        <button
          type="button"
          onClick={handleLockConsole}
          className="w-full px-3 py-2 rounded-lg text-xs font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-2.5 transition-colors whitespace-nowrap"
        >
          <Lock className="w-4 h-4 text-rose-600 shrink-0" />
          <span>Kunci Konsol Admin</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Sidebar Mobile Drawer */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar 3 Zona */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Buka navigasi"
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="hidden sm:inline whitespace-nowrap">
                  Konsol Operasional
                </span>
                <span className="hidden sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="font-medium text-slate-700 truncate">
                  {currentMeta.title}
                </span>
              </div>
              <h1 className="font-display font-bold text-base sm:text-lg text-slate-900 truncate">
                {currentMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:block">{connectionPill}</div>
            <button
              type="button"
              onClick={() => setIsSimulatorOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <FlaskConical className="w-3.5 h-3.5 text-slate-500" />
              <span>Simulator Pembeli</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFirebaseModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Config Firebase</span>
              <span className="sm:hidden">Firebase</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          <p className="text-xs sm:text-sm text-slate-500 mb-5">
            {currentMeta.subtitle}
          </p>

          {laundry.isInitialLoading ? (
            <div className="space-y-4">
              <div className="h-20 bg-white border border-slate-200 rounded-xl animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse"
                  />
                ))}
              </div>
              <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : (
            <>
              {activeSection === 'overview' && (
                <OverviewView
                  connectionMode={laundry.connectionMode}
                  connectionMessage={laundry.connectionMessage}
                  projectId={laundry.firebaseConfig.projectId}
                  lastSyncAt={laundry.lastSyncAt}
                  kpis={laundry.kpis}
                  machines={laundry.machines}
                  courierOrders={laundry.courierOrders}
                  transactions={laundry.transactions}
                  customerMap={laundry.customerMap}
                  onNavigate={setActiveSection}
                  onOpenFirebaseModal={() => setIsFirebaseModalOpen(true)}
                  onOpenSimulator={() => setIsSimulatorOpen(true)}
                />
              )}

              {activeSection === 'machines' && (
                <MachinesView
                  machines={laundry.machines}
                  customerMap={laundry.customerMap}
                  onAddMachine={laundry.addMachine}
                  onUpdateStatus={laundry.updateMachineStatus}
                  onToggleDoor={laundry.toggleMachineDoor}
                />
              )}

              {activeSection === 'courier' && (
                <CourierOrdersView
                  orders={laundry.courierOrders}
                  customerMap={laundry.customerMap}
                  onUpdateStatus={laundry.updateCourierOrderStatus}
                />
              )}

              {activeSection === 'customers' && (
                <CustomersView
                  customers={laundry.customers}
                  transactions={laundry.transactions}
                  onInspectCustomerTransactions={handleInspectCustomerTransactions}
                />
              )}

              {activeSection === 'transactions' && (
                <TransactionsView
                  transactions={laundry.transactions}
                  customerMap={laundry.customerMap}
                  initialSearchQuery={txInitialSearch}
                  onClearInitialSearch={() => setTxInitialSearch('')}
                />
              )}
            </>
          )}
        </main>
      </div>

      <FirebaseConfigModal
        isOpen={isFirebaseModalOpen}
        onClose={() => setIsFirebaseModalOpen(false)}
        currentConfig={laundry.firebaseConfig}
        connectionMode={laundry.connectionMode}
        connectionMessage={laundry.connectionMessage}
        onSaveConfig={laundry.applyFirebaseConfig}
        onResetLocal={laundry.resetToLocalSimulation}
      />

      <SimulatorDrawer
        isOpen={isSimulatorOpen}
        onClose={() => setIsSimulatorOpen(false)}
        isLive={laundry.isLive}
        customers={laundry.customers}
        machines={laundry.machines}
        onSimulateTopUp={laundry.simulateCustomerTopUp}
        onSimulateMachineScan={laundry.simulateMachineScanStart}
        onSimulateCourierOrder={laundry.simulateCreateCourierOrder}
        onResetSimulation={laundry.resetSimulationData}
      />

      <ToastContainer
        toasts={laundry.toasts}
        onDismiss={laundry.dismissToast}
      />
    </div>
  );
}
