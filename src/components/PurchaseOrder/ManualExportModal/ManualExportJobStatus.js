import PropTypes from 'prop-types';
import { FormattedMessage } from 'react-intl';
import { Link } from 'react-router-dom';

import { Icon } from '@folio/stripes/components';

import {
  EXPORT_JOB_STATUS,
  EXPORT_MANAGER_EDI_JOBS_ROUTE,
} from '../../../common/constants';

export const ManualExportJobStatus = ({ hasTimedOut, job, jobId }) => {
  // The request to start the export failed, so there is no job.
  if (!jobId) {
    return (
      <Icon icon="exclamation-circle" size="small" status="error">
        <FormattedMessage id="ui-orders.manualExport.job.failed" />
      </Icon>
    );
  }

  const jobLink = (
    <div>
      <Link to={`${EXPORT_MANAGER_EDI_JOBS_ROUTE}/${jobId}`}>
        <FormattedMessage id="ui-orders.manualExport.job.view" />
      </Link>
    </div>
  );

  if (job?.status === EXPORT_JOB_STATUS.failed) {
    return (
      <>
        <Icon icon="exclamation-circle" size="small" status="error">
          <FormattedMessage id="ui-orders.manualExport.job.failed" />
        </Icon>
        <div>{job.errorDetails}</div>
        {jobLink}
      </>
    );
  }

  if (job?.status === EXPORT_JOB_STATUS.successful) {
    return (
      <Icon icon="check-circle" size="small" status="success">
        <FormattedMessage id="ui-orders.manualExport.job.successful" />
      </Icon>
    );
  }

  if (hasTimedOut) {
    return (
      <>
        <FormattedMessage id="ui-orders.manualExport.job.stillRunning" />
        {jobLink}
      </>
    );
  }

  return (
    <Icon icon="clock" size="small">
      <FormattedMessage id="ui-orders.manualExport.job.running" />
    </Icon>
  );
};

ManualExportJobStatus.propTypes = {
  hasTimedOut: PropTypes.bool.isRequired,
  job: PropTypes.object,
  jobId: PropTypes.string,
};
