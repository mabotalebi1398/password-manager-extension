import React, { useState, useEffect, useMemo } from 'react';
import {
  VaultEntry,
  VaultData,
  EncryptedVaultEnvelope,
} from '../types/vault';
import { FileSystemVaultService } from '../services/fileSystem';
import { CryptoService } from '../services/crypto';
import { UnlockView } from '../components/unlock/UnlockView';
import { OnboardingView } from '../components/unlock/OnboardingView';
import { EntryItem } from '../components/vault/EntryItem';
import { EntryDetailModal } from '../components/vault/EntryDetailModal';
import { EntryEditModal } from '../components/vault/EntryEditModal';
import { PasswordGeneratorModal } from '../components/vault/PasswordGeneratorModal';
import { CategoryTabs, CategoryFilter } from '../components/vault/CategoryTabs';
import { ToastContainer, ToastMessage } from '../components/common/Toast';
import {
  Shield,
  Search,
  Plus,
  Lock,
  Settings,
  Sparkles,
  Inbox,
  FolderSync,
} from 'lucide-react';

const INITIAL_VAULT_DATA: VaultData = {
  version: 1,
  entries: [],
  settings: {
    autoLockMinutes: 15,
    clipboardClearSeconds: 30,
  },
};

export const App: React.FC = () => {
  // App state
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [directoryHandle, setDirectoryHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [folderName, setFolderName] = useState<string>('');
  const [masterPassword, setMasterPassword] = useState<string>('');

  // Vault data
  const [vaultData, setVaultData] = useState<VaultData>(INITIAL_VAULT_DATA);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');

  // Modals & UI
  const [selectedEntry, setSelectedEntry] = useState<VaultEntry | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<VaultEntry | null>(null);
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [unlockError, setUnlockError] = useState<string | null>(null);

  const addToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // بررسی وضعیت اولیه پوشه و سشن
  useEffect(() => {
    checkInitialState();
  }, []);

  const checkInitialState = async () => {
    try {
      const handle = await FileSystemVaultService.getStoredDirectoryHandle();
      if (!handle) {
        setIsConfigured(false);
        return;
      }

      setDirectoryHandle(handle);
      setFolderName(handle.name);
      setIsConfigured(true);

      // بررسی اینکه آیا سشن باز در بک‌گراند وجود دارد یا خیر
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        chrome.runtime.sendMessage({ type: 'GET_DATA' }, (response) => {
          if (response && response.success && response.data) {
            setVaultData(response.data);
            setIsUnlocked(true);
          }
        });
      }
    } catch (e: any) {
      console.error('Error checking state:', e);
      setIsConfigured(false);
    }
  };

  // انتخاب پوشه
  const handleSelectFolder = async (): Promise<FileSystemDirectoryHandle | null> => {
    try {
      // @ts-ignore
      const handle = await window.showDirectoryPicker({
        mode: 'readwrite',
      });
      await FileSystemVaultService.storeDirectoryHandle(handle);
      setDirectoryHandle(handle);
      setFolderName(handle.name);
      return handle;
    } catch (err: any) {
      if (err.name === 'AbortError') return null;
      throw err;
    }
  };

  // ایجاد صندوقچه اولیه
  const handleInitializeVault = async (
    handle: FileSystemDirectoryHandle,
    newMasterPassword: string
  ) => {
    const hasPermission = await FileSystemVaultService.verifyPermission(handle, true);
    if (!hasPermission) {
      throw new Error('دسترسی نوشتن در پوشه داده نشد.');
    }

    const initialData: VaultData = {
      version: 1,
      entries: [],
      settings: {
        autoLockMinutes: 15,
        clipboardClearSeconds: 30,
      },
    };

    const encryptedEnvelope = await CryptoService.encrypt(
      JSON.stringify(initialData),
      newMasterPassword
    );

    await FileSystemVaultService.writeVaultFile(
      handle,
      JSON.stringify(encryptedEnvelope, null, 2)
    );

    setMasterPassword(newMasterPassword);
    setVaultData(initialData);
    setIsConfigured(true);
    setIsUnlocked(true);
    addToast('صندوقچه با موفقیت ساخته و راه‌اندازی شد.');

    // اطلاع‌رسانی به بک‌گراند
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({
        type: 'SAVE_DATA',
        data: initialData,
      });
    }
  };

  // بازگشایی قفل صندوق
  const handleUnlock = async (enteredPassword: string) => {
    setUnlockError(null);
    let handle = directoryHandle;
    if (!handle) {
      handle = await FileSystemVaultService.getStoredDirectoryHandle();
      if (!handle) {
        setIsConfigured(false);
        throw new Error('پوشه ذخیره‌سازی یافت نشد. لطفاً مجدداً انتخاب کنید.');
      }
      setDirectoryHandle(handle);
    }

    const hasPermission = await FileSystemVaultService.verifyPermission(handle, true);
    if (!hasPermission) {
      throw new Error('مجوز دسترسی به پوشه منقضی شده است. روی تغییر پوشه کلیک کنید.');
    }

    const fileContent = await FileSystemVaultService.readVaultFile(handle);
    if (!fileContent) {
      throw new Error('فایل vault.json یافت نشد.');
    }

    const envelope: EncryptedVaultEnvelope = JSON.parse(fileContent);
    const decryptedJson = await CryptoService.decrypt(envelope, enteredPassword);
    const parsedData: VaultData = JSON.parse(decryptedJson);

    setMasterPassword(enteredPassword);
    
    // بررسی رکوردهای ثبت‌شده در صفحات وب که در صف معلق مانده‌اند
    let finalData = parsedData;
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      try {
        const pendingRes = await chrome.storage.local.get(['pending_saved_entries', 'pending_sync_entries']);
        const pendingList: VaultEntry[] = [
          ...(pendingRes.pending_saved_entries || []),
          ...(pendingRes.pending_sync_entries || []),
        ];

        if (pendingList.length > 0) {
          const merged = [...finalData.entries];
          let addedCount = 0;
          pendingList.forEach((p) => {
            if (!merged.some((e) => e.id === p.id || (e.url === p.url && e.username === p.username))) {
              merged.unshift(p);
              addedCount++;
            }
          });

          if (addedCount > 0) {
            finalData = { ...finalData, entries: merged };
            const reEncrypted = await CryptoService.encrypt(
              JSON.stringify(finalData),
              enteredPassword
            );
            await FileSystemVaultService.writeVaultFile(
              handle,
              JSON.stringify(reEncrypted, null, 2)
            );
            addToast(`تعداد ${addedCount} حساب ثبت‌شده به فایل دیسک اضافه شد.`);
          }

          await chrome.storage.local.remove(['pending_saved_entries', 'pending_sync_entries']);
        }
      } catch (err) {
        console.warn('Error merging pending entries:', err);
      }
    }

    setVaultData(finalData);
    setIsUnlocked(true);
    addToast('صندوقچه با موفقیت باز شد.');

    // ذخیره در سشن موقت بک‌گراند
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({
        type: 'SAVE_DATA',
        data: finalData,
      });
    }
  };

  // قفل دستی
  const handleLock = () => {
    setIsUnlocked(false);
    setMasterPassword('');
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({ type: 'LOCK_VAULT' });
    }
    addToast('صندوقچه قفل شد.', 'info');
  };

  // ذخیره کل صندوق روی دیسک محلی و سینک با بک‌گراند
  const saveVaultToDisk = async (newData: VaultData) => {
    if (!directoryHandle || !masterPassword) {
      addToast('خطا: دسترسی به کلید رمزنگاری یا پوشه وجود ندارد.', 'error');
      return;
    }

    try {
      const encryptedEnvelope = await CryptoService.encrypt(
        JSON.stringify(newData),
        masterPassword
      );

      await FileSystemVaultService.writeVaultFile(
        directoryHandle,
        JSON.stringify(encryptedEnvelope, null, 2)
      );

      setVaultData(newData);

      if (typeof chrome !== 'undefined' && chrome.runtime) {
        chrome.runtime.sendMessage({
          type: 'SAVE_DATA',
          data: newData,
        });
      }
    } catch (err: any) {
      console.error('Save error:', err);
      addToast('خطا در ذخیره اطلاعات در فایل: ' + err.message, 'error');
    }
  };

  // افزودن یا ویرایش یک رکورد
  const handleSaveEntry = async (entry: VaultEntry) => {
    const existingIndex = vaultData.entries.findIndex((e) => e.id === entry.id);
    let updatedEntries = [...vaultData.entries];

    if (existingIndex >= 0) {
      updatedEntries[existingIndex] = entry;
      addToast('تغییرات با موفقیت ذخیره شد.');
    } else {
      updatedEntries.unshift(entry);
      addToast('مورد جدید با موفقیت اضافه شد.');
    }

    const newData: VaultData = {
      ...vaultData,
      entries: updatedEntries,
    };

    await saveVaultToDisk(newData);
  };

  // حذف یک رکورد
  const handleDeleteEntry = async (id: string) => {
    const updatedEntries = vaultData.entries.filter((e) => e.id !== id);
    const newData: VaultData = {
      ...vaultData,
      entries: updatedEntries,
    };
    await saveVaultToDisk(newData);
    addToast('مورد با موفقیت حذف شد.', 'info');
  };

  // ستاره‌دار کردن
  const handleToggleFavorite = async (e: React.MouseEvent, entry: VaultEntry) => {
    e.stopPropagation();
    const updatedEntry: VaultEntry = {
      ...entry,
      favorite: !entry.favorite,
      updatedAt: new Date().toISOString(),
    };
    await handleSaveEntry(updatedEntry);
  };

  // کپی در کلیپ‌بورد با پاک‌سازی خودکار
  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    addToast(label);

    const clearSeconds = vaultData.settings?.clipboardClearSeconds || 30;
    if (clearSeconds > 0) {
      setTimeout(() => {
        navigator.clipboard.readText().then((clip) => {
          if (clip === text) {
            navigator.clipboard.writeText('');
          }
        }).catch(() => {});
      }, clearSeconds * 1000);
    }
  };

  // فیلتر کردن آیتم‌ها
  const filteredEntries = useMemo(() => {
    return vaultData.entries.filter((entry) => {
      // فیلتر دسته‌بندی
      if (activeCategory === 'favorite' && !entry.favorite) return false;
      if (activeCategory !== 'all' && activeCategory !== 'favorite' && entry.type !== activeCategory) {
        return false;
      }

      // فیلتر جستجو
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        entry.title.toLowerCase().includes(q) ||
        (entry.username && entry.username.toLowerCase().includes(q)) ||
        (entry.url && entry.url.toLowerCase().includes(q)) ||
        (entry.notes && entry.notes.toLowerCase().includes(q))
      );
    });
  }, [vaultData.entries, activeCategory, searchQuery]);

  // شمارش آیتم‌ها برای تب‌ها
  const counts = useMemo(() => {
    const res = { all: 0, login: 0, note: 0, card: 0, favorite: 0 };
    vaultData.entries.forEach((e) => {
      res.all++;
      if (e.type === 'login') res.login++;
      if (e.type === 'note') res.note++;
      if (e.type === 'card') res.card++;
      if (e.favorite) res.favorite++;
    });
    return res;
  }, [vaultData.entries]);

  // اگر هنوز بررسی اولیه انجام نشده
  if (isConfigured === null) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // اگر هنوز پوشه‌ای متصل نشده
  if (!isConfigured) {
    return (
      <OnboardingView
        onSelectFolder={handleSelectFolder}
        onInitializeVault={handleInitializeVault}
      />
    );
  }

  // اگر صندوق قفل است
  if (!isUnlocked) {
    return (
      <UnlockView
        onUnlock={handleUnlock}
        directoryName={folderName}
        onChangeFolder={() => setIsConfigured(false)}
        error={unlockError}
      />
    );
  }

  // صفحه اصلی صندوقچه (بازگشایی شده)
  return (
    <div className="flex flex-col h-[560px] relative select-none">
      {/* Top Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-white/10 glass-panel shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center shadow-sm">
            <Shield className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <h1 className="font-bold text-xs text-slate-100 flex items-center gap-1.5">
              <span>VaultLock</span>
              <span className="text-[10px] font-normal text-emerald-400 px-1.5 py-0.2 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                امن
              </span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* دکمه پسورد ژنراتور سریع */}
          <button
            onClick={() => setIsGeneratorOpen(true)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-300 hover:bg-white/[0.08] transition-colors"
            title="تولید پسورد تصادفی"
          >
            <Sparkles className="w-4 h-4" />
          </button>

          {/* صفحه تنظیمات */}
          <button
            onClick={() => {
              if (typeof chrome !== 'undefined' && chrome.runtime?.openOptionsPage) {
                chrome.runtime.openOptionsPage();
              } else {
                window.open('options.html', '_blank');
              }
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/[0.08] transition-colors"
            title="تنظیمات و مدیریت پایگاه داده"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* قفل کردن صندوق */}
          <button
            onClick={handleLock}
            className="p-1.5 rounded-lg text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
            title="قفل صندوق"
          >
            <Lock className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Search & Tabs Area */}
      <div className="p-3 space-y-2.5 shrink-0 bg-slate-950/30 border-b border-white/5">
        {/* Search Bar */}
        <div className="relative">
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-3.5 h-3.5" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو در نام، سایت، نام کاربری..."
            className="w-full pr-9 pl-3 py-2 rounded-xl glass-input text-xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 hover:text-white text-xs"
            >
              ×
            </button>
          )}
        </div>

        {/* Category Tabs */}
        <CategoryTabs
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          counts={counts}
        />
      </div>

      {/* Entry List View */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {filteredEntries.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
            <Inbox className="w-10 h-10 mb-2 stroke-[1.5] text-slate-600" />
            <p className="text-xs">
              {searchQuery ? 'هیچ موردی با این جستجو پیدا نشد.' : 'هنوز موردی در این بخش ذخیره نشده است.'}
            </p>
            {!searchQuery && (
              <button
                onClick={() => {
                  setEditingEntry(null);
                  setIsEditOpen(true);
                }}
                className="mt-3 text-xs text-indigo-400 hover:text-indigo-300 hover:underline"
              >
                اولین رکورد را اضافه کنید
              </button>
            )}
          </div>
        ) : (
          filteredEntries.map((entry) => (
            <EntryItem
              key={entry.id}
              entry={entry}
              onClick={() => {
                setSelectedEntry(entry);
                setIsDetailOpen(true);
              }}
              onToggleFavorite={(e) => handleToggleFavorite(e, entry)}
              onCopyText={handleCopy}
            />
          ))
        )}
      </div>

      {/* Bottom Bar with Add Button */}
      <div className="p-3 border-t border-white/10 glass-panel flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
          <FolderSync className="w-3.5 h-3.5 text-indigo-400" />
          <span className="truncate max-w-[170px]" title={folderName}>
            پوشه: {folderName}
          </span>
        </div>

        <button
          onClick={() => {
            setEditingEntry(null);
            setIsEditOpen(true);
          }}
          className="px-3.5 py-1.5 rounded-xl glass-button-primary flex items-center gap-1.5 text-xs font-semibold shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>افزودن مورد</span>
        </button>
      </div>

      {/* Modals */}
      <EntryDetailModal
        entry={selectedEntry}
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedEntry(null);
        }}
        onEdit={(entry) => {
          setEditingEntry(entry);
          setIsEditOpen(true);
        }}
        onDelete={handleDeleteEntry}
        onCopy={handleCopy}
      />

      <EntryEditModal
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setEditingEntry(null);
        }}
        onSave={handleSaveEntry}
        initialEntry={editingEntry}
        onCopy={handleCopy}
      />

      <PasswordGeneratorModal
        isOpen={isGeneratorOpen}
        onClose={() => setIsGeneratorOpen(false)}
        onCopy={handleCopy}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
};
