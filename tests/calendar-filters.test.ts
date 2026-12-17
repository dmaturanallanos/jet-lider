import { expect, it } from 'vitest';
import {
  calendarDayWindows,
  matchesCalendarDay,
  matchesCalendarFilters,
} from '@/features/shifts/calendar-filters';

it('combina tipo y fin de semana según el inicio local, aunque UTC sea otro día', () => {
  const shift = {
    starts_at: '2026-12-19T02:30:00Z',
    type_id: 'tarde',
    worker_id: null,
    status: 'scheduled',
    location: 'Bodega',
  };
  // UTC Saturday is still Friday night in Chile.
  expect(matchesCalendarFilters(shift, { type: 'tarde', days: 'weekend' })).toBe(false);
  expect(
    matchesCalendarFilters(
      { ...shift, starts_at: '2026-12-19T17:00:00Z' },
      { type: 'tarde', days: 'weekend' },
    ),
  ).toBe(true);
  expect(
    matchesCalendarFilters(
      { ...shift, starts_at: '2026-12-19T17:00:00Z' },
      { type: 'noche', days: 'weekend' },
    ),
  ).toBe(false);
  expect(matchesCalendarDay('2026-12-20', 'weekdays')).toBe(false);
});
it('los intervalos del servidor conservan sábado y domingo a través del cambio de hora', () => {
  const windows = calendarDayWindows('2026-08-31', 7, 'weekend');
  expect(windows).toEqual([{ start: '2026-09-05T04:00:00Z', end: '2026-09-07T03:00:00Z' }]);
  expect((Date.parse(windows[0].end) - Date.parse(windows[0].start)) / 3600000).toBe(47);
  expect(calendarDayWindows('2026-12-14', 42, 'weekend')).toHaveLength(6);
});
