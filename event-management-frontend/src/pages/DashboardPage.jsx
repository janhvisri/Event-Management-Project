import React, { useMemo } from 'react';
import {
  CalendarDays,
  Monitor,
  Users,
  Armchair,
  Loader2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import FeedbackBanner from '../components/FeedbackBanner';
import { useGetDashboardSummaryQuery } from '../features/dashboard/dashboardAPI';
import { useGetEventsQuery } from '../features/events/eventsAPI';
import { useGetAllSessionsQuery } from '../features/sessions/sessionsAPI';
import { STATUS_META, getApiErrorMessage } from '../utils/formatters';

export default function DashboardPage() {
  const {
    data: summary,
    isLoading: summaryLoading,
    error: summaryError,
  } = useGetDashboardSummaryQuery();
  const { data: events = [], isLoading: eventsLoading } = useGetEventsQuery();
  const { data: sessions = [], isLoading: sessionsLoading } =
    useGetAllSessionsQuery();

  const isLoading = summaryLoading || eventsLoading || sessionsLoading;

  const statusBreakdown = summary?.statusBreakdown || {};
  const totalRegistrations = useMemo(
    () =>
      Object.values(statusBreakdown).reduce((sum, count) => sum + count, 0),
    [statusBreakdown]
  );

  const availableSeats = useMemo(
    () =>
      sessions.reduce(
        (sum, s) => sum + Math.max(0, (s.capacity || 0) - (s.activeSeats || 0)),
        0
      ),
    [sessions]
  );

  const doughnutData = useMemo(
    () =>
      ['confirmed', 'reserved', 'checkedin', 'cancelled', 'expired']
        .map((key) => ({
          name: STATUS_META[key].label,
          value: statusBreakdown[key] || 0,
          color: STATUS_META[key].color,
        }))
        .filter((d) => d.value > 0),
    [statusBreakdown]
  );

  const checkInTrendData = summary?.checkInsLast14Days || [];

  return (
    <DashboardLayout role="organizer">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-[28px] font-bold text-[#1E1B4B] tracking-tight">
          Dashboard
        </h1>
        <p className="text-sm text-[#6B6A88] mt-1">
          Here&apos;s what&apos;s happening with your events
        </p>
      </div>

      {summaryError && (
        <FeedbackBanner
          type="error"
          message={getApiErrorMessage(
            summaryError,
            'Failed to load dashboard summary.'
          )}
        />
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5 mb-6">
        <StatCard
          title="Sessions Today"
          value={isLoading ? '—' : summary?.sessionsToday ?? 0}
          subtitle={`${events.length} active events • ${sessions.length} sessions`}
          icon={CalendarDays}
          iconBg="bg-[#EEEBFF]"
          iconColor="text-[#5B45F8]"
        />
        <StatCard
          title="Checked In Today"
          value={isLoading ? '—' : summary?.checkedInToday ?? 0}
          subtitle={`${totalRegistrations} total registrations`}
          icon={Monitor}
          iconBg="bg-[#E6F1FF]"
          iconColor="text-[#2589FF]"
        />
        <StatCard
          title="Expired This Week"
          value={isLoading ? '—' : summary?.expiredLastWeek ?? 0}
          subtitle="Auto-freed reservations"
          icon={Users}
          iconBg="bg-[#E6FAF0]"
          iconColor="text-[#16A34A]"
        />
        <StatCard
          title="Sessions at Capacity"
          value={isLoading ? '—' : summary?.sessionsAtCapacity ?? 0}
          subtitle={`${availableSeats} available seats left`}
          icon={Armchair}
          iconBg="bg-[#FFF4E5]"
          iconColor="text-[#EA580C]"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white rounded-2xl border border-[#ECEAF6] p-5 sm:p-6 shadow-[0_2px_12px_rgba(30,27,75,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#1E1B4B]">
                Check-ins Over Last 14 Days
              </h2>
              <p className="text-xs text-[#6B6A88]">
                Daily attendee check-ins across all sessions
              </p>
            </div>
          </div>

          <div className="h-[260px] sm:h-[290px] w-full">
            {isLoading ? (
              <div className="h-full flex items-center justify-center gap-2 text-sm text-[#6B6A88]">
                <Loader2 className="w-5 h-5 animate-spin text-[#5B45F8]" />
                <span>Loading check-in chart...</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={checkInTrendData}
                  margin={{ top: 10, right: 14, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="regTrendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#5B45F8" stopOpacity={0.28} />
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
                      boxShadow: '0 8px 24px rgba(30,27,75,0.08)',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Check-ins"
                    stroke="#5B45F8"
                    strokeWidth={2.5}
                    fill="url(#regTrendGrad)"
                    dot={{ r: 3.5, fill: '#5B45F8', stroke: '#fff', strokeWidth: 2 }}
                    activeDot={{ r: 5.5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="xl:col-span-5 bg-white rounded-2xl border border-[#ECEAF6] p-5 sm:p-6 shadow-[0_2px_12px_rgba(30,27,75,0.03)] flex flex-col justify-between">
          <h2 className="text-base sm:text-lg font-bold text-[#1E1B4B] mb-4">
            Registration Status
          </h2>

          {isLoading ? (
            <div className="h-56 flex items-center justify-center gap-2 text-sm text-[#6B6A88]">
              <Loader2 className="w-5 h-5 animate-spin text-[#5B45F8]" />
              <span>Loading breakdown...</span>
            </div>
          ) : doughnutData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-[#6B6A88]">
              No registrations recorded yet.
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6 my-auto">
              <div className="relative w-48 h-48 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={doughnutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={84}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {doughnutData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #ECEAF6',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-extrabold text-[#1E1B4B]">
                    {totalRegistrations}
                  </span>
                  <span className="text-xs font-medium text-[#6B6A88]">
                    Total
                  </span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-3">
                {doughnutData.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-sm"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-[#4E4C6E] font-medium truncate">
                        {item.name}
                      </span>
                    </div>
                    <span className="font-bold text-[#1E1B4B] tabular-nums">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
