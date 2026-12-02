import React, { useState, useMemo } from 'react';
import {
  Users,
  UserPlus,
  Presentation,
  CalendarCheck,
  Mail,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';
import FeedbackBanner from '../components/FeedbackBanner';
import {
  useGetUsersQuery,
  useRegisterStaffMutation,
} from '../features/staff/staffAPI';
import {
  useGetAllSessionsQuery,
  useGetAllAssignmentsQuery,
  useAssignStaffToSessionMutation,
  useRemoveAssignmentMutation,
} from '../features/sessions/sessionsAPI';
import { useGetEventsQuery } from '../features/events/eventsAPI';
import {
  formatDateShort,
  formatDateTime,
  getDisplayNameFromEmail,
  getInitials,
  getApiErrorMessage,
} from '../utils/formatters';

export default function StaffManagementPage() {
  const [modalMode, setModalMode] = useState(null); // 'assign' | 'createStaff' | 'remove' | null
  const [assignForm, setAssignForm] = useState({ staffId: '', sessionId: '' });
  const [newStaffForm, setNewStaffForm] = useState({ email: '', password: '' });
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const {
    data: users = [],
    isLoading: usersLoading,
    error: usersError,
  } = useGetUsersQuery();
  const { data: sessions = [] } = useGetAllSessionsQuery();
  const { data: events = [] } = useGetEventsQuery();
  const { data: assignments = [], isLoading: assignmentsLoading } =
    useGetAllAssignmentsQuery();

  const [assignStaffToSession, { isLoading: isAssigning }] =
    useAssignStaffToSessionMutation();
  const [removeAssignment, { isLoading: isRemoving }] =
    useRemoveAssignmentMutation();
  const [registerStaff, { isLoading: isCreatingStaff }] =
    useRegisterStaffMutation();

  const staffUsers = useMemo(
    () => users.filter((u) => u.role === 'staff'),
    [users]
  );

  const coveredSessionCount = useMemo(
    () =>
      new Set(
        assignments
          .filter((a) => a.session?._id)
          .map((a) => a.session._id)
      ).size,
    [assignments]
  );

  const getEvent = (id) => events.find((e) => e._id === id);

  const openAssignModal = () => {
    setAssignForm({
      staffId: staffUsers[0]?._id || '',
      sessionId: sessions[0]?._id || '',
    });
    setModalMode('assign');
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignForm.staffId || !assignForm.sessionId) {
      setFeedback({
        type: 'error',
        message: 'Please select both a staff member and a session.',
      });
      return;
    }

    try {
      await assignStaffToSession({
        sessionId: assignForm.sessionId,
        staffId: assignForm.staffId,
      }).unwrap();
      setFeedback({
        type: 'success',
        message: 'Staff member assigned to session successfully.',
      });
      setModalMode(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'Unable to assign staff member.'),
      });
    }
  };

  const handleConfirmRemove = async () => {
    if (!selectedAssignment) return;
    try {
      await removeAssignment({
        sessionId: selectedAssignment.session?._id,
        staffId: selectedAssignment.staff?._id,
      }).unwrap();
      setFeedback({
        type: 'success',
        message: 'Staff assignment removed.',
      });
      setModalMode(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'Unable to remove assignment.'),
      });
    }
  };

  const handleCreateStaffSubmit = async (e) => {
    e.preventDefault();
    if (!newStaffForm.email.trim() || !newStaffForm.password) {
      setFeedback({
        type: 'error',
        message: 'Email and password are required to create a staff account.',
      });
      return;
    }

    try {
      await registerStaff({
        email: newStaffForm.email.trim(),
        password: newStaffForm.password,
      }).unwrap();
      setFeedback({
        type: 'success',
        message: `Staff account "${newStaffForm.email.trim()}" created.`,
      });
      setNewStaffForm({ email: '', password: '' });
      setModalMode(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'Unable to create staff account.'),
      });
    }
  };

  return (
    <DashboardLayout
      role="organizer"
      searchPlaceholder="Search staff or sessions..."
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#1E1B4B] tracking-tight">
            Staff Management
          </h1>
          <p className="text-sm text-[#6B6A88] mt-1">
            Manage check-in staff accounts and assign them to sessions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setNewStaffForm({ email: '', password: '' });
              setModalMode('createStaff');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5E2F3] bg-white hover:bg-[#FAF9FE] text-sm font-medium text-[#1E1B4B] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#5B45F8]" />
            <span>Add Staff Member</span>
          </button>

          <button
            type="button"
            disabled={staffUsers.length === 0 || sessions.length === 0}
            onClick={openAssignModal}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-[#5B45F8] to-[#6E56FF] hover:from-[#4C36EB] hover:to-[#5B45F8] text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-[0_6px_18px_rgba(91,69,248,0.28)] transition-all cursor-pointer disabled:opacity-50"
          >
            <UserPlus className="w-4 h-4" />
            <span>Assign Staff</span>
          </button>
        </div>
      </div>

      {usersError && (
        <FeedbackBanner
          type="error"
          message={getApiErrorMessage(usersError, 'Failed to load staff users.')}
        />
      )}

      {feedback && (
        <FeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback(null)}
        />
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 mb-6">
        <StatCard
          title="Check-in Staff Members"
          value={usersLoading ? '—' : staffUsers.length}
          icon={Users}
          iconBg="bg-[#EEEBFF]"
          iconColor="text-[#5B45F8]"
        />
        <StatCard
          title="Active Assignments"
          value={assignmentsLoading ? '—' : assignments.length}
          icon={CalendarCheck}
          iconBg="bg-[#E6F1FF]"
          iconColor="text-[#2589FF]"
        />
        <StatCard
          title="Sessions Covered"
          value={
            assignmentsLoading
              ? '—'
              : `${coveredSessionCount} / ${sessions.length}`
          }
          icon={Presentation}
          iconBg="bg-[#E6FAF0]"
          iconColor="text-[#16A34A]"
        />
      </div>

      {/* Staff Assignments Table */}
      <div className="bg-white rounded-2xl border border-[#ECEAF6] shadow-[0_2px_12px_rgba(30,27,75,0.03)] p-4 sm:p-6 mb-6">
        <div className="mb-4">
          <h2 className="text-base sm:text-lg font-bold text-[#1E1B4B]">
            Session Assignments
          </h2>
          <p className="text-xs text-[#6B6A88] mt-0.5">
            Check-in staff assigned across sessions
          </p>
        </div>

        {assignmentsLoading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#6B6A88]">
            <Loader2 className="w-5 h-5 animate-spin text-[#5B45F8]" />
            <span>Loading assignments...</span>
          </div>
        ) : assignments.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#6B6A88]">
            No staff assignments yet. Click <strong>Assign Staff</strong> to
            assign a staff member to a session.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F0EEF8] text-xs font-semibold text-[#6B6A88] uppercase tracking-wider">
                  <th className="py-3.5 px-3">Staff Member</th>
                  <th className="py-3.5 px-3">Session</th>
                  <th className="py-3.5 px-3">Event</th>
                  <th className="py-3.5 px-3">Schedule</th>
                  <th className="py-3.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F3FA] text-sm">
                {assignments.map((asgn) => {
                  const st = asgn.staff;
                  const ses = asgn.session;
                  return (
                    <tr
                      key={asgn._id}
                      className="hover:bg-[#FAF9FE] transition-colors"
                    >
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#EEF0FF] text-[#5B45F8] text-xs font-bold flex items-center justify-center shrink-0">
                            {getInitials(st?.email)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#1E1B4B] truncate">
                              {getDisplayNameFromEmail(st?.email)}
                            </p>
                            <p className="text-xs text-[#6B6A88] truncate">
                              {st?.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-medium text-[#1E1B4B]">
                        {ses?.title || '—'}
                      </td>
                      <td className="py-3.5 px-3 text-[#4E4C6E]">
                        {ses?.event?.name || '—'}
                      </td>
                      <td className="py-3.5 px-3 text-[#4E4C6E] whitespace-nowrap">
                        {ses?.startTime ? formatDateTime(ses.startTime) : '—'}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAssignment(asgn);
                            setModalMode('remove');
                          }}
                          title="Remove assignment"
                          aria-label={`Remove assignment for ${st?.email}`}
                          className="p-2 rounded-lg text-[#5B5A7A] hover:text-[#DC2626] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Staff Accounts Directory */}
      <div className="bg-white rounded-2xl border border-[#ECEAF6] shadow-[0_2px_12px_rgba(30,27,75,0.03)] p-4 sm:p-6">
        <div className="mb-4">
          <h2 className="text-base sm:text-lg font-bold text-[#1E1B4B]">
            Staff Directory
          </h2>
          <p className="text-xs text-[#6B6A88] mt-0.5">
            All check-in staff accounts
          </p>
        </div>

        {usersLoading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#6B6A88]">
            <Loader2 className="w-5 h-5 animate-spin text-[#5B45F8]" />
            <span>Loading staff accounts...</span>
          </div>
        ) : staffUsers.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#6B6A88]">
            No staff accounts found. Click <strong>Add Staff Member</strong> to
            register one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F0EEF8] text-xs font-semibold text-[#6B6A88] uppercase tracking-wider">
                  <th className="py-3.5 px-3">Staff Member</th>
                  <th className="py-3.5 px-3">Role</th>
                  <th className="py-3.5 px-3">Created</th>
                  <th className="py-3.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F3FA] text-sm">
                {staffUsers.map((st) => (
                  <tr
                    key={st._id}
                    className="hover:bg-[#FAF9FE] transition-colors"
                  >
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#EEF0FF] text-[#5B45F8] text-xs font-bold flex items-center justify-center shrink-0">
                          {getInitials(st.email)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#1E1B4B] truncate">
                            {getDisplayNameFromEmail(st.email)}
                          </p>
                          <p className="text-xs text-[#6B6A88] flex items-center gap-1 truncate">
                            <Mail className="w-3 h-3 shrink-0" />
                            <span>{st.email}</span>
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EEF0FF] text-[#5B45F8] capitalize">
                        {st.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-[#4E4C6E]">
                      {formatDateShort(st.createdAt)}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <button
                        type="button"
                        disabled={sessions.length === 0}
                        onClick={() => {
                          setAssignForm({
                            staffId: st._id,
                            sessionId: sessions[0]?._id || '',
                          });
                          setModalMode('assign');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEF0FF] hover:bg-[#E0E4FF] text-xs font-semibold text-[#5B45F8] cursor-pointer disabled:opacity-50"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Assign to Session</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Assign Staff Modal */}
      <Modal
        isOpen={modalMode === 'assign'}
        onClose={() => setModalMode(null)}
        title="Assign Staff to Session"
        subtitle="Select a staff member and target session"
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
              Select Staff Member *
            </label>
            <select
              required
              value={assignForm.staffId}
              onChange={(e) =>
                setAssignForm((f) => ({ ...f, staffId: e.target.value }))
              }
              className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8] bg-white"
            >
              {staffUsers.map((st) => (
                <option key={st._id} value={st._id}>
                  {st.email}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
              Select Session *
            </label>
            <select
              required
              value={assignForm.sessionId}
              onChange={(e) =>
                setAssignForm((f) => ({ ...f, sessionId: e.target.value }))
              }
              className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8] bg-white"
            >
              {sessions.map((ses) => {
                const evt = getEvent(ses.event);
                return (
                  <option key={ses._id} value={ses._id}>
                    {ses.title} — {evt?.name || 'Event'}
                  </option>
                );
              })}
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
      </Modal>

      {/* Remove Assignment Confirmation Modal */}
      <Modal
        isOpen={modalMode === 'remove'}
        onClose={() => setModalMode(null)}
        title="Remove Staff Assignment"
        subtitle="Confirm removal"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#4E4C6E]">
            Remove{' '}
            <span className="font-semibold text-[#1E1B4B]">
              {selectedAssignment?.staff?.email}
            </span>{' '}
            from{' '}
            <span className="font-semibold text-[#1E1B4B]">
              {selectedAssignment?.session?.title}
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
              disabled={isRemoving}
              onClick={handleConfirmRemove}
              className="px-4 py-2 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {isRemoving ? 'Removing...' : 'Remove Assignment'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Register New Staff Modal */}
      <Modal
        isOpen={modalMode === 'createStaff'}
        onClose={() => setModalMode(null)}
        title="Add Staff Member"
        subtitle="Creates a check-in staff account"
      >
        <form onSubmit={handleCreateStaffSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
              Staff Email *
            </label>
            <input
              type="email"
              required
              value={newStaffForm.email}
              onChange={(e) =>
                setNewStaffForm((f) => ({ ...f, email: e.target.value }))
              }
              placeholder="e.g., desk2@example.com"
              className="w-full rounded-xl border border-[#E2DFF2] px-3.5 py-2.5 text-sm outline-none focus:border-[#5B45F8]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4E4C6E] mb-1.5">
              Password *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newStaffForm.password}
              onChange={(e) =>
                setNewStaffForm((f) => ({ ...f, password: e.target.value }))
              }
              placeholder="Minimum 6 characters"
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
              disabled={isCreatingStaff}
              className="px-4 py-2 rounded-xl bg-[#5B45F8] hover:bg-[#4C36EB] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {isCreatingStaff ? 'Creating...' : 'Create Staff'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
