import React, { useState } from 'react';
import { FolderPlus, KeyRound, Check, ShieldCheck, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import { PasswordGenerator } from '../../services/passwordGenerator';

interface OnboardingViewProps {
  onSelectFolder: () => Promise<FileSystemDirectoryHandle | null>;
  onInitializeVault: (handle: FileSystemDirectoryHandle, masterPassword: string) => Promise<void>;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({
  onSelectFolder,
  onInitializeVault,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedHandle, setSelectedHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [folderName, setFolderName] = useState<string>('');
  
  const [masterPassword, setMasterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const passwordStrength = PasswordGenerator.calculateStrength(masterPassword);

  const handlePickFolder = async () => {
    setError(null);
    try {
      const handle = await onSelectFolder();
      if (handle) {
        setSelectedHandle(handle);
        setFolderName(handle.name);
        setStep(2);
      }
    } catch (err: any) {
      setError(err.message || 'خطا در انتخاب پوشه. لطفاً مجدداً تلاش کنید.');
    }
  };

  const handleCreateVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHandle) {
      setError('ابتدا باید یک پوشه انتخاب شود.');
      setStep(1);
      return;
    }

    if (!masterPassword || masterPassword.length < 8) {
      setError('مستر پسورد باید حداقل ۸ کاراکتر باشد.');
      return;
    }

    if (masterPassword !== confirmPassword) {
      setError('تکرار رمز عبور با مستر پسورد مطابقت ندارد.');
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      await onInitializeVault(selectedHandle, masterPassword);
    } catch (err: any) {
      setError(err.message || 'خطا در راه‌اندازی و ایجاد فایل صندوقچه.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-6 text-center min-h-[500px]">
      {/* Header Icon */}
      <div className="relative mb-5">
        <div className="w-16 h-16 rounded-2xl bg-indigo-600/30 border border-indigo-400/30 flex items-center justify-center shadow-glass">
          {step === 1 ? (
            <FolderPlus className="w-8 h-8 text-indigo-400" />
          ) : (
            <KeyRound className="w-8 h-8 text-indigo-400" />
          )}
        </div>
      </div>

      <h1 className="text-lg font-bold text-slate-100 mb-1">
        {step === 1 ? 'راه‌اندازی اولیه صندوقچه' : 'تعریف مستر پسورد'}
      </h1>
      <p className="text-xs text-slate-400 mb-6">
        {step === 1
          ? 'پوشه‌ای را روی سیستم خود انتخاب کنید تا فایل رمزنگاری شده vault.json در آن ذخیره شود.'
          : 'این رمز کلید اصلی بازگشایی تمامی اطلاعات شماست و هرگز نباید فراموش شود.'}
      </p>

      {error && (
        <div className="w-full flex items-center gap-2 p-3 mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs text-right animate-in fade-in">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {step === 1 ? (
        <div className="w-full space-y-4">
          <div className="p-4 rounded-xl glass-card text-right text-xs space-y-2 text-slate-300">
            <div className="flex items-center gap-2 text-indigo-300 font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>امنیت ۱۰۰٪ محلی و آفلاین</span>
            </div>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              داده‌های شما فقط و فقط داخل پوشه انتخابی شما در فایلی با رمزنگاری پیشرفته نظامی AES-256 ذخیره می‌شوند و هیچ اطلاعاتی به سرورهای خارجی ارسال نخواهد شد.
            </p>
          </div>

          <button
            onClick={handlePickFolder}
            className="w-full py-3 glass-button-primary flex items-center justify-center gap-2 text-sm"
          >
            <FolderPlus className="w-4 h-4" />
            <span>انتخاب پوشه ذخیره‌سازی محلی</span>
          </button>
        </div>
      ) : (
        <form onSubmit={handleCreateVault} className="w-full space-y-3.5 text-right">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>پوشه انتخاب‌شده:</span>
            <span className="text-indigo-300 font-mono text-[11px] truncate max-w-[180px]">
              {folderName}
            </span>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1.5">مستر پسورد</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={masterPassword}
                onChange={(e) => setMasterPassword(e.target.value)}
                placeholder="حداقل ۸ کاراکتر قوی..."
                dir="ltr"
                className="w-full px-3 py-2.5 rounded-xl glass-input text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Password strength meter */}
            {masterPassword && (
              <div className="mt-2 space-y-1">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-slate-400">قدرت رمز:</span>
                  <span style={{ color: passwordStrength.color }} className="font-medium">
                    {passwordStrength.label}
                  </span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${passwordStrength.score}%`,
                      backgroundColor: passwordStrength.color,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1.5">تکرار مستر پسورد</label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="تکرار دقیق رمز..."
              dir="ltr"
              className="w-full px-3 py-2.5 rounded-xl glass-input text-sm"
            />
          </div>

          <div className="pt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="w-1/3 py-2.5 glass-button-secondary text-xs"
            >
              مرحله قبل
            </button>
            <button
              type="submit"
              disabled={isLoading || !masterPassword || !confirmPassword}
              className="w-2/3 py-2.5 glass-button-primary flex items-center justify-center gap-1.5 text-xs font-semibold"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>ایجاد صندوقچه و ورود</span>
                  <Check className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
