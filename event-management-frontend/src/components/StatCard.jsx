import React from 'react';

export default function StatCard({
  title,
  value,
  icon: Icon,
  iconBg = 'bg-[#EEF0FF]',
  iconColor = 'text-[#5B45F8]',
  trend,
  subtitle,
  accentBorder,
}) {
  return (
    <div
      className={`bg-white rounded-2xl border border-[#ECEAF6] p-5 shadow-[0_2px_12px_rgba(30,27,75,0.03)] hover:shadow-[0_6px_20px_rgba(91,69,248,0.08)] transition-shadow flex items-center gap-4 ${
        accentBorder ? `border-l-4 ${accentBorder}` : ''
      }`}
    >
      <div
        className={`w-12 h-12 rounded-xl ${iconBg} ${iconColor} flex items-center justify-center shrink-0`}
      >
        {Icon && <Icon className="w-6 h-6" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs sm:text-sm font-medium text-[#6B6A88] truncate">
          {title}
        </p>
        <div className="flex items-baseline gap-2 mt-1 flex-wrap">
          <span className="text-2xl font-bold text-[#1E1B4B] tracking-tight">
            {value}
          </span>
          {trend && (
            <span
              className={`text-xs font-semibold px-1.5 py-0.5 rounded-md ${
                trend.startsWith('-')
                  ? 'text-[#DC2626] bg-[#FEE2E2]'
                  : 'text-[#16A34A] bg-[#E6FAF0]'
              }`}
            >
              {trend}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="text-xs text-[#8E8CA8] mt-0.5 truncate">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
