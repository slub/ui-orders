import PropTypes from 'prop-types';
import { FormattedMessage } from 'react-intl';

import {
  Button,
  Dropdown,
  DropdownMenu,
  Icon,
  MenuSection,
} from '@folio/stripes/components';
import { IfPermission } from '@folio/stripes/core';
import { ColumnManagerMenu } from '@folio/stripes/smart-components';

import { LINE_LISTING_COLUMN_MAPPING } from '../constants';

export const LineListingActionMenu = ({
  isAbleToAddLines,
  onAddPOLine,
  toggleColumn,
  visibleColumns,
}) => (
  <Dropdown
    data-testid="line-listing-action-dropdown"
    label={<FormattedMessage id="stripes-components.paneMenuActionsToggleLabel" />}
    buttonProps={{ buttonStyle: 'primary' }}
  >
    <DropdownMenu>
      <MenuSection>
        <IfPermission perm="orders.po-lines.item.post">
          <Button
            data-test-add-line-button
            data-testid="add-line-button"
            buttonStyle="dropdownItem"
            disabled={!isAbleToAddLines}
            onClick={onAddPOLine}
          >
            <Icon size="small" icon="plus-sign">
              <FormattedMessage id="ui-orders.button.addLine" />
            </Icon>
          </Button>
        </IfPermission>
      </MenuSection>

      <ColumnManagerMenu
        prefix="line-listing"
        columnMapping={LINE_LISTING_COLUMN_MAPPING}
        visibleColumns={visibleColumns}
        toggleColumn={toggleColumn}
        excludeColumns={['arrow']}
      />
    </DropdownMenu>
  </Dropdown>
);

LineListingActionMenu.propTypes = {
  isAbleToAddLines: PropTypes.bool.isRequired,
  onAddPOLine: PropTypes.func.isRequired,
  toggleColumn: PropTypes.func.isRequired,
  visibleColumns: PropTypes.arrayOf(PropTypes.string).isRequired,
};
