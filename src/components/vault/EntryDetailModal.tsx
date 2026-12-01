import React, { useState } from 'react';
import { GlassModal } from '../common/GlassModal';
import { VaultEntry } from '../../types/vault';
import {
  KeyRound,
  FileText,
  CreditCard,
  Copy,
  Check,
  Eye,
  EyeOff,
  ExternalLink,
  Edit2,
  Trash2,
  Calendar,
} from 'lucide-react';

interface EntryDetailModalProps {
  entry: VaultEntry | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (entry: VaultEntry) => void;
  onDelete: (id: string) => void;
  onCopy: (text: string, label: string) => void;
}

export const EntryDetailModal: React.FC<EntryDetailModalProps> = ({
  entry,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  onCopy,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  if (!entry) return null;

  const copyWithFeedback = (text: string, label: string, fieldName: string) => {
    onCopy(text, label);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 1500);
  };

  const getIcon = () => {
    switch (entry.type) {
      case 'note':
        return <FileText className="w-5 h-5 text-emerald-400" />;
      case 'card':
        return <CreditCard className="w-5 h-5 text-amber-400" />;
      default:
        return <KeyRound className="w-5 h-5 text-indigo-400" />;
    }
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={() => {
        setShowDeleteConfirm(false);
        onClose();
      }}
      title={entry.title}
      icon={getIcon()}
    >
      <div className="space-y-4 text-right select-none">
        {/* URL section */}
        {entry.url && (
          <div className="p-3 rounded-xl glass-card space-y-1">
            <span className="text-[11px] text-slate-400">آدرس وب‌سایت</span>
            <div className="flex items-center justify-between gap-2">
              <a
                href={entry.url.startsWith('http') ? entry.url : `https://${entry.url}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-indigo-300 hover:text-indigo-200 hover:underline flex items-center gap-1.5 font-mono truncate"
                dir="ltr"
              >
                <span className="truncate">{entry.url}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
              <button
                onClick={() => copyWithFeedback(entry.url!, 'آدرس کپی شد', 'url')}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                {copiedField === 'url' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        )}

        {/* Username section */}
        {entry.username && (
          <div className="p-3 rounded-xl glass-card space-y-1">
            <span className="text-[11px] text-slate-400">نام کاربری / ایمیل</span>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-slate-200 select-all" dir="ltr">
                {entry.username}
              </span>
              <button
                onClick={() => copyWithFeedback(entry.username!, 'نام کاربری کپی شد', 'username')}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08]"
              >
                {copiedField === 'username' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Password section */}
        {entry.password && (
          <div className="p-3 rounded-xl glass-card space-y-1">
            <span className="text-[11px] text-slate-400">رمز عبور</span>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-slate-200 tracking-wider select-all" dir="ltr">
                {showPassword ? entry.password : '••••••••••••••••'}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08]"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => copyWithFeedback(entry.password!, 'رمز عبور کپی شد', 'password')}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08]"
                >
                  {copiedField === 'password' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Card details */}
        {entry.type === 'card' && (
          <div className="space-y-3">
            {entry.cardNumber && (
              <div className="p-3 rounded-xl glass-card space-y-1">
                <span className="text-[11px] text-slate-400">شماره کارت</span>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-slate-200" dir="ltr">{entry.cardNumber}</span>
                  <button
                    onClick={() => copyWithFeedback(entry.cardNumber!, 'شماره کارت کپی شد', 'cardNum')}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white"
                  >
                    {copiedField === 'cardNum' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              {entry.cardExpiry && (
                <div className="p-3 rounded-xl glass-card space-y-1">
                  <span className="text-[11px] text-slate-400">انقضا</span>
                  <span className="block text-xs font-mono text-slate-200" dir="ltr">{entry.cardExpiry}</span>
                </div>
              )}
              {entry.cardCvv && (
                <div className="p-3 rounded-xl glass-card space-y-1">
                  <span className="text-[11px] text-slate-400">CVV2</span>
                  <span className="block text-xs font-mono text-slate-200" dir="ltr">{entry.cardCvv}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Notes section */}
        {entry.notes && (
          <div className="p-3 rounded-xl glass-card space-y-1">
            <span className="text-[11px] text-slate-400">یادداشت امن</span>
            <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">{entry.notes}</p>
          </div>
        )}

        {/* Timestamps */}
        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 pt-1">
          <Calendar className="w-3 h-3" />
          <span>آخرین ویرایش: {new Date(entry.updatedAt).toLocaleDateString('fa-IR')}</span>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 border-t border-white/10 flex gap-2">
          {showDeleteConfirm ? (
            <div className="w-full flex items-center justify-between p-2 rounded-xl bg-rose-950/40 border border-rose-500/30">
              <span className="text-xs text-rose-300">حذف همیشگی این مورد؟</span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-2.5 py-1 rounded-lg text-xs glass-button-secondary"
                >
                  انصراف
                </button>
                <button
                  onClick={() => {
                    onDelete(entry.id);
                    onClose();
                  }}
                  className="px-2.5 py-1 rounded-lg text-xs bg-rose-600 hover:bg-rose-500 text-white font-medium"
                >
                  حذف
                </button>
              </div>
            </div>
          ) : (
            <>
              <button
                onClick={() => {
                  onClose();
                  onEdit(entry);
                }}
                className="flex-1 py-2.5 glass-button-secondary flex items-center justify-center gap-1.5 text-xs"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>ویرایش</span>
              </button>
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="px-3 py-2.5 glass-button-danger flex items-center justify-center gap-1.5 text-xs"
                title="حذف"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </GlassModal>
  );
};
