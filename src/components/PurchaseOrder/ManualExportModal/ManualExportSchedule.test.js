import { FormattedMessage } from 'react-intl';

import {
  render,
  screen,
} from '@folio/jest-config-stripes/testing-library/react';

import { ManualExportSchedule } from './ManualExportSchedule';

const renderManualExportSchedule = (scheduleParameters) => render(
  <ManualExportSchedule scheduleParameters={scheduleParameters} />,
);

describe('ManualExportSchedule', () => {
  beforeEach(() => {
    // A Monday.
    jest.useFakeTimers().setSystemTime(new Date('2026-11-30T12:00:00.000Z'));
    FormattedMessage.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each(['HOUR', 'DAY', 'WEEK', 'MONTH'])('should show the rule of a schedule with the period %s', (schedulePeriod) => {
    renderManualExportSchedule({ schedulePeriod, scheduleTime: '08:00:00' });

    expect(screen.getByText(`ui-orders.manualExport.schedule.${schedulePeriod.toLowerCase()}`)).toBeInTheDocument();
  });

  // The mock of react-intl formats a date as its day in UTC.
  it('should pass the frequency, the day of the month and the weekdays of the runs to the rule', () => {
    renderManualExportSchedule({
      scheduleDay: 15,
      scheduleFrequency: 2,
      schedulePeriod: 'WEEK',
      scheduleTime: '08:00:00',
      weekDays: ['MONDAY', 'WEDNESDAY'],
    });

    expect(FormattedMessage.mock.calls[0][0].values).toEqual(expect.objectContaining({
      day: 15,
      frequency: 2,
      weekDays: '2026-11-30, 2026-12-02',
    }));
  });

  it('should take the weekdays of the runs from the time zone of the schedule', () => {
    renderManualExportSchedule({
      schedulePeriod: 'WEEK',
      scheduleTime: '08:00:00',
      timeZone: 'Asia/Tokyo',
      weekDays: ['MONDAY'],
    });

    expect(FormattedMessage.mock.calls[0][0].values.weekDays).toBe('2026-11-29');
  });

  it('should describe an hourly schedule without a time', () => {
    renderManualExportSchedule({ schedulePeriod: 'HOUR', scheduleFrequency: 2 });

    expect(screen.getByText('ui-orders.manualExport.schedule.hour')).toBeInTheDocument();
  });

  it.each(['DAY', 'WEEK', 'MONTH'])('should show no rule for a schedule with the period %s and no time', (schedulePeriod) => {
    const { container } = renderManualExportSchedule({ schedulePeriod, weekDays: ['MONDAY'] });

    expect(container).toBeEmptyDOMElement();
  });

  it('should take a schedule without a frequency as running every period', () => {
    renderManualExportSchedule({ schedulePeriod: 'DAY', scheduleTime: '08:00:00' });

    expect(FormattedMessage.mock.calls[0][0].values.frequency).toBe(1);
  });

  it('should show no rule for a period it does not know', () => {
    const { container } = renderManualExportSchedule({ schedulePeriod: 'EXACT_DATE' });

    expect(container).toBeEmptyDOMElement();
  });
});
