export const LINE_EXPORT_STATUS = {
  alreadySent: 'alreadySent',
  cancelled: 'cancelled',
  noMatch: 'noMatch',
  ambiguous: 'ambiguous',
  scheduled: 'scheduled',
  ready: 'ready',
};

// The backend skips lines that have an export date, but it would send cancelled ones.
export const NOT_EXPORTABLE_STATUSES = [
  LINE_EXPORT_STATUS.alreadySent,
  LINE_EXPORT_STATUS.cancelled,
];

export const SCHEDULE_PERIOD = {
  none: 'NONE',
  hour: 'HOUR',
  day: 'DAY',
  week: 'WEEK',
  month: 'MONTH',
};
