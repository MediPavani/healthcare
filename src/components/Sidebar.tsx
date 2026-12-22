import React from 'react';
import {
  Activity,
  BarChart3,
  Cpu,
  FileSpreadsheet,
  FileText,
  Info,
  LayoutDashboard,
  Network,
  Stethoscope,
  Target,
  X,
} from 'lucide-react';
import { NavSection } from '../ml/types';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  uploadedCount: number;
  modelsTrained: boolean;
  reportsCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, iconColor: 'text-sky-400' },
  { id: 'upload', label: 'Upload Datasets', icon: FileSpreadsheet, iconColor: 'text-cyan-400' },
  { id: 'train', label: 'Train Models', icon: Cpu, iconColor: 'text-violet-400' },
  { id: 'accuracy', label: 'Model Accuracy', icon: Target, iconColor: 'text-emerald-400' },
  { id: 'federated', label: 'Federated Learning', icon: Network, iconColor: 'text-blue-400' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, iconColor: 'text-amber-400' },
  { id: 'predict', label: 'Predict Disease', icon: Stethoscope, iconColor: 'text-rose-400' },
  { id: 'reports', label: 'Reports', icon: FileText, iconColor: 'text-teal-400' },
  { id: 'about', label: 'About Project', icon: Info, iconColor: 'text-indigo-300' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelect,
  uploadedCount,
  modelsTrained,
  reportsCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const getTrailingMeta = (id: NavSection): string | null => {
    if (id === 'upload') return `${uploadedCount}`;
    if (id === 'train') return modelsTrained ? 'Ready' : uploadedCount >= 2 ? 'Train' : 'Idle';
    if (id === 'reports' && reportsCount > 0) return String(reportsCount);
    return null;
  };

  const navContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-slate-900 via-blue-950 to-indigo-950 text-white border-r border-blue-900/60">
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-white shadow-sm">
            <Activity className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-white truncate">
              FedHealth AI
            </p>
            <p className="text-[11px] text-sky-300 truncate">
              Multi-Agent Analytics
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-slate-300 hover:text-white rounded-md"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const meta = getTrailingMeta(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-white' : item.iconColor
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {meta && (
                <span
                  className={`text-xs font-mono tabular-nums shrink-0 ${
                    isActive ? 'text-white font-semibold' : 'text-sky-300'
                  }`}
                >
                  {meta}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-3.5 border-t border-white/10 bg-black/20">
        <div className="text-xs text-slate-300 space-y-1.5">
          <div className="flex items-center justify-between">
            <span>Uploaded Datasets</span>
            <span className="font-mono tabular-nums font-semibold text-cyan-300">
              {uploadedCount} (min 2)
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Global FedAvg Model</span>
            <span
              className={`font-semibold ${
                modelsTrained ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              {modelsTrained ? 'Trained' : 'Not Trained'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{navContent}</aside>
        </div>
      )}
    </>
  );
};
