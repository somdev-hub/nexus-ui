import type { QuotationRouteLine } from './supplier-logistics';

export interface QuotationCreateRequest {
    invitationId: number;
    routeLines: QuotationRouteLine[];
    totalAmount?: number;
    currency?: string;
    validityStart?: string;
    validityEnd?: string;
    terms?: string;
}
