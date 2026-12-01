import uniqBy from 'lodash/uniqBy';
import { useQueries } from 'react-query';

import {
  useNamespace,
  useOkapiKy,
} from '@folio/stripes/core';
import { FOLIO_EXPORT_TYPE } from '@folio/stripes-acq-components';

const EFFECTIVE_CONFIGS_API = 'data-export-spring/effective-configs';
const NO_CONFIGS = [];

/**
 * The lookup of the ordering integrations that apply to a PO line with the
 * given acquisition method and vendor account (MODEXPS-323). With `scheduled`
 * only the integrations that have a schedule are returned.
 */
export const getEffectiveExportConfigsQuery = ({
  ky,
  namespace,
  vendorId,
  acquisitionMethod,
  vendorAccount,
  scheduled = false,
}) => {
  const searchParams = {
    vendorId,
    type: FOLIO_EXPORT_TYPE.EDIFACT_ORDERS_EXPORT,
    acquisitionMethod,
    // An omitted vendorAccount switches the account filter off; an empty one
    // stands for a line without an account number.
    vendorAccount: vendorAccount ?? '',
    ...(scheduled && { scheduled }),
  };

  return {
    queryKey: [namespace, searchParams],
    queryFn: ({ signal }) => ky
      .get(EFFECTIVE_CONFIGS_API, { searchParams, signal })
      .json()
      .then(({ configs = NO_CONFIGS }) => configs),
  };
};

const getCriteria = (line) => ({
  acquisitionMethod: line.acquisitionMethod,
  vendorAccount: line.vendorDetail?.vendorAccount ?? '',
});

const getCriteriaKey = ({ acquisitionMethod, vendorAccount }) => `${acquisitionMethod}:${vendorAccount}`;

/**
 * The ordering integrations that apply to each of the PO lines. Lines with the
 * same acquisition method and vendor account share one lookup.
 */
export const useEffectiveExportConfigs = ({ vendorId, poLines }) => {
  const ky = useOkapiKy();
  const [namespace] = useNamespace({ key: 'effective-export-configs' });

  const criteriaList = uniqBy(poLines.map(getCriteria), getCriteriaKey);

  const queries = useQueries(criteriaList.map((criteria) => (
    getEffectiveExportConfigsQuery({ ky, namespace, vendorId, ...criteria })
  )));

  const configsByCriteriaKey = Object.fromEntries(
    criteriaList.map((criteria, index) => [getCriteriaKey(criteria), queries[index].data]),
  );

  const configsByLineId = Object.fromEntries(
    poLines.map((line) => [line.id, configsByCriteriaKey[getCriteriaKey(getCriteria(line))] ?? NO_CONFIGS]),
  );

  return {
    configsByLineId,
    isError: queries.some(({ isError }) => isError),
    isFetching: queries.some(({ isFetching }) => isFetching),
  };
};
