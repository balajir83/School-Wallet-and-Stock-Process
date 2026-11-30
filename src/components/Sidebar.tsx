import React from 'react';
import {
  BarChart3,
  Boxes,
  Building2,
  FileSpreadsheet,
  GraduationCap,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Wallet,
  Workflow,
  X,
} from 'lucide-react';
import { AppView, RoleMode } from '../types/chalo';

interface SidebarProps {
  role: RoleMode;
  activeView: AppView;
  onChangeRole: (role: RoleMode) => void;
  onChangeView: (view: AppView) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  role,
  activeView,
  onChangeRole,
  onChangeView,
  mobileOpen,
  onCloseMobile,
}) => {
  const roleItems: {
    id: RoleMode;
    label: string;
    scope: string;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      id: 'management',
      label: 'Management',
      scope: 'All 5 Branches',
      icon: <BarChart3 className="w-4 h-4" />,
      accent: 'from-sky-400 to-cyan-400',
    },
    {
      id: 'principal',
      label: 'Principal',
      scope: 'Branch-Wise View',
      icon: <Building2 className="w-4 h-4" />,
      accent: 'from-violet-400 to-fuchsia-400',
    },
    {
      id: 'student',
      label: 'Student Counter',
      scope: 'QR & Cash Collection',
      icon: <GraduationCap className="w-4 h-4" />,
      accent: 'from-emerald-400 to-teal-400',
    },
  ];

  const moduleItems: {
    id: AppView;
    label: string;
    scope: string;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      id: 'chalo-process',
      label: 'Chalo Process',
      scope: 'End-to-End Flow',
      icon: <Workflow className="w-4 h-4" />,
      accent: 'from-sky-400 to-indigo-500',
    },
    {
      id: 'stock-tracking',
      label: 'Stock Tracking',
      scope: 'In Hand & Movements',
      icon: <Boxes className="w-4 h-4" />,
      accent: 'from-violet-400 to-purple-500',
    },
    {
      id: 'wallet-recharge',
      label: 'Wallet Recharge',
      scope: 'Online & Cash Top-Up',
      icon: <Wallet className="w-4 h-4" />,
      accent: 'from-cyan-400 to-teal-500',
    },
    {
      id: 'mobile-app',
      label: 'Mobile App Web',
      scope: 'Parent Balance & History',
      icon: <Smartphone className="w-4 h-4" />,
      accent: 'from-emerald-400 to-sky-500',
    },
    {
      id: 'refunds',
      label: 'Refunds & Approval',
      scope: 'Admin Entry → Approval',
      icon: <RotateCcw className="w-4 h-4" />,
      accent: 'from-rose-400 to-orange-500',
    },
    {
      id: 'reports',
      label: 'Chalo Reports',
      scope: '5 Audit Registers',
      icon: <FileSpreadsheet className="w-4 h-4" />,
      accent: 'from-amber-400 to-orange-500',
    },
  ];

  const navContent = (
    <div className="flex flex-col h-full bg-[#092C44] text-slate-100 w-64 shrink-0">
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <svg
            viewBox="0 0 36 36"
            className="w-8 h-8 shrink-0"
            aria-hidden="true"
          >
            <rect width="36" height="36" rx="9" fill="#00A8E8" />
            <path
              d="M10 18.5C10 13.8 13.8 10 18.5 10C21.8 10 24.6 11.8 26 14.5L22.3 16.3C21.5 14.8 20.1 13.9 18.5 13.9C16 13.9 14.1 15.9 14.1 18.5C14.1 21.1 16 23.1 18.5 23.1C20.2 23.1 21.6 22.1 22.3 20.6L26 22.4C24.6 25.1 21.8 27 18.5 27C13.8 27 10 23.2 10 18.5Z"
              fill="#FFFFFF"
            />
          </svg>
          <span className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap">
            ChaloSchools
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Role Views + Chalo Modules */}
      <div className="p-4 space-y-5 flex-1 overflow-y-auto">
        <div>
          <p className="px-2 mb-2 text-xs font-semibold text-sky-300/80">
            Role Dashboards
          </p>
          <div className="space-y-1">
            {roleItems.map((item) => {
              const isSelected =
                activeView === 'dashboard' && role === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onChangeRole(item.id);
                    onChangeView('dashboard');
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-colors ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <span
                    className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected
                        ? `bg-gradient-to-br ${item.accent} text-white`
                        : 'bg-white/10 text-sky-200'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold leading-tight whitespace-nowrap truncate">
                      {item.label}
                    </p>
                    <p
                      className={`text-[11px] leading-tight mt-0.5 whitespace-nowrap truncate ${
                        isSelected ? 'text-slate-500' : 'text-slate-400'
                      }`}
                    >
                      {item.scope}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="px-2 mb-2 text-xs font-semibold text-sky-300/80">
            Chalo Operations
          </p>
          <div className="space-y-1">
            {moduleItems.map((item) => {
              const isSelected = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onChangeView(item.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-colors ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <span
                    className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected
                        ? `bg-gradient-to-br ${item.accent} text-white`
                        : 'bg-white/10 text-sky-200'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold leading-tight whitespace-nowrap truncate">
                      {item.label}
                    </p>
                    <p
                      className={`text-[11px] leading-tight mt-0.5 whitespace-nowrap truncate ${
                        isSelected ? 'text-slate-500' : 'text-slate-400'
                      }`}
                    >
                      {item.scope}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Governance Note */}
      <div className="p-4 border-t border-white/10">
        <div className="rounded-xl bg-white/5 p-3 text-xs text-slate-300 space-y-1">
          <p className="font-semibold text-white flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            Wallet &amp; Stock Rules
          </p>
          <p className="text-[11px] leading-relaxed text-slate-300/90">
            Selling price ≥ purchase price · Class ceilings enforced · Operator name saved per entry.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{navContent}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 flex h-full">{navContent}</div>
        </div>
      )}
    </>
  );
};
