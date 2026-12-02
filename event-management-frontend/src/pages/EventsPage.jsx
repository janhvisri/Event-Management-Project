import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Archive,
  RotateCcw,
  Calendar,
  MapPin,
  Eye,
  Loader2,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import FeedbackBanner from '../components/FeedbackBanner';
import {
  useGetEventsQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
  useToggleArchiveEventMutation,
} from '../features/events/eventsAPI';
import { useGetAllSessionsQuery } from '../features/sessions/sessionsAPI';
import {
  formatDateShort,
  deriveEventStatus,
  getApiErrorMessage,
} from '../utils/formatters';

const ACCENT_CLASSES = [
  'from-indigo-900 to-purple-700',
  'from-violet-900 to-fuchsia-700',
  'from-slate-800 to-indigo-800',
  'from-purple-900 to-indigo-700',
];

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | 'view' | 'archive' | null
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [formState, setFormState] = useState({
    name: '',
    description: '',
    startDate: '',
    endDate: '',
    venue: '',
  });
  const [feedback, setFeedback] = useState(null);

  const {
    data: events = [],
    isLoading,
    error: fetchError,
  } = useGetEventsQuery(includeArchived);
  const { data: sessions = [] } = useGetAllSessionsQuery();

  useEffect(() => {
    const eventIdParam = searchParams.get('eventId');
    if (eventIdParam && events.length > 0) {
      const match = events.find((e) => e._id === eventIdParam);
      if (match) {
        setSelectedEvent(match);
        setModalMode('view');
        setSearchParams({}, { replace: true });
      }
    }
  }, [searchParams, events, setSearchParams]);

  const [createEvent, { isLoading: isCreating }] = useCreateEventMutation();
  const [updateEvent, { isLoading: isUpdating }] = useUpdateEventMutation();
  const [toggleArchiveEvent, { isLoading: isArchiving }] =
    useToggleArchiveEventMutation();

  const itemsPerPage = 5;
  const totalPages = Math.max(1, Math.ceil(events.length / itemsPerPage));
  const safePage = Math.min(page, totalPages);
  const pagedEvents = useMemo(
    () =>
      events.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage),
    [events, safePage]
  );

  const getSessionCount = (eventId) =>
    sessions.filter((s) => s.event === eventId && !s.archived).length;

  const openCreateModal = () => {
    setSelectedEvent(null);
    setFormState({
      name: '',
      description: '',
      startDate: '',
      endDate: '',
      venue: '',
    });
    setModalMode('create');
  };

  const openEditModal = (evt) => {
    setSelectedEvent(evt);
    setFormState({
      name: evt.name || '',
      description: evt.description || '',
      startDate: evt.startDate ? evt.startDate.slice(0, 10) : '',
      endDate: evt.endDate ? evt.endDate.slice(0, 10) : '',
      venue: evt.venue || '',
    });
    setModalMode('edit');
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.startDate || !formState.endDate) {
      setFeedback({
        type: 'error',
        message: 'Event name, start date, and end date are required.',
      });
      return;
    }

    try {
      if (modalMode === 'create') {
        await createEvent(formState).unwrap();
        setFeedback({ type: 'success', message: 'Event created successfully.' });
      } else if (modalMode === 'edit' && selectedEvent) {
        await updateEvent({ id: selectedEvent._id, ...formState }).unwrap();
        setFeedback({ type: 'success', message: 'Event updated successfully.' });
      }
      setModalMode(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'Unable to save event.'),
      });
    }
  };

  const handleConfirmArchiveToggle = async () => {
    if (!selectedEvent) return;
    try {
      const updated = await toggleArchiveEvent(selectedEvent._id).unwrap();
      setFeedback({
        type: 'success',
        message: updated.archived
          ? `"${selectedEvent.name}" archived.`
          : `"${selectedEvent.name}" restored.`,
      });
      setModalMode(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'Unable to update archive status.'),
      });
    }
  };

  return (
    <DashboardLayout role="organizer" searchPlaceholder="Search events...">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#1E1B4B] tracking-tight">
            Events
          </h1>
          <p className="text-sm text-[#6B6A88] mt-1">Manage all events</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setIncludeArchived((v) => !v);
              setPage(1);
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              includeArchived
                ? 'border-[#5B45F8] bg-[#EEF0FF] text-[#5B45F8]'
                : 'border-[#E5E2F3] bg-white text-[#4E4C6E] hover:bg-[#FAF9FE]'
            }`}
          >
            <Archive className="w-4 h-4" />
            <span>{includeArchived ? 'Showing All' : 'Include Archived'}</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-[#5B45F8] to-[#6E56FF] hover:from-[#4C36EB] hover:to-[#5B45F8] text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-[0_6px_18px_rgba(91,69,248,0.28)] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Event</span>
          </button>
        </div>
      </div>

      {fetchError && (
        <FeedbackBanner
          type="error"
          message={getApiErrorMessage(fetchError, 'Failed to fetch events.')}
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
            <span>Loading events...</span>
          </div>
        ) : events.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#6B6A88]">
            No events found. Click <strong>Create Event</strong> to add one.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F0EEF8] text-xs font-semibold text-[#6B6A88] uppercase tracking-wider">
                    <th className="py-3.5 px-3">Event Title</th>
                    <th className="py-3.5 px-3">Date</th>
                    <th className="py-3.5 px-3">Sessions</th>
                    <th className="py-3.5 px-3">Status</th>
                    <th className="py-3.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F3FA] text-sm">
                  {pagedEvents.map((evt, idx) => (
                    <tr
                      key={evt._id}
                      className="hover:bg-[#FAF9FE] transition-colors"
                    >
                      <td className="py-4 px-3">
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`w-11 h-9 rounded-lg bg-gradient-to-br ${
                              ACCENT_CLASSES[idx % ACCENT_CLASSES.length]
                            } flex items-center justify-center text-white shrink-0 shadow-sm`}
                          >
                            <Calendar className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#1E1B4B] truncate">
                              {evt.name}
                            </p>
                            <p className="text-xs text-[#8E8CA8] flex items-center gap-1 mt-0.5 truncate">
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span>{evt.venue || 'Venue TBA'}</span>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-3 text-[#4E4C6E] whitespace-nowrap">
                        {formatDateShort(evt.startDate)}
                      </td>
                      <td className="py-4 px-3 font-medium text-[#1E1B4B]">
                        {getSessionCount(evt._id)}
                      </td>
                      <td className="py-4 px-3">
                        <StatusBadge
                          type="event"
                          status={deriveEventStatus(evt)}
                        />
                      </td>
                      <td className="py-4 px-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedEvent(evt);
                              setModalMode('view');
                            }}
                            title="View event details"
                            aria-label={`View ${evt.name}`}
                            className="p-2 rounded-lg text-[#5B5A7A] hover:text-[#5B45F8] hover:bg-[#EEF0FF] transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(evt)}
                            title="Edit event"
                            aria-label={`Edit ${evt.name}`}
                            className="p-2 rounded-lg text-[#5B5A7A] hover:text-[#5B45F8] hover:bg-[#EEF0FF] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedEvent(evt);
                              setModalMode('archive');
                            }}
                            title={evt.archived ? 'Restore event' : 'Archive event'}
                            aria-label={
                              evt.archived
                                ? `Restore ${evt.name}`
                                : `Archive ${evt.name}`
                            }
                            className={`p-2 rounded-lg transition-colors cursor-pointer ${
                              evt.archived
                                ? 'text-[#15803D] hover:bg-[#E6FAF0]'
                                : 'text-[#5B5A7A] hover:text-[#D97706] hover:bg-[#FEF3C7]'
                            }`}
                          >
                            {evt.archived ? (
                              <RotateCcw className="w-4 h-4" />
                            ) : (
                              <Archive className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={events.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Create / Edit Event Modal */}
      <Modal
        isOpen={modalMode === 'create' || modalMode === 'edit'}
        onClose={() => setModalMode(null)}
        title={modalMode === 'edit' ? 'Edit Event' : 'Create New Event'}
        subtitle="Saved directly via backend Events API"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
              Event Name *
            </label>
            <input
              type="text"
              required
              value={formState.name}
              onChange={(e) =>
                setFormState((s) => ({ ...s, name: e.target.value }))
              }
              placeholder="e.g., Tech Summit 2026"
              className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={formState.description}
              onChange={(e) =>
                setFormState((s) => ({ ...s, description: e.target.value }))
              }
              placeholder="Brief overview of the conference or workshop"
              className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
                Start Date *
              </label>
              <input
                type="date"
                required
                value={formState.startDate}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, startDate: e.target.value }))
                }
                className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
                End Date *
              </label>
              <input
                type="date"
                required
                value={formState.endDate}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, endDate: e.target.value }))
                }
                className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
              Venue
            </label>
            <input
              type="text"
              value={formState.venue}
              onChange={(e) =>
                setFormState((s) => ({ ...s, venue: e.target.value }))
              }
              placeholder="e.g., Grand Convention Center"
              className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8]"
            />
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
                ? 'Save Changes'
                : 'Create Event'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Event Details Modal */}
      <Modal
        isOpen={modalMode === 'view'}
        onClose={() => setModalMode(null)}
        title={selectedEvent?.name || 'Event Details'}
        subtitle={selectedEvent?.venue || 'Venue TBA'}
      >
        {selectedEvent && (
          <div className="space-y-3 text-sm text-[#4E4C6E]">
            <p>{selectedEvent.description || 'No description provided.'}</p>
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#FAF9FE] border border-[#ECEAF6] text-xs">
              <div>
                <p className="text-[#8E8CA8]">Start Date</p>
                <p className="font-semibold text-[#1E1B4B] mt-0.5">
                  {formatDateShort(selectedEvent.startDate)}
                </p>
              </div>
              <div>
                <p className="text-[#8E8CA8]">End Date</p>
                <p className="font-semibold text-[#1E1B4B] mt-0.5">
                  {formatDateShort(selectedEvent.endDate)}
                </p>
              </div>
              <div>
                <p className="text-[#8E8CA8]">Active Sessions</p>
                <p className="font-semibold text-[#1E1B4B] mt-0.5">
                  {getSessionCount(selectedEvent._id)}
                </p>
              </div>
              <div>
                <p className="text-[#8E8CA8]">Status</p>
                <div className="mt-0.5">
                  <StatusBadge
                    type="event"
                    status={deriveEventStatus(selectedEvent)}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Archive / Restore Confirmation Modal */}
      <Modal
        isOpen={modalMode === 'archive'}
        onClose={() => setModalMode(null)}
        title={selectedEvent?.archived ? 'Restore Event' : 'Archive Event'}
        subtitle="Confirm action"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#4E4C6E]">
            {selectedEvent?.archived ? 'Restore' : 'Archive'}{' '}
            <span className="font-semibold text-[#1E1B4B]">
              {selectedEvent?.name}
            </span>
            ?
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
              disabled={isArchiving}
              onClick={handleConfirmArchiveToggle}
              className={`px-4 py-2 rounded-xl text-white text-sm font-semibold cursor-pointer disabled:opacity-50 ${
                selectedEvent?.archived
                  ? 'bg-[#16A34A] hover:bg-[#15803D]'
                  : 'bg-[#D97706] hover:bg-[#B45309]'
              }`}
            >
              {isArchiving
                ? 'Updating...'
                : selectedEvent?.archived
                ? 'Restore Event'
                : 'Archive Event'}
            </button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
