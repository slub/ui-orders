import { dayjs } from '@folio/stripes/components';
import {
  PAYMENT_STATUS,
  RECEIPT_STATUS,
} from '@folio/stripes-acq-components';

import { LINE_EXPORT_STATUS } from './constants';
import {
  getLineExportStatus,
  getPreselectedConfig,
  getScheduleDateTime,
  getScheduleParameters,
  groupLineIdsByConfig,
  isDefaultConfig,
  isScheduledConfig,
} from './utils';

const buildConfig = (id, orderingConfig = {}) => ({
  id,
  exportTypeSpecificParameters: { vendorEdiOrdersExportConfig: orderingConfig },
});

const scheduleParameters = { schedulePeriod: 'DAY', scheduleTime: '08:00:00' };
const config = buildConfig('config');
const otherConfig = buildConfig('other-config');
const defaultConfig = buildConfig('default-config', { isDefaultConfig: true });
const scheduledConfig = buildConfig('scheduled-config', {
  ediSchedule: { enableScheduledExport: true, scheduleParameters },
});

describe('isScheduledConfig', () => {
  it('should tell an integration with a schedule', () => {
    expect(isScheduledConfig(scheduledConfig)).toBe(true);
  });

  it.each([
    ['without a schedule', {}],
    ['with a switched off schedule', { ediSchedule: { enableScheduledExport: false, scheduleParameters } }],
    ['without a period', { ediSchedule: { enableScheduledExport: true, scheduleParameters: {} } }],
    ['with the period NONE', {
      ediSchedule: { enableScheduledExport: true, scheduleParameters: { schedulePeriod: 'NONE' } },
    }],
  ])('should not take an integration %s as scheduled', (_name, orderingConfig) => {
    expect(isScheduledConfig(buildConfig('config', orderingConfig))).toBe(false);
  });
});

describe('getScheduleParameters', () => {
  it('should return the schedule of an integration', () => {
    expect(getScheduleParameters(scheduledConfig)).toBe(scheduleParameters);
  });
});

describe('isDefaultConfig', () => {
  it('should tell the default integration of a vendor', () => {
    expect(isDefaultConfig(defaultConfig)).toBe(true);
    expect(isDefaultConfig(config)).toBe(false);
  });
});

describe('getPreselectedConfig', () => {
  it('should preselect the only matching integration', () => {
    expect(getPreselectedConfig([config])).toBe(config);
    expect(getPreselectedConfig([defaultConfig])).toBe(defaultConfig);
  });

  it('should preselect the integration that matches next to the default integration', () => {
    expect(getPreselectedConfig([defaultConfig, config])).toBe(config);
  });

  it('should preselect nothing when several integrations match next to the default integration', () => {
    expect(getPreselectedConfig([defaultConfig, config, otherConfig])).toBeUndefined();
  });

  it('should preselect nothing when no integration matches', () => {
    expect(getPreselectedConfig([])).toBeUndefined();
  });
});

describe('getLineExportStatus', () => {
  const line = { id: 'line-id', automaticExport: true };

  it('should tell a line that was exported', () => {
    const exportedLine = { ...line, lastEDIExportDate: '2026-11-30T10:00:00.000Z' };

    expect(getLineExportStatus({ line: exportedLine, configs: [config] })).toBe(LINE_EXPORT_STATUS.alreadySent);
  });

  it('should tell a cancelled line', () => {
    const cancelledLine = {
      ...line,
      paymentStatus: PAYMENT_STATUS.cancelled,
      receiptStatus: RECEIPT_STATUS.cancelled,
    };

    expect(getLineExportStatus({ line: cancelledLine, configs: [config] })).toBe(LINE_EXPORT_STATUS.cancelled);
    expect(getLineExportStatus({ line: cancelledLine, configs: [] })).toBe(LINE_EXPORT_STATUS.cancelled);
    expect(getLineExportStatus({
      line: { ...cancelledLine, lastEDIExportDate: '2026-11-30T10:00:00.000Z' },
      configs: [config],
    })).toBe(LINE_EXPORT_STATUS.alreadySent);
  });

  it('should tell a line without a matching integration', () => {
    expect(getLineExportStatus({ line, configs: [] })).toBe(LINE_EXPORT_STATUS.noMatch);
  });

  it('should tell a line that needs the user to choose an integration', () => {
    expect(getLineExportStatus({ line, configs: [config, otherConfig] })).toBe(LINE_EXPORT_STATUS.ambiguous);
  });

  it('should tell a line that the scheduler exports', () => {
    expect(getLineExportStatus({ line, configs: [scheduledConfig] })).toBe(LINE_EXPORT_STATUS.scheduled);
    expect(getLineExportStatus({ line, configs: [defaultConfig, scheduledConfig] }))
      .toBe(LINE_EXPORT_STATUS.scheduled);
  });

  it('should take a line as ready when the scheduler skips it', () => {
    const configs = [scheduledConfig];

    expect(getLineExportStatus({ line, configs, isManualOrder: true })).toBe(LINE_EXPORT_STATUS.ready);
    expect(getLineExportStatus({ line: { ...line, automaticExport: false }, configs }))
      .toBe(LINE_EXPORT_STATUS.ready);
  });

  it('should take a line as ready when its integration has no schedule', () => {
    expect(getLineExportStatus({ line, configs: [config] })).toBe(LINE_EXPORT_STATUS.ready);
    expect(getLineExportStatus({ line, configs: [defaultConfig, config] })).toBe(LINE_EXPORT_STATUS.ready);
  });
});

describe('groupLineIdsByConfig', () => {
  it('should group the selected lines by their integration', () => {
    const rows = [
      { line: { id: 'line-1' }, configId: 'config', isSelected: true },
      { line: { id: 'line-2' }, configId: 'other-config', isSelected: true },
      { line: { id: 'line-3' }, configId: 'config', isSelected: true },
      { line: { id: 'line-4' }, configId: 'config', isSelected: false },
    ];

    expect(groupLineIdsByConfig(rows)).toEqual([
      { configId: 'config', poLineIds: ['line-1', 'line-3'] },
      { configId: 'other-config', poLineIds: ['line-2'] },
    ]);
  });
});

describe('getScheduleDateTime', () => {
  it('should take the time of a schedule without a time zone as UTC', () => {
    expect(getScheduleDateTime({ scheduleTime: '08:00:00' })).toMatch(/T08:00:00.000Z$/);
  });

  it('should respect the time zone of the schedule', () => {
    expect(getScheduleDateTime({ scheduleTime: '08:00:00', timeZone: 'Asia/Tokyo' })).toMatch(/T23:00:00.000Z$/);
  });

  it('should return the moment of the run on the given day', () => {
    const day = dayjs.utc('2026-11-30');

    expect(getScheduleDateTime({ scheduleTime: '23:30:00' }, day)).toBe('2026-11-30T23:30:00.000Z');
    expect(getScheduleDateTime({ scheduleTime: '08:00:00', timeZone: 'Asia/Tokyo' }, day))
      .toBe('2026-11-29T23:00:00.000Z');
  });
});
