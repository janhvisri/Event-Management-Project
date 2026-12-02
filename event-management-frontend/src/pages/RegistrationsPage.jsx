import React, { useState, useMemo, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Eye,
  Download,
  History,
  Lock,
  Plus,
  Loader2,
  CheckCircle2,
  XCircle,
  UserCheck,
  Send,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import FeedbackBanner from '../components/FeedbackBanner';
import { API_BASE_URL } from '../services/api';
import { useGetEventsQuery } from '../features/events/eventsAPI';
import { useGetAllSessionsQuery } from '../features/sessions/sessionsAPI';
import {
  useSearchRegistrationsQuery,
  useCreateRegistrationMutation,
  useChangeRegistrationStatusMutation,
  useAddRegistrationNoteMutation,
} from '../features/registrations/registrationsAPI';
import {
  REGISTRATION_STATUSES,
  STATUS_META,
  formatDateTime,
  getApiErrorMessage,
} from '../utils/formatters';

export default function RegistrationsPage() {
  const token = useSelector((state) => state.auth.token);
  const [searchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';

  const [eventFilter, setEventFilter] = useState('all');
  const [sessionFilter, setSessionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('reservedAt');
  const [sortDir, setSortDir] = useState('desc');
  const [searchQuery, setSearchQuery] = useState(initialQ);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setSearchQuery(qParam);
      setPage(1);
    }
  }, [searchParams]);

  const [selectedReg, setSelectedReg] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [newRegForm, setNewRegForm] = useState({
    sessionId: '',
    attendeeName: '',
    attendeeEmail: '',
  });
  const [feedback, setFeedback] = useState(null);
  const [exporting, setExporting] = useState(false);

  const itemsPerPage = 10;

  const { data: events = [] } = useGetEventsQuery();
  const { data: sessions = [] } = useGetAllSessionsQuery();
  const {
    data: regsResponse,
    isLoading,
    isFetching,
    error: fetchError,
  } = useSearchRegistrationsQuery({
    query: searchQuery.trim() || undefined,
    eventId: eventFilter !== 'all' ? eventFilter : undefined,
    sessionId: sessionFilter !== 'all' ? sessionFilter : undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    page,
    limit: itemsPerPage,
    sortBy,
    sortDir,
  });

  const [createRegistration, { isLoading: isCreating }] =
    useCreateRegistrationMutation();
  const [changeStatus, { isLoading: isUpdatingStatus }] =
    useChangeRegistrationStatusMutation();
  const [addNote, { isLoading: isAddingNote }] =
    useAddRegistrationNoteMutation();

  const eventMap = useMemo(() => {
    const map = {};
    events.forEach((e) => {
      map[e._id] = e;
    });
    return map;
  }, [events]);

  const availableSessions = useMemo(() => {
    if (eventFilter === 'all') return sessions;
    return sessions.filter((s) => s.event === eventFilter);
  }, [eventFilter, sessions]);

  const registrations = regsResponse?.registrations || [];

  useEffect(() => {
    const regIdParam = searchParams.get('regId');
    if (regIdParam && registrations.length > 0) {
      const match = registrations.find((r) => r._id === regIdParam);
      if (match) {
        setSelectedReg(match);
      }
    }
  }, [searchParams, registrations]);

  const totalMatches = regsResponse?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalMatches / itemsPerPage));

  const handleOpenCreate = () => {
    setNewRegForm({
      sessionId: sessions[0]?._id || '',
      attendeeName: '',
      attendeeEmail: '',
    });
    setCreateOpen(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (
      !newRegForm.sessionId ||
      !newRegForm.attendeeName.trim() ||
      !newRegForm.attendeeEmail.trim()
    ) {
      setFeedback({
        type: 'error',
        message: 'Session, attendee name, and email are required.',
      });
      return;
    }

    try {
      await createRegistration({
        sessionId: newRegForm.sessionId,
        attendeeName: newRegForm.attendeeName.trim(),
        attendeeEmail: newRegForm.attendeeEmail.trim(),
      }).unwrap();
      setFeedback({
        type: 'success',
        message: 'Seat reserved successfully.',
      });
      setCreateOpen(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'Unable to reserve seat.'),
      });
    }
  };

  const handleStatusUpdate = async (regId, newStatus) => {
    try {
      const updated = await changeStatus({ id: regId, status: newStatus }).unwrap();
      setSelectedReg(updated);
      setFeedback({
        type: 'success',
        message: `Registration status updated to ${STATUS_META[newStatus]?.label || newStatus}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'Status transition rejected.'),
      });
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!selectedReg || !noteText.trim()) return;
    try {
      const updated = await addNote({
        id: selectedReg._id,
        note: noteText.trim(),
      }).unwrap();
      setSelectedReg(updated);
      setNoteText('');
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'Unable to add note.'),
      });
    }
  };

  const handleExportCsv = async () => {
    const targetSessionId =
      sessionFilter !== 'all' ? sessionFilter : sessions[0]?._id;
    if (!targetSessionId) {
      setFeedback({
        type: 'error',
        message: 'Select or create a session before exporting CSV.',
      });
      return;
    }
    try {
      setExporting(true);
      const res = await fetch(
        `${API_BASE_URL}/registrations/${targetSessionId}/export`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.message || 'CSV export failed');
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `registrations-${targetSessionId}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setFeedback({ type: 'success', message: 'Check-in CSV exported.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'Failed to export CSV.'),
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <DashboardLayout role="organizer" searchPlaceholder="Search events, sessions...">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#1E1B4B] tracking-tight">
            Registrations
          </h1>
          <p className="text-sm text-[#6B6A88] mt-1">
            View and manage registrations ({totalMatches} total matches)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={exporting || sessions.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5E2F3] bg-white hover:bg-[#FAF9FE] text-sm font-medium text-[#1E1B4B] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-[#5B45F8]" />
            <span>{exporting ? 'Exporting...' : 'Export Check-in CSV'}</span>
          </button>

          <button
            type="button"
            disabled={sessions.length === 0}
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-[#5B45F8] to-[#6E56FF] hover:from-[#4C36EB] hover:to-[#5B45F8] text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-[0_6px_18px_rgba(91,69,248,0.28)] transition-all cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>Reserve Seat</span>
          </button>
        </div>
      </div>

      {fetchError && (
        <FeedbackBanner
          type="error"
          message={getApiErrorMessage(fetchError, 'Failed to load registrations.')}
        />
      )}

      {feedback && (
        <FeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback(null)}
        />
      )}

      <div className="bg-white rounded-2xl border border-[#ECEAF6] shadow-[0_2px_12px_rgba(30,27,75,0.03)] p-4 sm:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 mb-5">
          <div className="lg:col-span-2">
            <select
              value={eventFilter}
              onChange={(e) => {
                setEventFilter(e.target.value);
                setSessionFilter('all');
                setPage(1);
              }}
              aria-label="Filter by event"
              className="w-full rounded-xl border border-[#E5E2F3] bg-[#FAF9FE] px-3 py-2.5 text-sm text-[#1E1B4B] outline-none focus:border-[#5B45F8]"
            >
              <option value="all">All Events</option>
              {events.map((evt) => (
                <option key={evt._id} value={evt._id}>
                  {evt.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              value={sessionFilter}
              onChange={(e) => {
                setSessionFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by session"
              className="w-full rounded-xl border border-[#E5E2F3] bg-[#FAF9FE] px-3 py-2.5 text-sm text-[#1E1B4B] outline-none focus:border-[#5B45F8]"
            >
              <option value="all">All Sessions</option>
              {availableSessions.map((ses) => (
                <option key={ses._id} value={ses._id}>
                  {ses.title}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
              className="w-full rounded-xl border border-[#E5E2F3] bg-[#FAF9FE] px-3 py-2.5 text-sm text-[#1E1B4B] outline-none focus:border-[#5B45F8]"
            >
              <option value="all">All Statuses</option>
              {REGISTRATION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {STATUS_META[st].label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={`${sortBy}:${sortDir}`}
              onChange={(e) => {
                const [sb, sd] = e.target.value.split(':');
                setSortBy(sb);
                setSortDir(sd);
                setPage(1);
              }}
              aria-label="Sort registrations"
              className="w-full rounded-xl border border-[#E5E2F3] bg-[#FAF9FE] px-3 py-2.5 text-sm text-[#1E1B4B] outline-none focus:border-[#5B45F8]"
            >
              <option value="reservedAt:desc">Newest Reserved</option>
              <option value="reservedAt:asc">Oldest Reserved</option>
              <option value="status:asc">Status (A-Z)</option>
              <option value="session:asc">Session</option>
            </select>
          </div>

          <div className="lg:col-span-3 relative">
            <Search className="w-4 h-4 text-[#8E8CA8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or email..."
              className="w-full rounded-xl border border-[#E5E2F3] bg-[#FAF9FE] focus:bg-white pl-10 pr-4 py-2.5 text-sm text-[#1E1B4B] placeholder-[#8E8CA8] outline-none focus:border-[#5B45F8]"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#6B6A88]">
            <Loader2 className="w-5 h-5 animate-spin text-[#5B45F8]" />
            <span>Loading registrations...</span>
          </div>
        ) : (
          <>
            <div className={`overflow-x-auto ${isFetching ? 'opacity-60' : ''}`}>
              <table className="w-full min-w-[780px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F0EEF8] text-xs font-semibold text-[#6B6A88] uppercase tracking-wider">
                    <th className="py-3.5 px-3">Attendee</th>
                    <th className="py-3.5 px-3">Email</th>
                    <th className="py-3.5 px-3">Event</th>
                    <th className="py-3.5 px-3">Session</th>
                    <th className="py-3.5 px-3">Status</th>
                    <th className="py-3.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F3FA] text-sm">
                  {registrations.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-[#6B6A88]"
                      >
                        No registrations match the current filters.
                      </td>
                    </tr>
                  ) : (
                    registrations.map((reg) => {
                      const ses =
                        typeof reg.session === 'object' ? reg.session : null;
                      const evt = ses?.event ? eventMap[ses.event] : null;
                      return (
                        <tr
                          key={reg._id}
                          className="hover:bg-[#FAF9FE] transition-colors"
                        >
                          <td className="py-3.5 px-3 font-semibold text-[#1E1B4B]">
                            {reg.attendeeName}
                          </td>
                          <td className="py-3.5 px-3 text-[#4E4C6E]">
                            {reg.attendeeEmail}
                          </td>
                          <td className="py-3.5 px-3 text-[#4E4C6E]">
                            {evt?.name || '—'}
                          </td>
                          <td className="py-3.5 px-3 text-[#4E4C6E]">
                            {ses?.title || '—'}
                          </td>
                          <td className="py-3.5 px-3">
                            <StatusBadge status={reg.status} />
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setNoteText('');
                                setSelectedReg(reg);
                              }}
                              title="View registration details & timeline"
                              aria-label={`View details for ${reg.attendeeName}`}
                              className="p-2 rounded-lg text-[#5B5A7A] hover:text-[#5B45F8] hover:bg-[#EEF0FF] transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={totalMatches}
              itemsPerPage={itemsPerPage}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Create Reservation Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Reserve Seat"
        subtitle="Atomic seat reservation via backend"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
              Session *
            </label>
            <select
              required
              value={newRegForm.sessionId}
              onChange={(e) =>
                setNewRegForm((f) => ({ ...f, sessionId: e.target.value }))
              }
              className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8] bg-white"
            >
              {sessions.map((ses) => (
                <option key={ses._id} value={ses._id}>
                  {ses.title} ({ses.activeSeats ?? 0}/{ses.capacity} seats)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
              Attendee Name *
            </label>
            <input
              type="text"
              required
              value={newRegForm.attendeeName}
              onChange={(e) =>
                setNewRegForm((f) => ({ ...f, attendeeName: e.target.value }))
              }
              placeholder="e.g., Priya Singh"
              className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
              Attendee Email *
            </label>
            <input
              type="email"
              required
              value={newRegForm.attendeeEmail}
              onChange={(e) =>
                setNewRegForm((f) => ({ ...f, attendeeEmail: e.target.value }))
              }
              placeholder="e.g., priya@example.com"
              className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8]"
            />
          </div>
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F0EEF8]">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E5E2F3] text-sm font-medium text-[#4E4C6E] hover:bg-[#F4F5FA] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="px-4 py-2 rounded-xl bg-[#5B45F8] hover:bg-[#4C36EB] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {isCreating ? 'Reserving...' : 'Reserve Seat'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Registration Details, Status Lifecycle & Immutable History Modal */}
      <Modal
        isOpen={Boolean(selectedReg)}
        onClose={() => setSelectedReg(null)}
        title="Registration Details"
        subtitle={
          selectedReg
            ? `${selectedReg.attendeeName} • ${selectedReg.attendeeEmail}`
            : ''
        }
        maxWidth="max-w-xl"
      >
        {selectedReg && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#FAF9FE] border border-[#ECEAF6]">
              <div>
                <p className="text-xs text-[#6B6A88]">Session</p>
                <p className="text-sm font-semibold text-[#1E1B4B]">
                  {selectedReg.session?.title || 'Session'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B6A88]">Current Status</p>
                <div className="mt-1">
                  <StatusBadge status={selectedReg.status} />
                </div>
              </div>
              <div>
                <p className="text-xs text-[#6B6A88]">Reserved At</p>
                <p className="text-xs font-medium text-[#1E1B4B] mt-0.5">
                  {formatDateTime(selectedReg.reservedAt)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B6A88]">Registration ID</p>
                <p className="text-xs font-mono text-[#4E4C6E] mt-0.5 truncate">
                  {selectedReg._id}
                </p>
              </div>
            </div>

            {/* Lifecycle Transitions (Reserved -> Confirmed -> Checked In; Cancel from Reserved/Confirmed) */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={
                  isUpdatingStatus || selectedReg.status !== 'reserved'
                }
                onClick={() => handleStatusUpdate(selectedReg._id, 'confirmed')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E6FAF0] text-[#15803D] hover:bg-[#D1F7E5] text-xs font-semibold disabled:opacity-45 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Confirm</span>
              </button>
              <button
                type="button"
                disabled={
                  isUpdatingStatus || selectedReg.status !== 'confirmed'
                }
                onClick={() => handleStatusUpdate(selectedReg._id, 'checkedin')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EEF0FF] text-[#5B45F8] hover:bg-[#E0E4FF] text-xs font-semibold disabled:opacity-45 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Check In</span>
              </button>
              <button
                type="button"
                disabled={
                  isUpdatingStatus ||
                  !['reserved', 'confirmed'].includes(selectedReg.status)
                }
                onClick={() => handleStatusUpdate(selectedReg._id, 'cancelled')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FEE2E2] text-[#DC2626] hover:bg-[#FECACA] text-xs font-semibold disabled:opacity-45 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            </div>

            {/* Append-only Note Form */}
            <form onSubmit={handleAddNote} className="flex items-center gap-2">
              <input
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add an immutable staff note..."
                className="flex-1 rounded-xl border border-[#E2DFF2] bg-[#FAF9FE] focus:bg-white px-3.5 py-2 text-xs sm:text-sm outline-none focus:border-[#5B45F8]"
              />
              <button
                type="submit"
                disabled={isAddingNote || !noteText.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B45F8] hover:bg-[#4C36EB] text-white text-xs font-semibold cursor-pointer disabled:opacity-45"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isAddingNote ? 'Saving...' : 'Add Note'}</span>
              </button>
            </form>

            {/* Immutable Audit History */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-bold text-[#1E1B4B] flex items-center gap-2">
                  <History className="w-4 h-4 text-[#5B45F8]" />
                  <span>Registration Timeline</span>
                </h4>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B6A88] bg-[#F4F5FA] px-2 py-0.5 rounded-full">
                  <Lock className="w-3 h-3" />
                  Immutable
                </span>
              </div>

              {!selectedReg.history || selectedReg.history.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#FAF9FE] border border-[#ECEAF6] text-xs text-[#6B6A88]">
                  Created on{' '}
                  {formatDateTime(
                    selectedReg.reservedAt || selectedReg.createdAt
                  )}
                  .
                </div>
              ) : (
                <div className="space-y-3 border-l-2 border-[#E5E2F3] ml-2 pl-4">
                  {selectedReg.history.map((entry, idx) => {
                    const actor =
                      typeof entry.changedBy === 'object' && entry.changedBy
                        ? entry.changedBy.email
                        : entry.changedBy || 'System';
                    const isNoteOnly =
                      entry.fromStatus && entry.fromStatus === entry.toStatus;
                    return (
                      <div key={idx} className="relative">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#5B45F8] absolute -left-[21px] top-1.5 ring-4 ring-white" />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[#1E1B4B]">
                            {isNoteOnly
                              ? 'Staff Note'
                              : entry.fromStatus
                              ? `${
                                  STATUS_META[entry.fromStatus]?.label ||
                                  entry.fromStatus
                                } → ${
                                  STATUS_META[entry.toStatus]?.label ||
                                  entry.toStatus
                                }`
                              : `Created as ${
                                  STATUS_META[entry.toStatus]?.label ||
                                  entry.toStatus
                                }`}
                          </p>
                          <span className="text-[11px] text-[#8E8CA8]">
                            {formatDateTime(entry.at)}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B6A88] mt-0.5">
                          By {actor}
                          {entry.note ? ` — "${entry.note}"` : ''}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
