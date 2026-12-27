import type { ProofOfDelivery } from './logistics-ops';

export interface AsnDocument {
    asnId?: number;
    asnNumber?: string;
    purchaseOrderId?: number;
    poNumber?: string;
    shipmentId?: number;
    referenceType?: string;
    referenceId?: number;
    materialId?: number;
    materialName?: string;
    unitOfMeasure?: string;
    buyerOrgId?: number;
    supplierOrgId?: number;
    buyerOrgName?: string;
    supplierOrgName?: string;
    status?: string;
    shipmentNumber?: string;
    shipmentStatus?: string;
    trackingNumber?: string;
    carrierName?: string;
    logisticsOrgName?: string;
    pickupLocation?: string;
    deliveryLocation?: string;
    pickupDate?: string;
    deliveryDate?: string;
    orderedQuantity?: number;
    shippedQuantity?: number;
    backorderedQuantity?: number;
    totalPackages?: number;
    totalWeight?: number;
    totalVolume?: number;
    estimatedArrival?: string;
    notes?: string;
    [key: string]: unknown;
}

export type CounterpartyPod = ProofOfDelivery & {
    receiverName?: string;
    receivedByName?: string;
    signatureUrl?: string;
    condition?: string;
    capturedAt?: string;
    createdAt?: string;
};

export interface AsnPage {
    content: AsnDocument[];
    totalElements: number;
    totalPages: number;
    page: number;
    size: number;
    first: boolean;
    last: boolean;
    empty: boolean;
}
