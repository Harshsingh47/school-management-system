'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  CalendarRange,
  ChevronDown,
  ChevronRight,
  GraduationCap,
  HelpCircle,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { AcademicSession } from '@/types/erp';

export interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  permission?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

interface DashboardLayoutProps {
  brandTitle: string;
  brandSubtitle: string;
  navGroups: NavGroup[];
  sessions?: AcademicSession[];
  onActivateSession?: (sessionId: string) => Promise<void>;
  recentActivityCount?: number;
  children: React.ReactNode;
}

const ROUTE_TITLES: Record<string, string> = {
  '/super-admin': 'Dashboard',
  '/super-admin/schools': 'Schools',
  '/super-admin/plans': 'Plans & Pricing',
  '/super-admin/audit': 'Audit Logs',
  '/school': 'Dashboard',
  '/school/users': 'Users & Roles',
  '/school/sessions': 'Academic Sessions',
  '/school/settings': 'School Settings',
  '/school/audit': 'Audit Logs',
};

export function DashboardLayout({
  brandTitle,
  brandSubtitle,
  navGroups,
  sessions,
  onActivateSession,
  children,
}: DashboardLayoutProps) {
  const { user, school, logout, hasPermission } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [sessionMenuOpen, setSessionMenuOpen] = useState(false);

  const topbarRef = useRef<HTMLDivElement>(null);

  const visibleGroups = useMemo(
    () =>
      navGroups
        .map((group) => ({
          ...group,
          items: group.items.filter(
            (item) => !item.permission || hasPermission(item.permission),
          ),
        }))
        .filter((group) => group.items.length > 0),
    [navGroups, hasPermission],
  );

  const flatVisibleItems = useMemo(
    () => visibleGroups.flatMap((g) => g.items),
    [visibleGroups],
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return flatVisibleItems;
    return flatVisibleItems.filter((item) =>
      item.label.toLowerCase().includes(q),
    );
  }, [flatVisibleItems, searchQuery]);

  const activeSession = useMemo(
    () => sessions?.find((s) => s.isActive),
    [sessions],
  );

  const breadcrumbs = useMemo(() => {
    const rootHref = user?.scope === 'PLATFORM' ? '/super-admin' : '/school';
    const rootLabel = user?.scope === 'PLATFORM' ? 'Platform' : 'School ERP';
    const currentLabel = ROUTE_TITLES[pathname] || 'Workspace';
    if (pathname === rootHref) {
      return [
        { label: rootLabel, href: rootHref },
        { label: 'Dashboard', href: rootHref },
      ];
    }
    return [
      { label: rootLabel, href: rootHref },
      { label: currentLabel, href: pathname },
    ];
  }, [pathname, user?.scope]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setProfileMenuOpen(false);
        setNotifOpen(false);
        setHelpOpen(false);
        setSessionMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (topbarRef.current && !topbarRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
        setNotifOpen(false);
        setHelpOpen(false);
        setSessionMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderSidebarNav = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed;
    return (
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {visibleGroups.map((group) => {
          const groupClosed = !isCollapsed && Boolean(collapsedGroups[group.id]);
          return (
            <div key={group.id} className="space-y-1">
              {!isCollapsed && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="w-full px-2.5 py-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#64748B] hover:text-[#172033] cursor-pointer"
                >
                  <span>{group.label}</span>
                  {groupClosed ? (
                    <ChevronRight className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>
              )}

              {!groupClosed && (
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => isMobile && setMobileOpen(false)}
                        title={isCollapsed ? item.label : undefined}
                        className={`group relative flex items-center ${
                          isCollapsed ? 'justify-center px-0' : 'px-2.5'
                        } h-9.5 rounded-[8px] text-[13px] font-medium transition-colors ${
                          active
                            ? 'bg-[#2563EB]/10 text-[#2563EB]'
                            : 'text-[#64748B] hover:bg-slate-100 hover:text-[#172033]'
                        }`}
                      >
                        <span
                          className={`shrink-0 ${
                            active
                              ? 'text-[#2563EB]'
                              : 'text-[#64748B] group-hover:text-[#172033]'
                          }`}
                        >
                          {item.icon}
                        </span>
                        {!isCollapsed && (
                          <span className="ml-2.5 truncate">{item.label}</span>
                        )}
                        {isCollapsed && (
                          <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-full ml-2.5 px-2.5 py-1 rounded-[6px] bg-[#172033] text-white text-[11px] font-medium whitespace-nowrap shadow-md z-50">
                            {item.label}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#172033] flex overflow-x-hidden">
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col shrink-0 bg-white border-r border-[#E2E8F0] transition-all duration-200 sticky top-0 h-screen ${
          collapsed ? 'w-[72px]' : 'w-[250px]'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 border-b border-[#E2E8F0] flex items-center ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <Link
            href={user?.scope === 'PLATFORM' ? '/super-admin' : '/school'}
            className="flex items-center gap-2.5 min-w-0"
          >
            <div className="h-9 w-9 rounded-[9px] bg-[#1E3A5F] text-white flex items-center justify-center shrink-0 shadow-xs">
              {user?.scope === 'PLATFORM' ? (
                <ShieldCheck className="h-4.5 w-4.5" />
              ) : (
                <GraduationCap className="h-4.5 w-4.5" />
              )}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-[#172033] truncate leading-tight">
                  {brandTitle}
                </p>
                <p className="text-[11px] text-[#64748B] truncate mt-0.5">
                  {brandSubtitle}
                </p>
              </div>
            )}
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-[7px] text-[#64748B] hover:text-[#172033] hover:bg-slate-100 cursor-pointer"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="pt-2.5 px-2 flex justify-center">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="p-1.5 rounded-[7px] text-[#64748B] hover:text-[#172033] hover:bg-slate-100 cursor-pointer"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {renderSidebarNav(false)}

        {/* Bottom User Profile */}
        <div className="p-3 border-t border-[#E2E8F0]">
          {collapsed ? (
            <button
              type="button"
              onClick={handleLogout}
              title={`Sign out (${user?.email || ''})`}
              className="w-full h-10 rounded-[8px] flex items-center justify-center text-[#64748B] hover:bg-slate-100 hover:text-[#DC2626] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          ) : (
            <div className="rounded-[9px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 space-y-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-[8px] bg-[#2563EB] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-[#172033] truncate">
                    {user?.fullName}
                  </p>
                  <p className="text-[11px] text-[#64748B] truncate">
                    {user?.roles[0]?.replace(/_/g, ' ') || 'User'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full h-8 rounded-[7px] border border-[#E2E8F0] bg-white text-[12px] font-medium text-[#172033] hover:bg-slate-100 hover:text-[#DC2626] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#172033]/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[260px] max-w-[85vw] bg-white h-full flex flex-col border-r border-[#E2E8F0]">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-[8px] bg-[#1E3A5F] text-white flex items-center justify-center shrink-0">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <span className="text-[14px] font-semibold truncate">
                  {brandTitle}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-[7px] text-[#64748B] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderSidebarNav(true)}
            <div className="p-3 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full h-9 rounded-[8px] border border-[#E2E8F0] text-[12px] font-medium text-[#172033] hover:bg-slate-100 flex items-center justify-center gap-2"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header
          ref={topbarRef}
          className="h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30"
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-[8px] text-[#64748B] hover:bg-slate-100 hover:text-[#172033]"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Breadcrumbs + Context */}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[12px] text-[#64748B]">
                {breadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={`${crumb.href}-${idx}`}>
                    {idx > 0 && <ChevronRight className="h-3 w-3 shrink-0" />}
                    <Link
                      href={crumb.href}
                      className={
                        idx === breadcrumbs.length - 1
                          ? 'font-medium text-[#172033] truncate'
                          : 'hover:text-[#172033] truncate'
                      }
                    >
                      {crumb.label}
                    </Link>
                  </React.Fragment>
                ))}
              </div>
              <p className="text-[11px] text-[#64748B] truncate hidden sm:block">
                {school
                  ? `${school.name} (${school.code}) • ${school.board.replace(/_/g, ' ')}`
                  : 'VidyaERP Central Governance Console'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden md:flex items-center gap-2 h-9 px-3 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-slate-100 text-[12px] text-[#64748B] transition-colors cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Quick jump...</span>
              <kbd className="ml-2 px-1.5 py-0.5 text-[10px] font-medium bg-white border border-[#E2E8F0] rounded">
                Ctrl K
              </kbd>
            </button>

            {/* Academic Session Selector (School scope) */}
            {user?.scope === 'SCHOOL' && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setSessionMenuOpen((v) => !v);
                    setNotifOpen(false);
                    setHelpOpen(false);
                    setProfileMenuOpen(false);
                  }}
                  className="h-9 px-2.5 sm:px-3 rounded-[8px] border border-[#E2E8F0] bg-white hover:bg-slate-50 text-[12px] font-medium text-[#172033] flex items-center gap-1.5 cursor-pointer"
                >
                  <CalendarRange className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span className="hidden sm:inline">
                    {activeSession ? `AY ${activeSession.name}` : 'Session'}
                  </span>
                  <ChevronDown className="h-3 w-3 text-[#64748B]" />
                </button>

                {sessionMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E2E8F0] rounded-[10px] shadow-lg py-1.5 z-40">
                    <div className="px-3 py-1.5 border-b border-slate-100">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Academic Sessions
                      </p>
                    </div>
                    {sessions && sessions.length > 0 ? (
                      sessions.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          disabled={s.isActive || !hasPermission('academics:sessions:manage')}
                          onClick={async () => {
                            if (onActivateSession && !s.isActive) {
                              await onActivateSession(s.id);
                              setSessionMenuOpen(false);
                            }
                          }}
                          className="w-full px-3 py-2 text-left text-[12px] flex items-center justify-between hover:bg-slate-50 disabled:cursor-default cursor-pointer"
                        >
                          <span className="font-medium text-[#172033]">{s.name}</span>
                          {s.isActive ? (
                            <span className="text-[10px] font-semibold text-[#16A34A] bg-emerald-50 px-2 py-0.5 rounded">
                              Active
                            </span>
                          ) : hasPermission('academics:sessions:manage') ? (
                            <span className="text-[11px] text-[#2563EB]">Switch</span>
                          ) : null}
                        </button>
                      ))
                    ) : (
                      <p className="px-3 py-2 text-[12px] text-[#64748B]">
                        No sessions configured
                      </p>
                    )}
                    <div className="border-t border-slate-100 mt-1 pt-1 px-2">
                      <Link
                        href="/school/sessions"
                        onClick={() => setSessionMenuOpen(false)}
                        className="block px-2 py-1.5 rounded-[6px] text-[12px] font-medium text-[#2563EB] hover:bg-blue-50"
                      >
                        Manage Sessions →
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setHelpOpen(false);
                  setProfileMenuOpen(false);
                  setSessionMenuOpen(false);
                }}
                className="h-9 w-9 rounded-[8px] border border-[#E2E8F0] bg-white hover:bg-slate-50 text-[#64748B] hover:text-[#172033] flex items-center justify-center cursor-pointer"
              >
                <Bell className="h-4 w-4" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-[#E2E8F0] rounded-[10px] shadow-lg p-3.5 z-40 space-y-2">
                  <p className="text-[12px] font-semibold text-[#172033]">
                    Activity &amp; Alerts
                  </p>
                  <p className="text-[12px] text-[#64748B]">
                    Security events, approvals, and tenant changes are tracked in your
                    audit log.
                  </p>
                  <Link
                    href={user?.scope === 'PLATFORM' ? '/super-admin/audit' : '/school/audit'}
                    onClick={() => setNotifOpen(false)}
                    className="inline-block text-[12px] font-medium text-[#2563EB] hover:underline"
                  >
                    Open Audit Logs →
                  </Link>
                </div>
              )}
            </div>

            {/* Help Popover */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                aria-label="Help and support"
                onClick={() => {
                  setHelpOpen((v) => !v);
                  setNotifOpen(false);
                  setProfileMenuOpen(false);
                  setSessionMenuOpen(false);
                }}
                className="h-9 w-9 rounded-[8px] border border-[#E2E8F0] bg-white hover:bg-slate-50 text-[#64748B] hover:text-[#172033] flex items-center justify-center cursor-pointer"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
              {helpOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-[#E2E8F0] rounded-[10px] shadow-lg p-3.5 z-40 space-y-2">
                  <p className="text-[12px] font-semibold text-[#172033]">
                    Support &amp; Shortcuts
                  </p>
                  <p className="text-[12px] text-[#64748B]">
                    Press <kbd className="px-1 py-0.5 bg-slate-100 rounded text-[10px]">Ctrl + K</kbd> to
                    jump to any authorized section.
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    Platform Support: support@vidyaerp.in
                  </p>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setNotifOpen(false);
                  setHelpOpen(false);
                  setSessionMenuOpen(false);
                }}
                className="h-9 pl-1.5 pr-2.5 rounded-[8px] border border-[#E2E8F0] bg-white hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
              >
                <div className="h-6 w-6 rounded-[6px] bg-[#1E3A5F] text-white text-[10px] font-semibold flex items-center justify-center">
                  {initials}
                </div>
                <span className="hidden md:inline text-[12px] font-medium text-[#172033] max-w-[120px] truncate">
                  {user?.fullName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-[#E2E8F0] rounded-[10px] shadow-lg py-2 z-40">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <p className="text-[13px] font-semibold text-[#172033] truncate">
                      {user?.fullName}
                    </p>
                    <p className="text-[11px] text-[#64748B] truncate">
                      {user?.email}
                    </p>
                    <span className="mt-1.5 inline-block text-[10px] font-semibold uppercase tracking-wide bg-blue-50 text-[#2563EB] px-2 py-0.5 rounded">
                      {user?.roles[0]?.replace(/_/g, ' ') || 'User'}
                    </span>
                  </div>
                  {user?.scope === 'SCHOOL' && hasPermission('school:settings:read') && (
                    <Link
                      href="/school/settings"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 px-3.5 py-2 text-[12px] text-[#172033] hover:bg-slate-50"
                    >
                      <Settings className="h-3.5 w-3.5 text-[#64748B]" />
                      School Settings
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-[12px] text-[#DC2626] hover:bg-red-50 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Quick Jump Command Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-[#172033]/40 backdrop-blur-[1px]"
            onClick={() => setSearchOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white border border-[#E2E8F0] rounded-[12px] shadow-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center gap-2.5">
              <Search className="h-4 w-4 text-[#64748B]" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to module or page..."
                className="flex-1 text-[13px] text-[#172033] placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-[11px] text-[#64748B] px-1.5 py-0.5 border border-[#E2E8F0] rounded"
              >
                ESC
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2 space-y-0.5">
              {searchResults.length === 0 ? (
                <p className="py-6 text-center text-[12px] text-[#64748B]">
                  No matching navigation items
                </p>
              ) : (
                searchResults.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-[13px] font-medium text-[#172033] hover:bg-blue-50 hover:text-[#2563EB]"
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
