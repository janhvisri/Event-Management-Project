import { baseApi } from '../../services/api';

export const registrationsAPI = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    searchRegistrations: builder.query({
      query: (params = {}) => {
        const searchParams = new URLSearchParams();
        if (params.query) searchParams.set('query', params.query);
        if (params.eventId && params.eventId !== 'all') {
          searchParams.set('eventId', params.eventId);
        }
        if (params.sessionId && params.sessionId !== 'all') {
          searchParams.set('sessionId', params.sessionId);
        }
        if (params.status && params.status !== 'all') {
          searchParams.set('status', params.status);
        }
        if (params.page) searchParams.set('page', String(params.page));
        if (params.limit) searchParams.set('limit', String(params.limit));
        if (params.sortBy) searchParams.set('sortBy', params.sortBy);
        if (params.sortDir) searchParams.set('sortDir', params.sortDir);

        const qs = searchParams.toString();
        return qs ? `/registrations?${qs}` : '/registrations';
      },
      providesTags: (result) =>
        result?.registrations
          ? [
              ...result.registrations.map(({ _id }) => ({
                type: 'Registration',
                id: _id,
              })),
              { type: 'Registration', id: 'LIST' },
            ]
          : [{ type: 'Registration', id: 'LIST' }],
    }),
    createRegistration: builder.mutation({
      query: ({ sessionId, attendeeName, attendeeEmail }) => ({
        url: `/registrations/${sessionId}`,
        method: 'POST',
        body: { attendeeName, attendeeEmail },
      }),
      invalidatesTags: [
        { type: 'Registration', id: 'LIST' },
        { type: 'Session', id: 'LIST' },
        'Dashboard',
        'Alert',
      ],
    }),
    changeRegistrationStatus: builder.mutation({
      query: ({ id, status, note }) => ({
        url: `/registrations/${id}/status`,
        method: 'PATCH',
        body: { status, note },
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: 'Registration', id },
        { type: 'Registration', id: 'LIST' },
        { type: 'Session', id: 'LIST' },
        'Dashboard',
        'Alert',
      ],
    }),
    addRegistrationNote: builder.mutation({
      query: ({ id, note }) => ({
        url: `/registrations/${id}/notes`,
        method: 'POST',
        body: { note },
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: 'Registration', id },
        { type: 'Registration', id: 'LIST' },
      ],
    }),
    importCsv: builder.mutation({
      query: ({ sessionId, file }) => {
        const formData = new FormData();
        formData.append('file', file);
        return {
          url: `/registrations/:sessionId/import`.replace(':sessionId', sessionId),
          method: 'POST',
          body: formData,
        };
      },
      invalidatesTags: [
        { type: 'Registration', id: 'LIST' },
        { type: 'Session', id: 'LIST' },
        'Dashboard',
        'Alert',
      ],
    }),
  }),
});

export const {
  useSearchRegistrationsQuery,
  useCreateRegistrationMutation,
  useChangeRegistrationStatusMutation,
  useAddRegistrationNoteMutation,
  useImportCsvMutation,
} = registrationsAPI;
