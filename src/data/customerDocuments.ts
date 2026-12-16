import type { CustomerDocument, CustomerDocumentStatus } from './mock';

export type { CustomerDocumentStatus } from './mock';

export function getLatestCustomerDocument(documents: CustomerDocument[], customerId: string) {
  return documents
    .filter((document) => document.customerId === customerId)
    .reduce<CustomerDocument | null>((latest, document) => {
      if (!latest || document.createdAt > latest.createdAt || (document.createdAt === latest.createdAt && document.id > latest.id)) {
        return document;
      }
      return latest;
    }, null);
}

export function getCustomerDocumentStatus(document: CustomerDocument, _documents?: CustomerDocument[]): CustomerDocumentStatus {
  return document.status;
}
