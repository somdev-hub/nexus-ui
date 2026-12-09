export interface FleetAsset {
    assetId: number;
    assetNumber: string;
    assetType: 'TRUCK' | 'TRAILER' | 'CONTAINER' | 'VAN' | 'OTHER';
    make?: string;
    model?: string;
    manufactureYear?: number;
    licensePlate?: string;
    vin?: string;
    capacityWeight?: number;
    capacityVolume?: number;
    status:
        | 'AVAILABLE'
        | 'ASSIGNED'
        | 'IN_MAINTENANCE'
        | 'OUT_OF_SERVICE'
        | 'RETIRED';
    currentMileage?: number;
    currentHours?: number;
    lastMaintenanceDate?: string;
    nextMaintenanceDueMileage?: number;
    nextMaintenanceDueDate?: string;
    insuranceExpiry?: string;
    permitExpiry?: string;
    dmsDocumentId?: string;
    notes?: string;
    currentLatitude?: number;
    currentLongitude?: number;
}

export interface FleetAssetFilter {
    page?: number;
    size?: number;
    sort?: string;
    status?: string;
    assetType?: string;
    search?: string;
}

export interface Driver {
    driverId: number;
    driverCode: string;
    fullName: string;
    phone?: string;
    email?: string;
    licenseNumber: string;
    licenseClass?: string;
    licenseExpiry?: string;
    status: 'AVAILABLE' | 'ASSIGNED' | 'ON_LEAVE' | 'SUSPENDED' | 'INACTIVE';
    hrEmployeeId?: string;
    iamUserId?: number | null;
    onTimeRate?: number;
    safetyScore?: number;
    totalTrips?: number;
    notes?: string;
}

// Driver employee-onboarding (IAM + HR, mirrors the HR app's add-employee flow)
export interface DriverBankRecord {
    bankName: string;
    accountHolderName: string;
    accountNumber: string;
    ifscCode: string;
    accountType: 'SAVINGS' | 'CURRENT';
    branchAddress: string;
}

export interface DriverOnboardPayload {
    driverCode: string;
    fullName: string;
    phone?: string;
    email: string;
    licenseNumber: string;
    licenseClass?: string;
    licenseExpiry?: string;
    status?: string;
    safetyScore?: number;
    notes?: string;
    hrEmployeeId?: string;
    personalEmail?: string;
    address?: string;
    gender?: 'MALE' | 'FEMALE' | 'OTHER';
    age?: number;
    dateOfBirth?: string;
    title?: string;
    compensation: {
        basePay: number;
        hra: number;
        pf: number;
        gratuity: number;
        insurancePremium: number;
        grossPay: number;
        netPay: number;
        annualPackage: string;
        bonuses: unknown[];
        deductions: unknown[];
        bankRecords: DriverBankRecord[];
    };
    bankRecords: DriverBankRecord[];
}

export interface DriverOnboardResult extends Partial<Driver> {
    userId?: string;
    email?: string;
    password?: string;
    hrId?: number;
    joiningLetterUrl?: string;
    letterOfIntentUrl?: string;
    compensationCardUrl?: string;
    message?: string;
    error?: string;
}

/** A driver's linked IAM user profile (lazy-loaded for the edit dialog). */
export interface DriverIamUser {
    userId?: number;
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    personalEmail?: string;
    gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
    age?: number | null;
    dateOfBirth?: string | null;
}

export interface DriverOnboardDetails {
    driver: Driver;
    iamUser?: DriverIamUser;
    department?: string;
    bankRecords?: DriverBankRecord[];
    error?: string;
}

export interface DriverFilter {
    page?: number;
    size?: number;
    sort?: string;
    status?: string;
    search?: string;
}

// Driver commissions (contract payouts per delivered trip)

/** Outstanding (pending) commission total in one currency. */
export interface DriverCommissionPayable {
    currency: string;
    amount: number;
}

/** One row of the driver-commissions overview table. */
export interface DriverCommissionRow {
    driverId: number;
    driverCode: string;
    fullName: string;
    status: Driver['status'];
    iamUserId?: number | null;
    lastActiveAt?: string;
    lastAssignment?: {
        shipmentId: number;
        shipmentNumber: string;
        status?: string;
        lane?: string;
    } | null;
    payable: DriverCommissionPayable[];
    pendingCount: number;
}

/** One per-trip commission line inside a driver's expanded subtable. */
export interface DriverCommissionItem {
    commissionId: number;
    driverId: number;
    shipmentId?: number;
    shipmentNumber?: string;
    lane?: string;
    deliveredAt?: string;
    amount: number;
    currency?: string;
    shipmentStatus?: string;
    status: 'PENDING' | 'PAID';
    paidAt?: string;
    paymentRef?: string;
    notes?: string;
}

export interface DriverCommissionFilter {
    page?: number;
    size?: number;
    status?: string;
    search?: string;
}

export interface MaintenanceRecord {
    maintenanceId: number;
    maintenanceNumber: string;
    assetId: number;
    maintenanceType: string;
    description?: string;
    status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'OVERDUE';
    scheduledDate?: string;
    /** End of the scheduled maintenance window. */
    scheduledToDate?: string;
    completedDate?: string;
    odometerReading?: number;
    cost?: number;
    serviceProvider?: string;
    isBreakdown?: boolean;
    notes?: string;
}

export interface MaintenanceFilter {
    page?: number;
    size?: number;
    sort?: string;
    assetId?: number;
    status?: string;
    isBreakdown?: boolean;
    search?: string;
}

export interface ShipmentQuote {
    quoteId: number;
    quoteNumber: string;
    shipmentId?: number;
    status:
        | 'DRAFT'
        | 'SUBMITTED'
        | 'ACCEPTED'
        | 'REJECTED'
        | 'EXPIRED'
        | 'BOOKED'
        | 'CANCELLED';
    baseRate: number;
    fuelSurcharge?: number;
    accessorialCharges?: number;
    accessorialDetails?: string;
    totalAmount?: number;
    currency?: string;
    validUntil?: string;
    notes?: string;
}

export interface QuoteFilter {
    page?: number;
    size?: number;
    sort?: string;
    shipmentId?: number;
    status?: string;
    search?: string;
}

export interface ShipmentIncident {
    incidentId: number;
    incidentNumber: string;
    shipmentId: number;
    incidentType: 'DELAY' | 'REROUTE' | 'DAMAGE' | 'LOSS' | 'CLAIM';
    status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
    description?: string;
    reportedAt?: string;
    resolvedAt?: string;
    claimAmount?: number;
    dmsDocumentId?: string;
    notes?: string;
}

export interface IncidentFilter {
    page?: number;
    size?: number;
    sort?: string;
    shipmentId?: number;
    incidentType?: string;
    status?: string;
    search?: string;
}

export interface ProofOfDelivery {
    podId: number;
    shipmentId: number;
    receivedBy?: string;
    signature?: string;
    photoUrls?: string;
    deliveredAt?: string;
    latitude?: number;
    longitude?: number;
    dmsDocumentId?: string;
    conditionNotes?: string;
    notes?: string;
}

export interface ShipmentEta {
    shipmentId: number;
    status: string;
    estimatedArrival?: string;
    latestEvent?: {
        eventType?: string;
        eventTimestamp?: string;
        location?: string;
        description?: string;
    } | null;
    totalMilestones: number;
    delayed: boolean;
}

export interface ConsolidationGroup {
    groupId: number;
    groupNumber: string;
    status: 'OPEN' | 'LOCKED' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';
    shipmentIds: number[];
    totalWeight?: number;
    totalVolume?: number;
    utilizationPct?: number;
    notes?: string;
}

export interface ConsolidationFilter {
    page?: number;
    size?: number;
    sort?: string;
    status?: string;
    search?: string;
}

export type CapacityUnit =
    | 'KG'
    | 'LBS'
    | 'TONNES'
    | 'LITRES'
    | 'GALLONS'
    | 'CUBIC_METERS'
    | 'CUBIC_FEET'
    | 'PALLETS'
    | 'SHIPPING_CONTAINER'
    | 'FREIGHT_CONTAINER';

export type CapacityUnitOption = CapacityUnit;

export interface UnitSpecs {
    unitLength?: number | null;
    unitWidth?: number | null;
    unitHeight?: number | null;
    dimensionUom?: string | null;
    unitVolume?: number | null;
    volumeUom?: string | null;
}

export interface CapacityForecast {
    forecastId: number;
    originLane?: string;
    destinationLane?: string;
    equipmentType?: string;
    transportMode?: string;
    periodStart?: string;
    periodEnd?: string;
    availableCapacity?: number;
    bookedCapacity?: number;
    capacityUnit?: CapacityUnit | string;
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
    partnershipId?: number;
    unitLength?: number;
    unitWidth?: number;
    unitHeight?: number;
    dimensionUom?: string;
    unitVolume?: number;
    volumeUom?: string;
    notes?: string;
}

export interface CapacityFilter {
    page?: number;
    size?: number;
    sort?: string;
    equipmentType?: string;
    search?: string;
}

export interface LogisticsDashboard {
    totalShipments: number;
    deliveredShipments: number;
    totalRevenue: number;
    revenuePerLane: Record<string, number>;
    revenuePerCustomer: Record<string, number>;
    totalAssets: number;
    availableAssets: number;
    equipmentUtilization: number;
}

export interface ShipmentPosition {
    shipmentId: number;
    status: string;
    origin: { latitude: number; longitude: number };
    destination: { latitude: number; longitude: number };
    assetId?: number | null;
    assetNumber?: string | null;
    position?: {
        latitude: number;
        longitude: number;
        at: string;
        simulated: boolean;
    } | null;
    progressPct: number;
    arrived: boolean;
    simulated: boolean;
}

export interface AssetShipment {
    shipmentId: number;
    shipmentNumber: string;
    status: string;
    pickupDate?: string;
    deliveryDate?: string;
    actualDeparture?: string;
    actualArrival?: string;
    driverId?: number | null;
    driverName?: string | null;
    freightCost?: number | null;
}

export interface AssetShipmentFilter {
    page?: number;
    size?: number;
    sort?: string;
    status?: string;
    from?: string;
    to?: string;
}

export interface AssetDriverHistory {
    driverId: number;
    driverName: string;
    trips: number;
    firstTripAt?: string;
    lastTripAt?: string;
}

export interface AssetCurrentShipment {
    shipmentId: number | null;
}

export interface LoadBoardShipment {
    shipmentId: number;
    shipmentNumber?: string;
    status?: string;
    shipmentMode?: string;
    // Mode resolved from the matched route capacity (shipments handed
    // over by suppliers rarely carry their own mode).
    routeMode?: string;
    routeCapacityId?: number;
    // Legacy aliases some readers still use.
    mode?: string;
    pickupLocation?: string;
    pickupAddress?: string;
    deliveryLocation?: string;
    deliveryAddress?: string;
    // City names resolved from the matched route capacity lanes
    // (fall back to the raw location text when no route matches).
    pickupCity?: string;
    deliveryCity?: string;
    pickupDate?: string;
    deliveryDate?: string;
    estimatedArrival?: string;
    actualDeparture?: string;
    totalWeight?: number;
    totalVolume?: number;
    totalPackages?: number;
    freightCost?: number;
    currency?: string;
    freightTerms?: string;
    trackingNumber?: string;
    carrierName?: string;
    carrierReference?: string;
    isPartialShipment?: boolean;
    backorderedQuantity?: number;
    specialInstructions?: string;
    hazardousMaterial?: boolean;
    temperatureControlled?: boolean;
    supplierOrgId?: number;
    supplierOrgName?: string;
    retailerOrgId?: number;
    retailerOrgName?: string;
    logisticsOrgId?: number;
    logisticsOrgName?: string;
    purchaseOrderId?: number;
    poNumber?: string;
    // Retailer's expected delivery date from the PO — used as the ETA
    // until the carrier computes one after pickup.
    poExpectedDeliveryDate?: string;
    // Supplier↔logistics agreement (partnership) this shipment was
    // handed over under — shown as the delivery contract.
    deliveryContractId?: number;
    actualArrival?: string;
    createdAt?: string;
    updatedAt?: string;
    [key: string]: unknown;
}
