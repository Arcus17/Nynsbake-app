import { AppTab } from '../types/bakery';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const TABS: { id: AppTab; label: string; icon: string }[] = [
  { id: 'baked-goods', label: '烘焙品', icon: 'bakery_dining' },
  { id: 'calculator', label: '计算器', icon: 'calculate' },
  { id: 'pantry', label: '原料库', icon: 'inventory_2' },
  { id: 'sales-register', label: '收银', icon: 'point_of_sale' },
  { id: 'sales-detail', label: '明细', icon: 'summarize' },
];

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="主导航"
      className="md:hidden fixed bottom-0 left-0 right-0 z-20 bg-light-surface-container-lowest border-t border-light-outline-variant grid grid-cols-5"
    >
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`min-h-[60px] py-2 flex flex-col items-center justify-center gap-1 transition-colors duration-100 ${
              isActive
                ? 'text-light-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[22px] ${
                isActive ? 'material-symbols-filled' : ''
              }`}
              aria-hidden="true"
            >
              {tab.icon}
            </span>
            <span className="font-label text-label-sm whitespace-nowrap">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
