export const REGISTRATION_STATUSES = [
  'reserved',
  'confirmed',
  'checkedin',
  'expired',
  'cancelled',
];

export const STATUS_META = {
  confirmed: {
    label: 'Confirmed',
    bg: 'bg-[#E6FAF0]',
    text: 'text-[#15803D]',
    dot: 'bg-[#16A34A]',
    color: '#5B45F8',
  },
  reserved: {
    label: 'Reserved',
    bg: 'bg-[#E8F2FF]',
    text: 'text-[#1D4ED8]',
    dot: 'bg-[#2563EB]',
    color: '#2589FF',
  },
  checkedin: {
    label: 'Checked-in',
    bg: 'bg-[#F3E8FF]',
    text: 'text-[#7E22CE]',
    dot: 'bg-[#9333EA]',
    color: '#18B87E',
  },
  expired: {
    label: 'Expired',
    bg: 'bg-[#FEF3C7]',
    text: 'text-[#B45309]',
    dot: 'bg-[#D97706]',
    color: '#F59E0B',
  },
  cancelled: {
    label: 'Cancelled',
    bg: 'bg-[#FEE2E2]',
    text: 'text-[#DC2626]',
    dot: 'bg-[#EF4444]',
    color: '#EF5350',
  },
};

export function formatDateShort(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const datePart = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart}, ${timePart}`;
}

export function deriveEventStatus(evt) {
  if (!evt) return 'Upcoming';
  if (evt.archived) return 'Archived';
  const now = Date.now();
  const start = new Date(evt.startDate).getTime();
  const end = new Date(evt.endDate).getTime();
  if (now > end) return 'Past';
  if (now >= start && now <= end) return 'Ongoing';
  return 'Upcoming';
}

export function getDisplayNameFromEmail(email) {
  if (!email) return 'User';
  const local = email.split('@')[0] || 'User';
  return local
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function getInitials(nameOrEmail) {
  const clean = getDisplayNameFromEmail(nameOrEmail);
  const parts = clean.split(' ').filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function getApiErrorMessage(err, fallback = 'Something went wrong') {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  if (err.data?.message) return err.data.message;
  if (err.error) return err.error;
  if (err.message) return err.message;
  return fallback;
}
