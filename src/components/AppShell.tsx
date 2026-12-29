import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Eye,
  FileSearch,
  Home,
  Laptop,
  Lock,
  LogOut,
  Menu,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppView } from '../types';

interface NavItem {
  label: string;
  view: AppView;
  icon: React.FC<{ className?: string }>;
}

export const AppShell: React.FC<{ children: React.ReactNode; title: string; breadcrumb: string }> = ({
  children,
  title,
  breadcrumb,
}) => {
  const { currentUser, view, navigate, logout, loginDemoRole, isDemoMode } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!currentUser) return <>{children}</>;

  const navItems: NavItem[] =
    currentUser.role === 'admin'
      ? [
          { label: 'Overview & Analytics', view: 'admin_overview', icon: BarChart3 },
          { label: 'Candidates & IDs', view: 'admin_candidates', icon: Users },
          { label: 'Exams & Questions', view: 'admin_exams', icon: BookOpen },
          { label: 'Proctoring Queue', view: 'admin_proctoring', icon: Eye },
          { label: 'Certificates', view: 'admin_certificates', icon: Award },
          { label: 'Audit Log', view: 'admin_audit', icon: FileSearch },
        ]
      : currentUser.role === 'examiner'
        ? [
            { label: 'Submissions', view: 'examiner_submissions', icon: ClipboardCheck },
            { label: 'Proctoring Review', view: 'examiner_proctoring', icon: Eye },
            { label: 'Verify Certificate', view: 'verify_public', icon: Award },
          ]
        : [
            { label: 'Dashboard', view: 'dashboard', icon: Home },
            { label: 'Identity Verification', view: 'identity', icon: UserCheck },
            { label: 'System Check', view: 'system_check', icon: Laptop },
            { label: 'Examination', view: 'exam_instructions', icon: BookOpen },
            { label: 'Results', view: 'results', icon: ClipboardCheck },
            { label: 'Certificates', view: 'certificates', icon: Award },
            { label: 'Privacy & Data', view: 'privacy', icon: Lock },
          ];

  const handleNav = (next: AppView) => {
    navigate(next);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-6 border-b border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={() => handleNav('landing')}
            className="font-display text-lg font-bold tracking-tight text-[#0f2042]"
          >
            SkillCertify
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-slate-500 hover:text-slate-900"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-4 flex-1 overflow-y-auto">
          <p className="px-2 pb-2 text-xs font-medium text-slate-500 capitalize">
            {currentUser.role} portal
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = view === item.view || (item.view === 'exam_instructions' && view === 'exam_live');
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => handleNav(item.view)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors text-left ${
                    active
                      ? 'bg-[#0f2042] text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-[#0f2042]'
                  }`}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Quick Role Switcher for Evaluators */}
          <div className="mt-8 pt-5 border-t border-slate-200 px-2">
            <p className="text-xs font-medium text-slate-500 mb-2">Switch Demo Role</p>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg">
              {(['candidate', 'examiner', 'admin'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    loginDemoRole(r);
                    setSidebarOpen(false);
                  }}
                  className={`py-1.5 text-[11px] font-medium rounded-md capitalize transition-colors ${
                    currentUser.role === r && currentUser.isDemo
                      ? 'bg-white text-[#0f2042] shadow-sm'
                      : 'text-slate-600 hover:text-[#0f2042]'
                  }`}
                >
                  {r === 'candidate' ? 'Cand.' : r === 'examiner' ? 'Exam.' : 'Admin'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-200">
          <div className="flex items-center gap-3 mb-3">
            {currentUser.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.displayName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover bg-slate-100 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-display font-semibold text-sm flex items-center justify-center shrink-0">
                {currentUser.displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-900 truncate">
                {currentUser.displayName}
              </p>
              <p className="text-xs text-slate-500 truncate">{currentUser.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">{breadcrumb}</p>
              <h1 className="font-display text-lg font-semibold text-[#0f2042] truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-700" />
              {isDemoMode ? 'Demo Workspace (local storage)' : 'Firebase Connected'}
            </span>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
