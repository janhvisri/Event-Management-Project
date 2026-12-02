import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarCheck2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useLoginMutation } from '../features/auth/authAPI';
import { getApiErrorMessage } from '../utils/formatters';

export default function LoginPage() {
  const navigate = useNavigate();
  const [login, { isLoading }] = useLoginMutation();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;

    const normalizedEmail = email.trim();
    if (!normalizedEmail || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setErrorMsg('');
    try {
      const result = await login({
        email: normalizedEmail,
        password,
      }).unwrap();

      if (result.user?.role === 'organizer') {
        navigate('/dashboard', { replace: true });
      } else {
        navigate('/staff-dashboard', { replace: true });
      }
    } catch (err) {
      setErrorMsg(
        getApiErrorMessage(err, 'Unable to sign in. Verify server and credentials.')
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#EEF0FA] flex items-center justify-center p-0 sm:p-6 lg:p-10">
      <div className="w-full max-w-[1060px] min-h-screen sm:min-h-[640px] bg-white sm:rounded-3xl shadow-[0_24px_60px_rgba(30,27,75,0.12)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 border border-[#ECEAF6]">
        {/* Left Visual Branding Panel */}
        <div className="lg:col-span-5 relative bg-gradient-to-br from-[#1C1647] via-[#342688] to-[#5B45F8] text-white p-8 sm:p-10 flex flex-col justify-between overflow-hidden min-h-[240px] lg:min-h-full">
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute -top-24 -left-16 w-72 h-72 rounded-full bg-[#7C67FF]/30 blur-3xl" />
            <div className="absolute top-1/3 -right-20 w-80 h-80 rounded-full bg-[#422CE0]/40 blur-3xl" />
            <div className="absolute bottom-0 inset-x-0 h-44 bg-gradient-to-t from-[#120D31]/90 via-[#191345]/50 to-transparent" />
            <svg
              viewBox="0 0 400 220"
              className="absolute bottom-0 left-0 w-full opacity-20"
              aria-hidden="true"
            >
              <path
                d="M-20 210 Q200 120 420 210"
                fill="none"
                stroke="#C4B5FD"
                strokeWidth="2"
              />
              <path
                d="M-20 185 Q200 95 420 185"
                fill="none"
                stroke="#C4B5FD"
                strokeWidth="1.5"
              />
              <path
                d="M-20 160 Q200 70 420 160"
                fill="none"
                stroke="#C4B5FD"
                strokeWidth="1"
              />
              <circle cx="200" cy="40" r="36" fill="#A78BFA" opacity="0.25" />
            </svg>
          </div>

          <div className="relative z-10 flex flex-col items-center text-center mt-4 lg:mt-16">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-lg mb-5">
              <CalendarCheck2 className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              Event Registration
              <br />
              System
            </h1>
            <p className="text-sm text-[#D7D2FF] mt-3 font-medium tracking-wide">
              Organize &bull; Manage &bull; Analyze
            </p>
          </div>

          <div className="relative z-10 text-center mt-6 lg:mt-0">
            <p className="font-script text-xl sm:text-2xl text-white/95 leading-snug">
              Smarter Events.
              <br />
              Better Experience.
            </p>
          </div>
        </div>

        {/* Right Unified Login Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-14 flex flex-col justify-center bg-white">
          <div className="max-w-md w-full mx-auto">
            <h2 className="text-2xl sm:text-[28px] font-bold text-[#1E1B4B] flex items-center gap-2">
              Welcome Back <span aria-hidden="true">👋</span>
            </h2>
            <p className="text-sm text-[#6B6A88] mt-1">
              Sign in with your account credentials
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="mt-5 p-3 rounded-xl bg-[#FEE2E2] border border-[#FECACA] text-xs sm:text-sm text-[#B91C1C] flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="sr-only" htmlFor="login-email">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-[18px] h-[18px] text-[#7B7898] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    disabled={isLoading}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="Email Address"
                    className="w-full rounded-xl border border-[#E2DFF2] bg-[#FAF9FE] focus:bg-white focus:border-[#5B45F8] focus:ring-4 focus:ring-[#5B45F8]/10 pl-11 pr-4 py-3 text-sm text-[#1E1B4B] placeholder-[#8E8CA8] outline-none transition-all disabled:opacity-60"
                  />
                </div>
              </div>

              <div>
                <label className="sr-only" htmlFor="login-password">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-[18px] h-[18px] text-[#7B7898] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    disabled={isLoading}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="Password"
                    className="w-full rounded-xl border border-[#E2DFF2] bg-[#FAF9FE] focus:bg-white focus:border-[#5B45F8] focus:ring-4 focus:ring-[#5B45F8]/10 pl-11 pr-11 py-3 text-sm text-[#1E1B4B] placeholder-[#8E8CA8] outline-none transition-all disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7B7898] hover:text-[#1E1B4B] p-1 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs sm:text-sm pt-1">
                <label className="inline-flex items-center gap-2 text-[#4E4C6E] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-[#D4D0EC] text-[#5B45F8] focus:ring-[#5B45F8]"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  className="font-medium text-[#5B45F8] hover:text-[#4330D8] transition-colors cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 bg-gradient-to-r from-[#5B45F8] to-[#6E56FF] hover:from-[#4C36EB] hover:to-[#5B45F8] text-white font-semibold py-3 px-5 rounded-xl shadow-[0_10px_24px_rgba(91,69,248,0.28)] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Login</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
