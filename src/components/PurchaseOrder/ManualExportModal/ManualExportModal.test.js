import { MemoryRouter } from 'react-router-dom';

import {
  render,
  screen,
  waitFor,
} from '@folio/jest-config-stripes/testing-library/react';
import user from '@folio/jest-config-stripes/testing-library/user-event';
import { useShowCallout } from '@folio/stripes-acq-components';

import {
  useEffectiveExportConfigs,
  useManualExport,
  useManualExportJobs,
} from '../../../common/hooks';
import { ManualExportModal } from './ManualExportModal';

// The shared mock of the icon does not render its content.
// eslint-disable-next-line react/prop-types
jest.mock('@folio/stripes-components/lib/Icon', () => ({ children }) => <span>{children}</span>);
jest.mock('@folio/stripes-acq-components', () => ({
  ...jest.requireActual('@folio/stripes-acq-components'),
  useShowCallout: jest.fn(),
}));
jest.mock('../../../common/hooks', () => ({
  ...jest.requireActual('../../../common/hooks'),
  useEffectiveExportConfigs: jest.fn(),
  useManualExport: jest.fn(),
  useManualExportJobs: jest.fn(),
}));

const buildConfig = (id, configName, orderingConfig = {}) => ({
  id,
  exportTypeSpecificParameters: { vendorEdiOrdersExportConfig: { configName, ...orderingConfig } },
});

const monographs = buildConfig('monographs-id', 'Monographs');
const serials = buildConfig('serials-id', 'Serials');
const defaultConfig = buildConfig('default-id', 'Default', { isDefaultConfig: true });

const readyLine = { id: 'ready-line', poLineNumber: '10000-1', titleOrPackage: 'Ready title' };
const ambiguousLine = { id: 'ambiguous-line', poLineNumber: '10000-2', titleOrPackage: 'Ambiguous title' };
const sentLine = {
  id: 'sent-line',
  lastEDIExportDate: '2026-11-30T10:00:00.000Z',
  poLineNumber: '10000-3',
  titleOrPackage: 'Sent title',
};
const unmatchedLine = { id: 'unmatched-line', poLineNumber: '10000-4', titleOrPackage: 'Unmatched title' };

const configsByLineId = {
  [readyLine.id]: [defaultConfig, monographs],
  [ambiguousLine.id]: [monographs, serials],
  [sentLine.id]: [monographs],
  [unmatchedLine.id]: [],
};

const defaultProps = {
  onClose: jest.fn(),
  onExported: jest.fn(),
  order: { id: 'order-id', poNumber: '10000', vendor: 'vendor-id' },
  poLines: [readyLine, ambiguousLine, sentLine, unmatchedLine],
};

const showCallout = jest.fn();
const manualExport = jest.fn();

const getLineCheckbox = () => screen.getAllByRole('checkbox', { name: 'ui-orders.manualExport.selectLine' });
const getExportButton = () => screen.getByRole('button', { name: 'ui-orders.manualExport.export' });

const renderManualExportModal = (props = {}) => render(
  <ManualExportModal
    {...defaultProps}
    {...props}
  />,
  { wrapper: MemoryRouter },
);

describe('ManualExportModal', () => {
  beforeEach(() => {
    defaultProps.onClose.mockClear();
    defaultProps.onExported.mockClear();
    showCallout.mockClear();
    manualExport.mockClear().mockResolvedValue([{ configId: monographs.id, poLineIds: [readyLine.id], jobId: 'job-id' }]);
    useShowCallout.mockReturnValue(showCallout);
    useEffectiveExportConfigs.mockReturnValue({ configsByLineId, isError: false, isFetching: false });
    useManualExport.mockReturnValue({ exportResults: undefined, isLoading: false, manualExport });
    useManualExportJobs.mockReturnValue({ hasTimedOut: false, isComplete: false, jobs: [] });
  });

  it('should ask for the integrations of the order vendor', () => {
    renderManualExportModal();

    expect(useEffectiveExportConfigs).toHaveBeenCalledWith({ vendorId: 'vendor-id', poLines: defaultProps.poLines });
  });

  it('should list the PO lines with their export status', () => {
    renderManualExportModal();

    expect(screen.getByRole('dialog', { name: 'ui-orders.manualExport.modal.title' })).toBeInTheDocument();
    expect(screen.getByText('Ready title')).toBeInTheDocument();
    expect(screen.getByText('ui-orders.manualExport.status.ready')).toBeInTheDocument();
    expect(screen.getByText('ui-orders.manualExport.status.ambiguous')).toBeInTheDocument();
    expect(screen.getByText('ui-orders.manualExport.status.alreadySent')).toBeInTheDocument();
  });

  it('should select the lines that are ready and lock the ones that can not be exported', () => {
    renderManualExportModal();

    const [ready, ambiguous, sent, unmatched] = getLineCheckbox();

    expect(ready).toBeChecked();
    expect(ambiguous).not.toBeChecked();
    expect(ambiguous).toBeDisabled();
    expect(sent).toBeDisabled();
    expect(unmatched).toBeDisabled();
  });

  it('should preselect the integration that matches next to the default integration', () => {
    renderManualExportModal();

    const [readyMethod, ambiguousMethod] = screen.getAllByRole('combobox');

    expect(readyMethod).toHaveValue(monographs.id);
    expect(ambiguousMethod).toHaveValue('');
  });

  it('should export the selected lines with their integration', async () => {
    renderManualExportModal();

    await user.click(getExportButton());

    expect(manualExport).toHaveBeenCalledWith([{ configId: monographs.id, poLineIds: [readyLine.id] }]);
  });

  it('should export a line with the integration the user has chosen', async () => {
    renderManualExportModal();

    const [readyMethod, ambiguousMethod] = screen.getAllByRole('combobox');

    await user.selectOptions(readyMethod, defaultConfig.id);
    await user.selectOptions(ambiguousMethod, serials.id);
    await user.click(getExportButton());

    expect(manualExport).toHaveBeenCalledWith([
      { configId: defaultConfig.id, poLineIds: [readyLine.id] },
      { configId: serials.id, poLineIds: [ambiguousLine.id] },
    ]);
  });

  it('should not export without a selected line', async () => {
    renderManualExportModal();

    await user.click(getLineCheckbox()[0]);

    expect(getExportButton()).toBeDisabled();
  });

  it('should close without loading the lines again when nothing was exported', async () => {
    renderManualExportModal();

    await user.click(screen.getByRole('button', { name: 'ui-orders.buttons.line.cancel' }));

    expect(defaultProps.onClose).toHaveBeenCalled();
    expect(defaultProps.onExported).not.toHaveBeenCalled();
  });

  it('should show a loading indicator as long as the integrations are loaded', () => {
    useEffectiveExportConfigs.mockReturnValue({ configsByLineId, isError: false, isFetching: true });

    renderManualExportModal();

    expect(screen.queryByText('Ready title')).not.toBeInTheDocument();
    expect(getExportButton()).toBeDisabled();
  });

  it('should show an error when the integrations could not be loaded', () => {
    useEffectiveExportConfigs.mockReturnValue({ configsByLineId, isError: true, isFetching: false });

    renderManualExportModal();

    expect(screen.getByText('ui-orders.manualExport.loadError')).toBeInTheDocument();
    expect(screen.queryByText('Ready title')).not.toBeInTheDocument();
    expect(getExportButton()).toBeDisabled();
  });

  it('should count as submitted as soon as the export is being started', async () => {
    useManualExport.mockReturnValue({ exportResults: undefined, isLoading: true, manualExport });

    renderManualExportModal();

    expect(getExportButton()).toBeDisabled();
    expect(getLineCheckbox()[0]).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'ui-orders.buttons.line.close' }));

    expect(defaultProps.onExported).toHaveBeenCalled();
  });

  it('should tell when an export could not be started', async () => {
    manualExport.mockResolvedValue([{ configId: monographs.id, poLineIds: [readyLine.id], jobId: undefined }]);

    renderManualExportModal();

    await user.click(getExportButton());

    expect(showCallout).toHaveBeenCalledWith(expect.objectContaining({
      messageId: 'ui-orders.manualExport.error',
      type: 'error',
      values: { count: 1 },
    }));
    expect(defaultProps.onClose).not.toHaveBeenCalled();
  });

  describe('after the export was started', () => {
    const exportResults = [{ configId: monographs.id, poLineIds: [readyLine.id], jobId: 'job-id' }];

    beforeEach(() => {
      useManualExport.mockReturnValue({ exportResults, isLoading: false, manualExport });
    });

    it('should follow the jobs of the export', () => {
      renderManualExportModal();

      expect(useManualExportJobs).toHaveBeenCalledWith(['job-id']);
    });

    it('should show the state of the export instead of the line status', () => {
      renderManualExportModal();

      expect(screen.getByText('ui-orders.manualExport.job.running')).toBeInTheDocument();
      expect(screen.queryByText('ui-orders.manualExport.status.ready')).not.toBeInTheDocument();
      expect(screen.getByText('ui-orders.manualExport.status.ambiguous')).toBeInTheDocument();
    });

    it('should not allow to change the selection or to export again', () => {
      renderManualExportModal();

      expect(getLineCheckbox()[0]).toBeDisabled();
      expect(screen.getAllByRole('combobox')[0]).toBeDisabled();
      expect(getExportButton()).toBeDisabled();
    });

    it('should load the lines again when the user closes the modal', async () => {
      renderManualExportModal();

      await user.click(screen.getByRole('button', { name: 'ui-orders.buttons.line.close' }));

      expect(defaultProps.onExported).toHaveBeenCalled();
      expect(defaultProps.onClose).toHaveBeenCalled();
    });

    it('should close with a success message when all jobs are successful', async () => {
      useManualExportJobs.mockReturnValue({
        hasTimedOut: false,
        isComplete: true,
        jobs: [{ id: 'job-id', status: 'SUCCESSFUL' }],
      });

      renderManualExportModal();

      await waitFor(() => expect(defaultProps.onClose).toHaveBeenCalled());

      expect(showCallout).toHaveBeenCalledWith({
        messageId: 'ui-orders.manualExport.success',
        values: { count: 1 },
      });
      expect(defaultProps.onExported).toHaveBeenCalled();
    });

    it('should stay open when a job has failed', () => {
      useManualExportJobs.mockReturnValue({
        hasTimedOut: false,
        isComplete: true,
        jobs: [{ id: 'job-id', status: 'FAILED', errorDetails: 'No PO lines found' }],
      });

      renderManualExportModal();

      expect(screen.getByText('No PO lines found')).toBeInTheDocument();
      expect(defaultProps.onClose).not.toHaveBeenCalled();
    });

    it('should stay open when the export of another integration could not be started', () => {
      useManualExport.mockReturnValue({
        exportResults: [...exportResults, { configId: serials.id, poLineIds: [ambiguousLine.id], jobId: undefined }],
        isLoading: false,
        manualExport,
      });
      useManualExportJobs.mockReturnValue({
        hasTimedOut: false,
        isComplete: true,
        jobs: [{ id: 'job-id', status: 'SUCCESSFUL' }],
      });

      renderManualExportModal();

      expect(screen.getByText('ui-orders.manualExport.job.failed')).toBeInTheDocument();
      expect(defaultProps.onClose).not.toHaveBeenCalled();
    });
  });
});
