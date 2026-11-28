import React from 'react';
import { CalendarCheck, CalendarDays, ClipboardCheck, Settings2 } from 'lucide-react';
import { TabKey } from '../types';

export interface BottomNavProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  hasSundayReminder?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  hasSundayReminder
}) => {
  const items: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    {
      key: 'hoje',
      label: 'Hoje',
      icon: <CalendarCheck className="h-5 w-5" />
    },
    {
      key: 'semana',
      label: 'Semana',
      icon: <CalendarDays className="h-5 w-5" />
    },
    {
      key: 'reavaliacao',
      label: 'Reavaliação',
      icon: <ClipboardCheck className="h-5 w-5" />
    },
    {
      key: 'cronograma',
      label: 'Cronograma',
      icon: <Settings2 className="h-5 w-5" />
    }
  ];

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-800 bg-slate-950/95 backdrop-blur-md"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 px-2 py-1.5">
        {items.map((item) => {
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              id={`nav-tab-${item.key}`}
              type="button"
              onClick={() => onSelectTab(item.key)}
              className={`relative min-h-[52px] flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-xs font-medium transition-all ${
                isActive
                  ? 'text-emerald-400 bg-emerald-500/10 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="relative">
                {item.icon}
                {item.key === 'reavaliacao' && hasSundayReminder && (
                  <span className="absolute -top-1 -right-1.5 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-slate-950" />
                )}
              </div>
              <span className="truncate text-[11px]">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
