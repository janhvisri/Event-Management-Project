import { baseApi } from '../../services/api';

export const alertsAPI = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAlerts: builder.query({
      query: () => '/alerts',
      providesTags: ['Alert'],
    }),
    dismissAlert: builder.mutation({
      query: (id) => ({
        url: `/alerts/${id}/dismiss`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Alert', 'Dashboard'],
    }),
  }),
});

export const { useGetAlertsQuery, useDismissAlertMutation } = alertsAPI;
