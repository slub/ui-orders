import { orderLine } from 'fixtures/orderLine';
import { cloneOrder } from './orderResource';

const order = {
  id: 'orderId',
  poNumber: '10000',
  vendor: 'vendorId',
};
const exportedLine = {
  ...orderLine,
  lastEDIExportDate: '2026-11-30T15:09:26.199+00:00',
  lastExport: { transmissionMethod: 'Email' },
};

describe('cloneOrder', () => {
  const mutator = { POST: jest.fn(() => Promise.resolve({})) };
  const orderNumberMutator = { GET: jest.fn(() => Promise.resolve({ poNumber: '10001' })) };

  beforeEach(() => {
    mutator.POST.mockClear();
  });

  it('should create an order with a new number', async () => {
    await cloneOrder(order, mutator, orderNumberMutator);

    expect(mutator.POST).toHaveBeenCalledWith({ poNumber: '10001', vendor: 'vendorId' });
  });

  it('should not copy the export details of the PO Lines', async () => {
    await cloneOrder(order, mutator, orderNumberMutator, [exportedLine]);

    const [{ poLines: [clonedLine] }] = mutator.POST.mock.calls[0];

    expect(clonedLine).not.toHaveProperty('lastEDIExportDate');
    expect(clonedLine).not.toHaveProperty('lastExport');
    expect(clonedLine.titleOrPackage).toBe(orderLine.titleOrPackage);
  });

  it('should fail when no order number was generated', async () => {
    orderNumberMutator.GET.mockResolvedValueOnce({});

    await expect(cloneOrder(order, mutator, orderNumberMutator)).rejects.toThrow();
    expect(mutator.POST).not.toHaveBeenCalled();
  });
});
