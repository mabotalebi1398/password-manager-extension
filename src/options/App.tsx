import React, { useState, useEffect } from 'react';
import {
  VaultData,
  EncryptedVaultEnvelope,
  VaultEntry,
} from '../types/vault';
import { FileSystemVaultService } from '../services/fileSystem';
import { CryptoService } from '../services/crypto';
import { PasswordGenerator } from '../services/passwordGenerator';
import { ToastContainer, ToastMessage } from '../components/common/Toast';
import {
  Shield,
  FolderSync,
  KeyRound,
  FileDown,
  FileUp,
  Clock,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  FolderOpen,
  Save,
  BarChart3,
  ExternalLink,
} from 'lucide-react';

export const OptionsApp: React.FC = () => {
  // State
  const [folderName, setFolderName] = useState<string>('');
  const [directoryHandle, setDirectoryHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [hasBackupFile, setHasBackupFile] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Master password change state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordChangeLoading, setPasswordChangeLoading] = useState(false);

  // Settings state
  const [autoLockMinutes, setAutoLockMinutes] = useState(15);
  const [clipboardClearSeconds, setClipboardClearSeconds] = useState(30);

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    logins: 0,
    notes: 0,
    cards: 0,
    weak: 0,
  });

  const addToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    loadDirectoryAndSettings();
  }, []);

  const loadDirectoryAndSettings = async () => {
    try {
      const handle = await FileSystemVaultService.getStoredDirectoryHandle();
      if (handle) {
        setDirectoryHandle(handle);
        setFolderName(handle.name);

        // بررسی وجود فایل بک‌آپ
        const backupContent = await FileSystemVaultService.readBackupFile(handle);
        setHasBackupFile(!!backupContent);
      }

      // دریافت داده‌های فعلی از بک‌گراند
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        chrome.runtime.sendMessage({ type: 'GET_DATA' }, (response) => {
          if (response && response.success && response.data) {
            const data: VaultData = response.data;
            if (data.settings) {
              setAutoLockMinutes(data.settings.autoLockMinutes || 15);
              setClipboardClearSeconds(data.settings.clipboardClearSeconds || 30);
            }

            let weakCount = 0;
            data.entries.forEach((e) => {
              if (e.password) {
                const s = PasswordGenerator.calculateStrength(e.password);
                if (s.score < 60) weakCount++;
              }
            });

            setStats({
              total: data.entries.length,
              logins: data.entries.filter((e) => e.type === 'login').length,
              notes: data.entries.filter((e) => e.type === 'note').length,
              cards: data.entries.filter((e) => e.type === 'card').length,
              weak: weakCount,
            });
          }
        });
      }
    } catch (e: any) {
      console.error(e);
    }
  };

  // تغییر پوشه
  const handleChangeFolder = async () => {
    try {
      // @ts-ignore
      const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
      await FileSystemVaultService.storeDirectoryHandle(handle);
      setDirectoryHandle(handle);
      setFolderName(handle.name);

      const backupContent = await FileSystemVaultService.readBackupFile(handle);
      setHasBackupFile(!!backupContent);

      addToast(`پوشه ذخیره‌سازی با موفقیت به "${handle.name}" تغییر یافت.`);
    } catch (e: any) {
      if (e.name !== 'AbortError') {
        addToast('خطا در انتخاب پوشه: ' + e.message, 'error');
      }
    }
  };

  // بازیابی از فایل بک‌آپ خودکار
  const handleRestoreBackup = async () => {
    if (!directoryHandle) return;
    const confirm = window.confirm(
      'آیا مطمئن هستید که می‌خواهید فایل vault.json را با نسخه پشتیبان vault.backup.json جایگزین کنید؟'
    );
    if (!confirm) return;

    try {
      const success = await FileSystemVaultService.restoreBackup(directoryHandle);
      if (success) {
        addToast('اطلاعات با موفقیت از فایل پشتیبان بازگردانی شد.');
      } else {
        addToast('فایل پشتیبانی برای بازگردانی پیدا نشد.', 'error');
      }
    } catch (e: any) {
      addToast('خطا در بازگردانی پشتیبان: ' + e.message, 'error');
    }
  };

  // ذخیره تنظیمات سشن و قفل خودکار
  const handleSaveSettings = () => {
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({ type: 'GET_DATA' }, async (response) => {
        if (response && response.success && response.data) {
          const updatedData: VaultData = {
            ...response.data,
            settings: {
              autoLockMinutes,
              clipboardClearSeconds,
            },
          };

          chrome.runtime.sendMessage({
            type: 'SAVE_DATA',
            data: updatedData,
          });

          addToast('تنظیمات امنیتی ذخیره شد.');
        } else {
          addToast('برای ذخیره تنظیمات ابتدا باید صندوقچه باز باشد.', 'error');
        }
      });
    }
  };

  // تغییر Master Password
  const handleChangeMasterPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPassword || !newPassword) {
      addToast('لطفاً همه فیلدهای رمز عبور را پر کنید.', 'error');
      return;
    }

    if (newPassword.length < 8) {
      addToast('رمز عبور جدید باید حداقل ۸ کاراکتر باشد.', 'error');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      addToast('تکرار رمز عبور جدید مطابقت ندارد.', 'error');
      return;
    }

    if (!directoryHandle) {
      addToast('دایرکتوری فایل‌سیستم متصل نیست.', 'error');
      return;
    }

    setPasswordChangeLoading(true);
    try {
      const fileContent = await FileSystemVaultService.readVaultFile(directoryHandle);
      if (!fileContent) {
        throw new Error('فایل vault.json پیدا نشد.');
      }

      const envelope: EncryptedVaultEnvelope = JSON.parse(fileContent);
      // رمزگشایی با رمز قبلی جهت تست صحت آن
      const decryptedJson = await CryptoService.decrypt(envelope, oldPassword);

      // رمزنگاری مجدد با رمز جدید
      const newEnvelope = await CryptoService.encrypt(decryptedJson, newPassword);

      // نوشتن روی دیسک (همراه با بک‌آپ خودکار)
      await FileSystemVaultService.writeVaultFile(
        directoryHandle,
        JSON.stringify(newEnvelope, null, 2)
      );

      setOldPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      addToast('مستر پسورد با موفقیت تغییر کرد و کل پایگاه داده دوباره رمزنگاری شد.');
    } catch (err: any) {
      addToast(err.message || 'خطا در تغییر رمز عبور.', 'error');
    } finally {
      setPasswordChangeLoading(false);
    }
  };

  // اکسپورت فایل پشتیبان
  const handleExportDecryptedJson = () => {
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({ type: 'GET_DATA' }, (response) => {
        if (response && response.success && response.data) {
          const blob = new Blob([JSON.stringify(response.data, null, 2)], {
            type: 'application/json',
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `vaultlock_backup_${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          URL.revokeObjectURL(url);
          addToast('خروجی با موفقیت دانلود شد.');
        } else {
          addToast('ابتدا باید قفل صندوقچه باز باشد.', 'error');
        }
      });
    }
  };

  // ایمپورت از فایل CSV (کروم یا بیت‌واردن)
  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      try {
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length < 2) {
          addToast('فایل CSV خالی است یا ساختار مناسبی ندارد.', 'error');
          return;
        }

        // تفکیک هدر CSV
        const header = lines[0].toLowerCase().split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
        const nameIdx = header.findIndex((h) => h.includes('name') || h.includes('title'));
        const urlIdx = header.findIndex((h) => h.includes('url'));
        const userIdx = header.findIndex((h) => h.includes('username') || h.includes('login'));
        const passIdx = header.findIndex((h) => h.includes('password'));
        const noteIdx = header.findIndex((h) => h.includes('note'));

        const importedEntries: VaultEntry[] = [];
        const now = new Date().toISOString();

        for (let i = 1; i < lines.length; i++) {
          // تجزیه سطرهای CSV با پشتیبانی از مقادیر کوت شده
          const row = parseCSVRow(lines[i]);
          if (row.length === 0) continue;

          const title = (nameIdx >= 0 ? row[nameIdx] : row[0]) || 'بدون عنوان';
          const entryUrl = urlIdx >= 0 ? row[urlIdx] : undefined;
          const username = userIdx >= 0 ? row[userIdx] : undefined;
          const password = passIdx >= 0 ? row[passIdx] : undefined;
          const notes = noteIdx >= 0 ? row[noteIdx] : undefined;

          if (username || password || entryUrl) {
            importedEntries.push({
              id: crypto.randomUUID(),
              type: 'login',
              title,
              url: entryUrl,
              username,
              password,
              notes,
              favorite: false,
              createdAt: now,
              updatedAt: now,
            });
          }
        }

        if (importedEntries.length === 0) {
          addToast('هیچ پسوردی در فایل CSV شناسایی نشد.', 'error');
          return;
        }

        // ذخیره در صندوقچه
        if (typeof chrome !== 'undefined' && chrome.runtime) {
          chrome.runtime.sendMessage({ type: 'GET_DATA' }, (response) => {
            if (response && response.success && response.data) {
              const currentData: VaultData = response.data;
              const mergedEntries = [...importedEntries, ...currentData.entries];
              const updatedData: VaultData = {
                ...currentData,
                entries: mergedEntries,
              };

              chrome.runtime.sendMessage({
                type: 'SAVE_DATA',
                data: updatedData,
              });

              addToast(`تعداد ${importedEntries.length} حساب با موفقیت وارد صندوق شد.`);
              loadDirectoryAndSettings();
            } else {
              addToast('برای ایمپورت داده‌ها ابتدا باید قفل صندوق باز باشد.', 'error');
            }
          });
        }
      } catch (err: any) {
        addToast('خطا در پردازش فایل CSV: ' + err.message, 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // ریست اینپوت
  };

  // پارسر ساده سطرهای CSV
  const parseCSVRow = (text: string): string[] => {
    const result: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '"') {
        inQuotes = !inQuotes;
      } else if (c === ',' && !inQuotes) {
        result.push(cur.trim().replace(/^"|"$/g, ''));
        cur = '';
      } else {
        cur += c;
      }
    }
    result.push(cur.trim().replace(/^"|"$/g, ''));
    return result;
  };

  const newPasswordStrength = PasswordGenerator.calculateStrength(newPassword);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600/30 border border-indigo-500/30 flex items-center justify-center shadow-glass">
            <Shield className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-100">تنظیمات و مدیریت پیشرفته VaultLock</h1>
            <p className="text-xs text-slate-400">
              مدیریت ذخیره‌سازی محلی فایل JSON، تغییر مستر پسورد، امنیت و انتقال داده‌ها
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => window.close()}
            className="px-3 py-1.5 glass-button-secondary text-xs"
          >
            بستن صفحه
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl glass-card space-y-1">
          <span className="text-xs text-slate-400">کل موارد</span>
          <p className="text-2xl font-bold text-slate-100 font-mono">{stats.total}</p>
        </div>
        <div className="p-4 rounded-2xl glass-card space-y-1">
          <span className="text-xs text-slate-400">سایت و ورود</span>
          <p className="text-2xl font-bold text-indigo-400 font-mono">{stats.logins}</p>
        </div>
        <div className="p-4 rounded-2xl glass-card space-y-1">
          <span className="text-xs text-slate-400">یادداشت امن</span>
          <p className="text-2xl font-bold text-emerald-400 font-mono">{stats.notes}</p>
        </div>
        <div className="p-4 rounded-2xl glass-card space-y-1">
          <span className="text-xs text-slate-400">کارت بانکی</span>
          <p className="text-2xl font-bold text-amber-400 font-mono">{stats.cards}</p>
        </div>
        <div className="p-4 rounded-2xl glass-card space-y-1">
          <span className="text-xs text-slate-400">رمزهای ضعیف</span>
          <p className="text-2xl font-bold text-rose-400 font-mono">{stats.weak}</p>
        </div>
      </div>

      {/* Grid: Storage & Backups */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Section 1: Local Directory */}
        <div className="p-5 rounded-2xl glass-panel space-y-4">
          <div className="flex items-center gap-2 text-indigo-300 font-semibold text-sm">
            <FolderSync className="w-5 h-5 text-indigo-400" />
            <h2>دایرکتوری فایل‌سیستم محلی</h2>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            فایل رمزنگاری‌شده <code className="text-indigo-300 bg-white/5 px-1.5 py-0.5 rounded">vault.json</code> در پوشه زیر روی سیستم شما ذخیره و به‌روزرسانی می‌شود:
          </p>

          <div className="p-3 rounded-xl bg-slate-950/60 border border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2 overflow-hidden">
              <FolderOpen className="w-4 h-4 text-indigo-400 shrink-0" />
              <span className="text-xs font-mono text-slate-200 truncate">
                {folderName || 'پوشه‌ای متصل نشده است'}
              </span>
            </div>
            <button
              onClick={handleChangeFolder}
              className="px-3 py-1.5 glass-button-secondary text-xs shrink-0"
            >
              تغییر پوشه
            </button>
          </div>

          {/* Backup file status */}
          <div className="p-3 rounded-xl glass-card flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-slate-200 block">فایل پشتیبان خودکار (vault.backup.json)</span>
              <span className="text-[11px] text-slate-400">
                {hasBackupFile ? 'نسخه پشتیبان در دسترس است.' : 'هنوز فایل پشتیبانی ساخته نشده است.'}
              </span>
            </div>
            {hasBackupFile && (
              <button
                onClick={handleRestoreBackup}
                className="px-3 py-1.5 glass-button-secondary text-xs flex items-center gap-1.5 text-amber-300 hover:text-amber-200"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>بازگردانی</span>
              </button>
            )}
          </div>
        </div>

        {/* Section 2: Security & Auto-lock */}
        <div className="p-5 rounded-2xl glass-panel space-y-4">
          <div className="flex items-center gap-2 text-indigo-300 font-semibold text-sm">
            <Clock className="w-5 h-5 text-indigo-400" />
            <h2>تنظیمات امنیت و قفل خودکار</h2>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">
                قفل خودکار صندوقچه در صورت عدم فعالیت:
              </label>
              <select
                value={autoLockMinutes}
                onChange={(e) => setAutoLockMinutes(parseInt(e.target.value))}
                className="w-full glass-input text-xs"
              >
                <option value={5} className="bg-slate-900">۵ دقیقه</option>
                <option value={15} className="bg-slate-900">۱۵ دقیقه (پیش‌فرض)</option>
                <option value={30} className="bg-slate-900">۳۰ دقیقه</option>
                <option value={60} className="bg-slate-900">۱ ساعت</option>
                <option value={0} className="bg-slate-900">غیرفعال (فقط هنگام بستن مرورگر)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">
                پاک‌سازی خودکار کلیپ‌بورد پس از کپی کردن رمزها:
              </label>
              <select
                value={clipboardClearSeconds}
                onChange={(e) => setClipboardClearSeconds(parseInt(e.target.value))}
                className="w-full glass-input text-xs"
              >
                <option value={15} className="bg-slate-900">۱۵ ثانیه</option>
                <option value={30} className="bg-slate-900">۳۰ ثانیه (پیش‌فرض)</option>
                <option value={60} className="bg-slate-900">۱ دقیقه</option>
                <option value={0} className="bg-slate-900">غیرفعال (عدم پاک‌سازی)</option>
              </select>
            </div>

            <button
              onClick={handleSaveSettings}
              className="w-full py-2.5 glass-button-primary flex items-center justify-center gap-2 text-xs"
            >
              <Save className="w-4 h-4" />
              <span>ذخیره تنظیمات امنیتی</span>
            </button>
          </div>
        </div>
      </div>

      {/* Grid: Master Password & Import/Export */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Section 3: Change Master Password */}
        <div className="p-5 rounded-2xl glass-panel space-y-4">
          <div className="flex items-center gap-2 text-indigo-300 font-semibold text-sm">
            <KeyRound className="w-5 h-5 text-indigo-400" />
            <h2>تغییر مستر پسورد (Master Password)</h2>
          </div>

          <form onSubmit={handleChangeMasterPassword} className="space-y-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">رمز عبور فعلی</label>
              <input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="رمز قبلی..."
                dir="ltr"
                className="w-full glass-input text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">رمز عبور جدید</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="حداقل ۸ کاراکتر..."
                dir="ltr"
                className="w-full glass-input text-xs font-mono"
              />
              {newPassword && (
                <div className="mt-1 flex items-center gap-2">
                  <div className="flex-1 bg-slate-800 rounded-full h-1 overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: `${newPasswordStrength.score}%`,
                        backgroundColor: newPasswordStrength.color,
                      }}
                    />
                  </div>
                  <span style={{ color: newPasswordStrength.color }} className="text-[10px]">
                    {newPasswordStrength.label}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">تکرار رمز عبور جدید</label>
              <input
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="تکرار رمز جدید..."
                dir="ltr"
                className="w-full glass-input text-xs font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={passwordChangeLoading || !oldPassword || !newPassword}
              className="w-full py-2.5 glass-button-secondary text-indigo-300 border-indigo-500/30 hover:border-indigo-500/50 flex items-center justify-center gap-2 text-xs font-semibold"
            >
              {passwordChangeLoading ? (
                <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>تغییر رمز و رمزنگاری مجدد فایل</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Section 4: Import / Export */}
        <div className="p-5 rounded-2xl glass-panel space-y-4">
          <div className="flex items-center gap-2 text-indigo-300 font-semibold text-sm">
            <FileDown className="w-5 h-5 text-indigo-400" />
            <h2>انتقال و پشتیبان‌گیری داده‌ها</h2>
          </div>

          <div className="space-y-3">
            {/* Import CSV */}
            <div className="p-3.5 rounded-xl glass-card space-y-2">
              <span className="text-xs font-medium text-slate-200 block">
                وارد کردن پسوردها از مرورگر کروم یا سایر برنامه‌ها (CSV Import)
              </span>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                می‌توانید فایل خروجی CSV گرفته شده از Chrome Passwords یا Bitwarden را وارد صندوق کنید.
              </p>
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl glass-button-secondary text-xs cursor-pointer">
                <FileUp className="w-3.5 h-3.5 text-indigo-400" />
                <span>انتخاب فایل CSV...</span>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleImportCSV}
                  className="hidden"
                />
              </label>
            </div>

            {/* Export JSON */}
            <div className="p-3.5 rounded-xl glass-card space-y-2">
              <span className="text-xs font-medium text-slate-200 block">
                دریافت خروجی JSON (Export)
              </span>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                دانلود یک نسخه خوانا از تمامی اطلاعات صندوق جهت تهیه آرشیو شخصی آفلاین.
              </p>
              <button
                onClick={handleExportDecryptedJson}
                className="px-3 py-1.5 glass-button-secondary text-xs flex items-center gap-1.5 text-indigo-300"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>دانلود خروجی JSON</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
};
