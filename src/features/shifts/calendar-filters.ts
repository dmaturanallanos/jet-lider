import { Temporal } from '@js-temporal/polyfill';
import { addDays, dayRange, localInput } from '@/utils/dates';

export function matchesCalendarDay(date: string, filter?: string) {
  const weekend = Temporal.PlainDate.from(date).dayOfWeek >= 6;
  return filter === 'weekend' ? weekend : filter === 'weekdays' ? !weekend : true;
}

// Contiguous ranges of local calendar days, including Chilean clock changes.
export function calendarDayWindows(start: string, days: number, filter: string) {
  const windows: { start: string; end: string }[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(start, i);
    if (!matchesCalendarDay(date, filter)) continue;
    const range = dayRange(date);
    const previous = windows.at(-1);
    if (previous?.end === range.start) previous.end = range.end;
    else windows.push(range);
  }
  return windows;
}

export function matchesCalendarFilters(
  shift: {
    starts_at: string;
    type_id: string;
    worker_id: string | null;
    status: string;
    location: string | null;
  },
  params: Record<string, string | undefined>,
) {
  return (
    matchesCalendarDay(localInput(shift.starts_at).slice(0, 10), params.days) &&
    (!params.type || shift.type_id === params.type) &&
    (!params.worker || shift.worker_id === params.worker) &&
    (!params.shiftStatus || shift.status === params.shiftStatus) &&
    (!params.location ||
      (shift.location ?? '')
        .toLocaleLowerCase('es-CL')
        .includes(params.location.replace(/[%_]/g, '').toLocaleLowerCase('es-CL')))
  );
}
