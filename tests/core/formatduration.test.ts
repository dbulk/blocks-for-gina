import { expect, it } from 'vitest';
import formatDuration from '@/core/formatduration';

it.each([[0, '00:00'], [75.9, '01:15'], [3599, '59:59'], [3661, '1:01:01'], [-5, '00:00']])('formats %d seconds as %s', (seconds, text) => {
  expect(formatDuration(seconds)).toBe(text);
});
