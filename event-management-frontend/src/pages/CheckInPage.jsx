import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  CheckCircle2,
  UserCheck,
  Shield,
  Calendar,
  MapPin,
  Loader2,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import FeedbackBanner from '../components/FeedbackBanner';
import { useGetEventsQuery } from '../features/events/eventsAPI';
import {
  useSearchRegistrationsQuery,
  useChangeRegistrationStatusMutation,
} from '../features/registrations/registrationsAPI';
import { formatDateTime, getApiErrorMessage } from '../utils/formatters';

export default function CheckInPage() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [checkedAttendee, setCheckedAttendee] = useState(null);
  const [activeRegId, setActiveRegId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setQuery(qParam);
      setCheckedAttendee(null);
    }
  }, [searchParams]);

  const { data: events = [] } = useGetEventsQuery();
  const {
    data: regsResponse,
    isLoading,
    isFetching,
    error: fetchError,
  } = useSearchRegistrationsQuery({
    query: query.trim() || undefined,
    limit: 20,
    sortBy: 'reservedAt',
    sortDir: 'desc',
  });

  const [changeStatus, { isLoading: isCheckingIn }] =
    useChangeRegistrationStatusMutation();

  const registrations = regsResponse?.registrations || [];

  const getEventName = (eventId) =>
    events.find((e) => e._id === eventId)?.name || 'Event';

  const handleTransition = async (reg, targetStatus) => {
    setErrorMsg('');
    setActiveRegId(reg._id);
    try {
      const updated = await changeStatus({
        id: reg._id,
        status: targetStatus,
      }).unwrap();
      if (targetStatus === 'checkedin') {
        setCheckedAttendee({
          ...reg,
          ...updated,
          session: updated.session || reg.session,
        });
      }
    } catch (err) {
      setErrorMsg(
        getApiErrorMessage(err, 'Action failed. Verify registration status.')
      );
    } finally {
      setActiveRegId(null);
    }
  };

  return (
    <DashboardLayout
      role="staff"
      searchPlaceholder="Search attendee in assigned sessions..."
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#1E1B4B] tracking-tight">
            Attendee Check-in
          </h1>
          <p className="text-sm text-[#6B6A88] mt-1">
            Staff desk check-in for your assigned sessions
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEF0FF] border border-[#D5CFF8] text-xs font-semibold text-[#5B45F8] self-start sm:self-auto">
          <Shield className="w-3.5 h-3.5" />
          Staff Check-in Desk
        </span>
      </div>

      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-[#ECEAF6] shadow-[0_2px_12px_rgba(30,27,75,0.03)] p-5 sm:p-7 space-y-5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8E8CA8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setErrorMsg('');
              if (checkedAttendee) setCheckedAttendee(null);
            }}
            placeholder="Search by attendee name or email..."
            className="w-full rounded-xl border border-[#E2DFF2] bg-[#FAF9FE] focus:bg-white focus:border-[#5B45F8] pl-11 pr-4 py-3 text-sm text-[#1E1B4B] placeholder-[#8E8CA8] outline-none transition-all"
          />
        </div>

        {fetchError && (
          <FeedbackBanner
            type="error"
            message={getApiErrorMessage(fetchError, 'Unable to search attendees.')}
          />
        )}

        {errorMsg && (
          <FeedbackBanner
            type="error"
            message={errorMsg}
            onClose={() => setErrorMsg('')}
          />
        )}

        {checkedAttendee ? (
          <div className="space-y-5">
            <div className="rounded-2xl bg-[#EBFBF3] border border-[#C6F0DA] px-6 py-7 text-center">
              <div className="w-16 h-16 rounded-full bg-[#22C55E] text-white flex items-center justify-center mx-auto mb-4 shadow-md">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h2 className="text-xl font-bold text-[#16A34A]">
                Check-in Successful!
              </h2>
              <p className="text-sm text-[#1E1B4B] mt-1.5 font-semibold">
                {checkedAttendee.attendeeName} has been checked in.
              </p>
              <p className="text-xs text-[#4E4C6E] mt-1">
                {checkedAttendee.attendeeEmail}
              </p>

              {checkedAttendee.session && (
                <div className="mt-4 pt-4 border-t border-[#C6F0DA] flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-[#1E1B4B]">
                  <span className="font-semibold">
                    {checkedAttendee.session.title} (
                    {getEventName(checkedAttendee.session.event)})
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#4E4C6E]">
                    <Calendar className="w-3.5 h-3.5 text-[#16A34A]" />
                    {formatDateTime(checkedAttendee.session.startTime)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#4E4C6E]">
                    <MapPin className="w-3.5 h-3.5 text-[#16A34A]" />
                    {checkedAttendee.session.location || 'Room TBA'}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setCheckedAttendee(null);
                setQuery('');
                setErrorMsg('');
              }}
              className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-[#5B45F8] to-[#6E56FF] hover:from-[#4C36EB] hover:to-[#5B45F8] text-white text-sm font-semibold shadow-[0_8px_20px_rgba(91,69,248,0.28)] transition-all cursor-pointer"
            >
              Check Another Attendee
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#6B6A88] uppercase tracking-wider">
                Attendees in your assigned sessions
              </p>
              {isFetching && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5B45F8]" />
              )}
            </div>

            {isLoading ? (
              <div className="p-8 flex items-center justify-center gap-2 text-sm text-[#6B6A88]">
                <Loader2 className="w-5 h-5 animate-spin text-[#5B45F8]" />
                <span>Loading attendees...</span>
              </div>
            ) : registrations.length === 0 ? (
              <div className="p-6 text-center rounded-xl bg-[#FAF9FE] border border-[#ECEAF6] text-sm text-[#6B6A88]">
                No matching attendees found in your assigned sessions.
              </div>
            ) : (
              <div className="divide-y divide-[#F0EEF8] rounded-xl border border-[#ECEAF6] overflow-hidden">
                {registrations.map((reg) => {
                  const ses =
                    typeof reg.session === 'object' ? reg.session : null;
                  const isBusy = isCheckingIn && activeRegId === reg._id;
                  const isReserved = reg.status === 'reserved';
                  const isConfirmed = reg.status === 'confirmed';
                  const alreadyCheckedIn = reg.status === 'checkedin';
                  return (
                    <div
                      key={reg._id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF9FE] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-[#1E1B4B]">
                            {reg.attendeeName}
                          </p>
                          <StatusBadge status={reg.status} />
                        </div>
                        <p className="text-xs text-[#6B6A88] truncate mt-0.5">
                          {reg.attendeeEmail} &bull; {ses?.title || 'Session'} (
                          {ses ? getEventName(ses.event) : 'Event'})
                        </p>
                      </div>

                      {isReserved ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleTransition(reg, 'confirmed')}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold transition-colors shrink-0 cursor-pointer disabled:opacity-45"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          <span>Confirm First</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy || !isConfirmed}
                          onClick={() => handleTransition(reg, 'checkedin')}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B45F8] hover:bg-[#4C36EB] text-white text-xs font-semibold transition-colors shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <UserCheck className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {alreadyCheckedIn
                              ? 'Checked In'
                              : isConfirmed
                              ? 'Check In'
                              : 'Ineligible'}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
