import React, { useState } from 'react';
import { Shield, Eye, EyeOff, Lock, FolderKey, AlertCircle } from 'lucide-react';

interface UnlockViewProps {
  onUnlock: (password: string) => Promise<void>;
  directoryName?: string;
  onChangeFolder?: () => void;
  error?: string | null;
}

export const UnlockView: React.FC<UnlockViewProps> = ({
  onUnlock,
  directoryName,
  onChangeFolder,
  error,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setLocalError('لطفاً مستر پسورد را وارد کنید');
      return;
    }
    setLocalError(null);
    setIsLoading(true);
    try {
      await onUnlock(password);
    } catch (err: any) {
      setLocalError(err.message || 'رمز عبور اشتباه است.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[480px] p-6 text-center select-none">
      {/* Icon Shield with Glow */}
      <div className="relative mb-6">
        <div className="absolute -inset-2 bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-full blur-xl opacity-30 animate-pulse"></div>
        <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-600/40 to-slate-900 border border-indigo-400/30 flex items-center justify-center shadow-glass">
          <Shield className="w-10 h-10 text-indigo-400" />
        </div>
      </div>

      <h1 className="text-xl font-bold text-slate-100 mb-1">صندوقچه رمزگذاری‌شده</h1>
      <p className="text-xs text-slate-400 mb-6">برای دسترسی به رمزها، مستر پسورد خود را وارد کنید</p>

      {directoryName && (
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-slate-300 text-xs mb-6 max-w-full truncate">
          <FolderKey className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span className="truncate">پوشه: {directoryName}</span>
        </div>
      )}

      {/* Error display */}
      {(error || localError) && (
        <div className="w-full flex items-center gap-2 p-3 mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs text-right animate-in fade-in">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error || localError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="w-full space-y-4">
        <div className="relative">
          <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
            <Lock className="w-4 h-4" />
          </div>
          <input
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="مستر پسورد..."
            dir="ltr"
            autoFocus
            className="w-full pl-10 pr-10 py-3 rounded-xl glass-input text-center text-sm font-medium tracking-wider"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 hover:text-slate-200 transition-colors"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <button
          type="submit"
          disabled={isLoading || !password}
          className="w-full py-3 glass-button-primary flex items-center justify-center gap-2 text-sm"
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <span>بازگشایی صندوق</span>
              <Shield className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {onChangeFolder && (
        <button
          onClick={onChangeFolder}
          className="mt-6 text-xs text-slate-400 hover:text-indigo-400 transition-colors underline-offset-4 hover:underline"
        >
          تغییر یا اتصال مجدد پوشه ذخیره‌سازی
        </button>
      )}
    </div>
  );
};
