import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  UserPlus,
  Clock,
  MapPin,
  Loader2,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import FeedbackBanner from '../components/FeedbackBanner';
import { useGetEventsQuery } from '../features/events/eventsAPI';
import {
  useGetAllSessionsQuery,
  useCreateSessionMutation,
  useUpdateSessionMutation,
  useDeleteSessionMutation,
  useAssignStaffToSessionMutation,
} from '../features/sessions/sessionsAPI';
import { useGetUsersQuery } from '../features/staff/staffAPI';
import { formatDateTime, getApiErrorMessage } from '../utils/formatters';

export default function SessionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | 'assign' | 'delete' | null
  const [selectedSession, setSelectedSession] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const [formState, setFormState] = useState({
    eventId: '',
    title: '',
    startTime: '',
    durationMinutes: 60,
    location: '',
    capacity: 30,
  });
  const [assignStaffId, setAssignStaffId] = useState('');

  const { data: events = [] } = useGetEventsQuery();
  const {
    data: sessions = [],
    isLoading,
    error: fetchError,
  } = useGetAllSessionsQuery();
  const { data: users = [] } = useGetUsersQuery();

  const [createSession, { isLoading: isCreating }] = useCreateSessionMutation();
  const [updateSession, { isLoading: isUpdating }] = useUpdateSessionMutation();
  const [deleteSession, { isLoading: isDeleting }] = useDeleteSessionMutation();
  const [assignStaffToSession, { isLoading: isAssigning }] =
    useAssignStaffToSessionMutation();

  const staffUsers = useMemo(
    () => users.filter((u) => u.role === 'staff'),
    [users]
  );

  const itemsPerPage = 5;
  const totalPages = Math.max(1, Math.ceil(sessions.length / itemsPerPage));
  const safePage = Math.min(page, totalPages);
  const pagedSessions = useMemo(
    () =>
      sessions.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage),
    [sessions, safePage]
  );

  const getEventName = (eventId) =>
    events.find((e) => e._id === eventId)?.name || 'Unknown Event';

  const openCreateModal = () => {
    setSelectedSession(null);
    setFormState({
      eventId: events[0]?._id || '',
      title: '',
      startTime: '',
      durationMinutes: 60,
      location: '',
      capacity: 30,
    });
    setModalMode('create');
  };

  const openEditModal = (ses) => {
    setSelectedSession(ses);
    setFormState({
      eventId: ses.event || events[0]?._id || '',
      title: ses.title || '',
      startTime: ses.startTime ? ses.startTime.slice(0, 16) : '',
      durationMinutes: ses.durationMinutes || 60,
      location: ses.location || '',
      capacity: ses.capacity || 30,
    });
    setModalMode('edit');
  };

  useEffect(() => {
    const sessionIdParam = searchParams.get('sessionId');
    if (sessionIdParam && sessions.length > 0) {
      const match = sessions.find((s) => s._id === sessionIdParam);
      if (match) {
        openEditModal(match);
        setSearchParams({}, { replace: true });
      }
    }
  }, [searchParams, sessions, events, setSearchParams]);

  const openAssignModal = (ses) => {
    setSelectedSession(ses);
    setAssignStaffId(staffUsers[0]?._id || '');
    setModalMode('assign');
  };

  const handleSaveSession = async (e) => {
    e.preventDefault();
    if (!formState.eventId || !formState.title.trim() || !formState.startTime) {
      setFeedback({
        type: 'error',
        message: 'Event, session title, and start time are required.',
      });
      return;
    }

    const payload = {
      title: formState.title.trim(),
      startTime: new Date(formState.startTime).toISOString(),
      durationMinutes: Number(formState.durationMinutes),
      location: formState.location.trim(),
      capacity: Number(formState.capacity),
    };

    try {
      if (modalMode === 'create') {
        await createSession({ eventId: formState.eventId, ...payload }).unwrap();
        setFeedback({ type: 'success', message: 'Session created successfully.' });
      } else if (modalMode === 'edit' && selectedSession) {
        await updateSession({ id: selectedSession._id, ...payload }).unwrap();
        setFeedback({ type: 'success', message: 'Session updated successfully.' });
      }
      setModalMode(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'Unable to save session.'),
      });
    }
  };

  const handleAssignStaff = async (e) => {
    e.preventDefault();
    if (!selectedSession || !assignStaffId) return;
    try {
      await assignStaffToSession({
        sessionId: selectedSession._id,
        staffId: assignStaffId,
      }).unwrap();
      setFeedback({
        type: 'success',
        message: `Staff assigned to "${selectedSession.title}".`,
      });
      setModalMode(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'Unable to assign staff.'),
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedSession) return;
    try {
      await deleteSession(selectedSession._id).unwrap();
      setFeedback({
        type: 'success',
        message: `Session "${selectedSession.title}" deleted.`,
      });
      setModalMode(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'Unable to delete session.'),
      });
    }
  };

  return (
    <DashboardLayout role="organizer" searchPlaceholder="Search sessions...">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#1E1B4B] tracking-tight">
            Sessions
          </h1>
          <p className="text-sm text-[#6B6A88] mt-1">Manage event sessions</p>
        </div>

        <button
          type="button"
          disabled={events.length === 0}
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-[#5B45F8] to-[#6E56FF] hover:from-[#4C36EB] hover:to-[#5B45F8] text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-[0_6px_18px_rgba(91,69,248,0.28)] transition-all cursor-pointer self-start sm:self-auto disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>Add Session</span>
        </button>
      </div>

      {fetchError && (
        <FeedbackBanner
          type="error"
          message={getApiErrorMessage(fetchError, 'Failed to load sessions.')}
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
        {isLoading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#6B6A88]">
            <Loader2 className="w-5 h-5 animate-spin text-[#5B45F8]" />
            <span>Loading sessions...</span>
          </div>
        ) : sessions.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#6B6A88]">
            No active sessions found. Create an event first, then click{' '}
            <strong>Add Session</strong>.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F0EEF8] text-xs font-semibold text-[#6B6A88] uppercase tracking-wider">
                    <th className="py-3.5 px-3">Session Title</th>
                    <th className="py-3.5 px-3">Event</th>
                    <th className="py-3.5 px-3">Date &amp; Time</th>
                    <th className="py-3.5 px-3">Capacity</th>
                    <th className="py-3.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F3FA] text-sm">
                  {pagedSessions.map((ses) => {
                    const activeSeats = ses.activeSeats ?? 0;
                    const isFull = activeSeats >= ses.capacity;
                    const fillPct = Math.min(
                      100,
                      Math.round((activeSeats / ses.capacity) * 100)
                    );
                    return (
                      <tr
                        key={ses._id}
                        className="hover:bg-[#FAF9FE] transition-colors"
                      >
                        <td className="py-4 px-3">
                          <p className="font-semibold text-[#1E1B4B]">
                            {ses.title}
                          </p>
                          <p className="text-xs text-[#8E8CA8] flex items-center gap-2 mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {ses.location || 'Room TBA'}
                            </span>
                            <span>&bull;</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {ses.durationMinutes} min
                            </span>
                          </p>
                        </td>
                        <td className="py-4 px-3 text-[#4E4C6E]">
                          {getEventName(ses.event)}
                        </td>
                        <td className="py-4 px-3 text-[#4E4C6E] whitespace-nowrap">
                          {formatDateTime(ses.startTime)}
                        </td>
                        <td className="py-4 px-3">
                          <div className="flex items-center gap-3">
                            <span className="font-semibold text-[#1E1B4B] tabular-nums">
                              {activeSeats}/{ses.capacity}
                            </span>
                            <div className="w-20 h-1.5 bg-[#ECEAF6] rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  isFull ? 'bg-[#EF4444]' : 'bg-[#5B45F8]'
                                }`}
                                style={{ width: `${fillPct}%` }}
                              />
                            </div>
                            {isFull && (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626]">
                                Full
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openAssignModal(ses)}
                              title="Assign staff"
                              aria-label={`Assign staff to ${ses.title}`}
                              className="p-2 rounded-lg text-[#5B5A7A] hover:text-[#5B45F8] hover:bg-[#EEF0FF] transition-colors cursor-pointer"
                            >
                              <UserPlus className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(ses)}
                              title="Edit session"
                              aria-label={`Edit ${ses.title}`}
                              className="p-2 rounded-lg text-[#5B5A7A] hover:text-[#5B45F8] hover:bg-[#EEF0FF] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSession(ses);
                                setModalMode('delete');
                              }}
                              title="Delete session"
                              aria-label={`Delete ${ses.title}`}
                              className="p-2 rounded-lg text-[#5B5A7A] hover:text-[#DC2626] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={sessions.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Add / Edit Session Modal */}
      <Modal
        isOpen={modalMode === 'create' || modalMode === 'edit'}
        onClose={() => setModalMode(null)}
        title={modalMode === 'edit' ? 'Edit Session' : 'Add Session'}
        subtitle="Configure session schedule, room location, and seat capacity"
      >
        <form onSubmit={handleSaveSession} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
              Parent Event *
            </label>
            <select
              disabled={modalMode === 'edit'}
              value={formState.eventId}
              onChange={(e) =>
                setFormState((s) => ({ ...s, eventId: e.target.value }))
              }
              className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8] bg-white disabled:bg-[#F4F5FA]"
            >
              {events.map((evt) => (
                <option key={evt._id} value={evt._id}>
                  {evt.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
              Session Title *
            </label>
            <input
              type="text"
              required
              value={formState.title}
              onChange={(e) =>
                setFormState((s) => ({ ...s, title: e.target.value }))
              }
              placeholder="e.g., React Advanced"
              className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
                Start Time *
              </label>
              <input
                type="datetime-local"
                required
                value={formState.startTime}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, startTime: e.target.value }))
                }
                className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
                Duration (minutes) *
              </label>
              <input
                type="number"
                min={15}
                required
                value={formState.durationMinutes}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    durationMinutes: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
                Location within Venue
              </label>
              <input
                type="text"
                value={formState.location}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, location: e.target.value }))
                }
                placeholder="e.g., Main Hall"
                className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
                Seat Capacity *
              </label>
              <input
                type="number"
                min={1}
                required
                value={formState.capacity}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, capacity: e.target.value }))
                }
                className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F0EEF8]">
            <button
              type="button"
              onClick={() => setModalMode(null)}
              className="px-4 py-2 rounded-xl border border-[#E5E2F3] text-sm font-medium text-[#4E4C6E] hover:bg-[#F4F5FA] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating || isUpdating}
              className="px-4 py-2 rounded-xl bg-[#5B45F8] hover:bg-[#4C36EB] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {isCreating || isUpdating
                ? 'Saving...'
                : modalMode === 'edit'
                ? 'Save Session'
                : 'Add Session'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Staff Modal */}
      <Modal
        isOpen={modalMode === 'assign'}
        onClose={() => setModalMode(null)}
        title="Assign Staff to Session"
        subtitle={selectedSession?.title}
      >
        {staffUsers.length === 0 ? (
          <p className="text-sm text-[#6B6A88]">
            No staff accounts exist yet. Add a staff user under Staff Management
            first.
          </p>
        ) : (
          <form onSubmit={handleAssignStaff} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
                Select Check-in Staff Member
              </label>
              <select
                value={assignStaffId}
                onChange={(e) => setAssignStaffId(e.target.value)}
                className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8] bg-white"
              >
                {staffUsers.map((st) => (
                  <option key={st._id} value={st._id}>
                    {st.email}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F0EEF8]">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-4 py-2 rounded-xl border border-[#E5E2F3] text-sm font-medium text-[#4E4C6E] hover:bg-[#F4F5FA] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isAssigning}
                className="px-4 py-2 rounded-xl bg-[#5B45F8] hover:bg-[#4C36EB] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {isAssigning ? 'Assigning...' : 'Assign Staff'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Session Confirmation Modal */}
      <Modal
        isOpen={modalMode === 'delete'}
        onClose={() => setModalMode(null)}
        title="Delete Session"
        subtitle="Confirm permanent deletion"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#4E4C6E]">
            Delete session{' '}
            <span className="font-semibold text-[#1E1B4B]">
              {selectedSession?.title}
            </span>
            ? This removes the session and its registrations and assignments.
          </p>
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F0EEF8]">
            <button
              type="button"
              onClick={() => setModalMode(null)}
              className="px-4 py-2 rounded-xl border border-[#E5E2F3] text-sm font-medium text-[#4E4C6E] hover:bg-[#F4F5FA] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              className="px-4 py-2 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {isDeleting ? 'Deleting...' : 'Delete Session'}
            </button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
