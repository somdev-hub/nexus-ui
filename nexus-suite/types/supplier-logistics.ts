export interface LogisticsCapacityRow {
    forecastId: number;
    logisticsOrgId?: number;
    logisticsOrgName?: string | null;
    originLane?: string;
    destinationLane?: string;
    equipmentType?: string;
    transportMode?: string;
    periodStart?: string;
    periodEnd?: string;
    availableCapacity?: number;
    bookedCapacity?: number;
    capacityUnit?: string;
    unitPrice?: number;
    currency?: string;
    totalFuelRequired?: number;
    fuelPrice?: number;
    fuelSurcharge?: number;
    driverFees?: number;
    miscPrice?: number;
    totalDistance?: number;
    averageDeliveryTime?: number;
    deliveryTimeUom?: string;
    unitLength?: number;
    unitWidth?: number;
    unitHeight?: number;
    dimensionUom?: string;
    unitVolume?: number;
    volumeUom?: string;
    notes?: string;
    [key: string]: unknown;
}

export interface SupplierLogisticsPartnership {
    partnershipId: number;
    primaryOrgId?: number;
    secondaryOrgId?: number;
    primaryOrgName?: string;
    secondaryOrgName?: string;
    partnershipType?: string;
    partnershipTerm?: string;
    partnershipTermType?: string;
    validityStart?: string;
    validityEnd?: string;
    linkedCapacityForecastId?: number;
    desiredRoutesJson?: string;
    desiredCapacity?: number;
    desiredCapacityUnit?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    [key: string]: unknown;
}

export interface SupplierShipment {
    shipmentId: number;
    shipmentNumber?: string;
    status?: string;
    logisticsOrg?: { accountId?: number; name?: string };
    partnership?: { partnershipId?: number };
    purchaseOrder?: { purchaseOrderId?: number; poNumber?: string };
    orderedQuantity?: number;
    pickupLocation?: string;
    pickupAddress?: string;
    deliveryLocation?: string;
    deliveryAddress?: string;
    pickupDate?: string;
    deliveryDate?: string;
    trackingNumber?: string;
    carrierTrackingNumber?: string;
    scheduledDeliveryDate?: string;
    referenceType?: string;
    /** Retailer org (Account id) the shipment is destined for. */
    retailerOrgId?: number;
    supplierOrgId?: number;
    carrierName?: string;
    carrierReference?: string;
    shipmentMode?: string;
    incoterms?: string;
    totalPackages?: number;
    packageWeight?: number;
    packageLength?: number;
    packageWidth?: number;
    packageHeight?: number;
    packageDimensionUom?: string;
    totalWeight?: number;
    totalVolume?: number;
    freightCost?: number;
    actualFreightCost?: number;
    currency?: string;
    freightTerms?: string;
    notes?: string;
    laneCost?: {
        forecastId?: number;
        originLane?: string;
        destinationLane?: string;
        unitPrice?: number;
        currency?: string;
        capacityUnit?: string;
        fuelSurcharge?: number;
        driverFees?: number;
        miscPrice?: number;
        totalDistance?: number;
    };
    backorderedQuantity?: number;
    isPartialShipment?: boolean;
    estimatedDeparture?: string;
    actualDeparture?: string;
    estimatedArrival?: string;
    actualArrival?: string;
    createdAt?: string;
    updatedAt?: string;
    [key: string]: unknown;
}

export interface HandoverRequest {
    logisticsOrgId?: number;
    partnershipId?: number;
    pickupLocation?: string;
    deliveryLocation?: string;
    pickupDate?: string;
    deliveryDate?: string;
    notes?: string;
    totalPackages?: number;
    packageWeight?: number;
    packageLength?: number;
    packageWidth?: number;
    packageHeight?: number;
    packageDimensionUom?: string;
    totalWeight?: number;
    totalVolume?: number;
    freightCost?: number;
    currency?: string;
    freightTerms?: string;
}

export interface HandoverResponse {
    shipmentId: number;
    shipmentNumber?: string;
    status?: string;
    logisticsOrgId?: number;
    partnershipId?: number;
    [key: string]: unknown;
}

export interface QuotationRouteLine {
    fromLane?: string;
    from?: string;
    toLane?: string;
    to?: string;
    capacity?: number;
    capacityUnit?: string;
    unitPrice?: number;
    currency?: string;
    periodStart?: string;
    periodEnd?: string;
    [key: string]: unknown;
}

export interface LogisticsPartnershipQuotation {
    quotationId: number;
    quotationNumber?: string;
    invitationId?: number;
    supplierOrgId?: number;
    supplierOrgName?: string;
    logisticsOrgId?: number;
    logisticsOrgName?: string;
    partnershipId?: number;
    status?: string;
    routeLinesJson?: string;
    totalAmount?: number;
    currency?: string;
    validityStart?: string;
    validityEnd?: string;
    terms?: string;
    [key: string]: unknown;
}

export interface PrivateRouteRow extends LogisticsCapacityRow {
    partnershipId?: number;
}

