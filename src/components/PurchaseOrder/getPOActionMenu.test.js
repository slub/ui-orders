import { MemoryRouter } from 'react-router-dom';

import {
  render,
  screen,
} from '@folio/jest-config-stripes/testing-library/react';
import user from '@folio/jest-config-stripes/testing-library/user-event';
import { ORDER_STATUSES } from '@folio/stripes-acq-components';

import { getPOActionMenu } from './getPOActionMenu';

const onToggle = jest.fn();

const defaultProps = {
  clickManualExport: jest.fn(),
  order: {
    id: 'order-id',
    poLines: [{ id: 'line-id', cost: {} }],
    workflowStatus: ORDER_STATUSES.open,
  },
  orderTemplate: {},
  restrictions: {},
};

const renderPOActionMenu = (props = {}) => render(
  getPOActionMenu({ ...defaultProps, ...props })({ onToggle }),
  { wrapper: MemoryRouter },
);

const getManualExportButton = () => screen.getByTestId('manual-export-order-button');

describe('getPOActionMenu', () => {
  beforeEach(() => {
    defaultProps.clickManualExport.mockClear();
    onToggle.mockClear();
  });

  describe('"Export now" action', () => {
    it('should start the manual export of an open order', async () => {
      renderPOActionMenu();

      await user.click(getManualExportButton());

      expect(onToggle).toHaveBeenCalled();
      expect(defaultProps.clickManualExport).toHaveBeenCalled();
    });

    it('should be available for a manual order', () => {
      renderPOActionMenu({ order: { ...defaultProps.order, manualPo: true } });

      expect(getManualExportButton()).toBeEnabled();
    });

    it.each([
      ORDER_STATUSES.pending,
      ORDER_STATUSES.closed,
    ])('should be disabled for an order with the status "%s"', (workflowStatus) => {
      renderPOActionMenu({ order: { ...defaultProps.order, workflowStatus } });

      expect(getManualExportButton()).toBeDisabled();
    });

    it.each([
      ['as long as the restrictions are loaded', { isRestrictionsLoading: true }],
      ['for a user who is not allowed to edit the order', { restrictions: { protectUpdate: true } }],
    ])('should be disabled %s', (_name, props) => {
      renderPOActionMenu(props);

      expect(getManualExportButton()).toBeDisabled();
    });

    it('should be disabled for an order without PO lines', () => {
      renderPOActionMenu({ order: { ...defaultProps.order, poLines: [] } });

      expect(getManualExportButton()).toBeDisabled();
    });
  });
});
