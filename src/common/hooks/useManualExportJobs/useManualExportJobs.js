import {
  useEffect,
  useState,
} from 'react';
import { useQueries } from 'react-query';

import {
  useNamespace,
  useOkapiKy,
} from '@folio/stripes/core';

import {
  EXPORT_JOB_STATUS,
  EXPORT_JOBS_API,
} from '../../constants';

const POLL_INTERVAL = 2000;
const POLL_TIMEOUT = 20000;

const isFinished = (job) => [EXPORT_JOB_STATUS.successful, EXPORT_JOB_STATUS.failed].includes(job?.status);

/**
 * Follows the jobs of a manual export until all of them are finished. The
 * request that starts an export only confirms that the job exists, whatever
 * fails afterwards shows up in the job alone.
 *
 * A job is run through Kafka and may take longer than a user waits, so the
 * polling stops after POLL_TIMEOUT.
 */
export const useManualExportJobs = (jobIds) => {
  const ky = useOkapiKy();
  const [namespace] = useNamespace({ key: 'manual-export-jobs' });
  const [hasTimedOut, setHasTimedOut] = useState(false);

  const isEnabled = Boolean(jobIds.length);

  useEffect(() => {
    if (!isEnabled) return undefined;

    const timer = setTimeout(() => setHasTimedOut(true), POLL_TIMEOUT);

    return () => clearTimeout(timer);
  }, [isEnabled]);

  // One query per job, so a job that can not be loaded does not hide the others.
  const queries = useQueries(jobIds.map((jobId) => ({
    queryKey: [namespace, jobId],
    queryFn: ({ signal }) => ky.get(`${EXPORT_JOBS_API}/${jobId}`, { signal }).json(),
    refetchInterval: (job) => (hasTimedOut || isFinished(job) ? false : POLL_INTERVAL),
    // The timeout runs in a hidden tab as well, so the polling has to.
    refetchIntervalInBackground: true,
  })));

  return {
    jobs: queries.map(({ data }) => data).filter(Boolean),
    isComplete: isEnabled && queries.every(({ data }) => isFinished(data)),
    hasTimedOut,
  };
};
