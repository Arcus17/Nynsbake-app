import { FormEvent, useEffect, useState } from 'react';
import { CloudSyncState } from '../hooks/useBakeryStore';

interface CloudSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  syncState: CloudSyncState;
  onConnect: (
    url: string,
    anonKey: string,
    pushLocalFirst: boolean
  ) => Promise<{ ok: true } | { ok: false; message: string }>;
  onDisconnect: () => void;
  onRefresh: () => Promise<void>;
  onPushLocalToCloud: () => Promise<void>;
  onResetDemoData: () => void;
}

export function CloudSyncModal({
  isOpen,
  onClose,
  syncState,
  onConnect,
  onDisconnect,
  onRefresh,
  onPushLocalToCloud,
  onResetDemoData,
}: CloudSyncModalProps) {
  const [url, setUrl] = useState(syncState.supabaseUrl || '');
  const [anonKey, setAnonKey] = useState('');
  const [pushLocalFirst, setPushLocalFirst] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setUrl(syncState.supabaseUrl || '');
      setFeedback(null);
      setConfirmReset(false);
    }
  }, [isOpen, syncState.supabaseUrl]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!url.trim() || !anonKey.trim()) {
      setFeedback({
        type: 'error',
        message: '请填写完整的 Supabase Project URL 与 Anon Key。',
      });
      return;
    }

    setIsTesting(true);
    setFeedback(null);
    const result = await onConnect(url, anonKey, pushLocalFirst);
    setIsTesting(false);

    if (result.ok) {
      setFeedback({
        type: 'success',
        message: '已成功连接到 Supabase，台账数据已同步。',
      });
      setAnonKey('');
    } else {
      setFeedback({
        type: 'error',
        message: result.message,
      });
    }
  };

  const statusBadge = (() => {
    if (syncState.mode === 'local') {
      return {
        label: '本地缓存模式',
        color: 'bg-light-surface-container text-light-on-surface-variant',
        icon: 'cloud_off',
      };
    }
    if (syncState.status === 'error') {
      return {
        label: '云端同步异常',
        color: 'bg-light-error-container text-light-on-error-container',
        icon: 'cloud_alert',
      };
    }
    if (syncState.status === 'syncing' || syncState.status === 'loading') {
      return {
        label: '正在同步...',
        color: 'bg-light-secondary-container text-light-on-secondary-container',
        icon: 'sync',
      };
    }
    return {
      label: 'Supabase 已连接',
      color: 'bg-success text-on-success',
      icon: 'cloud_done',
    };
  })();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-sync-title"
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-light-surface border border-light-outline-variant rounded-md p-4 md:p-5 flex flex-col gap-4 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2
              id="cloud-sync-title"
              className="font-headline text-headline-md text-light-on-surface"
            >
              Supabase 云端数据同步
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              连接 Supabase PostgreSQL，多设备实时保存配方、原料库与收银明细。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="w-9 h-9 rounded-sm inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Status Card */}
        <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label text-label-sm ${statusBadge.color}`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {statusBadge.icon}
              </span>
              <span>{statusBadge.label}</span>
            </span>

            {syncState.lastSyncedAt && (
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                最近同步: {syncState.lastSyncedAt}
              </span>
            )}
          </div>

          {syncState.supabaseUrl && (
            <div className="font-mono text-mono-sm text-light-on-surface-variant break-all">
              项目地址: {syncState.supabaseUrl}
              {syncState.configSource === 'env' ? ' (环境变量)' : ' (浏览器配置)'}
            </div>
          )}

          {syncState.error && (
            <div className="bg-light-error-container text-light-on-error-container rounded-sm p-2.5 font-body text-body-sm">
              {syncState.error}
            </div>
          )}

          {syncState.mode === 'supabase' && (
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => void onRefresh()}
                className="min-h-[38px] px-3 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary font-label text-label-sm text-light-on-surface inline-flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">refresh</span>
                <span>从云端刷新</span>
              </button>
              <button
                type="button"
                onClick={() => void onPushLocalToCloud()}
                className="min-h-[38px] px-3 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary font-label text-label-sm text-light-on-surface inline-flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">cloud_upload</span>
                <span>上传本地数据覆盖云端</span>
              </button>
              {syncState.configSource === 'local' && (
                <button
                  type="button"
                  onClick={onDisconnect}
                  className="min-h-[38px] px-3 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-error text-light-error font-label text-label-sm inline-flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[16px]">link_off</span>
                  <span>断开连接</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Connect Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <h3 className="font-title text-title-md text-light-on-surface">
            {syncState.mode === 'supabase' ? '更换 Supabase 项目' : '连接 Supabase 项目'}
          </h3>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">
              Project URL
            </span>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://your-project-ref.supabase.co"
              className="min-h-[42px] px-3 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">
              Anon / Publishable Key
            </span>
            <input
              type="password"
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="粘贴 Supabase Project Settings -> API 中的 anon public key"
              className="min-h-[42px] px-3 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={pushLocalFirst}
              onChange={(e) => setPushLocalFirst(e.target.checked)}
              className="w-4 h-4 accent-light-primary"
            />
            <span className="font-body text-body-sm text-light-on-surface-variant">
              连接后将当前本地台账覆盖写入 Supabase（若云端为空会自动初始化示例数据）
            </span>
          </label>

          {feedback && (
            <div
              className={`rounded-sm p-2.5 font-body text-body-sm ${
                feedback.type === 'success'
                  ? 'bg-success/10 text-success border border-success/30'
                  : 'bg-light-error-container text-light-on-error-container'
              }`}
            >
              {feedback.message}
            </div>
          )}

          <button
            type="submit"
            disabled={isTesting}
            className="w-full min-h-[44px] px-4 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg disabled:opacity-60 transition-colors duration-100"
          >
            {isTesting ? '正在验证并连接...' : '测试并连接 Supabase'}
          </button>
        </form>

        {/* Setup Guide & Demo Reset */}
        <div className="pt-3 border-t border-light-outline-variant flex flex-col gap-2.5">
          <div className="font-body text-body-sm text-light-on-surface-variant space-y-1">
            <p className="font-label text-label-sm text-light-on-surface">
              首次配置步骤：
            </p>
            <p>1. 在 Supabase Dashboard → SQL Editor 运行项目中的 `supabase/schema.sql`。</p>
            <p>
              2. 将 Project URL 与 Anon Key 填入上方表单，或写入 `.env.local` 中的
              `VITE_SUPABASE_URL` 与 `VITE_SUPABASE_ANON_KEY`。
            </p>
          </div>

          <div className="flex items-center justify-between pt-1">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="font-label text-label-sm text-light-on-surface-variant hover:text-light-error underline underline-offset-2"
              >
                重置为初始示例数据
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="font-body text-body-sm text-light-error">
                  确认清空当前台账并恢复示例？
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetDemoData();
                    setConfirmReset(false);
                  }}
                  className="px-2.5 py-1 rounded-sm bg-light-error text-light-on-error font-label text-label-sm"
                >
                  确认重置
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1 rounded-sm bg-light-surface-container font-label text-label-sm text-light-on-surface"
                >
                  取消
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
