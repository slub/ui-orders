import PropTypes from 'prop-types';
import { useIntl } from 'react-intl';

import {
  NoValue,
  Select,
} from '@folio/stripes/components';

import { getExportConfigLabel } from '../../../common/POLFields';
import {
  LINE_EXPORT_STATUS,
  NOT_EXPORTABLE_STATUSES,
} from './constants';
import { isDefaultConfig } from './utils';

export const ManualExportMethod = ({
  configId,
  configs,
  disabled,
  onChange,
  poLineNumber,
  status,
}) => {
  const intl = useIntl();

  if ([...NOT_EXPORTABLE_STATUSES, LINE_EXPORT_STATUS.noMatch].includes(status)) return <NoValue />;

  if (configs.length === 1) return getExportConfigLabel(configs[0]);

  const dataOptions = configs.map((config) => {
    const name = getExportConfigLabel(config);

    return {
      value: config.id,
      label: isDefaultConfig(config)
        ? intl.formatMessage({ id: 'ui-orders.manualExport.method.default' }, { name })
        : name,
    };
  });

  return (
    <Select
      aria-label={intl.formatMessage({ id: 'ui-orders.manualExport.method.ariaLabel' }, { poLineNumber })}
      dataOptions={dataOptions}
      disabled={disabled}
      marginBottom0
      onChange={({ target }) => onChange(target.value)}
      placeholder={
        status === LINE_EXPORT_STATUS.ambiguous
          ? intl.formatMessage({ id: 'ui-orders.manualExport.method.placeholder' })
          : undefined
      }
      value={configId}
    />
  );
};

ManualExportMethod.propTypes = {
  configId: PropTypes.string.isRequired,
  configs: PropTypes.arrayOf(PropTypes.object).isRequired,
  disabled: PropTypes.bool.isRequired,
  onChange: PropTypes.func.isRequired,
  poLineNumber: PropTypes.string.isRequired,
  status: PropTypes.oneOf(Object.values(LINE_EXPORT_STATUS)).isRequired,
};
