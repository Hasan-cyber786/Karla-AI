import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  Plug,
  Plus,
  Trash2,
  Play,
  CheckCircle2,
  XCircle,
  Loader2,
  Download,
  Upload,
  Clock,
  ExternalLink,
  ArrowUpRight,
  ShieldCheck,
  Edit2,
} from 'lucide-react';
import type {
  PluginActivityEntry,
  PluginCategory,
  PluginDefinition,
  PluginHeaderEntry,
  PluginPermissionMode,
  PluginStateMap,
} from '../types/plugins';
import {
  BUILTIN_PLUGINS,
  PLUGIN_CATEGORIES,
  parsePluginManifestImport,
  sanitizeHandle,
} from '../lib/plugins';
import { PluginIcon } from './PluginIcon';

interface PluginsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pluginState: PluginStateMap;
  customPlugins: PluginDefinition[];
  activityLog: PluginActivityEntry[];
  onTogglePlugin: (pluginId: string, enabled: boolean) => void;
  onChangePermission: (pluginId: string, mode: PluginPermissionMode) => void;
  onTryPrompt: (pluginId: string, prompt: string) => void;
  onSaveCustomPlugin: (plugin: PluginDefinition) => void;
  onDeleteCustomPlugin: (pluginId: string) => void;
  onClearActivity: () => void;
}

type ModalTab = 'discover' | 'installed' | 'custom' | 'activity';

interface TestResultState {
  status: 'testing' | 'ok' | 'error';
  summary: string;
  durationMs?: number;
}

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const PluginsModal: React.FC<PluginsModalProps> = ({
  isOpen,
  onClose,
  pluginState,
  customPlugins,
  activityLog,
  onTogglePlugin,
  onChangePermission,
  onTryPrompt,
  onSaveCustomPlugin,
  onDeleteCustomPlugin,
  onClearActivity,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('discover');
  const [selectedCategory, setSelectedCategory] = useState<PluginCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [testResults, setTestResults] = useState<Record<string, TestResultState>>({});

  // Custom connector form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [connectorType, setConnectorType] = useState<'skill' | 'http_action'>('skill');
  const [formName, setFormName] = useState('');
  const [formHandle, setFormHandle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formSkillInstruction, setFormSkillInstruction] = useState('');
  const [formMethod, setFormMethod] = useState<'GET' | 'POST'>('GET');
  const [formEndpointUrl, setFormEndpointUrl] = useState('');
  const [formQueryParam, setFormQueryParam] = useState('q');
  const [formBodyTemplate, setFormBodyTemplate] = useState('{"query":"{{query}}"}');
  const [formHeaders, setFormHeaders] = useState<PluginHeaderEntry[]>([]);
  const [formExamplePrompt, setFormExamplePrompt] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [showImportDrawer, setShowImportDrawer] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  const allPlugins = useMemo(
    () => [...BUILTIN_PLUGINS, ...customPlugins],
    [customPlugins]
  );

  const enabledCount = useMemo(
    () => allPlugins.filter((p) => pluginState[p.id]?.enabled).length,
    [allPlugins, pluginState]
  );

  const filteredPlugins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allPlugins.filter((plugin) => {
      if (activeTab === 'installed' && !pluginState[plugin.id]?.enabled) return false;
      if (activeTab === 'discover' && selectedCategory !== 'all' && plugin.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        plugin.name.toLowerCase().includes(q) ||
        plugin.shortHandle.toLowerCase().includes(q) ||
        plugin.description.toLowerCase().includes(q) ||
        plugin.capabilities.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [allPlugins, activeTab, pluginState, selectedCategory, searchQuery]);

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(null);
    setConnectorType('skill');
    setFormName('');
    setFormHandle('');
    setFormDescription('');
    setFormSkillInstruction('');
    setFormMethod('GET');
    setFormEndpointUrl('');
    setFormQueryParam('q');
    setFormBodyTemplate('{"query":"{{query}}"}');
    setFormHeaders([]);
    setFormExamplePrompt('');
    setFormError(null);
  };

  const startEditCustom = (plugin: PluginDefinition) => {
    setActiveTab('custom');
    setEditingId(plugin.id);
    setConnectorType(plugin.connectorType === 'http_action' ? 'http_action' : 'skill');
    setFormName(plugin.name);
    setFormHandle(plugin.shortHandle);
    setFormDescription(plugin.description);
    setFormSkillInstruction(plugin.skillInstruction || '');
    setFormMethod(plugin.httpConfig?.method || 'GET');
    setFormEndpointUrl(plugin.httpConfig?.endpointUrl || '');
    setFormQueryParam(plugin.httpConfig?.queryParam || 'q');
    setFormBodyTemplate(plugin.httpConfig?.bodyTemplate || '{"query":"{{query}}"}');
    setFormHeaders(plugin.httpConfig?.headers || []);
    setFormExamplePrompt(plugin.examplePrompts?.[0] || '');
    setFormError(null);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const name = formName.trim();
    const description = formDescription.trim();
    const handle = sanitizeHandle(formHandle || name);

    if (!name || !description || !handle) {
      setFormError('Name, handle, and description are required.');
      return;
    }

    if (connectorType === 'skill' && !formSkillInstruction.trim()) {
      setFormError('Add instructions for what this skill plugin should do.');
      return;
    }

    if (connectorType === 'http_action') {
      try {
        const u = new URL(formEndpointUrl.trim());
        if (u.protocol !== 'https:' && u.protocol !== 'http:') {
          setFormError('Endpoint URL must start with http:// or https://.');
          return;
        }
      } catch {
        setFormError('Please enter a valid endpoint URL.');
        return;
      }
    }

    const plugin: PluginDefinition = {
      id: editingId || `custom-${handle}-${Date.now().toString(36)}`,
      name: name.slice(0, 48),
      shortHandle: handle,
      description: description.slice(0, 200),
      category: 'custom',
      iconName: connectorType === 'http_action' ? 'Webhook' : 'Sparkles',
      connectorType,
      developer: 'Custom',
      version: '1.0',
      capabilities:
        connectorType === 'http_action'
          ? ['HTTP connector', `${formMethod} action`]
          : ['Custom skill', 'Prompt instructions'],
      examplePrompts: [
        formExamplePrompt.trim() || `Use @${handle} to help with my request`,
      ],
      defaultEnabled: true,
      toolName:
        connectorType === 'http_action'
          ? `custom_${handle.replace(/-/g, '_')}`
          : undefined,
      skillInstruction:
        connectorType === 'skill' ? formSkillInstruction.trim().slice(0, 2000) : undefined,
      httpConfig:
        connectorType === 'http_action'
          ? {
              method: formMethod,
              endpointUrl: formEndpointUrl.trim(),
              queryParam: formQueryParam.trim() || 'q',
              bodyTemplate: formMethod === 'POST' ? formBodyTemplate : undefined,
              headers: formHeaders
                .filter((h) => h.key.trim())
                .map((h) => ({ key: h.key.trim(), value: h.value })),
            }
          : undefined,
      isCustom: true,
    };

    onSaveCustomPlugin(plugin);
    resetForm();
  };

  const handleImportManifest = () => {
    setImportError(null);
    try {
      const parsed = parsePluginManifestImport(importJson);
      onSaveCustomPlugin(parsed);
      setImportJson('');
      setShowImportDrawer(false);
    } catch (err: any) {
      setImportError(err?.message || 'Unable to parse manifest JSON.');
    }
  };

  const handleExportCustomPlugins = () => {
    const payload = JSON.stringify(customPlugins, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'karla-custom-plugins.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleTestPlugin = async (plugin: PluginDefinition) => {
    setTestResults((prev) => ({
      ...prev,
      [plugin.id]: { status: 'testing', summary: 'Testing...' },
    }));
    try {
      const res = await fetch('/api/plugins/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pluginId: plugin.id,
          toolName: plugin.toolName,
          customPlugin: plugin.isCustom ? plugin : undefined,
        }),
      });
      const data = await res.json();
      setTestResults((prev) => ({
        ...prev,
        [plugin.id]: {
          status: data.ok ? 'ok' : 'error',
          summary: data.summary || data.error || (data.ok ? 'Connected' : 'Failed'),
          durationMs: data.durationMs,
        },
      }));
    } catch (err: any) {
      setTestResults((prev) => ({
        ...prev,
        [plugin.id]: {
          status: 'error',
          summary: err?.message || 'Network error',
        },
      }));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-zinc-950/35 dark:bg-black/70 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl h-[86vh] max-h-[820px] flex flex-col rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-900 dark:text-zinc-100 shrink-0">
              <Plug className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 tracking-tight truncate">
                Plugins & Connectors
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                Connect live tools, skills, and custom actions. Type <span className="font-mono text-zinc-800 dark:text-zinc-200">@</span> in chat to invoke a plugin directly.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
            aria-label="Close Plugins"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs & Search */}
        <div className="px-5 sm:px-6 py-3 border-b border-zinc-200/80 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-zinc-50/70 dark:bg-zinc-900/40">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-200/60 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 overflow-x-auto">
            {(
              [
                { id: 'discover', label: 'Discover' },
                { id: 'installed', label: `Installed (${enabledCount})` },
                { id: 'custom', label: 'Custom Connectors' },
                { id: 'activity', label: 'Activity Log' },
              ] as Array<{ id: ModalTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  activeTab === tab.id
                    ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {(activeTab === 'discover' || activeTab === 'installed') && (
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search plugins or @handles..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
              />
            </div>
          )}
        </div>

        {/* Category Filters (Discover tab) */}
        {activeTab === 'discover' && (
          <div className="px-5 sm:px-6 py-2.5 border-b border-zinc-200/70 dark:border-zinc-800/70 flex items-center gap-1.5 overflow-x-auto shrink-0">
            {PLUGIN_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5">
          {/* DISCOVER & INSTALLED TABS */}
          {(activeTab === 'discover' || activeTab === 'installed') && (
            <>
              {filteredPlugins.length === 0 ? (
                <div className="py-16 text-center space-y-2">
                  <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                    {activeTab === 'installed' ? 'No plugins enabled yet' : 'No matching plugins found'}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {activeTab === 'installed'
                      ? 'Switch to Discover to turn on built-in tools or create a custom connector.'
                      : 'Try clearing your search or choosing another category.'}
                  </p>
                  {activeTab === 'installed' && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('discover')}
                      className="mt-3 px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
                    >
                      Browse Plugins
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredPlugins.map((plugin) => {
                    const userState = pluginState[plugin.id] || {
                      enabled: plugin.defaultEnabled,
                      permissionMode: 'auto' as PluginPermissionMode,
                    };
                    const testResult = testResults[plugin.id];
                    const canTest = plugin.id !== 'web-search' && plugin.connectorType !== 'skill';

                    return (
                      <div
                        key={plugin.id}
                        className="flex flex-col p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 transition-colors hover:border-zinc-300 dark:hover:border-zinc-700"
                      >
                        {/* Top row: Icon + Title + Toggle */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-800 dark:text-zinc-200 shrink-0">
                              <PluginIcon name={plugin.iconName} className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                {plugin.name}
                              </h3>
                              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 flex-wrap mt-0.5">
                                <span className="font-mono">@{plugin.shortHandle}</span>
                                <span aria-hidden="true">·</span>
                                <span>{plugin.developer}</span>
                                {plugin.connectorType !== 'builtin' && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                      {plugin.connectorType === 'http_action' ? 'HTTP Action' : 'Skill'}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            role="switch"
                            aria-checked={userState.enabled}
                            aria-label={`${userState.enabled ? 'Disable' : 'Enable'} ${plugin.name}`}
                            onClick={() => onTogglePlugin(plugin.id, !userState.enabled)}
                            className={`relative w-10 h-5.5 rounded-full transition-colors shrink-0 cursor-pointer ${
                              userState.enabled
                                ? 'bg-zinc-900 dark:bg-white'
                                : 'bg-zinc-300 dark:bg-zinc-700'
                            }`}
                          >
                            <span
                              className={`block w-4 h-4 rounded-full bg-white dark:bg-zinc-950 transition-transform duration-150 ${
                                userState.enabled ? 'translate-x-5' : 'translate-x-0.5'
                              }`}
                            />
                          </button>
                        </div>

                        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-3 leading-relaxed flex-1">
                          {plugin.description}
                        </p>

                        {/* Unboxed capability metadata */}
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-3 flex items-center gap-1.5 flex-wrap">
                          {plugin.capabilities.map((cap, idx) => (
                            <React.Fragment key={cap}>
                              {idx > 0 && <span aria-hidden="true">·</span>}
                              <span>{cap}</span>
                            </React.Fragment>
                          ))}
                        </div>

                        {/* Live test status */}
                        {testResult && (
                          <div
                            className={`mt-3 text-[11px] flex items-center gap-1.5 ${
                              testResult.status === 'ok'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : testResult.status === 'error'
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-zinc-500 dark:text-zinc-400'
                            }`}
                          >
                            {testResult.status === 'testing' ? (
                              <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                            ) : testResult.status === 'ok' ? (
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                            ) : (
                              <XCircle className="w-3 h-3 shrink-0" />
                            )}
                            <span className="truncate">{testResult.summary}</span>
                            {typeof testResult.durationMs === 'number' && (
                              <span className="font-mono tabular-nums opacity-75 shrink-0">
                                ({testResult.durationMs}ms)
                              </span>
                            )}
                          </div>
                        )}

                        {/* Footer Controls */}
                        <div className="mt-4 pt-3 border-t border-zinc-200/70 dark:border-zinc-800 flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            {userState.enabled && canTest && (
                              <label className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                                <select
                                  value={userState.permissionMode}
                                  onChange={(e) =>
                                    onChangePermission(
                                      plugin.id,
                                      e.target.value as PluginPermissionMode
                                    )
                                  }
                                  className="bg-transparent text-zinc-800 dark:text-zinc-200 font-medium focus:outline-none cursor-pointer"
                                  aria-label={`Permission mode for ${plugin.name}`}
                                >
                                  <option value="auto" className="bg-white dark:bg-zinc-900">
                                    Auto run
                                  </option>
                                  <option value="ask" className="bg-white dark:bg-zinc-900">
                                    Ask first
                                  </option>
                                </select>
                              </label>
                            )}
                            {plugin.isCustom && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEditCustom(plugin)}
                                  className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                                  title="Edit connector"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteCustomPlugin(plugin.id)}
                                  className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                                  title="Delete connector"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {canTest && (
                              <button
                                type="button"
                                onClick={() => handleTestPlugin(plugin)}
                                disabled={testResult?.status === 'testing'}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                              >
                                <Play className="w-3 h-3" />
                                <span>Test</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (!userState.enabled) onTogglePlugin(plugin.id, true);
                                onTryPrompt(
                                  plugin.id,
                                  plugin.examplePrompts[0] || `Use @${plugin.shortHandle}`
                                );
                              }}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-[11px] font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <span>Try</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* CUSTOM CONNECTORS TAB */}
          {activeTab === 'custom' && (
            <div className="max-w-3xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    {editingId ? 'Edit Custom Connector' : 'Add Custom Connector'}
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Build a prompt skill plugin (like Claude Skills) or connect a public HTTP API action (like ChatGPT Actions).
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowImportDrawer((prev) => !prev)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import JSON</span>
                  </button>
                  {customPlugins.length > 0 && (
                    <button
                      type="button"
                      onClick={handleExportCustomPlugins}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export</span>
                    </button>
                  )}
                </div>
              </div>

              {showImportDrawer && (
                <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 space-y-3">
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Paste Plugin Manifest JSON
                  </div>
                  <textarea
                    value={importJson}
                    onChange={(e) => setImportJson(e.target.value)}
                    rows={5}
                    placeholder={`{\n  "name": "Company Glossary",\n  "shortHandle": "glossary",\n  "description": "Applies internal writing rules",\n  "skillInstruction": "Always write in concise active voice..."\n}`}
                    className="w-full p-3 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-400"
                  />
                  {importError && (
                    <div className="text-xs text-rose-600 dark:text-rose-400">{importError}</div>
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowImportDrawer(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleImportManifest}
                      className="px-3 py-1.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
                    >
                      Import Connector
                    </button>
                  </div>
                </div>
              )}

              <form
                onSubmit={handleSaveForm}
                className="p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-4"
              >
                {/* Connector Type Switch */}
                <div className="inline-flex p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setConnectorType('skill')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      connectorType === 'skill'
                        ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    Prompt Skill Plugin
                  </button>
                  <button
                    type="button"
                    onClick={() => setConnectorType('http_action')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      connectorType === 'http_action'
                        ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    HTTP Action / API
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Plugin Name
                    </label>
                    <input
                      type="text"
                      value={formName}
                      onChange={(e) => {
                        setFormName(e.target.value);
                        if (!editingId && !formHandle) {
                          setFormHandle(sanitizeHandle(e.target.value));
                        }
                      }}
                      placeholder="e.g. SEO Strategist"
                      className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      @Mention Handle
                    </label>
                    <input
                      type="text"
                      value={formHandle}
                      onChange={(e) => setFormHandle(sanitizeHandle(e.target.value))}
                      placeholder="seo-strategist"
                      className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Briefly explain when Karla should use this plugin"
                    className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-400"
                  />
                </div>

                {connectorType === 'skill' ? (
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Skill Instructions
                    </label>
                    <textarea
                      value={formSkillInstruction}
                      onChange={(e) => setFormSkillInstruction(e.target.value)}
                      rows={4}
                      placeholder="Give Karla specialized domain expertise, formatting rules, checklists, or output guidelines whenever this plugin is enabled..."
                      className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-400"
                    />
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                          Method
                        </label>
                        <select
                          value={formMethod}
                          onChange={(e) => setFormMethod(e.target.value as 'GET' | 'POST')}
                          className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none"
                        >
                          <option value="GET">GET</option>
                          <option value="POST">POST</option>
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                          Public Endpoint URL
                        </label>
                        <input
                          type="url"
                          value={formEndpointUrl}
                          onChange={(e) => setFormEndpointUrl(e.target.value)}
                          placeholder="https://api.example.com/search"
                          className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-400"
                        />
                      </div>
                    </div>

                    {formMethod === 'GET' ? (
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                          Query Parameter Name
                        </label>
                        <input
                          type="text"
                          value={formQueryParam}
                          onChange={(e) => setFormQueryParam(e.target.value)}
                          placeholder="q"
                          className="w-full sm:w-48 px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none"
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                          JSON Body Template <span className="text-zinc-400 font-normal">(use {'{{query}}'})</span>
                        </label>
                        <textarea
                          value={formBodyTemplate}
                          onChange={(e) => setFormBodyTemplate(e.target.value)}
                          rows={2}
                          className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none"
                        />
                      </div>
                    )}

                    {/* Custom Headers */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                          Optional Request Headers
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setFormHeaders((prev) => [...prev, { key: '', value: '' }])
                          }
                          className="flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add header</span>
                        </button>
                      </div>
                      {formHeaders.map((header, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={header.key}
                            onChange={(e) =>
                              setFormHeaders((prev) =>
                                prev.map((h, i) => (i === idx ? { ...h, key: e.target.value } : h))
                              )
                            }
                            placeholder="Header-Name"
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-900 dark:text-zinc-100"
                          />
                          <input
                            type="text"
                            value={header.value}
                            onChange={(e) =>
                              setFormHeaders((prev) =>
                                prev.map((h, i) => (i === idx ? { ...h, value: e.target.value } : h))
                              )
                            }
                            placeholder="Value"
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-900 dark:text-zinc-100"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setFormHeaders((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1.5 text-zinc-400 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Only public http/https URLs are allowed. Private network and local addresses are blocked automatically on the server.
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Example Prompt <span className="text-zinc-400 font-normal">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={formExamplePrompt}
                    onChange={(e) => setFormExamplePrompt(e.target.value)}
                    placeholder={`Use @${formHandle || 'plugin'} to analyze this topic`}
                    className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-400"
                  />
                </div>

                {formError && (
                  <div className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                    {formError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200/70 dark:border-zinc-800">
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="px-4 py-2 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    {editingId ? 'Save Changes' : 'Create & Enable Plugin'}
                  </button>
                </div>
              </form>

              {customPlugins.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Your Custom Connectors ({customPlugins.length})
                  </div>
                  <div className="divide-y divide-zinc-200 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50">
                    {customPlugins.map((cp) => (
                      <div
                        key={cp.id}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                            {cp.name}{' '}
                            <span className="font-mono font-normal text-zinc-500">
                              @{cp.shortHandle}
                            </span>
                          </div>
                          <div className="text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                            {cp.connectorType === 'http_action' ? 'HTTP Action' : 'Skill'} · {cp.description}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditCustom(cp)}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCustomPlugin(cp.id)}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ACTIVITY LOG TAB */}
          {activeTab === 'activity' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Recent Tool Activity
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    History of plugin calls executed in your conversations.
                  </p>
                </div>
                {activityLog.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearActivity}
                    className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    Clear Log
                  </button>
                )}
              </div>

              {activityLog.length === 0 ? (
                <div className="py-16 text-center space-y-1.5 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl">
                  <Clock className="w-5 h-5 text-zinc-400 mx-auto" />
                  <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    No plugin calls yet
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Ask Karla about weather, math, Wikipedia, stocks, GitHub, or type @ to invoke a plugin.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-zinc-50 dark:bg-zinc-900/70 text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800">
                      <tr>
                        <th className="py-2.5 px-3 font-medium">Plugin</th>
                        <th className="py-2.5 px-3 font-medium">Result</th>
                        <th className="py-2.5 px-3 font-medium">Status</th>
                        <th className="py-2.5 px-3 font-medium text-right">Time</th>
                        <th className="py-2.5 px-3 font-medium text-right">Link</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200/80 dark:divide-zinc-800">
                      {activityLog.map((entry) => {
                        const safeLink = isSafeHttpUrl(entry.sourceUrl) ? entry.sourceUrl : undefined;
                        return (
                          <tr
                            key={entry.id}
                            className="hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40"
                          >
                            <td className="py-2.5 px-3">
                              <div className="font-medium text-zinc-900 dark:text-zinc-100">
                                {entry.pluginName}
                              </div>
                              <div className="text-[11px] font-mono text-zinc-500 truncate max-w-[180px]">
                                {entry.argsPreview}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-300 max-w-[260px] truncate">
                              {entry.resultSummary || '—'}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={
                                  entry.status === 'completed'
                                    ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                    : entry.status === 'denied'
                                    ? 'text-amber-700 dark:text-amber-400 font-medium'
                                    : 'text-rose-600 dark:text-rose-400 font-medium'
                                }
                              >
                                {entry.status === 'completed'
                                  ? 'Success'
                                  : entry.status === 'denied'
                                  ? 'Denied'
                                  : 'Error'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                              {typeof entry.durationMs === 'number' ? `${entry.durationMs}ms` : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              {safeLink ? (
                                <a
                                  href={safeLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center justify-end text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                                  title="Open source"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              ) : (
                                <span className="text-zinc-300 dark:text-zinc-700">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
