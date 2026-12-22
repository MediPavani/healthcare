import React from 'react';
import { Menu } from 'lucide-react';
import { NavSection } from '../ml/types';

interface TopBarProps {
  activeSection: NavSection;
  onOpenMobileMenu: () => void;
  onNavigate: (section: NavSection) => void;
  uploadedCount: number;
  modelsTrained: boolean;
}

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Overview Dashboard',
  upload: 'Upload Datasets',
  train: 'Train Models',
  accuracy: 'Model Accuracy Comparison',
  federated: 'Federated Learning & Global Model',
  analytics: 'Dataset Clinical Analytics',
  predict: 'Early Disease Prediction',
  reports: 'Patient Reports',
  about: 'About Project',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onOpenMobileMenu,
  onNavigate,
  uploadedCount,
  modelsTrained,
}) => {
  const getPrimaryAction = () => {
    if (uploadedCount < 2 && activeSection !== 'upload') {
      return {
        label: 'Upload Datasets',
        target: 'upload' as NavSection,
      };
    }
    if (uploadedCount >= 2 && !modelsTrained && activeSection !== 'train') {
      return {
        label: 'Train Models',
        target: 'train' as NavSection,
      };
    }
    if (modelsTrained && activeSection !== 'predict') {
      return {
        label: 'Predict Disease',
        target: 'predict' as NavSection,
      };
    }
    return null;
  };

  const action = getPrimaryAction();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-blue-100">
      <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-cyan-500 to-indigo-600" />
      <div className="px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-blue-700 rounded-lg hover:bg-blue-50"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-blue-700 font-medium hidden sm:inline whitespace-nowrap">
              Federated Healthcare Analytics
            </span>
            <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
              /
            </span>
            <h1 className="font-display font-bold text-slate-900 truncate">
              {SECTION_TITLES[activeSection]}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {action && (
            <button
              type="button"
              onClick={() => onNavigate(action.target)}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-lg shadow-xs transition-all whitespace-nowrap shrink-0"
            >
              {action.label}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
