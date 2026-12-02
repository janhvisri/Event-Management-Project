import { baseApi } from '../../services/api';

export const eventsAPI = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getEvents: builder.query({
      query: (includeArchived = false) =>
        includeArchived ? '/events?includeArchived=true' : '/events',
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ _id }) => ({ type: 'Event', id: _id })),
              { type: 'Event', id: 'LIST' },
            ]
          : [{ type: 'Event', id: 'LIST' }],
    }),
    createEvent: builder.mutation({
      query: (body) => ({
        url: '/events',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        { type: 'Event', id: 'LIST' },
        { type: 'Session', id: 'LIST' },
        'Dashboard',
      ],
    }),
    updateEvent: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/events/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _err, { id }) => [
        { type: 'Event', id },
        { type: 'Event', id: 'LIST' },
        'Dashboard',
      ],
    }),
    toggleArchiveEvent: builder.mutation({
      query: (id) => ({
        url: `/events/${id}/archive`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _err, id) => [
        { type: 'Event', id },
        { type: 'Event', id: 'LIST' },
        { type: 'Session', id: 'LIST' },
        'Dashboard',
      ],
    }),
  }),
});

export const {
  useGetEventsQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
  useToggleArchiveEventMutation,
} = eventsAPI;
