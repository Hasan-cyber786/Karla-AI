import React, { useState } from 'react';
import {
  X,
  Search,
  Sparkles,
  Code2,
  Layers,
  Brain,
  FileText,
  Bug,
  ArrowRight,
  Bot,
  Database,
  Wand2,
  Plug,
  ShieldCheck,
  GitBranch,
  Gauge,
  Scale,
  Compass,
  Workflow,
  CheckSquare,
  Rocket,
  PenTool,
  GraduationCap,
} from 'lucide-react';
import { PromptTemplate } from '../types/chat';
import { PROMPT_TEMPLATES } from '../lib/storage';

interface PromptTemplatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (template: PromptTemplate) => void;
}

export const PromptTemplatesModal: React.FC<PromptTemplatesModalProps> = ({
  isOpen,
  onClose,
  onSelectTemplate,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  const categories = ['All', 'AI & Agents', 'Coding', 'Reasoning', 'Productivity', 'Writing', 'Learning'];

  const filtered = PROMPT_TEMPLATES.filter((tpl) => {
    const matchesCategory = activeCategory === 'All' || tpl.category === activeCategory;
    const matchesSearch =
      tpl.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tpl.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tpl.prompt.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getIcon = (name: string) => {
    switch (name) {
      case 'Code2':
        return <Code2 className="w-5 h-5 text-zinc-800 dark:text-zinc-200" />;
      case 'Layers':
        return <Layers className="w-5 h-5 text-zinc-700 dark:text-zinc-300" />;
      case 'Brain':
        return <Brain className="w-5 h-5 text-purple-600 dark:text-purple-400" />;
      case 'FileText':
        return <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
      case 'Bug':
        return <Bug className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
      case 'Bot':
        return <Bot className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />;
      case 'Database':
        return <Database className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />;
      case 'Wand2':
        return <Wand2 className="w-5 h-5 text-violet-600 dark:text-violet-400" />;
      case 'Plug':
        return <Plug className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
      case 'ShieldCheck':
        return <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400" />;
      case 'GitBranch':
        return <GitBranch className="w-5 h-5 text-sky-600 dark:text-sky-400" />;
      case 'Gauge':
        return <Gauge className="w-5 h-5 text-orange-600 dark:text-orange-400" />;
      case 'Scale':
        return <Scale className="w-5 h-5 text-blue-600 dark:text-blue-400" />;
      case 'Compass':
        return <Compass className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />;
      case 'Workflow':
        return <Workflow className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
      case 'CheckSquare':
        return <CheckSquare className="w-5 h-5 text-zinc-700 dark:text-zinc-300" />;
      case 'Rocket':
        return <Rocket className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
      case 'PenTool':
        return <PenTool className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
      case 'GraduationCap':
        return <GraduationCap className="w-5 h-5 text-sky-600 dark:text-sky-400" />;
      default:
        return <Sparkles className="w-5 h-5 text-zinc-800 dark:text-zinc-200" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/35 dark:bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl max-h-[85vh] flex flex-col bg-gradient-to-b from-white via-zinc-50 to-zinc-100 dark:from-zinc-900 dark:via-zinc-950 dark:to-black border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-zinc-900 dark:text-white">Prompt Template Library</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                {PROMPT_TEMPLATES.length} modern prompts built for AI agents, engineering, strategy & daily work
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Categories */}
        <div className="p-6 pb-2 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
            <input
              type="text"
              placeholder="Search AI agents, RAG, coding, automation, strategy..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-500 focus:ring-1 focus:ring-zinc-900 dark:focus:ring-zinc-500 transition-all shadow-xs"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-xs'
                    : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Templates List */}
        <div className="flex-1 overflow-y-auto px-6 py-3 space-y-3">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-zinc-500 dark:text-zinc-400 text-sm">
              No prompt templates found matching your search.
            </div>
          ) : (
            filtered.map((tpl) => (
              <div
                key={tpl.id}
                onClick={() => {
                  onSelectTemplate(tpl);
                  onClose();
                }}
                className="group p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/85 dark:bg-zinc-900/70 hover:bg-white dark:hover:bg-zinc-900 hover:border-zinc-400 dark:hover:border-zinc-600 transition-all cursor-pointer shadow-xs"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shrink-0">
                      {getIcon(tpl.iconName)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 group-hover:text-black dark:group-hover:text-white transition-colors">
                          {tpl.title}
                        </h4>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                          {tpl.category}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{tpl.description}</p>
                      <div className="mt-2.5 p-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 font-mono text-[11px] text-zinc-600 dark:text-zinc-400 line-clamp-2">
                        {tpl.prompt}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 p-2 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 opacity-0 group-hover:opacity-100 transition-all">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
