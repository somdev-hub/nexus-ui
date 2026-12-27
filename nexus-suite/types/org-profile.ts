export interface OrgAddress {
    orgAddressId?: number;
    orgId?: number;
    label?: string;
    addressType?: string;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    state?: string;
    country?: string;
    pincode?: string;
    contactName?: string;
    contactPhone?: string;
    isDefaultBilling?: boolean;
    isDefaultShipping?: boolean;
    isActive?: boolean;
}
