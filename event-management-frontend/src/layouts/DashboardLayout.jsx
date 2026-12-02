import React, { useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  LayoutDashboard,
  CalendarDays,
  Presentation,
  ClipboardList,
  Users,
  UploadCloud,
  BarChart3,
  CheckCircle2,
  UserCircle,
  LogOut,
  Bell,
  ChevronDown,
  Menu,
  X,
  CalendarCheck2,
} from 'lucide-react';
import { logout } from '../features/auth/authSlice';
import { clearRecentAssignments } from '../features/staff/staffSlice';
import { baseApi } from '../services/api';
import {
  useGetAlertsQuery,
  useDismissAlertMutation,
} from '../features/alerts/alertsAPI';
import { getDisplayNameFromEmail, getInitials } from '../utils/formatters';
import AlertsPopover from '../components/AlertsPopover';
import GlobalSearchBar from '../components/GlobalSearchBar';

const ORGANIZER_NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Events', to: '/events', icon: CalendarDays },
  { label: 'Sessions', to: '/sessions', icon: Presentation },
  { label: 'Registrations', to: '/registrations', icon: ClipboardList },
  { label: 'Staff Management', to: '/staff', icon: Users },
  { label: 'Bulk Import', to: '/bulk-import', icon: UploadCloud },
  { label: 'Analytics & Reports', to: '/analytics', icon: BarChart3 },
];

const STAFF_NAV_ITEMS = [
  { label: 'Dashboard', to: '/staff-dashboard', icon: LayoutDashboard },
  { label: 'My Assigned Sessions', to: '/staff/sessions', icon: Presentation },
  { label: 'Attendee Check-in', to: '/staff/check-in', icon: CheckCircle2 },
];

export default function DashboardLayout({
  children,
  searchPlaceholder = 'Search events, sessions...',
  role,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [dismissingId, setDismissingId] = useState(null);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const authUser = useSelector((state) => state.auth.user);

  const effectiveRole =
    authUser?.role ||
    role ||
    (location.pathname.startsWith('/staff') ? 'staff' : 'organizer');
  const isStaff = effectiveRole === 'staff';
  const navItems = isStaff ? STAFF_NAV_ITEMS : ORGANIZER_NAV_ITEMS;
  const profileRoute = isStaff ? '/staff/profile' : '/organizer/profile';
  const homeRoute = isStaff ? '/staff-dashboard' : '/dashboard';

  const displayName = getDisplayNameFromEmail(authUser?.email);
  const initials = getInitials(authUser?.email);

  const { data: alerts = [], isLoading: alertsLoading } = useGetAlertsQuery(
    undefined,
    { skip: isStaff }
  );
  const [dismissAlert] = useDismissAlertMutation();

  const handleDismissAlert = async (id) => {
    try {
      setDismissingId(id);
      await dismissAlert(id).unwrap();
    } catch {
      // handled by RTK Query state
    } finally {
      setDismissingId(null);
    }
  };

  const handleLogoutClick = () => {
    setSidebarOpen(false);
    dispatch(logout());
    dispatch(clearRecentAssignments());
    dispatch(baseApi.util.resetApiState());
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[#F4F5FA] text-[#1E1B4B]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#1E1B4B]/45 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Dark Purple Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#19163B] text-white flex flex-col justify-between transition-transform duration-200 ease-out lg:static lg:translate-x-0 shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
            <Link
              to={homeRoute}
              className="flex items-center gap-3 min-w-0"
              onClick={() => setSidebarOpen(false)}
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6D56FA] to-[#4E38E8] flex items-center justify-center shadow-md shrink-0">
                <CalendarCheck2 className="w-5 h-5 text-white" />
              </div>
              <div className="leading-tight truncate">
                <span className="block text-sm font-bold tracking-tight text-white">
                  Event Management
                </span>
                <span className="block text-[11px] font-medium text-[#A9A5D1]">
                  {isStaff ? 'Check-in Staff Portal' : 'Organizer Workspace'}
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-[#B4B1D6] hover:text-white hover:bg-white/10"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav
            aria-label={isStaff ? 'Staff navigation' : 'Organizer navigation'}
            className="px-3 py-5 space-y-1.5"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-[#5B45F8] to-[#745CF9] text-white shadow-[0_6px_16px_rgba(91,69,248,0.35)]'
                        : 'text-[#B5B2D9] hover:text-white hover:bg-white/8'
                    }`
                  }
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="px-3 py-4 border-t border-white/10 space-y-1.5">
          <NavLink
            to={profileRoute}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-[#5B45F8] to-[#745CF9] text-white shadow-[0_6px_16px_rgba(91,69,248,0.35)]'
                  : 'text-[#B5B2D9] hover:text-white hover:bg-white/8'
              }`
            }
          >
            <UserCircle className="w-[18px] h-[18px] shrink-0" />
            <span className="truncate">Profile</span>
          </NavLink>

          <button
            type="button"
            onClick={handleLogoutClick}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#B5B2D9] hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-[#ECEAF6] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#ECEAF6] text-[#4E4C6E] hover:bg-[#F4F5FA] shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <GlobalSearchBar
              isStaff={isStaff}
              placeholder={
                isStaff
                  ? 'Search assigned sessions, attendees...'
                  : searchPlaceholder
              }
            />
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            {!isStaff && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAlertsOpen((o) => !o)}
                  aria-label="Capacity alerts"
                  className="relative p-2 rounded-xl text-[#4E4C6E] hover:bg-[#F4F5FA] transition-colors cursor-pointer"
                >
                  <Bell className="w-5 h-5" />
                  {alerts.length > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                      {alerts.length}
                    </span>
                  )}
                </button>

                {alertsOpen && (
                  <AlertsPopover
                    alerts={alerts}
                    isLoading={alertsLoading}
                    dismissingId={dismissingId}
                    onDismiss={handleDismissAlert}
                    onClose={() => setAlertsOpen(false)}
                  />
                )}
              </div>
            )}

            <Link
              to={profileRoute}
              className="flex items-center gap-2.5 pl-2 sm:border-l border-[#ECEAF6] hover:opacity-90 transition-opacity"
            >
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#5B45F8] to-[#745CF9] text-white text-xs font-bold flex items-center justify-center shadow-sm shrink-0">
                {initials}
              </div>
              <div className="hidden sm:flex items-center gap-1.5">
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-[#1E1B4B]">
                    {displayName}
                  </p>
                  <p className="text-[11px] text-[#6B6A88] capitalize">
                    {effectiveRole}
                  </p>
                </div>
                <ChevronDown className="w-4 h-4 text-[#8E8CA8]" />
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
