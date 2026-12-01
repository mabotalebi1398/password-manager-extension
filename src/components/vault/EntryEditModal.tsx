import React, { useState, useEffect } from 'react';
import { GlassModal } from '../common/GlassModal';
import { VaultEntry, EntryType } from '../../types/vault';
import { PasswordGeneratorModal } from './PasswordGeneratorModal';
import { PasswordGenerator } from '../../services/passwordGenerator';
import {
  KeyRound,
  FileText,
  CreditCard,
  Sparkles,
  Eye,
  EyeOff,
  Save,
  Star,
} from 'lucide-react';

interface EntryEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (entry: VaultEntry) => void;
  initialEntry?: VaultEntry | null;
  onCopy: (text: string, label: string) => void;
}

export const EntryEditModal: React.FC<EntryEditModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialEntry,
  onCopy,
}) => {
  const [type, setType] = useState<EntryType>('login');
  const [title, setTitle] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [favorite, setFavorite] = useState(false);

  // Card fields
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [isGenOpen, setIsGenOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialEntry) {
      setType(initialEntry.type || 'login');
      setTitle(initialEntry.title || '');
      setUsername(initialEntry.username || '');
      setPassword(initialEntry.password || '');
      setUrl(initialEntry.url || '');
      setNotes(initialEntry.notes || '');
      setFavorite(initialEntry.favorite || false);
      setCardHolder(initialEntry.cardHolder || '');
      setCardNumber(initialEntry.cardNumber || '');
      setCardExpiry(initialEntry.cardExpiry || '');
      setCardCvv(initialEntry.cardCvv || '');
    } else {
      setType('login');
      setTitle('');
      setUsername('');
      setPassword('');
      setUrl('');
      setNotes('');
      setFavorite(false);
      setCardHolder('');
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
    }
    setError(null);
  }, [initialEntry, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('عنوان الزامی است.');
      return;
    }

    const now = new Date().toISOString();
    const entryToSave: VaultEntry = {
      id: initialEntry ? initialEntry.id : crypto.randomUUID(),
      type,
      title: title.trim(),
      username: username.trim() || undefined,
      password: password || undefined,
      url: url.trim() || undefined,
      notes: notes.trim() || undefined,
      cardHolder: cardHolder.trim() || undefined,
      cardNumber: cardNumber.trim() || undefined,
      cardExpiry: cardExpiry.trim() || undefined,
      cardCvv: cardCvv.trim() || undefined,
      favorite,
      createdAt: initialEntry ? initialEntry.createdAt : now,
      updatedAt: now,
    };

    onSave(entryToSave);
    onClose();
  };

  const passwordStrength = PasswordGenerator.calculateStrength(password);

  return (
    <>
      <GlassModal
        isOpen={isOpen}
        onClose={onClose}
        title={initialEntry ? 'ویرایش مورد' : 'افزودن مورد جدید'}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5 text-right select-none">
          {/* Type Selector Tabs */}
          <div className="flex rounded-xl bg-slate-950/60 p-1 border border-white/5">
            <button
              type="button"
              onClick={() => setType('login')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                type === 'login'
                  ? 'bg-indigo-600/40 text-indigo-200 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>ورود به سایت</span>
            </button>
            <button
              type="button"
              onClick={() => setType('note')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                type === 'note'
                  ? 'bg-indigo-600/40 text-indigo-200 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>یادداشت امن</span>
            </button>
            <button
              type="button"
              onClick={() => setType('card')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                type === 'card'
                  ? 'bg-indigo-600/40 text-indigo-200 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>کارت بانکی</span>
            </button>
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              {error}
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs text-slate-300 mb-1">
              عنوان <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثلاً: گوگل، گیت‌هاب، یادداشت مهم..."
              className="w-full glass-input"
              autoFocus
            />
          </div>

          {/* Login Specific Fields */}
          {type === 'login' && (
            <>
              <div>
                <label className="block text-xs text-slate-300 mb-1">آدرس وب‌سایت (URL)</label>
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  dir="ltr"
                  className="w-full glass-input font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">نام کاربری یا ایمیل</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="username / email"
                  dir="ltr"
                  className="w-full glass-input font-mono text-xs"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-slate-300">رمز عبور</label>
                  <button
                    type="button"
                    onClick={() => setIsGenOpen(true)}
                    className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>تولید رمز قوی</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="رمز عبور..."
                    dir="ltr"
                    className="w-full px-3 py-2 pl-10 glass-input font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {password && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1 bg-slate-800 rounded-full h-1 overflow-hidden">
                      <div
                        className="h-full"
                        style={{
                          width: `${passwordStrength.score}%`,
                          backgroundColor: passwordStrength.color,
                        }}
                      />
                    </div>
                    <span style={{ color: passwordStrength.color }} className="text-[10px] font-medium">
                      {passwordStrength.label}
                    </span>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Card Specific Fields */}
          {type === 'card' && (
            <>
              <div>
                <label className="block text-xs text-slate-300 mb-1">نام دارنده کارت</label>
                <input
                  type="text"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  placeholder="نام و نام خانوادگی..."
                  className="w-full glass-input text-xs"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">شماره کارت (۱۶ رقمی)</label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder="6037-xxxx-xxxx-xxxx"
                  dir="ltr"
                  className="w-full glass-input font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">تاریخ انقضا</label>
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder="05/08"
                    dir="ltr"
                    className="w-full glass-input font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">کد CVV2</label>
                  <input
                    type="password"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    placeholder="xxx"
                    dir="ltr"
                    className="w-full glass-input font-mono text-xs"
                  />
                </div>
              </div>
            </>
          )}

          {/* Notes (always available) */}
          <div>
            <label className="block text-xs text-slate-300 mb-1">یادداشت امن (اختیاری)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="توضیحات، سوالات امنیتی، ریکاوری کدها..."
              className="w-full glass-input text-xs resize-none"
            />
          </div>

          {/* Favorite checkbox */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setFavorite(!favorite)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-colors ${
                favorite
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                  : 'bg-white/[0.04] border-white/10 text-slate-400'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${favorite ? 'fill-amber-400' : ''}`} />
              <span>افزودن به برگزیده‌ها</span>
            </button>
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-white/10 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 glass-button-secondary text-xs"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="flex-1 py-2 glass-button-primary flex items-center justify-center gap-1.5 text-xs font-semibold"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{initialEntry ? 'ذخیره تغییرات' : 'ثبت در صندوقچه'}</span>
            </button>
          </div>
        </form>
      </GlassModal>

      {/* Standalone generator modal */}
      <PasswordGeneratorModal
        isOpen={isGenOpen}
        onClose={() => setIsGenOpen(false)}
        onSelectPassword={(newPass) => {
          setPassword(newPass);
          setIsGenOpen(false);
        }}
        onCopy={onCopy}
      />
    </>
  );
};
