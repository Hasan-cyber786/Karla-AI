import React, { useState } from 'react';
import {
  PanelLeft,
  Code2,
  Zap,
  Sparkles,
  Crown,
  Lock,
  LogIn,
  Sun,
  Moon,
} from 'lucide-react';
import { MODEL_INTELLIGENCE_OPTIONS, getModelById } from '../lib/models';
import { useAuthPlan } from '../contexts/AuthPlanContext';
import { useTheme } from '../contexts/ThemeContext';

interface ChatHeaderProps {
  isSidebarOpen: boolean;
  selectedModel: string;
  onSelectModel: (model: string) => void;
  isCanvasOpen: boolean;
  onToggleCanvas: () => void;
  onToggleSidebar: () => void;
  hasActiveArtifact: boolean;
  onOpenStudio?: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  isSidebarOpen,
  selectedModel,
  onSelectModel,
  isCanvasOpen,
  onToggleCanvas,
  onToggleSidebar,
  hasActiveArtifact,
  onOpenStudio,
}) => {
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const { user, activePlan, canUseModel, openAuthModal, openUpgradeModal } = useAuthPlan();
  const { resolvedTheme, toggleTheme } = useTheme();

  const models = MODEL_INTELLIGENCE_OPTIONS;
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
            <div
              className="absolute left-0 top-full mt-2 w-80 max-h-[70vh] overflow-y-auto rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-zinc-200 dark:border-zinc-800 shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100 space-y-0.5"
              onClick={() => setIsModelDropdownOpen(false)}
            >
              <div className="px-3 py-1.5 text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider flex items-center justify-between">
                <span>Model Intelligence</span>
                {activePlan !== 'pro' && activePlan !== 'max' && (
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 font-normal normal-case">
                    PRO unlocks all models
                  </span>
                )}
              </div>
              {models.map((m) => {
                const isLocked = !canUseModel(m.requiresPro);
                return (
                  <button
                    key={m.id}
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
                        <span className="text-[10px] text-zinc-400 dark:text-zinc-500">{m.provider}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {isLocked && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                            <Lock className="w-2.5 h-2.5" />
                            PRO
                          </span>
                        )}
                        <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${m.badgeClass}`}>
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
              ? `Chat AI ${activePlan.toUpperCase()} Plan — Manage subscription`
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

        {/* Canvas / Artifacts Workspace Toggle */}
        <button
          onClick={onToggleCanvas}
          className={`relative flex items-center gap-1.5 ${
            isSidebarOpen ? 'p-2' : 'px-3 py-1.5'
          } rounded-xl text-xs font-medium transition-all cursor-pointer ${
            isCanvasOpen
              ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 border border-zinc-900 dark:border-white shadow-sm'
              : 'text-zinc-700 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-white bg-white/80 dark:bg-zinc-900/80 hover:bg-white dark:hover:bg-zinc-800 border border-zinc-200/90 dark:border-zinc-800 shadow-2xs'
          }`}
          title="Canvas — Toggle interactive Canvas Workspace"
        >
          <Code2 className={isSidebarOpen ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
          {!isSidebarOpen && <span className="hidden lg:inline">Canvas</span>}
          {hasActiveArtifact && !isCanvasOpen && (
            <span
              className={`w-2 h-2 rounded-full bg-amber-500 ${
                isSidebarOpen ? 'absolute top-1 right-1' : ''
              }`}
            />
          )}
        </button>
      </div>
    </header>
  );
};
