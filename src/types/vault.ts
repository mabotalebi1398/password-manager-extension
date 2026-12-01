export type EntryType = 'login' | 'note' | 'card';

export interface VaultEntry {
  id: string;
  type: EntryType;
  title: string;
  username?: string;
  password?: string;
  url?: string;
  notes?: string;
  // Card specific fields
  cardHolder?: string;
  cardNumber?: string;
  cardExpiry?: string;
  cardCvv?: string;
  // Meta
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VaultSettings {
  autoLockMinutes: number; // 0 means disabled, e.g. 5, 15, 30, 60
  clipboardClearSeconds: number; // e.g. 30 seconds
  defaultUsername?: string;
}

export interface VaultData {
  version: number;
  entries: VaultEntry[];
  settings: VaultSettings;
  lastBackup?: string;
}

export interface EncryptedVaultEnvelope {
  version: number;
  crypto: {
    algorithm: 'AES-256-GCM';
    kdf: 'PBKDF2';
    iterations: number;
    hash: 'SHA-256';
    salt: string; // Base64
    iv: string; // Base64
  };
  data: string; // Base64 ciphertext
  updatedAt: string;
}

export interface VaultStatus {
  isConfigured: boolean; // directory handle is saved in IndexedDB
  isInitialized: boolean; // vault.json exists and is valid
  isUnlocked: boolean;
  directoryName?: string;
  lastActive?: number;
}
