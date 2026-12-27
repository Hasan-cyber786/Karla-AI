import React, { useState, useEffect } from 'react';
import { X, Settings, Sliders, Volume2, Bot, Cpu, Check, RotateCcw, Lock, Sun, Moon, Monitor } from 'lucide-react';
import { AppSettings } from '../types/chat';
import { DEFAULT_SETTINGS } from '../lib/storage';
import { MODEL_INTELLIGENCE_OPTIONS } from '../lib/models';
import { useAuthPlan } from '../contexts/AuthPlanContext';
import { useTheme, ThemeMode } from '../contexts/ThemeContext';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSaveSettings: (settings: AppSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
}) => {
  const [formData, setFormData] = useState<AppSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const { canUseModel, openUpgradeModal } = useAuthPlan();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (isOpen) {
      setFormData(settings);
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSaveSettings(formData);
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 500);
  };

  const handleReset = () => {
    setFormData(DEFAULT_SETTINGS);
  };

  const voices = [
    { id: 'Kore', label: 'Kore', desc: 'Calm, balanced, natural' },
    { id: 'Puck', label: 'Puck', desc: 'Energetic, warm, articulate' },
    { id: 'Fenrir', label: 'Fenrir', desc: 'Deep, authoritative, steady' },
    { id: 'Charon', label: 'Charon', desc: 'Crisp, measured, clear' },
    { id: 'Zephyr', label: 'Zephyr', desc: 'Gentle, conversational, bright' },
  ];

  const themeOptions: Array<{ id: ThemeMode; label: string; desc: string; icon: React.ReactNode }> = [
    { id: 'light', label: 'Light', desc: 'Crisp white gradient', icon: <Sun className="w-4 h-4" /> },
    { id: 'dark', label: 'Dark', desc: 'Obsidian dark gradient', icon: <Moon className="w-4 h-4" /> },
    { id: 'system', label: 'System', desc: 'Match device setting', icon: <Monitor className="w-4 h-4" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/35 dark:bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[88vh] flex flex-col bg-gradient-to-b from-white via-zinc-50 to-zinc-100 dark:from-zinc-900 dark:via-zinc-950 dark:to-black border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-zinc-900 dark:text-white">Settings</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Configure theme, model behavior, instructions, and voice output</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Appearance / Theme Mode */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Sun className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
              Appearance Theme
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {themeOptions.map((opt) => {
                const isSelected = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      isSelected
                        ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900 shadow-xs'
                        : 'border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-white dark:hover:bg-zinc-900'
                    }`}
                  >
                    <span className="shrink-0">{opt.icon}</span>
                    <div className="min-w-0">
                      <div className="font-semibold text-xs truncate">{opt.label}</div>
                      <div
                        className={`text-[10px] truncate ${
                          isSelected
                            ? 'text-zinc-300 dark:text-zinc-600'
                            : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {opt.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom System Instruction / Persona */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
                Custom Instructions / Persona
              </label>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Injected into system prompt</span>
            </div>
            <textarea
              rows={4}
              value={formData.systemInstruction}
              onChange={(e) => setFormData({ ...formData, systemInstruction: e.target.value })}
              placeholder="How would you like the AI to respond? (e.g. Always respond in concise bullet points, provide production TypeScript, be deeply analytical...)"
              className="w-full p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-500 focus:ring-1 focus:ring-zinc-900 dark:focus:ring-zinc-500 leading-relaxed font-sans resize-none shadow-xs"
            />
          </div>

          {/* Model Selection */}
          <div className="space-y-4">
            <label className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
              Default Intelligence Model
            </label>

            {[
              {
                label: 'Free Intelligence',
                items: MODEL_INTELLIGENCE_OPTIONS.filter((m) => !m.requiresPro),
              },
              {
                label: 'Pro Intelligence',
                items: MODEL_INTELLIGENCE_OPTIONS.filter((m) => m.requiresPro),
              },
            ].map((group) => (
              <div key={group.label} className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  {group.label} ({group.items.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {group.items.map((model) => {
                    const isLocked = !canUseModel(model.requiresPro);
                    const isSelected = formData.defaultModel === model.id;
                    return (
                      <button
                        key={model.id}
                        type="button"
                        onClick={() => {
                          if (isLocked) {
                            onClose();
                            openUpgradeModal('pro_model');
                          } else {
                            setFormData({ ...formData, defaultModel: model.id });
                          }
                        }}
                        className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-zinc-900 dark:border-zinc-200 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-sm ring-1 ring-zinc-900/10 dark:ring-white/15'
                            : 'border-zinc-200 dark:border-zinc-800 bg-white/75 dark:bg-zinc-900/60 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-white dark:hover:bg-zinc-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 truncate">{model.name}</div>
                          <div className="flex items-center gap-1 shrink-0">
                            {isLocked && (
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                <Lock className="w-2.5 h-2.5" />
                                PRO
                              </span>
                            )}
                            <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${model.badgeClass}`}>
                              {model.tag}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{model.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Voice Output Selection */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
              TTS Voice (Gemini Flash TTS)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {voices.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, ttsVoice: v.id as any })}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    formData.ttsVoice === v.id
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900 shadow-xs'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-white dark:hover:bg-zinc-900'
                  }`}
                >
                  <div className={`font-medium text-xs ${formData.ttsVoice === v.id ? 'text-white dark:text-zinc-900' : 'text-zinc-900 dark:text-zinc-100'}`}>
                    {v.label}
                  </div>
                  <div className={`text-[10px] truncate ${formData.ttsVoice === v.id ? 'text-zinc-300 dark:text-zinc-600' : 'text-zinc-500 dark:text-zinc-400'}`}>
                    {v.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Temperature Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
                Temperature (Creativity / Randomness): {formData.temperature}
              </label>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {formData.temperature < 0.4
                  ? 'Precise & Deterministic'
                  : formData.temperature > 0.8
                  ? 'Creative & Diverse'
                  : 'Balanced'}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1.5"
              step="0.1"
              value={formData.temperature}
              onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) })}
              className="w-full accent-zinc-900 dark:accent-white bg-zinc-200 dark:bg-zinc-800 h-1.5 rounded-lg appearance-none cursor-pointer"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to defaults
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-900 shadow-sm transition-all cursor-pointer"
            >
              {savedNotice ? <Check className="w-4 h-4 text-emerald-400 dark:text-emerald-600" /> : null}
              <span>{savedNotice ? 'Saved!' : 'Save Preferences'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
