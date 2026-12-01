import {
  render,
  screen,
} from '@folio/jest-config-stripes/testing-library/react';

import { LINE_EXPORT_STATUS } from './constants';
import { ManualExportLineStatus } from './ManualExportLineStatus';

// The shared mock of the icon does not render its content.
// eslint-disable-next-line react/prop-types
jest.mock('@folio/stripes-components/lib/Icon', () => ({ children }) => <span>{children}</span>);

const scheduledConfig = {
  id: 'config-id',
  exportTypeSpecificParameters: {
    vendorEdiOrdersExportConfig: {
      ediSchedule: {
        enableScheduledExport: true,
        scheduleParameters: { schedulePeriod: 'DAY', scheduleTime: '08:00:00' },
      },
    },
  },
};

const defaultProps = {
  configs: [scheduledConfig],
  line: { id: 'line-id', lastEDIExportDate: '2026-11-30T10:00:00.000Z' },
};

const renderManualExportLineStatus = (status) => render(
  <ManualExportLineStatus
    {...defaultProps}
    status={status}
  />,
);

describe('ManualExportLineStatus', () => {
  it.each(Object.values(LINE_EXPORT_STATUS))('should show the status "%s"', (status) => {
    renderManualExportLineStatus(status);

    expect(screen.getByText(`ui-orders.manualExport.status.${status}`)).toBeInTheDocument();
  });

  it('should show the schedule of a line that the scheduler exports', () => {
    renderManualExportLineStatus(LINE_EXPORT_STATUS.scheduled);

    expect(screen.getByText('ui-orders.manualExport.schedule.day')).toBeInTheDocument();
  });

  it('should show no schedule for the other lines', () => {
    renderManualExportLineStatus(LINE_EXPORT_STATUS.ready);

    expect(screen.queryByText('ui-orders.manualExport.schedule.day')).not.toBeInTheDocument();
  });
});
