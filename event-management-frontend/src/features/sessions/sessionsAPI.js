import { baseApi } from '../../services/api';

export const sessionsAPI = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSessionsByEvent: builder.query({
      query: (eventId) => `/sessions/event/${eventId}`,
      providesTags: (result, _err, eventId) =>
        result
          ? [
              ...result.map(({ _id }) => ({ type: 'Session', id: _id })),
              { type: 'Session', id: `EVENT_${eventId}` },
              { type: 'Session', id: 'LIST' },
            ]
          : [{ type: 'Session', id: `EVENT_${eventId}` }],
    }),
    getAllSessions: builder.query({
      async queryFn(_arg, _api, _extraOptions, fetchWithBQ) {
        const eventsRes = await fetchWithBQ('/events');
        if (eventsRes.error) {
          return { error: eventsRes.error };
        }
        const events = Array.isArray(eventsRes.data) ? eventsRes.data : [];
        if (events.length === 0) {
          return { data: [] };
        }

        const sessionResults = await Promise.all(
          events.map((evt) => fetchWithBQ(`/sessions/event/${evt._id}`))
        );

        const firstError = sessionResults.find((r) => r.error)?.error;
        if (firstError) {
          return { error: firstError };
        }

        const allSessions = sessionResults.flatMap((r) =>
          Array.isArray(r.data) ? r.data : []
        );
        return { data: allSessions };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ _id }) => ({ type: 'Session', id: _id })),
              { type: 'Session', id: 'LIST' },
            ]
          : [{ type: 'Session', id: 'LIST' }],
    }),
    getMyAssignedSessions: builder.query({
      query: () => '/sessions/my-assignments',
      providesTags: ['Assignment', { type: 'Session', id: 'LIST' }],
    }),
    getAllAssignments: builder.query({
      query: () => '/sessions/assignments',
      providesTags: ['Assignment'],
    }),
    createSession: builder.mutation({
      query: ({ eventId, ...body }) => ({
        url: `/sessions/${eventId}`,
        method: 'POST',
        body: { ...body, event: eventId },
      }),
      invalidatesTags: (_res, _err, { eventId }) => [
        { type: 'Session', id: 'LIST' },
        { type: 'Session', id: `EVENT_${eventId}` },
        'Dashboard',
      ],
    }),
    updateSession: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/sessions/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: 'Session', id },
        { type: 'Session', id: 'LIST' },
        'Dashboard',
        'Alert',
      ],
    }),
    toggleArchiveSession: builder.mutation({
      query: (id) => ({
        url: `/sessions/${id}/archive`,
        method: 'PATCH',
      }),
      invalidatesTags: (_res, _err, id) => [
        { type: 'Session', id },
        { type: 'Session', id: 'LIST' },
        'Dashboard',
      ],
    }),
    deleteSession: builder.mutation({
      query: (id) => ({
        url: `/sessions/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [
        { type: 'Session', id: 'LIST' },
        { type: 'Registration', id: 'LIST' },
        'Assignment',
        'Dashboard',
        'Alert',
      ],
    }),
    assignStaffToSession: builder.mutation({
      query: ({ sessionId, staffId }) => ({
        url: `/sessions/${sessionId}/assign`,
        method: 'POST',
        body: { staffId },
      }),
      invalidatesTags: ['Assignment', { type: 'Session', id: 'LIST' }],
    }),
    removeAssignment: builder.mutation({
      query: ({ sessionId, staffId }) => ({
        url: `/sessions/${sessionId}/assign/${staffId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Assignment', { type: 'Session', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetSessionsByEventQuery,
  useGetAllSessionsQuery,
  useGetMyAssignedSessionsQuery,
  useGetAllAssignmentsQuery,
  useCreateSessionMutation,
  useUpdateSessionMutation,
  useToggleArchiveSessionMutation,
  useDeleteSessionMutation,
  useAssignStaffToSessionMutation,
  useRemoveAssignmentMutation,
} = sessionsAPI;
