import { useQuery } from 'react-query';

import {
  useNamespace,
  useOkapiKy,
  useStripes,
} from '@folio/stripes/core';

import { getEffectiveExportConfigsQuery } from '../useEffectiveExportConfigs/useEffectiveExportConfigs';

const EFFECTIVE_CONFIGS_PERMISSION = 'data-export.effective-configs.collection.get';
const NO_CONFIGS = [];
// Long enough for the checkbox lookup and the hint to share one request.
const STALE_TIME = 10 * 1000;

export const AUTOMATIC_EXPORT_CONFIGS_NAMESPACE = 'automatic-export-configs';

/**
 * The lookup of the scheduled ordering integrations that export a PO line with
 * the given acquisition method and vendor account.
 */
export const getAutomaticExportConfigsQuery = (criteria) => ({
  ...getEffectiveExportConfigsQuery({ ...criteria, scheduled: true }),
  staleTime: STALE_TIME,
});

/**
 * `configs` is undefined as long as there is no answer: the lookup is switched
 * off or still running, the user may not read integrations, or the backend
 * does not provide the endpoint yet.
 */
export const useAutomaticExportConfigs = (
  { vendorId, acquisitionMethod, vendorAccount },
  { enabled = true } = {},
) => {
  const ky = useOkapiKy();
  const stripes = useStripes();
  const [namespace] = useNamespace({ key: AUTOMATIC_EXPORT_CONFIGS_NAMESPACE });

  const isAvailable = Boolean(enabled && vendorId && stripes.hasPerm(EFFECTIVE_CONFIGS_PERMISSION));

  const { data, isSuccess } = useQuery({
    ...getAutomaticExportConfigsQuery({ ky, namespace, vendorId, acquisitionMethod, vendorAccount }),
    enabled: isAvailable && Boolean(acquisitionMethod),
  });

  if (!isAvailable) return { configs: undefined };

  // Nothing matches without an acquisition method, and the endpoint rejects an empty one.
  if (!acquisitionMethod) return { configs: NO_CONFIGS };

  return { configs: isSuccess ? data : undefined };
};
