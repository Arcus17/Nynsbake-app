import { CloudSyncState } from '../hooks/useBakeryStore';
import { AppTab } from '../types/bakery';

interface AppHeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  syncState: CloudSyncState;
  onOpenCloudSync: () => void;
}

const NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'baked-goods', label: '烘焙品' },
  { id: 'calculator', label: '计算器' },
  { id: 'pantry', label: '原料库' },
  { id: 'sales-register', label: '收银' },
  { id: 'sales-detail', label: '明细' },
];

export function AppHeader({
  activeTab,
  onSelectTab,
  syncState,
  onOpenCloudSync,
}: AppHeaderProps) {
  const syncBadge = (() => {
    if (syncState.mode === 'local') {
      return {
        label: '本地',
        icon: 'cloud_off',
        cls: 'text-light-on-surface-variant bg-light-surface-container-low border-light-outline-variant hover:border-light-primary',
      };
    }
    if (syncState.status === 'error') {
      return {
        label: '同步异常',
        icon: 'cloud_alert',
        cls: 'text-light-on-error-container bg-light-error-container border-light-error/30',
      };
    }
    if (syncState.status === 'syncing' || syncState.status === 'loading') {
      return {
        label: '同步中',
        icon: 'sync',
        cls: 'text-light-on-secondary-container bg-light-secondary-container/60 border-light-outline-variant',
      };
    }
    return {
      label: 'Supabase',
      icon: 'cloud_done',
      cls: 'text-success bg-success/10 border-success/30 hover:border-success',
    };
  })();

  return (
    <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant">
      <div className="w-full max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-8">
        {/* Brand Zone */}
        <button
          type="button"
          onClick={() => onSelectTab('baked-goods')}
          className="flex items-center gap-2 whitespace-nowrap shrink-0 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary rounded-sm"
        >
          <span
            className="material-symbols-outlined material-symbols-filled text-[22px] text-light-primary"
            aria-hidden="true"
          >
            cookie
          </span>
          <span className="font-headline text-headline-md text-light-on-surface">
            Nynsbake
          </span>
        </button>

        {/* Desktop Navigation Links */}
        <nav aria-label="桌面主导航" className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[40px] px-1 text-label-lg whitespace-nowrap shrink-0 border-b-2 transition-colors duration-100 ${
                  isActive
                    ? 'border-light-primary text-light-primary'
                    : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Cloud Sync & Unit Indicator */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCloudSync}
            title="Supabase 云端同步设置"
            className={`min-h-[32px] px-2.5 py-1 rounded-sm border font-label text-label-sm inline-flex items-center gap-1 whitespace-nowrap transition-colors duration-100 ${syncBadge.cls}`}
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              {syncBadge.icon}
            </span>
            <span>{syncBadge.label}</span>
          </button>

          <span className="hidden sm:inline-block font-mono text-mono-sm text-light-on-surface-variant bg-light-surface-container-low border border-light-outline-variant px-2 py-1 rounded-sm tabular-nums whitespace-nowrap shrink-0">
            MYR · g/ml
          </span>
        </div>
      </div>
    </header>
  );
}
