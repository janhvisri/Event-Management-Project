import React from 'react';
import { useSelector } from 'react-redux';
import {
  Mail,
  ShieldCheck,
  CalendarDays,
  Clock,
  MapPin,
  Presentation,
  CheckCircle2,
  UserCheck,
  Loader2,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useGetEventsQuery } from '../features/events/eventsAPI';
import {
  useGetAllSessionsQuery,
  useGetMyAssignedSessionsQuery,
} from '../features/sessions/sessionsAPI';
import { useGetDashboardSummaryQuery } from '../features/dashboard/dashboardAPI';
import {
  formatDateShort,
  formatDateTime,
  getDisplayNameFromEmail,
  getInitials,
} from '../utils/formatters';

export default function ProfilePage({ role = 'organizer' }) {
  const user = useSelector((state) => state.auth.user);
  const effectiveRole = user?.role || role;
  const isStaff = effectiveRole === 'staff';

  const { data: events = [] } = useGetEventsQuery(false, { skip: isStaff });
  const { data: allSessions = [] } = useGetAllSessionsQuery(undefined, {
    skip: isStaff,
  });
  const { data: summary } = useGetDashboardSummaryQuery(undefined, {
    skip: isStaff,
  });
  const { data: assignedSessions = [], isLoading: staffLoading } =
    useGetMyAssignedSessionsQuery(undefined, { skip: !isStaff });

  const totalRegistrationsCount = summary?.statusBreakdown
    ? Object.values(summary.statusBreakdown).reduce((a, b) => a + b, 0)
    : 0;

  const displayName = getDisplayNameFromEmail(user?.email);
  const initials = getInitials(user?.email);

  return (
    <DashboardLayout
      role={effectiveRole}
      searchPlaceholder={
        isStaff ? 'Search assigned sessions...' : 'Search events, sessions...'
      }
    >
      <div className="mb-6">
        <h1 className="text-2xl sm:text-[28px] font-bold text-[#1E1B4B] tracking-tight">
          My Profile
        </h1>
        <p className="text-sm text-[#6B6A88] mt-1">
          {isStaff
            ? 'Staff account information and assigned sessions'
            : 'Organizer account details and workspace overview'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#ECEAF6] p-6 shadow-[0_2px_12px_rgba(30,27,75,0.03)]">
          <div className="flex flex-col items-center text-center pb-6 border-b border-[#F0EEF8]">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#5B45F8] to-[#7C67FF] text-white text-2xl font-bold flex items-center justify-center shadow-lg mb-4">
              {initials}
            </div>
            <h2 className="text-xl font-bold text-[#1E1B4B]">{displayName}</h2>
            <p className="text-sm text-[#6B6A88] mt-0.5">
              {isStaff ? 'Front-of-House Check-in Staff' : 'Event Organizer'}
            </p>
            <span className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#EEF0FF] text-[#5B45F8]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Role: {isStaff ? 'Staff' : 'Organizer'}
            </span>
          </div>

          <div className="pt-5 space-y-3.5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#6B6A88] flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#5B45F8]" />
                Email Address
              </span>
              <span className="font-medium text-[#1E1B4B] truncate">
                {user?.email || '—'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[#6B6A88] flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#5B45F8]" />
                Account ID
              </span>
              <span className="font-mono text-xs text-[#4E4C6E] bg-[#FAF9FE] px-2 py-1 rounded-lg border border-[#ECEAF6] truncate max-w-[180px]">
                {user?._id || '—'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[#6B6A88] flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[#5B45F8]" />
                Created At
              </span>
              <span className="font-medium text-[#1E1B4B]">
                {user?.createdAt ? formatDateShort(user.createdAt) : 'Active Session'}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          {isStaff ? (
            <div className="bg-white rounded-2xl border border-[#ECEAF6] p-6 shadow-[0_2px_12px_rgba(30,27,75,0.03)]">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#1E1B4B]">
                    Assigned Sessions
                  </h3>
                  <p className="text-xs text-[#6B6A88] mt-0.5">
                    Sessions where you are authorized to manage attendee check-in
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#EEF0FF] text-[#5B45F8]">
                  {assignedSessions.length} Active
                </span>
              </div>

              {staffLoading ? (
                <div className="p-8 flex items-center justify-center gap-2 text-sm text-[#6B6A88]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#5B45F8]" />
                  <span>Loading assigned sessions...</span>
                </div>
              ) : assignedSessions.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#FAF9FE] border border-[#ECEAF6] text-center text-sm text-[#6B6A88]">
                  No sessions assigned to your account yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {assignedSessions.map((ses) => (
                    <div
                      key={ses._id}
                      className="p-4 rounded-xl bg-[#FAF9FE] border border-[#ECEAF6] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Presentation className="w-4 h-4 text-[#5B45F8]" />
                          <p className="text-sm font-bold text-[#1E1B4B]">
                            {ses.title}
                          </p>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-[#E5E2F3] text-[#4E4C6E]">
                            {typeof ses.event === 'object'
                              ? ses.event?.name
                              : 'Event'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B6A88]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {formatDateTime(ses.startTime)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {ses.location || 'Venue TBA'}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs font-semibold text-[#16A34A] flex items-center gap-1.5 shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {ses.activeSeats ?? 0}/{ses.capacity} Seats
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#ECEAF6] p-6 shadow-[0_2px_12px_rgba(30,27,75,0.03)] space-y-5">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#1E1B4B]">
                  Organizer Account Information
                </h3>
                <p className="text-xs text-[#6B6A88] mt-0.5">
                  Live totals from your connected workspace
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-[#FAF9FE] border border-[#ECEAF6]">
                  <p className="text-xs text-[#6B6A88]">Active Events</p>
                  <p className="text-2xl font-bold text-[#1E1B4B] mt-1">
                    {events.length}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF9FE] border border-[#ECEAF6]">
                  <p className="text-xs text-[#6B6A88]">Active Sessions</p>
                  <p className="text-2xl font-bold text-[#1E1B4B] mt-1">
                    {allSessions.length}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF9FE] border border-[#ECEAF6]">
                  <p className="text-xs text-[#6B6A88]">Total Registrations</p>
                  <p className="text-2xl font-bold text-[#1E1B4B] mt-1">
                    {totalRegistrationsCount}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F9F8FF] border border-[#E5E2F3]">
                <p className="text-xs font-semibold text-[#1E1B4B] mb-2">
                  Role Capabilities
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#4E4C6E]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#5B45F8]" />
                    Create, edit &amp; archive events
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#5B45F8]" />
                    Configure session capacities
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#5B45F8]" />
                    Assign check-in staff members
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#5B45F8]" />
                    Bulk CSV import &amp; analytics
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
