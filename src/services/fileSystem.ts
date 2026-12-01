const DB_NAME = 'VaultLockDB';
const DB_VERSION = 1;
const STORE_NAME = 'handles';
const DIR_KEY = 'vault_directory_handle';
const VAULT_FILE_NAME = 'vault.json';
const BACKUP_FILE_NAME = 'vault.backup.json';

export class FileSystemVaultService {
  /**
   * باز کردن پایگاه داده IndexedDB جهت ذخیره و بازیابی Handle دایرکتوری
   */
  private static async openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * ذخیره دستگیره (Handle) پوشه انتخاب‌شده در IndexedDB
   */
  static async storeDirectoryHandle(handle: FileSystemDirectoryHandle): Promise<void> {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(handle, DIR_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  /**
   * دریافت دستگیره ذخیره شده پوشه از IndexedDB
   */
  static async getStoredDirectoryHandle(): Promise<FileSystemDirectoryHandle | null> {
    try {
      const db = await this.openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(DIR_KEY);
        req.onsuccess = () => resolve((req.result as FileSystemDirectoryHandle) || null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  }

  /**
   * حذف دستگیره ذخیره شده (قطع ارتباط با دایرکتوری فعلی)
   */
  static async clearStoredDirectoryHandle(): Promise<void> {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(DIR_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  /**
   * بررسی و تایید مجوز دسترسی به پوشه
   */
  static async verifyPermission(
    handle: FileSystemDirectoryHandle,
    readWrite: boolean = true
  ): Promise<boolean> {
    const options: FileSystemHandlePermissionDescriptor = {
      mode: readWrite ? 'readwrite' : 'read',
    };
    if ((await handle.queryPermission(options)) === 'granted') {
      return true;
    }
    if ((await handle.requestPermission(options)) === 'granted') {
      return true;
    }
    return false;
  }

  /**
   * خواندن محتوای فایل vault.json
   */
  static async readVaultFile(handle: FileSystemDirectoryHandle): Promise<string | null> {
    try {
      const fileHandle = await handle.getFileHandle(VAULT_FILE_NAME, { create: false });
      const file = await fileHandle.getFile();
      return await file.text();
    } catch (e: any) {
      if (e.name === 'NotFoundError') {
        return null; // فایل هنوز وجود ندارد
      }
      throw e;
    }
  }

  /**
   * نوشتن محتوا در فایل vault.json همراه با پشتیبان‌گیری خودکار از نسخه قبل در vault.backup.json
   */
  static async writeVaultFile(
    handle: FileSystemDirectoryHandle,
    content: string
  ): Promise<void> {
    // مرحله ۱: پشتیبان‌گیری خودکار از نسخه فعلی در صورت وجود
    try {
      const existingFileHandle = await handle.getFileHandle(VAULT_FILE_NAME, { create: false });
      const existingFile = await existingFileHandle.getFile();
      const existingContent = await existingFile.text();

      if (existingContent && existingContent.trim().length > 0) {
        const backupFileHandle = await handle.getFileHandle(BACKUP_FILE_NAME, { create: true });
        const backupWritable = await backupFileHandle.createWritable();
        await backupWritable.write(existingContent);
        await backupWritable.close();
      }
    } catch (e: any) {
      // اگر فایل قبلی وجود نداشت، بک‌آپ نیاز نیست
      if (e.name !== 'NotFoundError') {
        console.warn('عدم موفقیت در ساخت فایل بک‌آپ اولیه:', e);
      }
    }

    // مرحله ۲: نوشتن نسخه جدید در vault.json
    const fileHandle = await handle.getFileHandle(VAULT_FILE_NAME, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
  }

  /**
   * خواندن فایل پشتیبان vault.backup.json
   */
  static async readBackupFile(handle: FileSystemDirectoryHandle): Promise<string | null> {
    try {
      const fileHandle = await handle.getFileHandle(BACKUP_FILE_NAME, { create: false });
      const file = await fileHandle.getFile();
      return await file.text();
    } catch {
      return null;
    }
  }

  /**
   * بازگردانی اطلاعات از فایل پشتیبان به فایل اصلی
   */
  static async restoreBackup(handle: FileSystemDirectoryHandle): Promise<boolean> {
    const backupContent = await this.readBackupFile(handle);
    if (!backupContent) {
      return false;
    }
    const fileHandle = await handle.getFileHandle(VAULT_FILE_NAME, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(backupContent);
    await writable.close();
    return true;
  }
}
