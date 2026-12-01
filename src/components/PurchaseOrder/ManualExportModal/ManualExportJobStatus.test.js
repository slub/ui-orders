import { MemoryRouter } from 'react-router-dom';

import {
  render,
  screen,
} from '@folio/jest-config-stripes/testing-library/react';

import { ManualExportJobStatus } from './ManualExportJobStatus';

// The shared mock of the icon does not render its content.
// eslint-disable-next-line react/prop-types
jest.mock('@folio/stripes-components/lib/Icon', () => ({ children }) => <span>{children}</span>);

const jobId = 'job-id';

const renderManualExportJobStatus = (props = {}) => render(
  <ManualExportJobStatus
    hasTimedOut={false}
    jobId={jobId}
    {...props}
  />,
  { wrapper: MemoryRouter },
);

describe('ManualExportJobStatus', () => {
  it('should show a running export as long as the job is not finished', () => {
    renderManualExportJobStatus({ job: { id: jobId, status: 'IN_PROGRESS' } });

    expect(screen.getByText('ui-orders.manualExport.job.running')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('should show a running export before the job is loaded', () => {
    renderManualExportJobStatus();

    expect(screen.getByText('ui-orders.manualExport.job.running')).toBeInTheDocument();
  });

  it('should show a successful export', () => {
    renderManualExportJobStatus({ job: { id: jobId, status: 'SUCCESSFUL' } });

    expect(screen.getByText('ui-orders.manualExport.job.successful')).toBeInTheDocument();
  });

  it('should show a failed export with its error and a link to the job', () => {
    renderManualExportJobStatus({ job: { id: jobId, status: 'FAILED', errorDetails: 'No PO lines found' } });

    expect(screen.getByText('ui-orders.manualExport.job.failed')).toBeInTheDocument();
    expect(screen.getByText('No PO lines found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'ui-orders.manualExport.job.view' }))
      .toHaveAttribute('href', '/export-manager/edi-jobs/job-id');
  });

  it('should show an export that could not be started as failed', () => {
    renderManualExportJobStatus({ jobId: undefined });

    expect(screen.getByText('ui-orders.manualExport.job.failed')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('should point to the job when it is not finished after the timeout', () => {
    renderManualExportJobStatus({ hasTimedOut: true, job: { id: jobId, status: 'IN_PROGRESS' } });

    expect(screen.getByText('ui-orders.manualExport.job.stillRunning')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'ui-orders.manualExport.job.view' })).toBeInTheDocument();
  });
});
