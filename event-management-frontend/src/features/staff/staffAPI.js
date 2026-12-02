import { baseApi } from '../../services/api';

export const staffAPI = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query({
      query: () => '/users',
      providesTags: ['User'],
    }),
    registerStaff: builder.mutation({
      query: ({ email, password }) => ({
        url: '/auth/register',
        method: 'POST',
        body: { email, password, role: 'staff' },
      }),
      invalidatesTags: ['User'],
    }),
  }),
});

export const { useGetUsersQuery, useRegisterStaffMutation } = staffAPI;
