import PropTypes from 'prop-types';
import { FormattedMessage } from 'react-intl';

import { Icon } from '@folio/stripes/components';
import { FolioFormattedDate } from '@folio/stripes-acq-components';

import { LINE_EXPORT_STATUS } from './constants';
import { ManualExportSchedule } from './ManualExportSchedule';
import {
  getScheduleParameters,
  isScheduledConfig,
} from './utils';

export const ManualExportLineStatus = ({ configs, line, status }) => {
  const label = (
    <FormattedMessage
      id={`ui-orders.manualExport.status.${status}`}
      values={{ date: <FolioFormattedDate value={line.lastEDIExportDate} utc={false} /> }}
    />
  );

  if (status === LINE_EXPORT_STATUS.noMatch) {
    return <Icon icon="exclamation-circle" size="small" status="warn">{label}</Icon>;
  }

  if (status === LINE_EXPORT_STATUS.scheduled) {
    return (
      <>
        {label}
        <div>
          <ManualExportSchedule scheduleParameters={getScheduleParameters(configs.find(isScheduledConfig))} />
        </div>
      </>
    );
  }

  return label;
};

ManualExportLineStatus.propTypes = {
  configs: PropTypes.arrayOf(PropTypes.object).isRequired,
  line: PropTypes.object.isRequired,
  status: PropTypes.oneOf(Object.values(LINE_EXPORT_STATUS)).isRequired,
};
