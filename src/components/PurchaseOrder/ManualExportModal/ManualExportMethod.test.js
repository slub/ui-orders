import {
  render,
  screen,
} from '@folio/jest-config-stripes/testing-library/react';
import user from '@folio/jest-config-stripes/testing-library/user-event';

import { LINE_EXPORT_STATUS } from './constants';
import { ManualExportMethod } from './ManualExportMethod';

const buildConfig = (id, configName, isDefaultConfig = false) => ({
  id,
  exportTypeSpecificParameters: {
    vendorEdiOrdersExportConfig: { configName, isDefaultConfig, transmissionMethod: 'Email' },
  },
});

const config = buildConfig('config-id', 'Monographs');
const defaultConfig = buildConfig('default-config-id', 'Fallback', true);

const defaultProps = {
  configId: config.id,
  configs: [config, defaultConfig],
  disabled: false,
  onChange: jest.fn(),
  poLineNumber: '10000-1',
  status: LINE_EXPORT_STATUS.ready,
};

const renderManualExportMethod = (props = {}) => render(
  <ManualExportMethod
    {...defaultProps}
    {...props}
  />,
);

describe('ManualExportMethod', () => {
  beforeEach(() => {
    defaultProps.onChange.mockClear();
  });

  it('should show the name of the only matching integration', () => {
    renderManualExportMethod({ configs: [config] });

    expect(screen.getByText('Monographs (Email)')).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('should offer all matching integrations with the preselected one chosen', () => {
    renderManualExportMethod();

    expect(screen.getByRole('combobox', { name: 'ui-orders.manualExport.method.ariaLabel' })).toHaveValue(config.id);
    expect(screen.getByRole('option', { name: 'Monographs (Email)' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'ui-orders.manualExport.method.default' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'ui-orders.manualExport.method.placeholder' }))
      .not.toBeInTheDocument();
  });

  it('should ask for an integration when none is preselected', () => {
    renderManualExportMethod({ configId: '', status: LINE_EXPORT_STATUS.ambiguous });

    expect(screen.getByRole('combobox')).toHaveValue('');
    expect(screen.getByRole('option', { name: 'ui-orders.manualExport.method.placeholder' })).toBeInTheDocument();
  });

  it('should pass on the chosen integration', async () => {
    renderManualExportMethod();

    await user.selectOptions(screen.getByRole('combobox'), defaultConfig.id);

    expect(defaultProps.onChange).toHaveBeenCalledWith(defaultConfig.id);
  });

  it('should not allow a change when it is disabled', () => {
    renderManualExportMethod({ disabled: true });

    expect(screen.getByRole('combobox')).toBeDisabled();
  });

  it.each([
    LINE_EXPORT_STATUS.alreadySent,
    LINE_EXPORT_STATUS.cancelled,
    LINE_EXPORT_STATUS.noMatch,
  ])('should show no integration for a line with the status "%s"', (status) => {
    renderManualExportMethod({ status });

    expect(screen.getByText('-')).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });
});
