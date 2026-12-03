import cloneDeep from 'lodash/cloneDeep';
import get from 'lodash/get';
import set from 'lodash/set';
import unset from 'lodash/unset';

import { sourceValues } from '@folio/stripes-acq-components';

import {
  DISCOUNT_TYPE,
  POL_TEMPLATE_FIELDS_LIST,
  POL_TEMPLATE_FIELDS_MAP,
} from './const';
import { createPOLDataFromInstance } from './Item/util';
import { POL_FORM_FIELDS } from '../../common/constants';
import {
  canPrefillExpectedDates,
  getExpectedDateFromInterval,
  isEresource,
  isOtherResource,
  isPhresource,
} from '../../common/POLFields/utils';

const DEFAULT_INITIAL_VALUES = {};

const INVENTORY_FIELDS_TO_CLEAR = [
  POL_FORM_FIELDS.isPackage,
  POL_FORM_FIELDS.publicationDate,
  POL_FORM_FIELDS.publisher,
  POL_FORM_FIELDS.edition,
  POL_FORM_FIELDS.contributors,
  POL_FORM_FIELDS.productIds,
];

export const buildInitialPOLineFormValues = ({
  acqMethods,
  createInventorySetting,
  customFields,
  enabled,
  identifierTypeOptions,
  instance,
  isCreateFromInstance,
  order,
  stripes,
  template,
  vendor,
}) => {
  if (!enabled) return DEFAULT_INITIAL_VALUES;

  const essentialInitialValues = {
    purchaseOrderId: order?.id,
    source: sourceValues.user,
  };

  const initialValues = template?.id
    ? buildInitialValuesBasedOnTemplate({
      acqMethods,
      customFields,
      essentialInitialValues,
      order,
      template,
      vendor,
    })
    : buildInitialValuesWithoutTemplate({
      createInventorySetting,
      essentialInitialValues,
      instance,
      stripes,
      vendor,
    });

  return isCreateFromInstance
    ? mergeInventoryData(initialValues, instance, identifierTypeOptions)
    : initialValues;
};

function buildInitialValuesWithoutTemplate({
  createInventorySetting,
  essentialInitialValues,
  instance,
  stripes,
  vendor,
}) {
  // Get the vendor's latest currency as default
  const vendorPreferredCurrency = vendor?.vendorCurrencies?.slice(-1)[0];

  const newObj = {
    ...essentialInitialValues,
    claimingActive: false,
    claimingInterval: vendor?.claimingInterval,
    cost: {
      currency: vendorPreferredCurrency || stripes.currency,
      discountType: DISCOUNT_TYPE.percentage,
    },
    donorOrganizationIds: [],
    vendorDetail: {
      instructions: '',
      vendorAccount: get(vendor, 'accounts[0].accountNo', ''),
    },
    details: {
      subscriptionInterval: vendor?.subscriptionInterval,
    },
    eresource: {
      createInventory: createInventorySetting?.eresource,
    },
    physical: {
      createInventory: createInventorySetting?.physical,
    },
    locations: [],
    isPackage: false,
    checkinItems: false,
    suppressInstanceFromDiscovery: instance?.discoverySuppress || false,
  };

  if (vendor?.id) {
    newObj.eresource.accessProvider = vendor.id;
    newObj.physical.materialSupplier = vendor.id;

    if (vendor?.discountPercent) {
      newObj.cost.discountType = DISCOUNT_TYPE.percentage;
      newObj.cost.discount = vendor.discountPercent;
    }
  }

  return newObj;
}

function prefillExpectedDate(values, field, interval) {
  const expectedDate = getExpectedDateFromInterval(interval);

  if (!expectedDate || get(values, field)) return;

  const [section, key] = field.split('.');

  // The section object still belongs to the template, so replace it instead of mutating it.
  values[section] = { ...values[section], [key]: expectedDate };
}

function buildInitialValuesBasedOnTemplate({
  acqMethods,
  customFields,
  essentialInitialValues,
  order,
  template,
  vendor,
}) {
  const fieldsToPopulate = Array.from(
    new Set([
      ...POL_TEMPLATE_FIELDS_LIST,
      ...(customFields || []).map(({ refId }) => `customFields.${refId}`),
    ]),
  );

  const initialValues = fieldsToPopulate.reduce((acc, field) => {
    const formFieldField = POL_TEMPLATE_FIELDS_MAP[field] || field;
    const templateFieldValue = get(template, field);

    if (templateFieldValue !== undefined) {
      set(acc, formFieldField, templateFieldValue);
    }

    return acc;
  }, { ...essentialInitialValues });

  // Don't carry a deprecated method over from a template — the required field forces a re-pick.
  const templateAcqMethodId = initialValues[POL_FORM_FIELDS.acquisitionMethod];
  const isTemplateAcqMethodDeprecated = acqMethods?.some(
    ({ id, deprecated }) => deprecated && id === templateAcqMethodId,
  );

  if (isTemplateAcqMethodDeprecated) {
    delete initialValues[POL_FORM_FIELDS.acquisitionMethod];
  }

  // A format set by the template never passes the order format handler, so prefill here.
  const orderFormat = initialValues[POL_FORM_FIELDS.orderFormat];

  if (!canPrefillExpectedDates(order)) return initialValues;

  if (isEresource(orderFormat)) {
    prefillExpectedDate(initialValues, POL_FORM_FIELDS.eresourceExpectedActivation, vendor?.expectedActivationInterval);
  }

  if (isPhresource(orderFormat) || isOtherResource(orderFormat)) {
    prefillExpectedDate(initialValues, POL_FORM_FIELDS.physicalExpectedReceiptDate, vendor?.expectedReceiptInterval);
  }

  return initialValues;
}

function mergeInventoryData(initialValues, instance, identifierTypeOptions) {
  const values = cloneDeep(initialValues);

  /*
    These fields are protected from modification when PO Line is created from an instance.
    To ensure consistency, we clear them before merging data from the instance.
  */
  INVENTORY_FIELDS_TO_CLEAR.forEach(field => unset(values, field));

  const inventoryDataToMerge = {
    isPackage: false,
    ...createPOLDataFromInstance(instance, identifierTypeOptions),
  };

  return Object.entries(inventoryDataToMerge).reduce((acc, [key, value]) => {
    set(acc, key, value);

    return acc;
  }, values);
}
