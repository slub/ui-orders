import PropTypes from 'prop-types';
import {
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  FormattedMessage,
  useIntl,
} from 'react-intl';

import {
  Button,
  Checkbox,
  Loading,
  MessageBanner,
  Modal,
  ModalFooter,
  MultiColumnList,
} from '@folio/stripes/components';
import { useShowCallout } from '@folio/stripes-acq-components';

import { EXPORT_JOB_STATUS } from '../../../common/constants';
import {
  useEffectiveExportConfigs,
  useManualExport,
  useManualExportJobs,
} from '../../../common/hooks';
import { LINE_EXPORT_STATUS } from './constants';
import { ManualExportJobStatus } from './ManualExportJobStatus';
import { ManualExportLineStatus } from './ManualExportLineStatus';
import { ManualExportMethod } from './ManualExportMethod';
import {
  getLineExportStatus,
  getPreselectedConfig,
  groupLineIdsByConfig,
} from './utils';

const VISIBLE_COLUMNS = ['isSelected', 'poLineNumber', 'title', 'status', 'method'];

// Fixed widths make long titles and names wrap instead of widening the list beyond the modal.
const COLUMN_WIDTHS = {
  isSelected: '80px',
  poLineNumber: '140px',
  title: '200px',
  status: '270px',
  method: '250px',
};

const COLUMN_MAPPING = {
  isSelected: <FormattedMessage id="ui-orders.manualExport.column.isSelected" />,
  poLineNumber: <FormattedMessage id="ui-orders.poLine.number" />,
  title: <FormattedMessage id="ui-orders.lineListing.titleOrPackage" />,
  status: <FormattedMessage id="ui-orders.manualExport.column.status" />,
  method: <FormattedMessage id="ui-orders.export.method" />,
};

const getFormatter = ({
  changeLine,
  exportResults,
  hasTimedOut,
  intl,
  isSubmitted,
  jobs,
}) => ({
  isSelected: ({ configId, isSelected, line, status }) => (
    <Checkbox
      aria-label={intl.formatMessage(
        { id: 'ui-orders.manualExport.selectLine' },
        { poLineNumber: line.poLineNumber },
      )}
      checked={isSelected}
      // The backend skips lines that have an export date.
      disabled={isSubmitted || !configId || status === LINE_EXPORT_STATUS.alreadySent}
      onChange={({ target }) => changeLine(line.id, { isSelected: target.checked })}
    />
  ),
  poLineNumber: ({ line }) => line.poLineNumber,
  title: ({ line }) => line.titleOrPackage,
  status: ({ configs, line, status }) => {
    const exportResult = exportResults?.find(({ poLineIds }) => poLineIds.includes(line.id));

    return (
      <div aria-live="polite">
        {exportResult
          ? (
            <ManualExportJobStatus
              hasTimedOut={hasTimedOut}
              job={jobs.find(({ id }) => id === exportResult.jobId)}
              jobId={exportResult.jobId}
            />
          )
          : (
            <ManualExportLineStatus
              configs={configs}
              line={line}
              status={status}
            />
          )}
      </div>
    );
  },
  method: ({ configId, configs, line, status }) => (
    <ManualExportMethod
      configId={configId}
      configs={configs}
      disabled={isSubmitted}
      onChange={(value) => changeLine(line.id, { configId: value, isSelected: true })}
      poLineNumber={line.poLineNumber}
      status={status}
    />
  ),
});

export const ManualExportModal = ({
  onClose,
  onExported,
  order,
  poLines,
}) => {
  const intl = useIntl();
  const showCallout = useShowCallout();
  // What the user changed, by PO line id.
  const [changes, setChanges] = useState({});

  const {
    configsByLineId,
    isError,
    isFetching,
  } = useEffectiveExportConfigs({ vendorId: order.vendor, poLines });
  const {
    exportResults,
    isLoading: isExporting,
    manualExport,
  } = useManualExport();

  const jobIds = useMemo(
    () => (exportResults ?? []).map(({ jobId }) => jobId).filter(Boolean),
    [exportResults],
  );
  const {
    hasTimedOut,
    isComplete,
    jobs,
  } = useManualExportJobs(jobIds);

  // A started export can not be taken back, so the modal counts as submitted from the first request on.
  const isSubmitted = isExporting || Boolean(exportResults);

  const rows = poLines.map((line) => {
    const configs = configsByLineId[line.id];
    const status = getLineExportStatus({ line, configs, isManualOrder: order.manualPo });

    return {
      line,
      configs,
      status,
      configId: getPreselectedConfig(configs)?.id ?? '',
      isSelected: status === LINE_EXPORT_STATUS.ready,
      ...changes[line.id],
    };
  });
  const exportRequests = groupLineIdsByConfig(rows);

  const changeLine = (lineId, change) => {
    setChanges((prevChanges) => ({
      ...prevChanges,
      [lineId]: { ...prevChanges[lineId], ...change },
    }));
  };

  const onExport = async () => {
    const results = await manualExport(exportRequests);
    const failedCount = results.filter(({ jobId }) => !jobId).length;

    if (failedCount) {
      showCallout({
        messageId: 'ui-orders.manualExport.error',
        type: 'error',
        values: { count: failedCount },
      });
    }
  };

  // The export date of the lines is set by the export, so they have to be loaded again.
  const closeModal = () => {
    if (isSubmitted) onExported();

    onClose();
  };

  const isExported = (
    isComplete
    && exportResults.every(({ jobId }) => jobId)
    && jobs.every(({ status }) => status === EXPORT_JOB_STATUS.successful)
  );

  // The modal stays open after a failure, the list tells which lines are affected.
  useEffect(() => {
    if (!isExported) return;

    showCallout({
      messageId: 'ui-orders.manualExport.success',
      values: { count: exportResults.flatMap(({ poLineIds }) => poLineIds).length },
    });
    onExported();
    onClose();
  }, [exportResults, isExported, onClose, onExported, showCallout]);

  const formatter = getFormatter({
    changeLine,
    exportResults,
    hasTimedOut,
    intl,
    isSubmitted,
    jobs,
  });

  const modalLabel = intl.formatMessage(
    { id: 'ui-orders.manualExport.modal.title' },
    { orderNumber: order.poNumber },
  );

  const footer = (
    <ModalFooter>
      <Button
        buttonStyle="primary"
        disabled={!exportRequests.length || isFetching || isError || isSubmitted}
        marginBottom0
        onClick={onExport}
      >
        <FormattedMessage id="ui-orders.manualExport.export" />
      </Button>
      <Button
        marginBottom0
        onClick={closeModal}
      >
        <FormattedMessage id={`ui-orders.buttons.line.${isSubmitted ? 'close' : 'cancel'}`} />
      </Button>
    </ModalFooter>
  );

  const renderContent = () => {
    if (isError) {
      return (
        <MessageBanner type="error">
          <FormattedMessage id="ui-orders.manualExport.loadError" />
        </MessageBanner>
      );
    }

    if (isFetching) return <Loading />;

    return (
      <MultiColumnList
        columnMapping={COLUMN_MAPPING}
        columnWidths={COLUMN_WIDTHS}
        contentData={rows}
        formatter={formatter}
        id="manual-export-po-lines"
        interactive={false}
        visibleColumns={VISIBLE_COLUMNS}
      />
    );
  };

  return (
    <Modal
      aria-label={modalLabel}
      dismissible
      footer={footer}
      id="manual-export-modal"
      label={modalLabel}
      onClose={closeModal}
      open
      size="large"
    >
      {renderContent()}
    </Modal>
  );
};

ManualExportModal.propTypes = {
  onClose: PropTypes.func.isRequired,
  onExported: PropTypes.func.isRequired,
  order: PropTypes.object.isRequired,
  poLines: PropTypes.arrayOf(PropTypes.object).isRequired,
};
