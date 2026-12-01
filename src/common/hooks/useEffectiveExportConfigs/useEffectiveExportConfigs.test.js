import { QueryClient, QueryClientProvider } from 'react-query';

import { renderHook, waitFor } from '@folio/jest-config-stripes/testing-library/react';
import { useOkapiKy } from '@folio/stripes/core';

import { useEffectiveExportConfigs } from './useEffectiveExportConfigs';

const vendorId = 'vendor-id';
const poLines = [
  { id: 'line-1', acquisitionMethod: 'purchase', vendorDetail: { vendorAccount: '12345' } },
  { id: 'line-2', acquisitionMethod: 'purchase', vendorDetail: { vendorAccount: '12345' } },
  { id: 'line-3', acquisitionMethod: 'gift' },
];
const configsByAcquisitionMethod = {
  purchase: [{ id: 'purchase-config' }],
  gift: [{ id: 'gift-config' }, { id: 'default-config' }],
};

const kyGet = jest.fn();

const renderUseEffectiveExportConfigs = () => {
  // Like the client of stripes-core, which does not retry failed requests.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  // eslint-disable-next-line react/prop-types
  const wrapper = ({ children }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );

  return renderHook(() => useEffectiveExportConfigs({ vendorId, poLines }), { wrapper });
};

describe('useEffectiveExportConfigs', () => {
  beforeEach(() => {
    kyGet.mockClear().mockImplementation((_url, { searchParams }) => ({
      json: () => Promise.resolve({ configs: configsByAcquisitionMethod[searchParams.acquisitionMethod] }),
    }));
    useOkapiKy.mockClear().mockReturnValue({ get: kyGet });
  });

  it('should return the ordering integrations that apply to each PO line', async () => {
    const { result } = renderUseEffectiveExportConfigs();

    await waitFor(() => expect(result.current.isFetching).toBe(false));

    expect(result.current.configsByLineId).toEqual({
      'line-1': configsByAcquisitionMethod.purchase,
      'line-2': configsByAcquisitionMethod.purchase,
      'line-3': configsByAcquisitionMethod.gift,
    });
  });

  it('should look up lines with the same acquisition method and vendor account once', async () => {
    const { result } = renderUseEffectiveExportConfigs();

    await waitFor(() => expect(result.current.isFetching).toBe(false));

    expect(kyGet).toHaveBeenCalledTimes(2);
    expect(kyGet).toHaveBeenCalledWith('data-export-spring/effective-configs', expect.objectContaining({
      searchParams: {
        vendorId,
        type: 'EDIFACT_ORDERS_EXPORT',
        acquisitionMethod: 'purchase',
        vendorAccount: '12345',
      },
    }));
  });

  it('should send an empty vendor account for a line without an account number', async () => {
    const { result } = renderUseEffectiveExportConfigs();

    await waitFor(() => expect(result.current.isFetching).toBe(false));

    expect(kyGet.mock.calls[1][1].searchParams.vendorAccount).toBe('');
  });

  it('should have no integrations as long as the lookups are running', () => {
    const { result } = renderUseEffectiveExportConfigs();

    expect(result.current.isFetching).toBe(true);
    expect(result.current.configsByLineId['line-1']).toEqual([]);
  });

  it('should report a failed lookup', async () => {
    kyGet.mockReturnValue({ json: () => Promise.reject(new Error('Not Found')) });

    const { result } = renderUseEffectiveExportConfigs();

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
