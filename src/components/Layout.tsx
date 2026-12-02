import React, { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';
import { useRegistry } from '../context/RegistryContext';
import { AppPage } from '../types/registry';

const ADMIN_NAV_ITEMS: {
  page: AppPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { page: 'admin-dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
  { page: 'student-management', label: 'Student Management', icon: Users },
  { page: 'group-management', label: 'Group Management', icon: Layers },
  { page: 'reports', label: 'Reports', icon: BarChart3 },
];

const PAGE_TITLES: Record<AppPage, string> = {
  register: 'Student Registration',
  'student-dashboard': 'Student Dashboard',
  'admin-login': 'Admin Login',
  'admin-dashboard': 'Admin Dashboard',
  'student-management': 'Student Management',
  'group-management': 'Group Management',
  reports: 'Reports & Export',
};

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    currentPage,
    navigate,
    adminUser,
    logoutAdmin,
    schemaReady,
    dbError,
    refreshData,
  } = useRegistry();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdminWorkspace =
    Boolean(adminUser) &&
    (currentPage === 'admin-dashboard' ||
      currentPage === 'student-management' ||
      currentPage === 'group-management' ||
      currentPage === 'reports');

  const handleNavigate = (page: AppPage) => {
    navigate(page);
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    await logoutAdmin();
    setMobileMenuOpen(false);
  };

  const databaseNotice = (!schemaReady || dbError) && (
    <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 lg:px-8 py-2.5 text-xs text-amber-950">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-start sm:items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
          <span>{dbError || 'Database schema setup required in Supabase SQL Editor.'}</span>
        </div>
        <button
          type="button"
          onClick={() => void refreshData()}
          className="inline-flex items-center gap-1.5 font-medium text-amber-900 underline hover:text-amber-950 cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry Connection</span>
        </button>
      </div>
    </div>
  );

  if (isAdminWorkspace && adminUser) {
    return (
      <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-50 text-slate-900 flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
          <div className="h-16 px-6 flex items-center bg-blue-950 border-b border-blue-900">
            <button
              type="button"
              onClick={() => handleNavigate('admin-dashboard')}
              className="text-lg font-bold tracking-tight text-white hover:text-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              IT SECOND YEAR
            </button>
          </div>

          <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Admin Navigation">
            {ADMIN_NAV_ITEMS.map(({ page, label, icon: Icon }) => {
              const active = currentPage === page;
              return (
                <button
                  key={page}
                  type="button"
                  onClick={() => handleNavigate(page)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-blue-950 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200 space-y-3">
            <div className="text-xs text-slate-500 space-y-0.5">
              <div className="font-medium text-slate-900 truncate">{adminUser.fullName}</div>
              <div className="truncate">{adminUser.email}</div>
            </div>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => handleNavigate('register')}
                className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                Open Student Portal
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Admin Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative w-72 max-w-[85vw] bg-white h-full max-h-dvh overflow-y-auto flex flex-col border-r border-slate-200 z-10">
              <div className="h-16 px-5 flex items-center justify-between bg-blue-950 border-b border-blue-900 shrink-0">
                <span className="text-base sm:text-lg font-bold tracking-tight text-white">
                  IT SECOND YEAR
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 text-blue-100 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                {ADMIN_NAV_ITEMS.map(({ page, label, icon: Icon }) => {
                  const active = currentPage === page;
                  return (
                    <button
                      key={page}
                      type="button"
                      onClick={() => handleNavigate(page)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-950 text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-slate-200 space-y-2">
                <button
                  type="button"
                  onClick={() => handleNavigate('register')}
                  className="w-full text-left px-3 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-md cursor-pointer"
                >
                  Open Student Portal
                </button>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Admin Content */}
        <div className="flex-1 lg:pl-64 flex flex-col min-w-0 w-full overflow-x-hidden">
          <header className="min-h-16 bg-blue-950 text-white border-b border-blue-900 px-3 sm:px-8 py-2.5 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 -ml-1 text-blue-100 hover:text-white cursor-pointer shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-xs sm:text-sm text-blue-200 min-w-0">
                <span className="hidden sm:inline shrink-0">Admin Workspace</span>
                <span className="hidden sm:inline shrink-0" aria-hidden="true">/</span>
                <span className="font-semibold text-white break-words leading-tight">
                  {PAGE_TITLES[currentPage]}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleNavigate('register')}
                className="px-2.5 sm:px-4 py-2 text-[11px] sm:text-xs font-semibold text-blue-950 bg-white hover:bg-blue-50 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                New Registration
              </button>
            </div>
          </header>

          {databaseNotice}

          <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-10 sm:pb-12 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    );
  }

  // Public / Student Portal Shell
  return (
    <div className="min-h-screen w-full max-w-full bg-slate-50 text-slate-900 flex flex-col overflow-x-hidden">
      <header className="bg-blue-950 text-white border-b border-blue-900 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3 sm:gap-8">
          <button
            type="button"
            onClick={() => handleNavigate('register')}
            className="text-base sm:text-lg font-bold tracking-tight text-white hover:text-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            IT SECOND YEAR
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-blue-100">
            <button
              type="button"
              onClick={() => handleNavigate('register')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'register'
                  ? 'text-white underline underline-offset-8 decoration-2 decoration-white'
                  : 'hover:text-white'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('student-dashboard')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'student-dashboard'
                  ? 'text-white underline underline-offset-8 decoration-2 decoration-white'
                  : 'hover:text-white'
              }`}
            >
              Student Dashboard
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin-login')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'admin-login'
                  ? 'text-white underline underline-offset-8 decoration-2 decoration-white'
                  : 'hover:text-white'
              }`}
            >
              Admin Login
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleNavigate(adminUser ? 'admin-dashboard' : 'admin-login')
              }
              className="hidden sm:inline-flex px-4 py-2 text-xs font-semibold text-blue-950 bg-white hover:bg-blue-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {adminUser ? 'Admin Workspace' : 'Admin Portal'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 text-blue-100 hover:text-white cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-blue-900 bg-blue-950 px-4 py-3 space-y-1 max-h-[calc(100dvh-4rem)] overflow-y-auto">
            <button
              type="button"
              onClick={() => handleNavigate('register')}
              className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md cursor-pointer ${
                currentPage === 'register'
                  ? 'bg-blue-900 text-white'
                  : 'text-blue-100 hover:bg-blue-900/60 hover:text-white'
              }`}
            >
              Student Registration
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('student-dashboard')}
              className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md cursor-pointer ${
                currentPage === 'student-dashboard'
                  ? 'bg-blue-900 text-white'
                  : 'text-blue-100 hover:bg-blue-900/60 hover:text-white'
              }`}
            >
              Student Dashboard
            </button>
            <button
              type="button"
              onClick={() =>
                handleNavigate(adminUser ? 'admin-dashboard' : 'admin-login')
              }
              className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md cursor-pointer ${
                currentPage === 'admin-login'
                  ? 'bg-blue-900 text-white'
                  : 'text-blue-100 hover:bg-blue-900/60 hover:text-white'
              }`}
            >
              {adminUser ? 'Admin Workspace' : 'Admin Login'}
            </button>
          </div>
        )}
      </header>

      {databaseNotice}

      <main className="flex-1 min-w-0 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-10 pb-10 sm:pb-12">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 px-4 sm:px-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
          <span>IT SECOND YEAR · Groups A–G (Max 5 students per group)</span>
          <span>Supabase PostgreSQL Live Registry</span>
        </div>
      </footer>
    </div>
  );
}
