import type { OrgAddress } from './org-profile';
import type {
    LogisticsCapacityRow,
    PrivateRouteRow,
    SupplierLogisticsPartnership,
} from './supplier-logistics';

export interface HandoverOption {
    partnershipId: number;
    logisticsOrgId?: number;
    logisticsName: string;
    termType: 'SHORT_TERM' | 'LONG_TERM';
    routeLabel: string;
    coveredCities: string[];
    matches: boolean;
    reason?: string;
}

export interface HandoverOptionsData {
    supplierAddresses: OrgAddress[];
    autoSupplierAddress?: OrgAddress;
    needsSupplierChoice: boolean;
    supplierCity?: string;
    retailerAddress?: OrgAddress;
    retailerAddressText: string;
    retailerCity?: string;
    shortTerm: HandoverOption[];
    longTerm: HandoverOption[];
}

export interface DesiredRoute {
    from?: string;
    to?: string;
    capacity?: number;
}

export interface ShipmentHandoverSource {
    shipmentId?: number;
    shipmentNumber?: string;
    deliveryAddress?: string;
    pickupAddress?: string;
    retailerOrgId?: number;
    currency?: string;
}

export interface LoadOptionsInput {
    buyerOrgId?: number | null;
    shippingAddress?: string;
    deliveryFallbackText?: string;
    ownOrgId?: number | string | null;
    requireRetailerAddresses?: boolean;
}

export interface BuildOptionsInput {
    partnerships: SupplierLogisticsPartnership[];
    capacities: LogisticsCapacityRow[];
    privateRoutes: PrivateRouteRow[];
    ownOrgId?: number | string | null;
    supplierCity?: string;
    retailerCity?: string;
}
