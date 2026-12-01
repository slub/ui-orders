import { QueryClient, QueryClientProvider } from 'react-query';

import { renderHook, waitFor } from '@folio/jest-config-stripes/testing-library/react';
import { useOkapiKy } from '@folio/stripes/core';

import { useManualExport } from './useManualExport';

const exportRequests = [
  { configId: 'config-1', poLineIds: ['line-1', 'line-2'] },
  { configId: 'config-2', poLineIds: ['line-3'] },
];

const kyPost = jest.fn();

const queryClient = new QueryClient();
// eslint-disable-next-line react/prop-types
const wrapper = ({ children }) => (
  <QueryClientProvider client={queryClient}>
    {children}
  </QueryClientProvider>
);

describe('useManualExport', () => {
  beforeEach(() => {
    kyPost
      .mockReset()
      .mockReturnValueOnce({ json: () => Promise.resolve({ jobId: 'job-1' }) })
      .mockReturnValueOnce({ json: () => Promise.resolve({ jobId: 'job-2' }) });
    useOkapiKy.mockClear().mockReturnValue({ post: kyPost });
  });

  it('should send one request per integration', async () => {
    const { result } = renderHook(() => useManualExport(), { wrapper });

    await result.current.manualExport(exportRequests);

    expect(kyPost).toHaveBeenCalledTimes(2);
    expect(kyPost).toHaveBeenCalledWith(
      'data-export-spring/configs/config-1/execute',
      { json: { poLineIds: ['line-1', 'line-2'] } },
    );
    expect(kyPost).toHaveBeenCalledWith(
      'data-export-spring/configs/config-2/execute',
      { json: { poLineIds: ['line-3'] } },
    );
  });

  it('should return the job of each integration', async () => {
    const { result } = renderHook(() => useManualExport(), { wrapper });

    await result.current.manualExport(exportRequests);

    await waitFor(() => expect(result.current.exportResults).toEqual([
      { ...exportRequests[0], jobId: 'job-1' },
      { ...exportRequests[1], jobId: 'job-2' },
    ]));
  });

  it('should go on with the other integrations when a request fails', async () => {
    kyPost
      .mockReset()
      .mockReturnValueOnce({ json: () => Promise.reject(new Error('Not Found')) })
      .mockReturnValueOnce({ json: () => Promise.resolve({ jobId: 'job-2' }) });

    const { result } = renderHook(() => useManualExport(), { wrapper });

    const exportResults = await result.current.manualExport(exportRequests);

    expect(exportResults).toEqual([
      { ...exportRequests[0], jobId: undefined },
      { ...exportRequests[1], jobId: 'job-2' },
    ]);
  });
});
