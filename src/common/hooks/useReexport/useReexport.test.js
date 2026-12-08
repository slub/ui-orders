import { QueryClient, QueryClientProvider } from 'react-query';

import { renderHook } from '@folio/jest-config-stripes/testing-library/react';
import { useOkapiKy } from '@folio/stripes/core';

import { orderLine } from 'fixtures/orderLine';
import { useReexport } from './useReexport';

const queryClient = new QueryClient();
const wrapper = ({ children }) => (
  <QueryClientProvider client={queryClient}>
    {children}
  </QueryClientProvider>
);

const lastExport = { transmissionMethod: 'Email' };
const poLines = [
  { ...orderLine, lastEDIExportDate: '2022-90-31T00:00:00.000Z', lastExport },
  { ...orderLine, lastEDIExportDate: '2022-90-31T00:00:00.000Z', lastExport },
  { ...orderLine },
];

describe('useReexport', () => {
  const kyMock = {
    put: jest.fn(() => ({
      json: () => Promise.resolve(orderLine),
    })),
  };

  beforeEach(() => {
    kyMock.put.mockClear();
    useOkapiKy
      .mockClear()
      .mockReturnValue(kyMock);
  });

  it('should run PUT requests to reset PO Lines \'lastEDIExportDate\' field', async () => {
    const { result } = renderHook(() => useReexport(), { wrapper });

    await result.current.reExport(poLines);

    expect(kyMock.put).toHaveBeenCalledTimes(
      poLines.filter(({ lastEDIExportDate }) => lastEDIExportDate).length,
    );
  });

  it('should clear the last export details of the PO Lines', async () => {
    const { result } = renderHook(() => useReexport(), { wrapper });

    await result.current.reExport(poLines);

    expect(kyMock.put).toHaveBeenCalledTimes(2);
    kyMock.put.mock.calls.forEach(([, { json }]) => {
      expect(json.id).toBe(orderLine.id);
      expect(json.lastEDIExportDate).toBeNull();
      expect(json).not.toHaveProperty('lastExport');
    });
  });
});
