import React from 'react';
import { KeyRound, FileText, CreditCard, Star, Layers } from 'lucide-react';
import { EntryType } from '../../types/vault';

export type CategoryFilter = 'all' | EntryType | 'favorite';

interface CategoryTabsProps {
  activeCategory: CategoryFilter;
  onSelectCategory: (category: CategoryFilter) => void;
  counts: {
    all: number;
    login: number;
    note: number;
    card: number;
    favorite: number;
  };
}

export const CategoryTabs: React.FC<CategoryTabsProps> = ({
  activeCategory,
  onSelectCategory,
  counts,
}) => {
  const tabs = [
    { id: 'all' as const, label: 'همه', icon: Layers, count: counts.all },
    { id: 'login' as const, label: 'ورود', icon: KeyRound, count: counts.login },
    { id: 'note' as const, label: 'یادداشت', icon: FileText, count: counts.note },
    { id: 'card' as const, label: 'کارت', icon: CreditCard, count: counts.card },
    { id: 'favorite' as const, label: 'محبوب‌ها', icon: Star, count: counts.favorite },
  ];

  return (
    <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950/40 border border-white/5 overflow-x-auto no-scrollbar">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeCategory === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onSelectCategory(tab.id)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
              isActive
                ? 'bg-indigo-600/30 border border-indigo-500/40 text-indigo-200 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
            }`}
          >
            <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-400' : 'text-slate-400'}`} />
            <span>{tab.label}</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                isActive ? 'bg-indigo-500/30 text-indigo-200' : 'bg-white/[0.06] text-slate-400'
              }`}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
};
