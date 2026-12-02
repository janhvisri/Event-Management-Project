import React from 'react';
import { STATUS_META } from '../utils/formatters';

const EVENT_STATUS_STYLES = {
  Upcoming: 'bg-[#E6FAF0] text-[#15803D]',
  Ongoing: 'bg-[#EEF0FF] text-[#5B45F8]',
  Past: 'bg-[#F1F1F7] text-[#5B5A7A]',
  Archived: 'bg-[#FEF3C7] text-[#B45309]',
};

export default function StatusBadge({ status, type = 'registration' }) {
  if (type === 'event') {
    const cls = EVENT_STATUS_STYLES[status] || 'bg-[#F1F1F7] text-[#5B5A7A]';
    return (
      <span
        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${cls}`}
      >
        {status}
      </span>
    );
  }

  const meta = STATUS_META[status] || {
    label: status,
    bg: 'bg-gray-100',
    text: 'text-gray-700',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${meta.bg} ${meta.text}`}
    >
      {meta.label}
    </span>
  );
}
