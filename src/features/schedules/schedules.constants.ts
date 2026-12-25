export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

export const weekdayKey = (day: number) => WEEKDAYS[(day - 1 + 7) % 7];
