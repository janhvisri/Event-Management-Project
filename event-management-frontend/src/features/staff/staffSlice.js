import { createSlice } from '@reduxjs/toolkit';

// Holds client-session records of newly created assignments for immediate UI feedback,
// because the backend does not expose a GET /api/assignments endpoint.
const staffSlice = createSlice({
  name: 'staff',
  initialState: {
    recentAssignments: [],
  },
  reducers: {
    addRecentAssignment(state, action) {
      const exists = state.recentAssignments.some(
        (a) =>
          a.session === action.payload.session &&
          a.staff === action.payload.staff
      );
      if (!exists) {
        state.recentAssignments.unshift(action.payload);
      }
    },
    clearRecentAssignments(state) {
      state.recentAssignments = [];
    },
  },
});

export const { addRecentAssignment, clearRecentAssignments } =
  staffSlice.actions;
export default staffSlice.reducer;
