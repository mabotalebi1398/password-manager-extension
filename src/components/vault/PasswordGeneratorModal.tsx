import React, { useState, useEffect } from 'react';
import { GlassModal } from '../common/GlassModal';
import {
  PasswordGenerator,
  PasswordGeneratorOptions,
  DEFAULT_GENERATOR_OPTIONS,
} from '../../services/passwordGenerator';
import { Sparkles, RefreshCw, Copy, Check } from 'lucide-react';

interface PasswordGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPassword?: (password: string) => void;
  onCopy: (text: string, label: string) => void;
}

export const PasswordGeneratorModal: React.FC<PasswordGeneratorModalProps> = ({
  isOpen,
  onClose,
  onSelectPassword,
  onCopy,
}) => {
  const [options, setOptions] = useState<PasswordGeneratorOptions>(DEFAULT_GENERATOR_OPTIONS);
  const [password, setPassword] = useState('');
  const [isCopied, setIsCopied] = useState(false);

  const generateNew = () => {
    const newPass = PasswordGenerator.generate(options);
    setPassword(newPass);
  };

  useEffect(() => {
    if (isOpen) {
      generateNew();
    }
  }, [isOpen, options]);

  const strength = PasswordGenerator.calculateStrength(password);

  const handleCopy = () => {
    onCopy(password, 'رمز عبور تصادفی کپی شد');
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 1500);
  };

  const handleApply = () => {
    if (onSelectPassword) {
      onSelectPassword(password);
      onClose();
    } else {
      handleCopy();
    }
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title="تولیدکننده رمز عبور قوی"
      icon={<Sparkles className="w-5 h-5 text-indigo-400" />}
    >
      <div className="space-y-4 text-right select-none">
        {/* Password Display Box */}
        <div className="p-3.5 rounded-xl bg-slate-950/80 border border-indigo-500/30 shadow-inner space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-sm font-mono text-indigo-200 tracking-wider break-all select-all flex-1 text-center"
              dir="ltr"
            >
              {password}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={generateNew}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors"
                title="تولید مجدد"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={handleCopy}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors"
                title="کپی"
              >
                {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Strength Indicator */}
          <div className="space-y-1 pt-1">
            <div className="flex justify-between items-center text-[10px]">
              <span className="text-slate-400">قدرت رمز:</span>
              <span style={{ color: strength.color }} className="font-medium">
                {strength.label}
              </span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${strength.score}%`,
                  backgroundColor: strength.color,
                }}
              />
            </div>
          </div>
        </div>

        {/* Options */}
        <div className="space-y-3 p-3 rounded-xl glass-card">
          {/* Length Slider */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-300">طول رمز عبور:</span>
              <span className="font-mono text-indigo-300 font-semibold">{options.length}</span>
            </div>
            <input
              type="range"
              min="8"
              max="48"
              value={options.length}
              onChange={(e) => setOptions({ ...options, length: parseInt(e.target.value) })}
              className="w-full accent-indigo-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5 text-xs text-slate-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeUppercase}
                onChange={(e) => setOptions({ ...options, includeUppercase: e.target.checked })}
                className="rounded accent-indigo-500"
              />
              <span>حروف بزرگ (A-Z)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeLowercase}
                onChange={(e) => setOptions({ ...options, includeLowercase: e.target.checked })}
                className="rounded accent-indigo-500"
              />
              <span>حروف کوچک (a-z)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeNumbers}
                onChange={(e) => setOptions({ ...options, includeNumbers: e.target.checked })}
                className="rounded accent-indigo-500"
              />
              <span>اعداد (0-9)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeSymbols}
                onChange={(e) => setOptions({ ...options, includeSymbols: e.target.checked })}
                className="rounded accent-indigo-500"
              />
              <span>نمادها (!@#$)</span>
            </label>
          </div>

          <div className="pt-2 border-t border-white/5 text-xs text-slate-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={options.avoidAmbiguous}
                onChange={(e) => setOptions({ ...options, avoidAmbiguous: e.target.checked })}
                className="rounded accent-indigo-500"
              />
              <span>عدم استفاده از حروف شبیه (مثل 0 و O یا 1 و l)</span>
            </label>
          </div>
        </div>

        {/* Buttons */}
        <div className="pt-2 flex gap-2">
          <button onClick={onClose} className="flex-1 py-2.5 glass-button-secondary text-xs">
            بستن
          </button>
          <button onClick={handleApply} className="flex-1 py-2.5 glass-button-primary text-xs font-semibold">
            {onSelectPassword ? 'اعمال روی فرم' : 'کپی رمز عبور'}
          </button>
        </div>
      </div>
    </GlassModal>
  );
};
