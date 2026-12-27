import React from 'react';
import {
  Globe,
  FileCode,
  BookOpen,
  GraduationCap,
  Calculator,
  CloudSun,
  Coins,
  Clock,
  Github,
  Newspaper,
  BookText,
  Braces,
  Plug,
  Sparkles,
  Webhook,
} from 'lucide-react';
import type { PluginDefinition } from '../types/plugins';

interface PluginIconProps {
  name?: PluginDefinition['iconName'];
  className?: string;
}

export const PluginIcon: React.FC<PluginIconProps> = ({ name, className = 'w-4 h-4' }) => {
  switch (name) {
    case 'Globe':
      return <Globe className={className} />;
    case 'FileCode':
      return <FileCode className={className} />;
    case 'BookOpen':
      return <BookOpen className={className} />;
    case 'GraduationCap':
      return <GraduationCap className={className} />;
    case 'Calculator':
      return <Calculator className={className} />;
    case 'CloudSun':
      return <CloudSun className={className} />;
    case 'Coins':
      return <Coins className={className} />;
    case 'Clock':
      return <Clock className={className} />;
    case 'Github':
      return <Github className={className} />;
    case 'Newspaper':
      return <Newspaper className={className} />;
    case 'BookText':
      return <BookText className={className} />;
    case 'Braces':
      return <Braces className={className} />;
    case 'Sparkles':
      return <Sparkles className={className} />;
    case 'Webhook':
      return <Webhook className={className} />;
    default:
      return <Plug className={className} />;
  }
};
