import { useMutation } from 'react-query';

import { useOkapiKy } from '@folio/stripes/core';
import { DATA_EXPORT_CONFIGS_API } from '@folio/stripes-acq-components';

/**
 * Starts the export of PO lines, one request per integration (MODEXPS-316).
 * A failed request must not stop the others, each integration sends on its own.
 * A result without `jobId` stands for a failed request.
 */
export const useManualExport = () => {
  const ky = useOkapiKy();

  const { data, isLoading, mutateAsync } = useMutation({
    mutationFn: async (exportRequests) => {
      const responses = await Promise.allSettled(exportRequests.map(({ configId, poLineIds }) => (
        ky.post(`${DATA_EXPORT_CONFIGS_API}/${configId}/execute`, { json: { poLineIds } }).json()
      )));

      return exportRequests.map((item, index) => ({ ...item, jobId: responses[index].value?.jobId }));
    },
  });

  return {
    exportResults: data,
    isLoading,
    manualExport: mutateAsync,
  };
};
