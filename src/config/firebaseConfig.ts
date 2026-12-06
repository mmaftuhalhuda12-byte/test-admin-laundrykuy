import type { FirebaseConfigData } from '../types/laundry';

/**
 * Konfigurasi Firebase Terpusat untuk Laundrykuy - Admin & Operations Console.
 *
 * Isi nilai di bawah ini agar langsung terhubung ke proyek Firebase dan
 * database Cloud Firestore yang sama dengan website pembeli.
 * Jika dibiarkan kosong, aplikasi otomatis berjalan dalam Mode Simulasi Lokal
 * dan tetap bisa dihubungkan kapan saja lewat modal "Pengaturan Firebase" di UI.
 */
export const DEFAULT_FIREBASE_CONFIG: FirebaseConfigData = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? 'AIzaSyAp8eS8YGgpZ7SpN-yQhVrWNAvuYmEktIY',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? 'laundrykuy-test.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? 'laundrykuy-test',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? 'laundrykuy-test.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '1069390931320',
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? '1:1069390931320:web:2136c96a12dccf8734148d',
  firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID ?? '',
};

/**
 * PIN default untuk akses layar masuk Admin Console.
 * Dapat diubah secara lokal oleh admin melalui menu Pengaturan Keamanan.
 */
export const DEFAULT_ADMIN_PIN = '123456';

export const FIREBASE_STORAGE_KEY = 'laundrykuy_firebase_config_v1';
export const ADMIN_PIN_STORAGE_KEY = 'laundrykuy_admin_pin_v1';
export const ADMIN_SESSION_KEY = 'laundrykuy_admin_unlocked_v1';
export const SIMULATION_STORAGE_KEY = 'laundrykuy_local_simulation_v1';

export function isFirebaseConfigComplete(config: FirebaseConfigData | null | undefined): boolean {
  if (!config) return false;
  return Boolean(
    config.apiKey.trim() &&
      config.projectId.trim() &&
      config.appId.trim()
  );
}

export function loadSavedFirebaseConfig(): FirebaseConfigData {
  try {
    const raw = localStorage.getItem(FIREBASE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FirebaseConfigData>;
      return {
        apiKey: parsed.apiKey ?? '',
        authDomain: parsed.authDomain ?? '',
        projectId: parsed.projectId ?? '',
        storageBucket: parsed.storageBucket ?? '',
        messagingSenderId: parsed.messagingSenderId ?? '',
        appId: parsed.appId ?? '',
        firestoreDatabaseId: parsed.firestoreDatabaseId ?? '',
      };
    }
  } catch {
    // Abaikan jika localStorage tidak tersedia atau rusak
  }
  return { ...DEFAULT_FIREBASE_CONFIG };
}

export function saveFirebaseConfigToStorage(config: FirebaseConfigData): void {
  try {
    localStorage.setItem(FIREBASE_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Abaikan error penyimpanan lokal
  }
}

export function clearSavedFirebaseConfig(): void {
  try {
    localStorage.removeItem(FIREBASE_STORAGE_KEY);
  } catch {
    // Abaikan error
  }
}

/**
 * Mem-parsing teks konfigurasi Firebase yang ditempel dari Firebase Console
 * (mendukung format JSON murni maupun objek JS seperti `const firebaseConfig = { ... }`).
 */
export function parseFirebaseConfigInput(rawText: string): FirebaseConfigData | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // Coba parse JSON langsung
  try {
    const direct = JSON.parse(trimmed) as Partial<FirebaseConfigData>;
    if (direct && typeof direct === 'object') {
      return {
        apiKey: String(direct.apiKey ?? '').trim(),
        authDomain: String(direct.authDomain ?? '').trim(),
        projectId: String(direct.projectId ?? '').trim(),
        storageBucket: String(direct.storageBucket ?? '').trim(),
        messagingSenderId: String(direct.messagingSenderId ?? '').trim(),
        appId: String(direct.appId ?? '').trim(),
        firestoreDatabaseId: String(direct.firestoreDatabaseId ?? '').trim(),
      };
    }
  } catch {
    // Lanjutkan ke ekstraksi pasangan key: value dari snippet JS
  }

  const extractField = (key: string): string => {
    const regex = new RegExp(`["']?${key}["']?\\s*:\\s*["'\`]([^"'\`]+)["'\`]`, 'i');
    const match = trimmed.match(regex);
    return match ? match[1].trim() : '';
  };

  const extracted: FirebaseConfigData = {
    apiKey: extractField('apiKey'),
    authDomain: extractField('authDomain'),
    projectId: extractField('projectId'),
    storageBucket: extractField('storageBucket'),
    messagingSenderId: extractField('messagingSenderId'),
    appId: extractField('appId'),
    firestoreDatabaseId: extractField('firestoreDatabaseId'),
  };

  if (extracted.apiKey || extracted.projectId || extracted.appId) {
    return extracted;
  }

  return null;
}
