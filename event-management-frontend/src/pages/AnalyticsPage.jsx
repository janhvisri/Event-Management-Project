import React, { useMemo } from 'react';
import {
  Users,
  CheckCircle2,
  TrendingUp,
  Clock,
  Loader2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import FeedbackBanner from '../components/FeedbackBanner';
import { useGetDashboardSummaryQuery } from '../features/dashboard/dashboardAPI';
import { useGetEventsQuery } from '../features/events/eventsAPI';
import { getApiErrorMessage } from '../utils/formatters';

export default function AnalyticsPage() {
  const {
    data: summary,
    isLoading: summaryLoading,
    error: summaryError,
  } = useGetDashboardSummaryQuery();
  const { data: events = [], isLoading: eventsLoading } = useGetEventsQuery();

  const isLoading = summaryLoading || eventsLoading;
  const statusBreakdown = summary?.statusBreakdown || {};
  const totalRegistrations = useMemo(
    () =>
      Object.values(statusBreakdown).reduce((sum, count) => sum + count, 0),
    [statusBreakdown]
  );

  const checkedInCount = statusBreakdown.checkedin || 0;
  const confirmedAndCheckedIn =
    (statusBreakdown.confirmed || 0) + checkedInCount;
  const attendanceRate =
    totalRegistrations > 0
      ? Math.round((confirmedAndCheckedIn / totalRegistrations) * 100)
      : 0;

  const checkIns14Days = summary?.checkInsLast14Days || [];
  const sessionBreakdown = summary?.sessionBreakdown || [];

  const sessionBarData = useMemo(
    () =>
      sessionBreakdown.map((s) => ({
        name: s.title.length > 14 ? `${s.title.slice(0, 13)}…` : s.title,
        activeSeats: s.activeSeats,
        capacity: s.capacity,
      })),
    [sessionBreakdown]
  );

  return (
    <DashboardLayout role="organizer" searchPlaceholder="Search analytics...">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-[28px] font-bold text-[#1E1B4B] tracking-tight">
          Analytics &amp; Reports
        </h1>
        <p className="text-sm text-[#6B6A88] mt-1">
          Live breakdown across sessions and last 14 days of check-ins
        </p>
      </div>

      {summaryError && (
        <FeedbackBanner
          type="error"
          message={getApiErrorMessage(summaryError, 'Failed to load analytics.')}
        />
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5 mb-6">
        <StatCard
          title="Total Registrations"
          value={isLoading ? '—' : totalRegistrations}
          subtitle={`${events.length} active events`}
          icon={Users}
          iconBg="bg-[#EEEBFF]"
          iconColor="text-[#5B45F8]"
          accentBorder="border-l-[#5B45F8]"
        />
        <StatCard
          title="Check-ins"
          value={isLoading ? '—' : checkedInCount}
          subtitle={`${summary?.checkedInToday ?? 0} checked in today`}
          icon={CheckCircle2}
          iconBg="bg-[#E6FAF0]"
          iconColor="text-[#16A34A]"
          accentBorder="border-l-[#16A34A]"
        />
        <StatCard
          title="Confirmed & Attended"
          value={isLoading ? '—' : `${attendanceRate}%`}
          subtitle={`${confirmedAndCheckedIn} of ${totalRegistrations} registrations`}
          icon={TrendingUp}
          iconBg="bg-[#FFF4E5]"
          iconColor="text-[#EA580C]"
          accentBorder="border-l-[#F59E0B]"
        />
        <StatCard
          title="Expired This Week"
          value={isLoading ? '—' : summary?.expiredLastWeek ?? 0}
          subtitle={`${summary?.sessionsAtCapacity ?? 0} sessions at capacity`}
          icon={Clock}
          iconBg="bg-[#E6F1FF]"
          iconColor="text-[#2589FF]"
          accentBorder="border-l-[#2589FF]"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#ECEAF6] p-5 sm:p-6 shadow-[0_2px_12px_rgba(30,27,75,0.03)]">
          <h2 className="text-base sm:text-lg font-bold text-[#1E1B4B] mb-5">
            Check-ins Over Last 14 Days
          </h2>
          <div className="h-[270px] sm:h-[300px] w-full">
            {isLoading ? (
              <div className="h-full flex items-center justify-center gap-2 text-sm text-[#6B6A88]">
                <Loader2 className="w-5 h-5 animate-spin text-[#5B45F8]" />
                <span>Loading chart...</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={checkIns14Days}
                  margin={{ top: 10, right: 14, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="analyticsLineGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#5B45F8" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#5B45F8" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#F0EEF8"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#6B6A88', fontSize: 11 }}
                    axisLine={{ stroke: '#ECEAF6' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#6B6A88', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #ECEAF6',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Check-ins"
                    stroke="#5B45F8"
                    strokeWidth={2.5}
                    fill="url(#analyticsLineGrad)"
                    dot={{
                      r: 3.5,
                      fill: '#5B45F8',
                      stroke: '#fff',
                      strokeWidth: 2,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#ECEAF6] p-5 sm:p-6 shadow-[0_2px_12px_rgba(30,27,75,0.03)]">
          <h2 className="text-base sm:text-lg font-bold text-[#1E1B4B] mb-5">
            Active Seats by Session
          </h2>
          <div className="h-[270px] sm:h-[300px] w-full">
            {isLoading ? (
              <div className="h-full flex items-center justify-center gap-2 text-sm text-[#6B6A88]">
                <Loader2 className="w-5 h-5 animate-spin text-[#5B45F8]" />
                <span>Loading chart...</span>
              </div>
            ) : sessionBarData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-[#6B6A88]">
                No sessions found.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={sessionBarData}
                  margin={{ top: 10, right: 12, left: -12, bottom: 8 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#F0EEF8"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#6B6A88', fontSize: 11 }}
                    axisLine={{ stroke: '#ECEAF6' }}
                    tickLine={false}
                    interval={0}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#6B6A88', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #ECEAF6',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="activeSeats"
                    name="Active Seats"
                    fill="#5B45F8"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={44}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
