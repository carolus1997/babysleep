import { sleepDayTotals } from '@babysleep/core';
import { describe, expect, it } from 'vitest';
import { sleepDayOf } from '../src/domain/sleepDay';

const Z = 'Europe/Madrid';
const at = (local: string) => new Date(`${local}:00+01:00`).toISOString(); // enero: Madrid = UTC+1

describe('día de sueño en el Historial', () => {
  it('una siesta cuenta en su propio día', () => {
    expect(sleepDayOf({ sleep_start_utc: at('2027-01-15T10:00'), sleep_type: 'nap' }, Z)).toBe('2027-01-15');
  });
  it('la noche que empieza por la tarde cuenta en el día en que empieza, aunque termine al siguiente', () => {
    expect(sleepDayOf({ sleep_start_utc: at('2027-01-15T21:00'), sleep_type: 'night' }, Z)).toBe('2027-01-15');
  });
  it('una noche que empieza de madrugada (antes de las 5) cuenta en el día anterior', () => {
    expect(sleepDayOf({ sleep_start_utc: at('2027-01-16T00:30'), sleep_type: 'night' }, Z)).toBe('2027-01-15');
  });
  it('una siesta de madrugada no se mueve de día', () => {
    expect(sleepDayOf({ sleep_start_utc: at('2027-01-16T00:30'), sleep_type: 'nap' }, Z)).toBe('2027-01-16');
  });
  it('el total de un día es el mismo con solo sus descansos que con todo el historial', () => {
    const s = (id: string, type: 'nap' | 'night', from: string, to: string | null) => ({
      id,
      sleep_type: type,
      sleep_start_utc: at(from),
      sleep_end_utc: to === null ? null : at(to),
    });
    const all = [
      s('a', 'nap', '2027-01-15T10:00', '2027-01-15T11:00'),
      s('b', 'night', '2027-01-16T00:30', '2027-01-16T07:00'), // madrugada: cuenta el 15
      s('c', 'nap', '2027-01-16T10:00', '2027-01-16T11:30'),
      s('d', 'night', '2027-01-16T21:00', null),
    ];
    const awakenings = [
      { id: 'w1', session_id: 'b', start_utc: at('2027-01-16T02:00'), end_utc: at('2027-01-16T03:00') },
      { id: 'w2', session_id: 'c', start_utc: at('2027-01-16T10:20'), end_utc: at('2027-01-16T10:40') },
    ];
    const opts = { nowMs: Date.parse(at('2027-01-16T23:00')), awakenings };
    for (const date of ['2027-01-15', '2027-01-16']) {
      const mine = all.filter((x) => sleepDayOf(x, Z) === date);
      expect(sleepDayTotals(mine, date, Z, opts)).toEqual(sleepDayTotals(all, date, Z, opts));
    }
  });
});
