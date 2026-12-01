import { VaultData, VaultEntry, VaultStatus } from './vault';

export type ExtensionMessage =
  | { type: 'GET_STATUS' }
  | { type: 'SET_STATUS'; status: Partial<VaultStatus> }
  | { type: 'UNLOCK_VAULT'; password: string }
  | { type: 'LOCK_VAULT' }
  | { type: 'GET_DATA' }
  | { type: 'SAVE_DATA'; data: VaultData }
  | { type: 'SAVE_ENTRY'; entry: VaultEntry }
  | { type: 'DELETE_ENTRY'; id: string }
  | { type: 'GET_LOGINS_FOR_URL'; url: string }
  | { type: 'AUTO_LOCK_PING' }
  | { type: 'CHECK_FOLDER_ACCESS' };

export interface MessageResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}
