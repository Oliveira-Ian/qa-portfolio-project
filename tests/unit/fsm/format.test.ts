import { describe, expect, it } from 'vitest';
import {
  addToLocal,
  businessDay,
  dueSignal,
  formatDuration,
  formatShortDate,
  formatShortDateTime,
  formatSpan,
  formatTime,
} from '../../../apps/web/lib/fsm-format.js';
import { getMessages } from '../../../apps/web/lib/i18n/messages/index.js';
import { createTranslator } from '../../../apps/web/lib/i18n/translate.js';

const en = createTranslator('en', getMessages('en'));
const pt = createTranslator('pt-BR', getMessages('pt-BR'));
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

describe('dates', () => {
  // 22:30 on March 9 in São Paulo.
  const evening = '2026-03-10T01:30:00.000Z';

  it('are in São Paulo time, in both languages', () => {
    expect(formatShortDateTime(evening, 'en')).toBe('Mar 9 · 22:30');
    expect(formatShortDateTime(evening, 'pt-BR')).toBe('9 de mar. · 22:30');
    expect(businessDay(evening)).toBe('2026-03-09');
  });

  it('show midnight as 00:00', () => {
    expect(formatTime('2026-03-10T03:00:00.000Z', 'en')).toBe('00:00');
  });

  it.each([null, undefined, '', 'not a date'])('show a dash for %s', (value) => {
    expect(formatShortDate(value, 'en')).toBe('—');
    expect(formatShortDateTime(value, 'en')).toBe('—');
  });
});

describe('formatDuration', () => {
  it.each([
    [45, '45 min'],
    [60, '1 h'],
    [150, '2 h 30 min'],
    [0, '—'],
    [-10, '—'],
    [null, '—'],
  ])('%s minutes: %s', (minutes, text) => {
    expect(formatDuration(minutes, en)).toBe(text);
  });
});

describe('formatSpan', () => {
  it.each([
    [10_000, '1 min'],
    [40 * MINUTE, '40 min'],
    [8 * HOUR, '8 h'],
    [-3 * 24 * HOUR, '3 d'],
  ])('%s ms: %s', (milliseconds, text) => {
    expect(formatSpan(milliseconds, en)).toBe(text);
  });
});

describe('dueSignal', () => {
  const NOW = '2026-03-10T15:00:00.000Z'; // noon in São Paulo
  const at = (hours: number) => new Date(Date.parse(NOW) + hours * HOUR).toISOString();

  it('says how late it is', () => {
    expect(dueSignal(at(-72), NOW, false, en, 'en')).toEqual({
      tone: 'critical',
      text: '3 d late',
    });
    expect(dueSignal(at(-72), NOW, false, pt, 'pt-BR')?.text).toBe('3 d de atraso');
  });

  it('says it is due today, at what time and in how long', () => {
    expect(dueSignal(at(6), NOW, false, en, 'en')).toEqual({
      tone: 'warning',
      text: 'Due today 18:00 · 6 h left',
    });
    expect(dueSignal(at(6), NOW, false, pt, 'pt-BR')?.text).toBe('Vence hoje 18:00 · faltam 6 h');
  });

  it('at 23:30 is still today, though it is tomorrow in UTC', () => {
    expect(dueSignal(at(11.5), NOW, false, en, 'en')?.text).toContain('Due today 23:30');
  });

  it('warns within two days, then shows only the date', () => {
    expect(dueSignal(at(47), NOW, false, en, 'en')).toEqual({
      tone: 'warning',
      text: 'due in 2 d',
    });
    expect(dueSignal(at(48), NOW, false, en, 'en')).toEqual({ tone: 'neutral', text: 'Mar 12' });
  });

  it('says nothing once finished, or without a due date', () => {
    expect(dueSignal(at(-72), NOW, true, en, 'en')).toBeNull();
    expect(dueSignal(null, NOW, false, en, 'en')).toBeNull();
  });
});

describe('addToLocal', () => {
  it('gives the due date of an SLA, across midnight and the year', () => {
    expect(addToLocal('2026-03-10T09:00', 24 * 60)).toBe('2026-03-11T09:00');
    expect(addToLocal('2026-12-31T23:30', 60)).toBe('2027-01-01T00:30');
  });
});
