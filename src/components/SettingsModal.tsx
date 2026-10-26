import React, { useState } from 'react';
import { X, Settings, Sliders, Volume2, Bot, Cpu, Check, RotateCcw } from 'lucide-react';
import { AppSettings } from '../types/chat';
import { DEFAULT_SETTINGS } from '../lib/storage';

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[88vh] flex flex-col bg-[#14151f] border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800/80 bg-[#191a26]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Settings</h3>
              <p className="text-xs text-zinc-400">Configure model behavior, instructions, and voice output</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Custom System Instruction / Persona */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-indigo-400" />
                Custom Instructions / Persona
              </label>
              <span className="text-[11px] text-zinc-500">Injected into system prompt</span>
            </div>
            <textarea
              rows={4}
              value={formData.systemInstruction}
              onChange={(e) => setFormData({ ...formData, systemInstruction: e.target.value })}
              placeholder="How would you like the AI to respond? (e.g. Always respond in concise bullet points, provide production TypeScript, be deeply analytical...)"
              className="w-full p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 leading-relaxed font-sans resize-none"
            />
          </div>

          {/* Model Selection */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-indigo-400" />
              Default Intelligence Model
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, defaultModel: 'gemini-3.8-flash' })}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  formData.defaultModel === 'gemini-3.8-flash'
                    ? 'border-indigo-500 bg-indigo-500/10 text-white'
                    : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-sm text-zinc-100">Gemini 3.8 Flash</div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono">
                    Recommended
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-1">High intelligence, multi-modal reasoning & search grounding</p>
              </button>

              <button
                type="button"
                onClick={() => setFormData({ ...formData, defaultModel: 'gemini-3.1-flash-lite' })}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  formData.defaultModel === 'gemini-3.1-flash-lite'
                    ? 'border-indigo-500 bg-indigo-500/10 text-white'
                    : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-sm text-zinc-100">Gemini 3.1 Flash Lite</div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                    Fastest
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-1">Ultra-low latency, optimized for lightweight query turnaround</p>
              </button>
            </div>
          </div>

          {/* Voice Output Selection */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-indigo-400" />
              TTS Voice (Gemini 3.8 Flash Lite TTS)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {voices.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, ttsVoice: v.id as any })}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    formData.ttsVoice === v.id
                      ? 'border-indigo-500 bg-indigo-500/15 text-white'
                      : 'border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <div className="font-medium text-xs text-zinc-200">{v.label}</div>
                  <div className="text-[10px] text-zinc-500 truncate">{v.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Temperature Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-indigo-400" />
                Temperature (Creativity / Randomness): {formData.temperature}
              </label>
              <span className="text-[11px] text-zinc-500">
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
              className="w-full accent-indigo-500 bg-zinc-800 h-1.5 rounded-lg appearance-none cursor-pointer"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-zinc-800/80 bg-[#161722]">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to defaults
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
            >
              {savedNotice ? <Check className="w-4 h-4 text-emerald-300" /> : null}
              <span>{savedNotice ? 'Saved!' : 'Save Preferences'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
