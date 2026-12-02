import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  CalendarDays,
  Presentation,
  UserCheck,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { useGetEventsQuery } from '../features/events/eventsAPI';
import { useGetAllSessionsQuery } from '../features/sessions/sessionsAPI';
import { useSearchRegistrationsQuery } from '../features/registrations/registrationsAPI';
import StatusBadge from './StatusBadge';

export default function GlobalSearchBar({ isStaff, placeholder }) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const hasQuery = debouncedQuery.length > 0;

  const { data: events = [] } = useGetEventsQuery(undefined, {
    skip: isStaff || !hasQuery,
  });
  const { data: sessions = [] } = useGetAllSessionsQuery(undefined, {
    skip: isStaff || !hasQuery,
  });
  const { data: regsData, isFetching: regsFetching } =
    useSearchRegistrationsQuery(
      { query: debouncedQuery, limit: 5 },
      { skip: !hasQuery }
    );

  const matchingEvents = useMemo(() => {
    if (isStaff || !hasQuery) return [];
    const q = debouncedQuery.toLowerCase();
    return events
      .filter(
        (e) =>
          e.name?.toLowerCase().includes(q) ||
          e.venue?.toLowerCase().includes(q)
      )
      .slice(0, 3);
  }, [events, isStaff, hasQuery, debouncedQuery]);

  const matchingSessions = useMemo(() => {
    if (isStaff || !hasQuery) return [];
    const q = debouncedQuery.toLowerCase();
    return sessions
      .filter(
        (s) =>
          s.title?.toLowerCase().includes(q) ||
          s.location?.toLowerCase().includes(q)
      )
      .slice(0, 3);
  }, [sessions, isStaff, hasQuery, debouncedQuery]);

  const matchingRegistrations = regsData?.registrations || [];

  const staffAssignedSessions = useMemo(() => {
    if (!isStaff || !hasQuery) return [];
    const q = debouncedQuery.toLowerCase();
    const map = new Map();
    matchingRegistrations.forEach((r) => {
      if (
        r.session &&
        typeof r.session === 'object' &&
        (r.session.title?.toLowerCase().includes(q) ||
          r.session.location?.toLowerCase().includes(q))
      ) {
        map.set(r.session._id, r.session);
      }
    });
    return Array.from(map.values()).slice(0, 3);
  }, [isStaff, hasQuery, debouncedQuery, matchingRegistrations]);

  const totalResults =
    matchingEvents.length +
    matchingSessions.length +
    staffAssignedSessions.length +
    matchingRegistrations.length;

  const handleSelectRoute = (to) => {
    setOpen(false);
    setQuery('');
    setDebouncedQuery('');
    navigate(to);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'Enter' && query.trim()) {
      e.preventDefault();
      const target = isStaff
        ? `/staff/check-in?q=${encodeURIComponent(query.trim())}`
        : `/registrations?q=${encodeURIComponent(query.trim())}`;
      handleSelectRoute(target);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <Search className="w-4 h-4 text-[#8E8CA8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="text"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label="Global search"
        className="w-full bg-[#F4F5FA] border border-transparent focus:bg-white focus:border-[#D5CFF8] focus:ring-2 focus:ring-[#5B45F8]/10 rounded-xl pl-10 pr-9 py-2 text-sm text-[#1E1B4B] placeholder-[#8E8CA8] outline-none transition-all"
      />
      {query && (
        <button
          type="button"
          onClick={() => {
            setQuery('');
            setDebouncedQuery('');
          }}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#8E8CA8] hover:text-[#1E1B4B] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl border border-[#ECEAF6] shadow-xl z-50 overflow-hidden max-h-[75vh] overflow-y-auto">
          {regsFetching && totalResults === 0 ? (
            <div className="p-5 flex items-center justify-center gap-2 text-xs text-[#6B6A88]">
              <Loader2 className="w-4 h-4 animate-spin text-[#5B45F8]" />
              <span>Searching...</span>
            </div>
          ) : totalResults === 0 ? (
            <div className="p-5 text-center text-xs text-[#6B6A88]">
              No matches found for &ldquo;{debouncedQuery || query.trim()}&rdquo;.
            </div>
          ) : (
            <div className="divide-y divide-[#F3F1FA]">
              {matchingEvents.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1 text-[11px] font-semibold text-[#8E8CA8] uppercase tracking-wider">
                    Events
                  </p>
                  {matchingEvents.map((evt) => (
                    <button
                      key={evt._id}
                      type="button"
                      onClick={() => handleSelectRoute(`/events?eventId=${evt._id}`)}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[#FAF9FE] text-left transition-colors cursor-pointer"
                    >
                      <CalendarDays className="w-4 h-4 text-[#5B45F8] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#1E1B4B] truncate">
                          {evt.name}
                        </p>
                        <p className="text-xs text-[#8E8CA8] truncate">
                          {evt.venue || 'Venue TBA'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {matchingSessions.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1 text-[11px] font-semibold text-[#8E8CA8] uppercase tracking-wider">
                    Sessions
                  </p>
                  {matchingSessions.map((ses) => (
                    <button
                      key={ses._id}
                      type="button"
                      onClick={() => handleSelectRoute(`/sessions?sessionId=${ses._id}`)}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[#FAF9FE] text-left transition-colors cursor-pointer"
                    >
                      <Presentation className="w-4 h-4 text-[#2589FF] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#1E1B4B] truncate">
                          {ses.title}
                        </p>
                        <p className="text-xs text-[#8E8CA8] truncate">
                          {ses.location || 'Room TBA'} &bull;{' '}
                          {ses.activeSeats ?? 0}/{ses.capacity} seats
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {staffAssignedSessions.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1 text-[11px] font-semibold text-[#8E8CA8] uppercase tracking-wider">
                    Assigned Sessions
                  </p>
                  {staffAssignedSessions.map((ses) => (
                    <button
                      key={ses._id}
                      type="button"
                      onClick={() =>
                        handleSelectRoute(`/staff/sessions?sessionId=${ses._id}`)
                      }
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[#FAF9FE] text-left transition-colors cursor-pointer"
                    >
                      <Presentation className="w-4 h-4 text-[#2589FF] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#1E1B4B] truncate">
                          {ses.title}
                        </p>
                        <p className="text-xs text-[#8E8CA8] truncate">
                          {ses.location || 'Room TBA'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {matchingRegistrations.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1 text-[11px] font-semibold text-[#8E8CA8] uppercase tracking-wider">
                    Attendees
                  </p>
                  {matchingRegistrations.map((reg) => (
                    <button
                      key={reg._id}
                      type="button"
                      onClick={() =>
                        handleSelectRoute(
                          isStaff
                            ? `/staff/check-in?regId=${reg._id}&q=${encodeURIComponent(
                                reg.attendeeEmail
                              )}`
                            : `/registrations?regId=${reg._id}&q=${encodeURIComponent(
                                reg.attendeeEmail
                              )}`
                        )
                      }
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#FAF9FE] text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserCheck className="w-4 h-4 text-[#16A34A] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#1E1B4B] truncate">
                            {reg.attendeeName}
                          </p>
                          <p className="text-xs text-[#8E8CA8] truncate">
                            {reg.attendeeEmail}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={reg.status} />
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() =>
                  handleSelectRoute(
                    isStaff
                      ? `/staff/check-in?q=${encodeURIComponent(query.trim())}`
                      : `/registrations?q=${encodeURIComponent(query.trim())}`
                  )
                }
                className="w-full px-4 py-2.5 bg-[#FAF9FE] hover:bg-[#EEF0FF] text-xs font-semibold text-[#5B45F8] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>
                  {isStaff
                    ? 'Search in Attendee Check-in'
                    : 'View all matching registrations'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
