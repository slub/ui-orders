import {
  focusManager,
  QueryClient,
  QueryClientProvider,
} from 'react-query';

import { act, renderHook } from '@folio/jest-config-stripes/testing-library/react';
import { useOkapiKy } from '@folio/stripes/core';

import { useManualExportJobs } from './useManualExportJobs';

const POLL_INTERVAL = 2000;
const POLL_TIMEOUT = 20000;

const jobIds = ['job-1', 'job-2'];

const kyGet = jest.fn();

const mockJobStatuses = (...statuses) => {
  statuses.forEach((status) => {
    jobIds.forEach((id) => kyGet.mockReturnValueOnce({ json: () => Promise.resolve({ id, status }) }));
  });
};

const renderUseManualExportJobs = (ids = jobIds) => {
  const queryClient = new QueryClient();
  // eslint-disable-next-line react/prop-types
  const wrapper = ({ children }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );

  return renderHook(() => useManualExportJobs(ids), { wrapper });
};

const advanceTime = (time) => act(() => jest.advanceTimersByTimeAsync(time));

describe('useManualExportJobs', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    kyGet.mockReset().mockImplementation((url) => ({
      json: () => Promise.resolve({ id: url.split('/').pop(), status: 'IN_PROGRESS' }),
    }));
    useOkapiKy.mockClear().mockReturnValue({ get: kyGet });
  });

  afterEach(() => {
    focusManager.setFocused(undefined);
    jest.useRealTimers();
  });

  it('should not ask for jobs before an export was started', async () => {
    const { result } = renderUseManualExportJobs([]);

    await advanceTime(POLL_INTERVAL);

    expect(kyGet).not.toHaveBeenCalled();
    expect(result.current.isComplete).toBe(false);
  });

  it('should load the jobs of the export', async () => {
    const { result } = renderUseManualExportJobs();

    await advanceTime(0);

    expect(kyGet).toHaveBeenCalledWith('data-export-spring/jobs/job-1', expect.anything());
    expect(kyGet).toHaveBeenCalledWith('data-export-spring/jobs/job-2', expect.anything());
    expect(result.current.jobs).toEqual([
      { id: 'job-1', status: 'IN_PROGRESS' },
      { id: 'job-2', status: 'IN_PROGRESS' },
    ]);
    expect(result.current.isComplete).toBe(false);
  });

  it('should stop polling when all jobs are finished', async () => {
    mockJobStatuses('IN_PROGRESS', 'SUCCESSFUL');

    const { result } = renderUseManualExportJobs();

    await advanceTime(POLL_INTERVAL);

    expect(result.current.isComplete).toBe(true);

    await advanceTime(POLL_INTERVAL * 2);

    expect(kyGet).toHaveBeenCalledTimes(jobIds.length * 2);
  });

  it('should go on polling in a hidden tab', async () => {
    focusManager.setFocused(false);
    mockJobStatuses('IN_PROGRESS', 'SUCCESSFUL');

    const { result } = renderUseManualExportJobs();

    await advanceTime(POLL_INTERVAL);

    expect(result.current.isComplete).toBe(true);
  });

  it('should show the other jobs when one of them can not be loaded', async () => {
    kyGet.mockImplementation((url) => ({
      json: () => (url.endsWith('job-1')
        ? Promise.reject(new Error('Not Found'))
        : Promise.resolve({ id: 'job-2', status: 'SUCCESSFUL' })),
    }));

    const { result } = renderUseManualExportJobs();

    await advanceTime(0);

    expect(result.current.jobs).toEqual([{ id: 'job-2', status: 'SUCCESSFUL' }]);
    expect(result.current.isComplete).toBe(false);
  });

  it('should take a failed job as finished', async () => {
    mockJobStatuses('FAILED');

    const { result } = renderUseManualExportJobs();

    await advanceTime(0);

    expect(result.current.isComplete).toBe(true);
  });

  it('should stop polling after the timeout', async () => {
    const { result } = renderUseManualExportJobs();

    await advanceTime(POLL_TIMEOUT);

    expect(result.current.hasTimedOut).toBe(true);
    expect(result.current.isComplete).toBe(false);

    const callsCount = kyGet.mock.calls.length;

    await advanceTime(POLL_INTERVAL * 2);

    expect(kyGet).toHaveBeenCalledTimes(callsCount);
  });
});
