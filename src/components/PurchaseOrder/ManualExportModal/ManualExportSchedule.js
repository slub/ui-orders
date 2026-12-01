import PropTypes from 'prop-types';
import {
  FormattedMessage,
  FormattedTime,
  useIntl,
} from 'react-intl';

import { dayjs } from '@folio/stripes/components';

import { SCHEDULE_PERIOD } from './constants';
import { getScheduleDateTime } from './utils';

const MESSAGE_KEYS = {
  [SCHEDULE_PERIOD.hour]: 'hour',
  [SCHEDULE_PERIOD.day]: 'day',
  [SCHEDULE_PERIOD.week]: 'week',
  [SCHEDULE_PERIOD.month]: 'month',
};

// In the order of the day numbers of dayjs.
const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

export const ManualExportSchedule = ({ scheduleParameters }) => {
  const intl = useIntl();
  const {
    scheduleDay,
    scheduleFrequency,
    schedulePeriod,
    scheduleTime,
    weekDays = [],
  } = scheduleParameters;

  const messageKey = MESSAGE_KEYS[schedulePeriod];
  const isHourly = schedulePeriod === SCHEDULE_PERIOD.hour;

  // Only an hourly schedule can be described without its time.
  if (!messageKey || (!isHourly && !scheduleTime)) return null;

  // Close to midnight a run falls on another weekday in the time zone of the tenant.
  const weekDayNames = isHourly ? [] : weekDays.map((weekDay) => intl.formatDate(
    getScheduleDateTime(scheduleParameters, dayjs.utc().day(WEEKDAYS.indexOf(weekDay))),
    { weekday: 'long' },
  ));

  return (
    <FormattedMessage
      id={`ui-orders.manualExport.schedule.${messageKey}`}
      values={{
        // The scheduler runs every period when no frequency is set.
        frequency: scheduleFrequency ?? 1,
        day: scheduleDay,
        weekDays: weekDayNames.join(', '),
        time: !isHourly && <FormattedTime value={getScheduleDateTime(scheduleParameters)} />,
      }}
    />
  );
};

ManualExportSchedule.propTypes = {
  scheduleParameters: PropTypes.object.isRequired,
};
