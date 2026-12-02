import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const TOKEN_KEY = 'em_auth_token';
const USER_KEY = 'em_auth_user';

export function decodeJwtPayload(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function isTokenExpired(token) {
  const payload = decodeJwtPayload(token);
  if (!payload) return true;
  if (payload.exp && payload.exp * 1000 < Date.now()) {
    return true;
  }
  return false;
}

function loadInitialAuth() {
  try {
    const token = window.localStorage.getItem(TOKEN_KEY);
    const rawUser = window.localStorage.getItem(USER_KEY);
    if (!token || isTokenExpired(token)) {
      window.localStorage.removeItem(TOKEN_KEY);
      window.localStorage.removeItem(USER_KEY);
      return {
        token: null,
        user: null,
        isAuthenticated: false,
        isInitialized: true,
      };
    }
    const user = rawUser ? JSON.parse(rawUser) : null;
    return {
      token,
      user,
      isAuthenticated: Boolean(token && user),
      isInitialized: false,
    };
  } catch {
    return {
      token: null,
      user: null,
      isAuthenticated: false,
      isInitialized: true,
    };
  }
}

export const restoreSession = createAsyncThunk(
  'auth/restoreSession',
  async (_, { getState, dispatch, rejectWithValue }) => {
    const { token, user: storedUser } = getState().auth;
    if (!token) {
      return { user: null, token: null };
    }

    if (isTokenExpired(token)) {
      dispatch(logout());
      return rejectWithValue('Session expired. Please login again.');
    }

    const baseUrl =
      import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

    try {
      const res = await fetch(`${baseUrl}/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        return { token, user: data.user };
      }

      if (res.status === 401) {
        dispatch(logout());
        return rejectWithValue('Invalid or expired token');
      }

      return { token, user: storedUser };
    } catch {
      return { token, user: storedUser };
    }
  }
);

const initial = loadInitialAuth();

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    token: initial.token,
    user: initial.user,
    isAuthenticated: initial.isAuthenticated,
    isInitialized: initial.isInitialized,
    sessionError: null,
  },
  reducers: {
    setCredentials(state, action) {
      const { token, user } = action.payload;
      state.token = token;
      state.user = user;
      state.isAuthenticated = Boolean(token && user);
      state.isInitialized = true;
      state.sessionError = null;
      try {
        window.localStorage.setItem(TOKEN_KEY, token);
        window.localStorage.setItem(USER_KEY, JSON.stringify(user));
      } catch {
        // ignore storage errors
      }
    },
    logout(state) {
      state.token = null;
      state.user = null;
      state.isAuthenticated = false;
      state.isInitialized = true;
      state.sessionError = null;
      try {
        window.localStorage.removeItem(TOKEN_KEY);
        window.localStorage.removeItem(USER_KEY);
      } catch {
        // ignore storage errors
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.fulfilled, (state, action) => {
        const { token, user } = action.payload;
        if (token && user) {
          state.token = token;
          state.user = user;
          state.isAuthenticated = true;
          try {
            window.localStorage.setItem(USER_KEY, JSON.stringify(user));
          } catch {
            // ignore
          }
        }
        state.isInitialized = true;
      })
      .addCase(restoreSession.rejected, (state, action) => {
        state.isInitialized = true;
        state.sessionError = action.payload || 'Session could not be restored';
      });
  },
});

export const { setCredentials, logout } = authSlice.actions;
export default authSlice.reducer;
