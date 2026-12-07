import groupBy from 'lodash/groupBy';

import { dayjs } from '@folio/stripes/components';

import { isOrderLineCancelled } from '../../POLine/utils';
import {
  LINE_EXPORT_STATUS,
  SCHEDULE_PERIOD,
} from './constants';

const getOrderingConfig = (config) => config.exportTypeSpecificParameters?.vendorEdiOrdersExportConfig;

export const getScheduleParameters = (config) => getOrderingConfig(config)?.ediSchedule?.scheduleParameters;

export const isDefaultConfig = (config) => Boolean(getOrderingConfig(config)?.isDefaultConfig);

// The condition of the `scheduled` filter of the effective-configs endpoint.
export const isScheduledConfig = (config) => {
  const period = getScheduleParameters(config)?.schedulePeriod;

  return Boolean(
    getOrderingConfig(config)?.ediSchedule?.enableScheduledExport
    && period
    && period !== SCHEDULE_PERIOD.none,
  );
};

/**
 * The integration that is selected for a PO line when the modal opens. The
 * default integration of the vendor is a fallback, so next to exactly one
 * other match it is offered, but not preselected.
 */
export const getPreselectedConfig = (configs) => {
  const candidates = configs.length > 1
    ? configs.filter((config) => !isDefaultConfig(config))
    : configs;

  return candidates.length === 1 ? candidates[0] : undefined;
};

export const getLineExportStatus = ({ line, configs, isManualOrder }) => {
  if (line.lastEDIExportDate) return LINE_EXPORT_STATUS.alreadySent;

  if (isOrderLineCancelled(line)) return LINE_EXPORT_STATUS.cancelled;

  if (!configs.length) return LINE_EXPORT_STATUS.noMatch;

  if (!getPreselectedConfig(configs)) return LINE_EXPORT_STATUS.ambiguous;

  // The scheduler skips manual orders and lines without "Automatic export".
  if (!isManualOrder && line.automaticExport && configs.some(isScheduledConfig)) {
    return LINE_EXPORT_STATUS.scheduled;
  }

  return LINE_EXPORT_STATUS.ready;
};

// The backend runs one integration per request.
export const groupLineIdsByConfig = (rows) => {
  const selectedRows = rows.filter(({ isSelected }) => isSelected);

  return Object.entries(groupBy(selectedRows, 'configId')).map(([configId, configRows]) => ({
    configId,
    poLineIds: configRows.map(({ line }) => line.id),
  }));
};

/**
 * The moment a schedule runs on the given day. A schedule stores its time of
 * day, weekdays and day of the month in its own time zone, which is UTC for
 * the integrations saved by ui-organizations. Formatting this moment shows
 * them in the time zone of the tenant.
 */
export const getScheduleDateTime = ({ scheduleTime, timeZone = 'UTC' }, day = dayjs.utc()) => (
  dayjs.tz(`${day.format('YYYY-MM-DD')}T${scheduleTime}`, timeZone).toISOString()
);
