import {
  render,
  screen,
} from '@folio/jest-config-stripes/testing-library/react';
import user from '@folio/jest-config-stripes/testing-library/user-event';

import { LineListingActionMenu } from './LineListingActionMenu';

const defaultProps = {
  isAbleToAddLines: true,
  onAddPOLine: jest.fn(),
  toggleColumn: jest.fn(),
  visibleColumns: ['poLineNumber'],
};

const renderLineListingActionMenu = (props = {}) => render(
  <LineListingActionMenu
    {...defaultProps}
    {...props}
  />,
);

describe('LineListingActionMenu', () => {
  beforeEach(() => {
    defaultProps.onAddPOLine.mockClear();
  });

  it('should add a PO line', async () => {
    renderLineListingActionMenu();

    await user.click(screen.getByTestId('add-line-button'));

    expect(defaultProps.onAddPOLine).toHaveBeenCalled();
  });

  it('should not add a PO line to an order that does not accept lines', () => {
    renderLineListingActionMenu({ isAbleToAddLines: false });

    expect(screen.getByTestId('add-line-button')).toBeDisabled();
  });

  it('should offer the columns of the line listing', () => {
    renderLineListingActionMenu();

    expect(screen.getByText('stripes-smart-components.columnManager.showColumns')).toBeInTheDocument();
  });
});
