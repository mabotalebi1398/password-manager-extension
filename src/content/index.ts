import './content.css';
import { VaultEntry } from '../types/vault';

// آیکون سپر به صورت رشته SVG
const SHIELD_SVG = `
<svg viewBox="0 0 24 24" width="13" height="13" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
</svg>
`;

// وضعیت لحظه‌ای اطلاعات ثبت‌شده یا تایپ‌شده در صفحه
interface FormCredentials {
  username: string;
  password: string;
  isRegistration: boolean;
  timestamp: number;
}

let lastCapturedCredentials: FormCredentials | null = null;
let activeDropdown: HTMLElement | null = null;
let promptTimeout: any = null;

// بستن دراپ‌داون در کلیک‌های خارجی
document.addEventListener('click', (e) => {
  if (activeDropdown && !activeDropdown.contains(e.target as Node)) {
    activeDropdown.remove();
    activeDropdown = null;
  }
});

/**
 * بررسی اینکه آیا یک المان یا متن به ثبت‌نام (Registration) اشاره دارد
 */
const isRegistrationContext = (container: HTMLElement | null, inputs: HTMLInputElement[]): boolean => {
  // ۱. اگر ۲ یا چند فیلد پسورد وجود داشته باشد (رمز + تکرار رمز)
  const passwordInputs = inputs.filter((i) => i.type.toLowerCase() === 'password');
  if (passwordInputs.length >= 2) {
    return true;
  }

  // ۲. اگر فیلد پسورد دارای autocomplete="new-password" باشد
  if (passwordInputs.some((i) => i.autocomplete === 'new-password')) {
    return true;
  }

  // ۳. بررسی کلیدواژه‌های فارسی و انگلیسی در فرم، دکمه‌ها و ویژگی‌ها
  const regKeywords = [
    'ثبت‌نام',
    'ثبت نام',
    'عضویت',
    'ایجاد حساب',
    'کاربر جدید',
    'register',
    'signup',
    'sign-up',
    'create account',
    'new account',
    'join',
  ];

  if (container) {
    const text = (container.innerText || '').toLowerCase();
    const action = (container.getAttribute('action') || '').toLowerCase();
    const id = (container.id || '').toLowerCase();
    const className = (container.className || '').toString().toLowerCase();

    for (const kw of regKeywords) {
      if (text.includes(kw) || action.includes(kw) || id.includes(kw) || className.includes(kw)) {
        return true;
      }
    }
  }

  return false;
};

/**
 * استخراج هوشمند اطلاعات کاربری (یوزرنیم و پسورد) از یک فرم یا کانتینر
 */
const extractCredentials = (sourceInput?: HTMLInputElement): FormCredentials | null => {
  // پیدا کردن فرم والد یا نزدیک‌ترین کانتینر
  const form = sourceInput ? (sourceInput.form || sourceInput.closest('form') || sourceInput.parentElement?.parentElement) : null;
  const container = form || document.body;

  const allInputs = Array.from(container.querySelectorAll('input')) as HTMLInputElement[];
  const passwordInputs = allInputs.filter((i) => i.type.toLowerCase() === 'password' && i.value.trim().length > 0);

  if (passwordInputs.length === 0) {
    return null;
  }

  // تعیین پسورد اصلی (در صورت وجود دو پسورد مثل رمز و تکرار آن، اولین پسورد را برمی‌داریم)
  const mainPassword = passwordInputs[0].value;
  const isReg = isRegistrationContext(container, allInputs);

  // جستجوی فیلد نام‌کاربری یا ایمیل
  let username = '';

  // ۱. فیلدهای صریح ایمیل
  const emailInput = allInputs.find(
    (i) => i.type.toLowerCase() === 'email' && i.value.trim().length > 0
  );
  if (emailInput) {
    username = emailInput.value.trim();
  }

  // ۲. فیلدهای autocomplete="username" یا "email"
  if (!username) {
    const autoUserInput = allInputs.find(
      (i) =>
        ['username', 'email'].includes(i.autocomplete) &&
        i.type.toLowerCase() !== 'password' &&
        i.value.trim().length > 0
    );
    if (autoUserInput) {
      username = autoUserInput.value.trim();
    }
  }

  // ۳. فیلدهایی که نام یا آی‌دی آن‌ها به نام‌کاربری یا ایمیل اشاره دارد
  if (!username) {
    const userKeywords = ['user', 'login', 'email', 'phone', 'account', 'شناسه', 'ایمیل', 'همراه'];
    const matchedInput = allInputs.find((i) => {
      if (i.type.toLowerCase() === 'password') return false;
      if (!i.value.trim()) return false;
      const name = (i.name || '').toLowerCase();
      const id = (i.id || '').toLowerCase();
      const placeholder = (i.placeholder || '').toLowerCase();
      return userKeywords.some((k) => name.includes(k) || id.includes(k) || placeholder.includes(k));
    });
    if (matchedInput) {
      username = matchedInput.value.trim();
    }
  }

  // ۴. در نهایت هر فیلد متنی غیر پسورد قبل از فیلد رمز
  if (!username) {
    const firstPassIndex = allInputs.indexOf(passwordInputs[0]);
    for (let i = firstPassIndex - 1; i >= 0; i--) {
      const input = allInputs[i];
      const type = input.type.toLowerCase();
      if (['text', 'email', 'tel'].includes(type) && input.value.trim().length > 0) {
        username = input.value.trim();
        break;
      }
    }
  }

  return {
    username,
    password: mainPassword,
    isRegistration: isReg,
    timestamp: Date.now(),
  };
};

/**
 * رهگیری بلادرنگ مقادیر تایپ‌شده توسط کاربر در صفحه
 */
const handleInputChange = (e: Event) => {
  const target = e.target as HTMLInputElement;
  if (!target || target.tagName !== 'INPUT') return;

  if (target.type.toLowerCase() === 'password') {
    const creds = extractCredentials(target);
    if (creds && creds.password.length > 0) {
      lastCapturedCredentials = creds;
    }
  }
};

/**
 * بررسی و راه‌اندازی نمایش اعلان پیشنهاد ذخیره پسورد
 */
const triggerSavePromptIfValid = (source?: HTMLInputElement | HTMLElement) => {
  let creds: FormCredentials | null = null;
  if (source && source instanceof HTMLInputElement) {
    creds = extractCredentials(source);
  }

  if (!creds && lastCapturedCredentials) {
    // اگر در ۳۰ ثانیه اخیر تایپ شده بود
    if (Date.now() - lastCapturedCredentials.timestamp < 30000) {
      creds = lastCapturedCredentials;
    }
  }

  if (!creds) {
    creds = extractCredentials();
  }

  if (creds && creds.password.length > 0) {
    showSavePrompt(creds.username, creds.password, creds.isRegistration);
  }
};

/**
 * مقداردهی به فیلد ورودی همراه با تریگر کردن رویدادهای React و فرم‌ها
 */
const setInputValue = (input: HTMLInputElement, value: string) => {
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )?.set;

  if (nativeInputValueSetter) {
    nativeInputValueSetter.call(input, value);
  } else {
    input.value = value;
  }

  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
};

/**
 * اتصال آیکون مدیریت رمز به فیلد پسورد
 */
const attachVaultLockToField = (passwordInput: HTMLInputElement) => {
  if (passwordInput.dataset.vaultlockAttached) return;
  passwordInput.dataset.vaultlockAttached = 'true';

  const container = passwordInput.parentElement;
  if (!container) return;

  const computedStyle = window.getComputedStyle(container);
  if (computedStyle.position === 'static') {
    container.style.position = 'relative';
  }

  const iconBtn = document.createElement('div');
  iconBtn.className = 'vaultlock-field-icon';
  iconBtn.title = 'VaultLock | پر کردن خودکار رمز';
  iconBtn.innerHTML = SHIELD_SVG;

  iconBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    e.preventDefault();
    toggleDropdown(passwordInput, iconBtn);
  });

  container.appendChild(iconBtn);
};

/**
 * باز و بسته کردن منوی انتخاب حساب برای پر کردن خودکار
 */
const toggleDropdown = (passwordInput: HTMLInputElement, trigger: HTMLElement) => {
  if (activeDropdown) {
    activeDropdown.remove();
    activeDropdown = null;
    return;
  }

  if (typeof chrome === 'undefined' || !chrome.runtime) return;

  chrome.runtime.sendMessage(
    { type: 'GET_LOGINS_FOR_URL', url: window.location.href },
    (response) => {
      const rect = trigger.getBoundingClientRect();
      const dropdown = document.createElement('div');
      dropdown.className = 'vaultlock-dropdown';
      dropdown.style.top = `${rect.bottom + window.scrollY + 6}px`;
      dropdown.style.right = `${window.innerWidth - (rect.right + window.scrollX)}px`;

      if (!response || !response.success) {
        dropdown.innerHTML = `
          <div style="padding: 10px; font-size: 11px; color: #cbd5e1; text-align: center;">
            <p style="margin: 0 0 6px 0; font-weight: bold; color: #f43f5e;">صندوقچه قفل است</p>
            <p style="margin: 0; font-size: 10px; color: #94a3b8;">لطفاً برای بازگشایی، روی افزونه در بالای مرورگر کلیک کنید.</p>
          </div>
        `;
      } else {
        const logins: VaultEntry[] = response.data || [];
        if (logins.length === 0) {
          dropdown.innerHTML = `
            <div style="padding: 8px; font-size: 11px; color: #94a3b8; text-align: center;">
              هیچ رمزی برای این وب‌سایت ذخیره نشده است.
            </div>
          `;
        } else {
          dropdown.innerHTML = `
            <div style="padding: 4px 8px 6px; font-size: 10px; color: #818cf8; border-bottom: 1px solid rgba(255,255,255,0.08); margin-bottom: 4px; font-weight: bold;">
              حساب‌های ذخیره‌شده در VaultLock:
            </div>
          `;

          logins.forEach((login) => {
            const item = document.createElement('div');
            item.className = 'vaultlock-dropdown-item';
            item.innerHTML = `
              <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                <div style="font-weight: 600; color: #f8fafc;">${login.title}</div>
                <div style="font-size: 10px; color: #94a3b8; font-family: monospace;" dir="ltr">${login.username || 'بدون نام‌کاربری'}</div>
              </div>
              <span style="font-size: 10px; background: rgba(99,102,241,0.2); color: #c7d2fe; padding: 2px 6px; border-radius: 4px;">درج</span>
            `;

            item.addEventListener('click', (ev) => {
              ev.stopPropagation();
              // پر کردن پسورد
              if (login.password) {
                setInputValue(passwordInput, login.password);
              }
              // پر کردن نام‌کاربری
              if (login.username) {
                const creds = extractCredentials(passwordInput);
                const container = passwordInput.form || passwordInput.parentElement?.parentElement || document.body;
                const userInput = container.querySelector(
                  'input[type="text"], input[type="email"], input[autocomplete="username"]'
                ) as HTMLInputElement;
                if (userInput) {
                  setInputValue(userInput, login.username);
                }
              }

              dropdown.remove();
              activeDropdown = null;
            });

            dropdown.appendChild(item);
          });
        }
      }

      document.body.appendChild(dropdown);
      activeDropdown = dropdown;
    }
  );
};

/**
 * نمایش کادر شیشه‌ای دارک پیشنهاد ذخیره پسورد / ثبت‌نام در بالای صفحه
 */
const showSavePrompt = (username: string, password: string, isRegistration: boolean) => {
  const existingPrompt = document.getElementById('vaultlock-save-prompt');
  if (existingPrompt) existingPrompt.remove();
  if (promptTimeout) clearTimeout(promptTimeout);

  const domain = window.location.hostname.replace('www.', '');
  const title = document.title ? document.title.split(/[-|_]/)[0].trim() : domain;

  const prompt = document.createElement('div');
  prompt.id = 'vaultlock-save-prompt';
  prompt.className = 'vaultlock-save-prompt';

  const badgeHtml = isRegistration
    ? `<span class="vaultlock-save-badge-reg">✨ ثبت‌نام جدید</span>`
    : `<span class="vaultlock-save-badge-login">🔑 ورود به حساب</span>`;

  prompt.innerHTML = `
    <div style="display: flex; items-center: center; justify-content: space-between; margin-bottom: 8px;">
      <div style="display: flex; align-items: center; gap: 8px;">
        <span style="width: 24px; height: 24px; border-radius: 7px; background: rgba(99,102,241,0.3); display: flex; align-items: center; justify-content: center; color: #818cf8;">
          ${SHIELD_SVG}
        </span>
        <span style="font-weight: 700; font-size: 13px; color: #ffffff;">ذخیره در VaultLock؟</span>
      </div>
      <div style="display: flex; align-items: center; gap: 6px;">
        ${badgeHtml}
        <button id="vaultlock-close-prompt" style="background: none; border: none; color: #94a3b8; cursor: pointer; font-size: 16px; padding: 2px 4px; line-height: 1;">×</button>
      </div>
    </div>

    <p style="font-size: 11px; color: #cbd5e1; margin: 0; line-height: 1.5;">
      اطلاعات حساب شما در <strong style="color: #a5b4fc;" dir="ltr">${domain}</strong> شناسایی شد:
    </p>

    <div class="vaultlock-cred-box">
      <div class="vaultlock-cred-row">
        <span class="vaultlock-cred-label">نام کاربری:</span>
        <span class="vaultlock-cred-value">${username || 'حساب کاربری'}</span>
      </div>
      <div class="vaultlock-cred-row">
        <span class="vaultlock-cred-label">رمز عبور:</span>
        <span class="vaultlock-cred-value" id="vaultlock-prompt-pass">••••••••••••</span>
      </div>
    </div>

    <div style="display: flex; gap: 8px;">
      <button id="vaultlock-btn-save" class="vaultlock-btn-save">
        ذخیره در صندوقچه
      </button>
      <button id="vaultlock-btn-cancel" class="vaultlock-btn-cancel">
        نه، ممنون
      </button>
    </div>
  `;

  document.body.appendChild(prompt);

  // بستن دستی
  prompt.querySelector('#vaultlock-close-prompt')?.addEventListener('click', () => prompt.remove());
  prompt.querySelector('#vaultlock-btn-cancel')?.addEventListener('click', () => prompt.remove());

  // ذخیره اطلاعات
  prompt.querySelector('#vaultlock-btn-save')?.addEventListener('click', () => {
    const saveBtn = prompt.querySelector('#vaultlock-btn-save') as HTMLButtonElement;
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.innerText = 'در حال ثبت...';
    }

    const newEntry: VaultEntry = {
      id: crypto.randomUUID(),
      type: 'login',
      title: title.slice(0, 40) || domain,
      username: username || undefined,
      password,
      url: window.location.href,
      favorite: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({ type: 'SAVE_ENTRY', entry: newEntry }, (res) => {
        prompt.innerHTML = `
          <div style="display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 0; color: #34d399; font-size: 12px; font-weight: 700;">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="#34d399" stroke-width="2.5" fill="none">
              <path d="M20 6L9 17l-5-5"></path>
            </svg>
            <span>اطلاعات ورود با موفقیت ذخیره شد!</span>
          </div>
        `;
        setTimeout(() => prompt.remove(), 2500);
      });
    }
  });

  // حذف خودکار پس از ۲۰ ثانیه در صورت عدم تعامل
  promptTimeout = setTimeout(() => {
    if (document.body.contains(prompt)) {
      prompt.remove();
    }
  }, 20000);
};

// ۱. رویداد ارسال فرم (Submit) با useCapture: true جهت صید قطعی قبل از توقف رویداد
document.addEventListener(
  'submit',
  (e) => {
    const form = e.target as HTMLFormElement;
    setTimeout(() => {
      triggerSavePromptIfValid(form.querySelector('input[type="password"]') as HTMLInputElement);
    }, 50);
  },
  true
);

// ۲. رهگیری کلیک روی دکمه‌های ورود، ثبت‌نام و سابمیت (حتی در فریم‌ورک‌های SPA و React/Vue بدون فرم استاندارد)
document.addEventListener(
  'click',
  (e) => {
    const target = e.target as HTMLElement;
    if (!target) return;

    // بررسی اینکه آیا المان کلیک شده یک دکمه یا لینک سابمیت/ثبت‌نام است
    const btn = target.closest('button, input[type="submit"], input[type="button"], a[role="button"]');
    if (!btn) return;

    const btnText = (btn.textContent || (btn as HTMLInputElement).value || '').toLowerCase();
    const btnType = ((btn as HTMLInputElement).type || '').toLowerCase();

    const triggerKeywords = [
      'ثبت‌نام',
      'ثبت نام',
      'عضویت',
      'ایجاد حساب',
      'ورود',
      'ثبت',
      'تایید',
      'ارسال',
      'sign up',
      'signup',
      'register',
      'login',
      'sign in',
      'signin',
      'submit',
      'continue',
      'join',
      'create',
    ];

    const isMatch = btnType === 'submit' || triggerKeywords.some((k) => btnText.includes(k));

    if (isMatch) {
      setTimeout(() => {
        triggerSavePromptIfValid();
      }, 100);
    }
  },
  true
);

// ۳. گوش دادن به Enter در فیلدهای پسورد
document.addEventListener(
  'keydown',
  (e) => {
    if (e.key === 'Enter') {
      const target = e.target as HTMLInputElement;
      if (target && target.tagName === 'INPUT' && target.type.toLowerCase() === 'password') {
        setTimeout(() => {
          triggerSavePromptIfValid(target);
        }, 100);
      }
    }
  },
  true
);

// ۴. گوش دادن به تغییر مقادیر ورودی‌ها
document.addEventListener('input', handleInputChange, true);
document.addEventListener('change', handleInputChange, true);

/**
 * اسکن صفحه برای فیلدهای پسورد
 */
const scanPage = () => {
  const passwordInputs = document.querySelectorAll('input[type="password"]');
  passwordInputs.forEach((input) => {
    attachVaultLockToField(input as HTMLInputElement);
  });
};

// اسکن اولیه
scanPage();

// اسکن داینامیک برای فرم‌ها و تب‌هایی که در جریان کار کاربر لود می‌شوند
const observer = new MutationObserver(() => {
  scanPage();
});

observer.observe(document.body, {
  childList: true,
  subtree: true,
});
