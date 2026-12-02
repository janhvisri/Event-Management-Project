import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  Presentation,
  Search,
  Loader2,
  Download,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import FeedbackBanner from '../components/FeedbackBanner';
import { API_BASE_URL } from '../services/api';
import { useGetMyAssignedSessionsQuery } from '../features/sessions/sessionsAPI';
import { useSearchRegistrationsQuery } from '../features/registrations/registrationsAPI';
import {
  formatDateTime,
  getDisplayNameFromEmail,
  getApiErrorMessage,
} from '../utils/formatters';

export default function StaffSessionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useSelector((state) => state.auth.user);
  const token = useSelector((state) => state.auth.token);
  const [selectedSession, setSelectedSession] = useState(null);
  const [attendeeSearch, setAttendeeSearch] = useState('');
  const [feedback, setFeedback] = useState(null);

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

  useEffect(() => {
    const sessionIdParam = searchParams.get('sessionId');
    if (sessionIdParam && assignedSessions.length > 0) {
      const match = assignedSessions.find((s) => s._id === sessionIdParam);
      if (match) {
        setAttendeeSearch('');
        setSelectedSession(match);
        setSearchParams({}, { replace: true });
      }
    }
  }, [searchParams, assignedSessions, setSearchParams]);

  const getEventName = (ses) =>
    typeof ses?.event === 'object' ? ses.event?.name || 'Event' : 'Event';

  const getSessionAttendees = (sessionId) => {
    const q = attendeeSearch.trim().toLowerCase();
    return registrations.filter((r) => {
      if (r.session?._id !== sessionId) return false;
      if (!q) return true;
      return (
        r.attendeeName.toLowerCase().includes(q) ||
        r.attendeeEmail.toLowerCase().includes(q)
      );
    });
  };

  const handleExportSessionCsv = async (sessionId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/registrations/${sessionId}/export`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to export CSV');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `session-${sessionId}-checkin.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'Unable to export check-in sheet.'),
      });
    }
  };

  return (
    <DashboardLayout
      role="staff"
      searchPlaceholder="Search assigned sessions..."
    >
      <div className="mb-6">
        <h1 className="text-2xl sm:text-[28px] font-bold text-[#1E1B4B] tracking-tight">
          My Assigned Sessions
        </h1>
        <p className="text-sm text-[#6B6A88] mt-1">
          View session details and attendees assigned to{' '}
          {getDisplayNameFromEmail(user?.email)}
        </p>
      </div>

      {(sessionsError || regsError) && (
        <FeedbackBanner
          type="error"
          message={getApiErrorMessage(
            sessionsError || regsError,
            'Failed to load assigned sessions.'
          )}
        />
      )}

      {feedback && (
        <FeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback(null)}
        />
      )}

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-[#ECEAF6] p-12 flex items-center justify-center gap-2 text-sm text-[#6B6A88]">
          <Loader2 className="w-5 h-5 animate-spin text-[#5B45F8]" />
          <span>Loading assigned sessions...</span>
        </div>
      ) : assignedSessions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#ECEAF6] p-12 text-center text-sm text-[#6B6A88]">
          No sessions assigned to your account yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {assignedSessions.map((ses) => {
            const sesRegs = registrations.filter(
              (r) => r.session?._id === ses._id
            );
            const checkedInCount = sesRegs.filter(
              (r) => r.status === 'checkedin'
            ).length;
            const occupied = ses.activeSeats ?? 0;
            const fillPct = Math.min(
              100,
              Math.round((occupied / ses.capacity) * 100)
            );

            return (
              <div
                key={ses._id}
                className="bg-white rounded-2xl border border-[#ECEAF6] p-5 sm:p-6 shadow-[0_2px_12px_rgba(30,27,75,0.03)] flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#342688] to-[#5B45F8] text-white flex items-center justify-center shrink-0 shadow-sm">
                        <Presentation className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-lg font-bold text-[#1E1B4B] truncate">
                          {ses.title}
                        </h2>
                        <p className="text-xs font-medium text-[#5B45F8] truncate">
                          {getEventName(ses)}
                        </p>
                      </div>
                    </div>

                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#EEF0FF] text-[#5B45F8] shrink-0">
                      Assigned
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#4E4C6E] bg-[#FAF9FE] border border-[#F0EEF8] rounded-xl p-3.5">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#5B45F8] shrink-0" />
                      <span>
                        {formatDateTime(ses.startTime)} ({ses.durationMinutes}{' '}
                        min)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#5B45F8] shrink-0" />
                      <span>{ses.location || 'Room TBA'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#2589FF] shrink-0" />
                      <span>
                        {occupied} / {ses.capacity} active seats
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-medium text-[#16A34A]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{checkedInCount} checked in</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-[#6B6A88] mb-1.5">
                      <span>Seat Occupancy</span>
                      <span className="font-semibold text-[#1E1B4B]">
                        {fillPct}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#ECEAF6] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          fillPct >= 100 ? 'bg-[#EF4444]' : 'bg-[#5B45F8]'
                        }`}
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-4 border-t border-[#F0EEF8]">
                  <button
                    type="button"
                    onClick={() => handleExportSessionCsv(ses._id)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2DFF2] bg-white hover:bg-[#FAF9FE] text-xs font-semibold text-[#4E4C6E] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#5B45F8]" />
                    <span>Export CSV</span>
                  </button>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <Link
                      to="/staff/check-in"
                      className="px-4 py-2.5 rounded-xl border border-[#E2DFF2] bg-white hover:bg-[#FAF9FE] text-xs sm:text-sm font-semibold text-[#1E1B4B] text-center transition-colors"
                    >
                      Open Check-in
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setAttendeeSearch('');
                        setSelectedSession(ses);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#5B45F8] to-[#6E56FF] hover:from-[#4C36EB] hover:to-[#5B45F8] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer"
                    >
                      View Attendees
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedSession)}
        onClose={() => setSelectedSession(null)}
        title={selectedSession ? `${selectedSession.title} — Attendees` : ''}
        subtitle={
          selectedSession
            ? `${getEventName(selectedSession)} • ${
                selectedSession.location || 'Room TBA'
              }`
            : ''
        }
        maxWidth="max-w-2xl"
      >
        {selectedSession && (
          <div className="space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8E8CA8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={attendeeSearch}
                onChange={(e) => setAttendeeSearch(e.target.value)}
                placeholder="Filter attendees in this session..."
                className="w-full rounded-xl border border-[#E2DFF2] bg-[#FAF9FE] pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#5B45F8]"
              />
            </div>

            <div className="overflow-x-auto border border-[#ECEAF6] rounded-xl">
              <table className="w-full min-w-[480px] text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF9FE] border-b border-[#ECEAF6] text-xs font-semibold text-[#6B6A88] uppercase">
                    <th className="py-3 px-3.5">Attendee</th>
                    <th className="py-3 px-3.5">Email</th>
                    <th className="py-3 px-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F3FA] text-sm">
                  {getSessionAttendees(selectedSession._id).length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="py-6 text-center text-[#6B6A88]"
                      >
                        No attendees found.
                      </td>
                    </tr>
                  ) : (
                    getSessionAttendees(selectedSession._id).map((reg) => (
                      <tr key={reg._id}>
                        <td className="py-3 px-3.5 font-semibold text-[#1E1B4B]">
                          {reg.attendeeName}
                        </td>
                        <td className="py-3 px-3.5 text-[#4E4C6E]">
                          {reg.attendeeEmail}
                        </td>
                        <td className="py-3 px-3.5">
                          <StatusBadge status={reg.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
