/**
 * Sample context sent to mod-template-engine for the preview of claim email
 * templates. It mirrors the payload mod-data-export-worker builds for the
 * claims email (MODEXPW-665, MODEXPW-668): the order email context (see
 * `EmailTemplates/samplePreviewContext.js`) with a `pieces[]` loop inside
 * each order line. The preview is only faithful as long as the two stay in
 * sync.
 *
 * Pieces claimed through a claim sequence carry `claim.sequence.stage`, the
 * stage of the claim being sent; pieces claimed by interval have no `claim`
 * at all. Templates tell the two apart with the `where` and `anyWhere`
 * helpers.
 */

export const CLAIM_SAMPLE_PREVIEW_CONTEXT = {
  createdAt: '2027-04-16T09:41:07.123Z',
  organization: {
    name: 'GOBI Library Solutions',
    primaryAddress: {
      addressLine1: '1 Innovation Way',
      city: 'Contoocook',
      zipCode: '03229',
      country: 'USA',
    },
  },
  orders: [
    {
      order: {
        poNumber: '10042',
        orderType: 'Ongoing',
        metadata: {
          createdByUser: {
            id: '7a626480-284e-5b55-9cf2-db32f93956cf',
            firstName: 'John',
            lastName: 'Doe',
            fullName: 'John Doe',
          },
        },
        shipTo: {
          id: '11111111-1111-1111-1111-111111111111',
          address: 'SLUB Dresden, Zellescher Weg 18, 01069 Dresden',
        },
        billTo: {
          id: '22222222-2222-2222-2222-222222222222',
          address: 'Accounts Payable, PO Box 42, Springfield IL',
        },
        customFields: {
          order_channel: {
            name: 'Order channel',
            type: 'SINGLE_SELECT_DROPDOWN',
            value: { id: 'opt_1', label: 'Web' },
          },
        },
      },
      orderLines: [
        {
          orderLine: {
            poLineNumber: '10042-1',
            titleOrPackage: 'Bibliotheksforum Aktuell',
            publisher: 'FOLIO Press',
            publicationDate: '2027',
            edition: '',
            rush: false,
            contributors: [
              {
                contributor: 'Deutscher Bibliotheksverband',
                contributorNameType: {
                  id: '2e48e713-17f3-4c13-a9f8-23845bb210aa',
                  name: 'Corporate name',
                },
              },
            ],
            details: {
              productIds: [
                {
                  productId: '1234-5678',
                  qualifier: '',
                  productIdType: {
                    id: '913300b2-03ed-469a-8179-c1092c991227',
                    name: 'ISSN',
                  },
                },
              ],
            },
            cost: {
              listUnitPrice: '120.00',
              listUnitPriceElectronic: '0.00',
              quantityPhysical: 1,
              quantityElectronic: 0,
              poLineEstimatedPrice: '120.00',
              currency: 'EUR',
            },
            fundDistribution: [
              {
                code: 'SERIALS',
              },
            ],
            vendorDetail: {
              instructions: 'Deliver to loading dock, ring bell on arrival',
            },
            customFields: {
              binding: {
                name: 'Binding',
                type: 'SINGLE_SELECT_DROPDOWN',
                value: { id: 'opt_2', label: 'Paperback' },
              },
            },
            pieces: [
              {
                title: 'Bibliotheksforum Aktuell',
                displaySummary: 'Heft 3/2027',
                enumeration: 'Jg. 12, Nr. 3',
                chronology: 'März 2027',
                format: 'Physical',
                supplement: false,
                receiptDate: '2027-03-01',
                externalNote: 'Second reminder – please deliver urgently',
                claim: {
                  sequence: {
                    id: '6f0e3a3c-6a7d-4b4b-9d3f-1c2b3a4d5e6f',
                    stage: 2,
                  },
                },
              },
              {
                title: 'Bibliotheksforum Aktuell',
                displaySummary: 'Heft 4/2027',
                enumeration: 'Jg. 12, Nr. 4',
                chronology: 'April 2027',
                format: 'Physical',
                supplement: false,
                receiptDate: '2027-04-01',
                externalNote: 'Please confirm delivery date',
              },
            ],
          },
        },
      ],
    },
  ],
};
