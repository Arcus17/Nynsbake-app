/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { BakedGoodsView } from './components/BakedGoodsView';
import { BottomNav } from './components/BottomNav';
import { CalculatorView } from './components/CalculatorView';
import { CloudSyncModal } from './components/CloudSyncModal';
import { PantryView } from './components/PantryView';
import { SalesDetailView } from './components/SalesDetailView';
import { SalesRegisterView } from './components/SalesRegisterView';
import { useBakeryStore } from './hooks/useBakeryStore';

export default function App() {
  const store = useBakeryStore();
  const [showCloudModal, setShowCloudModal] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const showSetupBanner =
    !bannerDismissed &&
    (store.syncState.mode === 'local' || store.syncState.status === 'error');

  return (
    <div className="min-h-screen w-full bg-light-surface text-light-on-surface flex flex-col relative">
      <AppHeader
        activeTab={store.activeTab}
        onSelectTab={(tab) => {
          store.setIsCreatingNewRecipe(false);
          store.setActiveTab(tab);
        }}
        syncState={store.syncState}
        onOpenCloudSync={() => setShowCloudModal(true)}
      />

      {showSetupBanner && (
        <div className="w-full max-w-5xl mx-auto px-4 pt-3">
          <div
            className={`rounded border px-3 py-2.5 flex items-center justify-between gap-3 flex-wrap ${
              store.syncState.status === 'error'
                ? 'bg-light-error-container border-light-error/30 text-light-on-error-container'
                : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                {store.syncState.status === 'error' ? 'cloud_alert' : 'cloud_off'}
              </span>
              <p className="font-body text-body-sm">
                {store.syncState.status === 'error'
                  ? `Supabase 同步失败：${store.syncState.error ?? '请检查配置与数据表'}`
                  : '当前处于本地缓存模式，数据仅保存在本浏览器。连接 Supabase 可开启云端持久化存储。'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowCloudModal(true)}
                className="min-h-[32px] px-3 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container"
              >
                {store.syncState.status === 'error' ? '检查设置' : '连接 Supabase'}
              </button>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="关闭提示"
                className="w-7 h-7 rounded-sm inline-flex items-center justify-center opacity-70 hover:opacity-100"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 pt-4 pb-24 md:pb-12">
        {store.activeTab === 'baked-goods' && (
          <BakedGoodsView
            recipes={store.recipes}
            categories={store.categories}
            recipeMetricsMap={store.recipeMetricsMap}
            onOpenRecipe={store.openRecipeInCalculator}
            onNewRecipe={store.startNewRecipeInCalculator}
            onAddCategory={store.addCategory}
            onRemoveCategory={store.removeCategory}
          />
        )}

        {store.activeTab === 'calculator' && (
          <CalculatorView
            recipes={store.recipes}
            categories={store.categories}
            selectedRecipeId={store.selectedRecipeId}
            onSelectRecipeId={store.setSelectedRecipeId}
            ingredients={store.ingredients}
            ingredientMap={store.ingredientMap}
            recipeMetricsMap={store.recipeMetricsMap}
            isCreatingNew={store.isCreatingNewRecipe}
            onCancelNew={() => store.setIsCreatingNewRecipe(false)}
            onUpdateRecipe={store.updateRecipe}
            onCreateRecipe={store.createRecipe}
            onDeleteRecipe={store.deleteRecipe}
          />
        )}

        {store.activeTab === 'pantry' && (
          <PantryView
            ingredients={store.ingredients}
            onAddIngredient={store.addIngredient}
            onUpdateIngredient={store.updateIngredient}
            onDeleteIngredient={store.deleteIngredient}
          />
        )}

        {store.activeTab === 'sales-register' && (
          <SalesRegisterView
            recipes={store.recipes}
            recipeMetricsMap={store.recipeMetricsMap}
            orders={store.orders}
            saleSessionOpen={store.saleSessionOpen}
            onToggleSaleSession={store.toggleSaleSession}
            onRecordSale={store.recordSaleOrder}
            onUpdateSale={store.updateSaleOrder}
            onDeleteSale={store.deleteSaleOrder}
          />
        )}

        {store.activeTab === 'sales-detail' && (
          <SalesDetailView
            orders={store.orders}
            recipes={store.recipes}
            recipeMetricsMap={store.recipeMetricsMap}
            onUpdateSale={store.updateSaleOrder}
            onDeleteSale={store.deleteSaleOrder}
          />
        )}
      </main>

      <BottomNav
        activeTab={store.activeTab}
        onSelectTab={(tab) => {
          store.setIsCreatingNewRecipe(false);
          store.setActiveTab(tab);
        }}
      />

      <CloudSyncModal
        isOpen={showCloudModal}
        onClose={() => setShowCloudModal(false)}
        syncState={store.syncState}
        onConnect={store.connectSupabase}
        onDisconnect={store.disconnectSupabase}
        onRefresh={store.refreshFromCloud}
        onPushLocalToCloud={store.pushLocalToCloud}
        onResetDemoData={store.resetToDemoData}
      />
    </div>
  );
}
