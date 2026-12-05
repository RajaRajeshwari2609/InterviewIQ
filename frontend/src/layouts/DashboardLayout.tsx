import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Compass,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Moon,
  Plus,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Logo } from '../components/ui/Logo';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/resume', label: 'Resume Analysis', icon: FileText },
  { to: '/interviews/new', label: 'Mock Interviews', icon: Mic },
  { to: '/history', label: 'Interview History', icon: History },
  { to: '/analytics', label: 'Performance Analytics', icon: BarChart3 },
  { to: '/roadmap', label: 'Improvement Roadmap', icon: Compass },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const DashboardLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-accent-soft text-accent-primary'
                  : 'text-ink-secondary hover:text-ink-primary hover:bg-canvas'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-surface border-r border-border-subtle">
        <div className="h-16 px-5 flex items-center border-b border-border-subtle">
          <Link to="/dashboard">
            <Logo size="sm" />
          </Link>
        </div>

        <div className="px-4 pt-4">
          <Button
            className="w-full"
            size="md"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => navigate('/interviews/new')}
          >
            Start Interview
          </Button>
        </div>

        {renderLinks()}

        <div className="p-3 border-t border-border-subtle space-y-2">
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-canvas">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink-primary truncate">{user?.name}</p>
              <p className="text-[11px] text-ink-secondary truncate">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 rounded-md text-ink-secondary hover:text-ink-primary hover:bg-surface transition-colors"
              aria-label="Toggle theme"
              title="Toggle theme"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-ink-secondary hover:text-status-error hover:bg-red-50/70 dark:hover:bg-red-950/30 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-900/40"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative w-72 max-w-[85vw] h-full bg-surface border-r border-border-subtle flex flex-col z-10"
            >
              <div className="h-16 px-4 flex items-center justify-between border-b border-border-subtle">
                <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                  <Logo size="sm" />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="p-2 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-canvas"
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="px-4 pt-4">
                <Button
                  className="w-full"
                  icon={<Plus className="h-4 w-4" />}
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/interviews/new');
                  }}
                >
                  Start Interview
                </Button>
              </div>
              {renderLinks(() => setMobileOpen(false))}
              <div className="p-3 border-t border-border-subtle space-y-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-ink-secondary hover:text-status-error hover:bg-red-50/70 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign out</span>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-surface/90 backdrop-blur border-b border-border-subtle px-4 sm:px-6 flex items-center justify-between lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="p-2 -ml-2 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-canvas"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Logo size="sm" />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-canvas"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <Button size="sm" onClick={() => navigate('/interviews/new')}>
              Practice
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
