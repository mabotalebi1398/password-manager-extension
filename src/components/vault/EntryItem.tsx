import React, { useState } from 'react';
import { KeyRound, FileText, CreditCard, Star, Copy, Check, Globe } from 'lucide-react';
import { VaultEntry } from '../../types/vault';

interface EntryItemProps {
  entry: VaultEntry;
  onClick: () => void;
  onToggleFavorite: (e: React.MouseEvent) => void;
  onCopyText: (text: string, label: string) => void;
}

export const EntryItem: React.FC<EntryItemProps> = ({
  entry,
  onClick,
  onToggleFavorite,
  onCopyText,
}) => {
  const [copiedType, setCopiedType] = useState<'user' | 'pass' | null>(null);

  const handleCopyUsername = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (entry.username) {
      onCopyText(entry.username, 'نام کاربری کپی شد');
      setCopiedType('user');
      setTimeout(() => setCopiedType(null), 1500);
    }
  };

  const handleCopyPassword = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (entry.password) {
      onCopyText(entry.password, 'رمز عبور کپی شد');
      setCopiedType('pass');
      setTimeout(() => setCopiedType(null), 1500);
    }
  };

  const getIcon = () => {
    switch (entry.type) {
      case 'note':
        return <FileText className="w-4 h-4 text-emerald-400" />;
      case 'card':
        return <CreditCard className="w-4 h-4 text-amber-400" />;
      case 'login':
      default:
        return <KeyRound className="w-4 h-4 text-indigo-400" />;
    }
  };

  // دریافت آدرس مختصر سایت جهت نمایش تمیز
  const getDomain = (url?: string) => {
    if (!url) return null;
    try {
      const u = new URL(url.startsWith('http') ? url : `https://${url}`);
      return u.hostname.replace('www.', '');
    } catch {
      return url;
    }
  };

  const domain = getDomain(entry.url);

  return (
    <div
      onClick={onClick}
      className="group relative flex items-center justify-between p-3 rounded-xl glass-card cursor-pointer border border-white/5 hover:border-indigo-500/30 transition-all select-none"
    >
      <div className="flex items-center gap-3 overflow-hidden">
        {/* Type Icon Badge */}
        <div className="w-9 h-9 rounded-xl bg-slate-800/80 border border-white/5 flex items-center justify-center shrink-0 group-hover:border-indigo-500/20">
          {getIcon()}
        </div>

        {/* Info */}
        <div className="flex flex-col overflow-hidden text-right">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-xs text-slate-100 truncate">{entry.title}</span>
            {domain && (
              <span className="text-[10px] text-slate-400 flex items-center gap-0.5 truncate max-w-[120px]" dir="ltr">
                <Globe className="w-2.5 h-2.5 opacity-60 shrink-0" />
                {domain}
              </span>
            )}
          </div>
          <span className="text-[11px] text-slate-400 truncate font-mono mt-0.5" dir="ltr">
            {entry.type === 'login' && (entry.username || 'بدون نام کاربری')}
            {entry.type === 'note' && (entry.notes ? entry.notes.slice(0, 30) + '...' : 'یادداشت خالی')}
            {entry.type === 'card' && (entry.cardNumber ? `•••• ${entry.cardNumber.slice(-4)}` : 'کارت بانکی')}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 shrink-0 mr-2">
        {/* Favorite toggle */}
        <button
          onClick={onToggleFavorite}
          className={`p-1.5 rounded-lg transition-colors ${
            entry.favorite
              ? 'text-amber-400 hover:text-amber-300'
              : 'text-slate-500 hover:text-slate-300 opacity-40 group-hover:opacity-100'
          }`}
          title={entry.favorite ? 'حذف از برگزیده‌ها' : 'افزودن به برگزیده‌ها'}
        >
          <Star className={`w-3.5 h-3.5 ${entry.favorite ? 'fill-amber-400' : ''}`} />
        </button>

        {/* Copy Username button */}
        {entry.type === 'login' && entry.username && (
          <button
            onClick={handleCopyUsername}
            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-300 hover:bg-white/[0.08] transition-colors"
            title="کپی نام کاربری"
          >
            {copiedType === 'user' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <span className="text-[10px] font-mono px-1 border border-slate-700 rounded">U</span>
            )}
          </button>
        )}

        {/* Copy Password button */}
        {entry.password && (
          <button
            onClick={handleCopyPassword}
            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-300 hover:bg-white/[0.08] transition-colors"
            title="کپی رمز عبور"
          >
            {copiedType === 'pass' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>
    </div>
  );
};
