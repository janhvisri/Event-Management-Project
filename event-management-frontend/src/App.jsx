import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { restoreSession } from './features/auth/authSlice';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import EventsPage from './pages/EventsPage';
import SessionsPage from './pages/SessionsPage';
import RegistrationsPage from './pages/RegistrationsPage';
import StaffManagementPage from './pages/StaffManagementPage';
import BulkImportPage from './pages/BulkImportPage';
import AnalyticsPage from './pages/AnalyticsPage';
import StaffDashboardPage from './pages/StaffDashboardPage';
import StaffSessionsPage from './pages/StaffSessionsPage';
import CheckInPage from './pages/CheckInPage';
import ProfilePage from './pages/ProfilePage';

function RoleRoute({ allowedRole, children }) {
  const { isAuthenticated, user, isInitialized } = useSelector(
    (state) => state.auth
  );

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-[#F4F5FA] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 rounded-full border-3 border-[#5B45F8] border-t-transparent animate-spin" />
          <p className="text-sm font-medium text-[#6B6A88]">
            Restoring session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== allowedRole) {
    const fallback =
      user.role === 'organizer' ? '/dashboard' : '/staff-dashboard';
    return <Navigate to={fallback} replace />;
  }

  return children;
}

export default function App() {
  const dispatch = useDispatch();
  const { isAuthenticated, user, isInitialized, token } = useSelector(
    (state) => state.auth
  );

  useEffect(() => {
    if (token && !isInitialized) {
      dispatch(restoreSession());
    }
  }, [dispatch, token, isInitialized]);

  const defaultFallback = !isAuthenticated || !user
    ? '/login'
    : user.role === 'organizer'
    ? '/dashboard'
    : '/staff-dashboard';

  return (
    <BrowserRouter>
      <Routes>
        {/* Common */}
        <Route path="/" element={<Navigate to={defaultFallback} replace />} />
        <Route
          path="/login"
          element={
            isInitialized && isAuthenticated && user ? (
              <Navigate
                to={
                  user.role === 'organizer' ? '/dashboard' : '/staff-dashboard'
                }
                replace
              />
            ) : (
              <LoginPage />
            )
          }
        />

        {/* Organizer Routes */}
        <Route
          path="/dashboard"
          element={
            <RoleRoute allowedRole="organizer">
              <DashboardPage />
            </RoleRoute>
          }
        />
        <Route
          path="/events"
          element={
            <RoleRoute allowedRole="organizer">
              <EventsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/sessions"
          element={
            <RoleRoute allowedRole="organizer">
              <SessionsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/registrations"
          element={
            <RoleRoute allowedRole="organizer">
              <RegistrationsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/staff"
          element={
            <RoleRoute allowedRole="organizer">
              <StaffManagementPage />
            </RoleRoute>
          }
        />
        <Route
          path="/bulk-import"
          element={
            <RoleRoute allowedRole="organizer">
              <BulkImportPage />
            </RoleRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <RoleRoute allowedRole="organizer">
              <AnalyticsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/organizer/profile"
          element={
            <RoleRoute allowedRole="organizer">
              <ProfilePage role="organizer" />
            </RoleRoute>
          }
        />

        {/* Staff Routes */}
        <Route
          path="/staff-dashboard"
          element={
            <RoleRoute allowedRole="staff">
              <StaffDashboardPage />
            </RoleRoute>
          }
        />
        <Route
          path="/staff/sessions"
          element={
            <RoleRoute allowedRole="staff">
              <StaffSessionsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/staff/check-in"
          element={
            <RoleRoute allowedRole="staff">
              <CheckInPage />
            </RoleRoute>
          }
        />
        <Route
          path="/staff/profile"
          element={
            <RoleRoute allowedRole="staff">
              <ProfilePage role="staff" />
            </RoleRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to={defaultFallback} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
