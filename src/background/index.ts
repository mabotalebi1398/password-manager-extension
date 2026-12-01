import { VaultData, VaultEntry } from '../types/vault';
import { ExtensionMessage, MessageResponse } from '../types/messages';

// نگهداری موقت داده‌های بازگشایی شده در حافظه سشن پس‌زمینه
let sessionVaultData: VaultData | null = null;
let lastActivity = Date.now();

// بررسی منظم زمان قفل خودکار
const checkAutoLock = () => {
  if (!sessionVaultData) return;

  const autoLockMinutes = sessionVaultData.settings?.autoLockMinutes ?? 15;
  if (autoLockMinutes <= 0) return; // قفل بر اساس زمان غیرفعال است

  const elapsedMs = Date.now() - lastActivity;
  if (elapsedMs > autoLockMinutes * 60 * 1000) {
    sessionVaultData = null;
    console.log('[VaultLock] Vault automatically locked due to inactivity.');
  }
};

// تنظیم آلارم کروم برای بررسی دوره‌ای قفل خودکار
if (typeof chrome !== 'undefined' && chrome.alarms) {
  chrome.alarms.create('vaultAutoLockCheck', { periodInMinutes: 1 });
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'vaultAutoLockCheck') {
      checkAutoLock();
    }
  });
}

// گوش دادن به پیام‌ها از پاپ‌آپ، تنظیمات و اسکریپت‌های محتوا
chrome.runtime.onMessage.addListener(
  (
    message: ExtensionMessage,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: MessageResponse) => void
  ) => {
    lastActivity = Date.now();

    switch (message.type) {
      case 'GET_STATUS': {
        sendResponse({
          success: true,
          data: {
            isUnlocked: !!sessionVaultData,
          },
        });
        break;
      }

      case 'GET_DATA': {
        if (!sessionVaultData) {
          sendResponse({
            success: false,
            error: 'صندوقچه قفل است.',
          });
        } else {
          sendResponse({
            success: true,
            data: sessionVaultData,
          });
        }
        break;
      }

      case 'SAVE_DATA': {
        sessionVaultData = message.data;
        sendResponse({ success: true });
        break;
      }

      case 'LOCK_VAULT': {
        sessionVaultData = null;
        sendResponse({ success: true });
        break;
      }

      case 'GET_LOGINS_FOR_URL': {
        if (!sessionVaultData) {
          sendResponse({
            success: false,
            error: 'صندوقچه قفل است.',
          });
          break;
        }

        const currentUrl = message.url.toLowerCase();
        let targetHost = '';
        try {
          targetHost = new URL(currentUrl).hostname.replace('www.', '');
        } catch {
          targetHost = currentUrl;
        }

        // فیلتر کردن رکوردهای ورود که با دامنه صفحه تطابق دارند
        const matchingLogins = sessionVaultData.entries.filter((entry) => {
          if (entry.type !== 'login' || !entry.url) return false;
          try {
            const entryHost = new URL(
              entry.url.startsWith('http') ? entry.url : `https://${entry.url}`
            ).hostname.replace('www.', '');
            return (
              targetHost.includes(entryHost) ||
              entryHost.includes(targetHost) ||
              entry.title.toLowerCase().includes(targetHost)
            );
          } catch {
            return entry.title.toLowerCase().includes(targetHost);
          }
        });

        sendResponse({
          success: true,
          data: matchingLogins,
        });
        break;
      }

      case 'SAVE_ENTRY': {
        const entry = message.entry;

        if (sessionVaultData) {
          // اگر صندوق باز است، مستقیماً به داده‌های جاری اضافه و در صف سینک محلی قرار می‌دهیم
          const existingIndex = sessionVaultData.entries.findIndex((e) => e.id === entry.id);
          if (existingIndex >= 0) {
            sessionVaultData.entries[existingIndex] = entry;
          } else {
            sessionVaultData.entries.unshift(entry);
          }

          // ذخیره در صف سینک دیسک
          chrome.storage.local.get(['pending_sync_entries'], (res) => {
            const list = res.pending_sync_entries || [];
            list.unshift(entry);
            chrome.storage.local.set({ pending_sync_entries: list });
          });

          sendResponse({
            success: true,
            data: { saved: true, unlocked: true },
          });
        } else {
          // اگر صندوق قفل است، رکورد در صف ذخیره‌سازی محلی کروم قرار می‌گیرد تا با باز شدن پاپ‌آپ سینک شود
          chrome.storage.local.get(['pending_saved_entries'], (res) => {
            const pending = res.pending_saved_entries || [];
            pending.unshift(entry);
            chrome.storage.local.set({ pending_saved_entries: pending }, () => {
              sendResponse({
                success: true,
                data: { saved: true, pendingUnlock: true },
              });
            });
          });
        }
        break;
      }

      case 'AUTO_LOCK_PING': {
        checkAutoLock();
        sendResponse({ success: true });
        break;
      }

      default:
        sendResponse({ success: false, error: 'پیام ناشناخته' });
    }

    return true; // برای پاسخ‌های ناهمگام
  }
);
