import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  CalendarDays,
  Users,
  CheckCircle2,
  Clock,
  MapPin,
  ArrowRight,
  Presentation,
  Loader2,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import FeedbackBanner from '../components/FeedbackBanner';
import { useGetMyAssignedSessionsQuery } from '../features/sessions/sessionsAPI';
import { useSearchRegistrationsQuery } from '../features/registrations/registrationsAPI';
import {
  formatDateTime,
  getDisplayNameFromEmail,
  getApiErrorMessage,
} from '../utils/formatters';

export default function StaffDashboardPage() {
  const user = useSelector((state) => state.auth.user);
  const displayName = getDisplayNameFromEmail(user?.email);

  const {
    data: assignedSessions = [],
    isLoading: sessionsLoading,
    error: sessionsError,
  } = useGetMyAssignedSessionsQuery();
  const {
    data: regsResponse,
    isLoading: regsLoading,
    error: regsError,
  } = useSearchRegistrationsQuery({ limit: 200 });

  const isLoading = sessionsLoading || regsLoading;
  const registrations = regsResponse?.registrations || [];

  const totalAttendees = useMemo(
    () =>
      registrations.filter((r) =>
        ['reserved', 'confirmed', 'checkedin'].includes(r.status)
      ).length,
    [registrations]
  );

  const checkedInCount = useMemo(
    () => registrations.filter((r) => r.status === 'checkedin').length,
    [registrations]
  );

  return (
    <DashboardLayout
      role="staff"
      searchPlaceholder="Search assigned sessions..."
    >
      <div className="mb-6">
        <h1 className="text-2xl sm:text-[28px] font-bold text-[#1E1B4B] tracking-tight">
          Staff Dashboard
        </h1>
        <p className="text-sm text-[#6B6A88] mt-1">
          Welcome back, {displayName}! Manage check-in for your assigned sessions.
        </p>
      </div>

      {(sessionsError || regsError) && (
        <FeedbackBanner
          type="error"
          message={getApiErrorMessage(
            sessionsError || regsError,
            'Failed to load your assigned sessions.'
          )}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 mb-8">
        <StatCard
          title="My Assigned Sessions"
          value={isLoading ? '—' : assignedSessions.length}
          icon={CalendarDays}
          iconBg="bg-[#EEEBFF]"
          iconColor="text-[#5B45F8]"
        />
        <StatCard
          title="Total Attendees"
          value={isLoading ? '—' : totalAttendees}
          subtitle="Active seats in assigned sessions"
          icon={Users}
          iconBg="bg-[#E6F1FF]"
          iconColor="text-[#2589FF]"
        />
        <StatCard
          title="Checked-in Attendees"
          value={isLoading ? '—' : checkedInCount}
          subtitle="Checked in across your sessions"
          icon={CheckCircle2}
          iconBg="bg-[#E6FAF0]"
          iconColor="text-[#16A34A]"
        />
      </div>

      <div className="bg-white rounded-2xl border border-[#ECEAF6] p-5 sm:p-6 shadow-[0_2px_12px_rgba(30,27,75,0.03)]">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#1E1B4B]">
              Upcoming Sessions
            </h2>
            <p className="text-xs text-[#6B6A88] mt-0.5">
              Sessions assigned to you by an organizer
            </p>
          </div>
          <Link
            to="/staff/sessions"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#5B45F8] hover:text-[#4330D8] shrink-0"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {isLoading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#6B6A88]">
            <Loader2 className="w-5 h-5 animate-spin text-[#5B45F8]" />
            <span>Loading your assigned sessions...</span>
          </div>
        ) : assignedSessions.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#FAF9FE] border border-[#ECEAF6] text-center text-sm text-[#6B6A88]">
            No sessions have been assigned to your account yet.
          </div>
        ) : (
          <div className="space-y-4">
            {assignedSessions.map((ses) => {
              const sesCheckedIn = registrations.filter(
                (r) => r.session?._id === ses._id && r.status === 'checkedin'
              ).length;
              const eventName =
                typeof ses.event === 'object' ? ses.event?.name : 'Event';
              return (
                <div
                  key={ses._id}
                  className="rounded-2xl border border-[#ECEAF6] bg-[#FAF9FE] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-[#D3CCF8] transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
                    <div className="w-full sm:w-28 h-20 rounded-xl bg-gradient-to-br from-[#342688] to-[#5B45F8] text-white flex flex-col items-center justify-center shrink-0 shadow-sm">
                      <Presentation className="w-6 h-6 mb-1" />
                      <span className="text-[11px] font-semibold opacity-90">
                        {ses.activeSeats ?? 0}/{ses.capacity} Seats
                      </span>
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[#1E1B4B]">
                          {ses.title}
                        </h3>
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EEF0FF] text-[#5B45F8]">
                          {eventName}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B6A88]">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#5B45F8]" />
                          {formatDateTime(ses.startTime)} ({ses.durationMinutes}m)
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#5B45F8]" />
                          {ses.location || 'Room TBA'}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#16A34A]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {sesCheckedIn} checked in
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <Link
                      to="/staff/check-in"
                      className="px-3.5 py-2 rounded-xl border border-[#E2DFF2] bg-white hover:bg-[#F4F5FA] text-xs sm:text-sm font-semibold text-[#1E1B4B] transition-colors"
                    >
                      Check-in Desk
                    </Link>
                    <Link
                      to={`/staff/sessions?sessionId=${ses._id}`}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B45F8] to-[#6E56FF] hover:from-[#4C36EB] hover:to-[#5B45F8] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
                    >
                      View Attendees
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
