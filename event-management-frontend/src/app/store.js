import { configureStore } from '@reduxjs/toolkit';
import { baseApi } from '../services/api';
import authReducer from '../features/auth/authSlice';
import staffReducer from '../features/staff/staffSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    staff: staffReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(baseApi.middleware),
});
