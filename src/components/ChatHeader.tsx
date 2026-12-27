import React, { useState } from 'react';
import {
  PanelLeft,
  Zap,
  Sparkles,
  Crown,
  Lock,
  LogIn,
  Sun,
  Moon,
  Plug,
} from 'lucide-react';
import { MODEL_INTELLIGENCE_OPTIONS, getModelById } from '../lib/models';
import { useAuthPlan } from '../contexts/AuthPlanContext';
import { useTheme } from '../contexts/ThemeContext';

interface ChatHeaderProps {
  isSidebarOpen: boolean;
  selectedModel: string;
  onSelectModel: (model: string) => void;
  onToggleSidebar: () => void;
  onOpenStudio?: () => void;
  onOpenPlugins?: () => void;
  enabledPluginCount?: number;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  isSidebarOpen,
  selectedModel,
  onSelectModel,
  onToggleSidebar,
  onOpenStudio,
  onOpenPlugins,
  enabledPluginCount = 0,
}) => {
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [modelTierFilter, setModelTierFilter] = useState<'all' | 'free' | 'pro'>('all');
  const { user, activePlan, canUseModel, openAuthModal, openUpgradeModal } = useAuthPlan();
  const { resolvedTheme, toggleTheme } = useTheme();

  const models = MODEL_INTELLIGENCE_OPTIONS;
  const freeModels = models.filter((m) => !m.requiresPro);
  const proModels = models.filter((m) => m.requiresPro);
  const currentModelInfo = getModelById(selectedModel);

  return (
    <header className="h-14 bg-gradient-to-b from-white/85 via-white/45 to-transparent dark:from-zinc-950/85 dark:via-zinc-950/45 dark:to-transparent backdrop-blur-md px-3 sm:px-4 flex items-center justify-between gap-2 z-20 shrink-0 transition-colors">
      <div className="flex items-center gap-2 min-w-0">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white bg-white/80 dark:bg-zinc-900/80 hover:bg-white dark:hover:bg-zinc-800 border border-zinc-200/90 dark:border-zinc-800 shadow-2xs transition-all shrink-0 cursor-pointer"
          title="Toggle Navigation"
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        {/* Model Selector Dropdown */}
        <div className="relative shrink-0">
          <button
            onClick={() => setIsModelDropdownOpen(!isModelDropdownOpen)}
            className="flex items-center justify-center p-2 rounded-xl bg-white/80 dark:bg-zinc-900/80 hover:bg-white dark:hover:bg-zinc-800 border border-zinc-200/90 dark:border-zinc-800 text-zinc-800 dark:text-zinc-100 transition-all cursor-pointer shadow-2xs backdrop-blur-md"
            title={`${currentModelInfo.name} — Model Intelligence`}
          >
            <Sparkles className="w-4 h-4 text-zinc-900 dark:text-zinc-100" />
          </button>

          {isModelDropdownOpen && (
            <div className="absolute left-0 top-full mt-2 w-80 sm:w-[22rem] max-h-[72vh] flex flex-col rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-zinc-200 dark:border-zinc-800 shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-2.5 pt-1.5 pb-2 border-b border-zinc-200/80 dark:border-zinc-800 space-y-2 shrink-0">
                <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  <span>Model Intelligence</span>
                  {activePlan !== 'pro' && activePlan !== 'max' ? (
                    <span className="text-[10px] text-amber-600 dark:text-amber-400 font-normal normal-case">
                      PRO unlocks all
                    </span>
                  ) : (
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-normal normal-case">
                      All unlocked
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1 bg-zinc-100 dark:bg-zinc-800/80 p-0.5 rounded-lg text-[11px] font-medium">
                  {(
                    [
                      { id: 'all', label: `All (${models.length})` },
                      { id: 'free', label: `Free (${freeModels.length})` },
                      { id: 'pro', label: `Pro (${proModels.length})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setModelTierFilter(tab.id);
                      }}
                      className={`py-1 px-2 rounded-md transition-all cursor-pointer tabular-nums ${
                        modelTierFilter === tab.id
                          ? 'bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white shadow-2xs'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className="overflow-y-auto pt-1.5 space-y-2 pr-0.5"
                onClick={() => setIsModelDropdownOpen(false)}
              >
                {(modelTierFilter === 'all' || modelTierFilter === 'free') && (
                  <div className="space-y-0.5">
                    {modelTierFilter === 'all' && (
                      <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                        Free Intelligence
                      </div>
                    )}
                    {freeModels.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onSelectModel(m.id)}
                        className={`w-full flex flex-col text-left p-2.5 rounded-xl transition-all cursor-pointer ${
                          selectedModel === m.id
                            ? 'bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-950 dark:text-white'
                            : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/60 border border-transparent text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-semibold text-xs truncate">{m.name}</span>
                            <span className="text-[10px] text-zinc-400 dark:text-zinc-500 shrink-0">{m.provider}</span>
                          </div>
                          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${m.badgeClass}`}>
                            {m.tag}
                          </span>
                        </div>
                        <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-tight">{m.desc}</span>
                      </button>
                    ))}
                  </div>
                )}

                {(modelTierFilter === 'all' || modelTierFilter === 'pro') && (
                  <div className="space-y-0.5">
                    {modelTierFilter === 'all' && (
                      <div className="px-2.5 pt-1.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-amber-600/90 dark:text-amber-400/90 border-t border-zinc-200/70 dark:border-zinc-800/80">
                        Pro Intelligence
                      </div>
                    )}
                    {proModels.map((m) => {
                      const isLocked = !canUseModel(m.requiresPro);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            if (isLocked) {
                              openUpgradeModal('pro_model');
                            } else {
                              onSelectModel(m.id);
                            }
                          }}
                          className={`w-full flex flex-col text-left p-2.5 rounded-xl transition-all cursor-pointer ${
                            selectedModel === m.id
                              ? 'bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-950 dark:text-white'
                              : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/60 border border-transparent text-zinc-700 dark:text-zinc-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-semibold text-xs truncate">{m.name}</span>
                              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 shrink-0">{m.provider}</span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {isLocked && (
                                <span className="inline-flex items-center gap-0.5 text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                                  <Lock className="w-2.5 h-2.5" />
                                  PRO
                                </span>
                              )}
                              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${m.badgeClass}`}>
                                {m.tag}
                              </span>
                            </div>
                          </div>
                          <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-tight">{m.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Feature Toggles & Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-xl text-zinc-700 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-white bg-white/80 dark:bg-zinc-900/80 hover:bg-white dark:hover:bg-zinc-800 border border-zinc-200/90 dark:border-zinc-800 shadow-2xs transition-all cursor-pointer"
          title={resolvedTheme === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
          aria-label={resolvedTheme === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
        >
          {resolvedTheme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-zinc-800" />
          )}
        </button>

        {!user && (
          <button
            onClick={() => openAuthModal('manual')}
            className={`flex items-center gap-1.5 ${
              isSidebarOpen ? 'p-2' : 'px-3 py-1.5'
            } rounded-xl text-xs font-semibold bg-white/80 dark:bg-zinc-900/80 hover:bg-white dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-100 border border-zinc-200/90 dark:border-zinc-800 shadow-2xs transition-all cursor-pointer`}
            title="Sign in with Google for longer use"
          >
            <LogIn className={`${isSidebarOpen ? 'w-4 h-4' : 'w-3.5 h-3.5'} text-zinc-700 dark:text-zinc-200`} />
            {!isSidebarOpen && <span className="hidden sm:inline">Sign In</span>}
          </button>
        )}

        <button
          onClick={() => openUpgradeModal('manual')}
          className={`flex items-center gap-1.5 ${
            isSidebarOpen ? 'p-2' : 'px-3 py-1.5'
          } rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activePlan === 'pro' || activePlan === 'max'
              ? 'bg-zinc-900 dark:bg-white text-amber-300 dark:text-zinc-950 border border-zinc-900 dark:border-white shadow-xs hover:bg-zinc-800 dark:hover:bg-zinc-100'
              : 'bg-gradient-to-r from-white via-zinc-50 to-white dark:from-zinc-900 dark:via-zinc-800 dark:to-zinc-900 hover:bg-white dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300/90 dark:border-zinc-700 shadow-2xs'
          }`}
          title={
            activePlan === 'pro' || activePlan === 'max'
              ? `Karla ${activePlan.toUpperCase()} Plan — Manage subscription`
              : 'Upgrade to Pro or Max for unlimited use'
          }
        >
          <Crown
            className={`${isSidebarOpen ? 'w-4 h-4' : 'w-3.5 h-3.5'} ${
              activePlan === 'pro' || activePlan === 'max'
                ? 'text-amber-300 dark:text-amber-600'
                : 'text-amber-500 dark:text-amber-400'
            }`}
          />
          {!isSidebarOpen && (
            <span className="hidden sm:inline">
              {activePlan === 'max' ? 'MAX' : activePlan === 'pro' ? 'PRO' : 'Upgrade'}
            </span>
          )}
        </button>

        {/* Developer Studio Button */}
        {onOpenStudio && (
          <button
            onClick={onOpenStudio}
            className={`flex items-center gap-1.5 ${
              isSidebarOpen ? 'p-2' : 'px-3 py-1.5'
            } rounded-xl text-xs font-semibold bg-white/80 dark:bg-zinc-900/80 hover:bg-white dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-white border border-zinc-200/90 dark:border-zinc-800 shadow-2xs transition-all cursor-pointer`}
            title="Dev Studio — Open Developer Studio"
          >
            <Zap className={`${isSidebarOpen ? 'w-4 h-4' : 'w-3.5 h-3.5'} text-amber-500 dark:text-amber-400`} />
            {!isSidebarOpen && <span className="hidden lg:inline">Dev Studio</span>}
          </button>
        )}

        {/* Plugins & Connectors Button */}
        {onOpenPlugins && (
          <button
            type="button"
            onClick={onOpenPlugins}
            className={`relative flex items-center gap-1.5 ${
              isSidebarOpen ? 'p-2' : 'px-3 py-1.5'
            } rounded-xl text-xs font-semibold bg-white/80 dark:bg-zinc-900/80 hover:bg-white dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-white border border-zinc-200/90 dark:border-zinc-800 shadow-2xs transition-all cursor-pointer whitespace-nowrap shrink-0`}
            title={`Plugins & Connectors (${enabledPluginCount} enabled)`}
            aria-label={`Plugins & Connectors (${enabledPluginCount} enabled)`}
          >
            <Plug className={`${isSidebarOpen ? 'w-4 h-4' : 'w-3.5 h-3.5'} text-zinc-700 dark:text-zinc-300`} />
            {!isSidebarOpen && (
              <span className="hidden lg:inline">
                Plugins{enabledPluginCount > 0 ? ` · ${enabledPluginCount}` : ''}
              </span>
            )}
          </button>
        )}
      </div>
    </header>
  );
};
