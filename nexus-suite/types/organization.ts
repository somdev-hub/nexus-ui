export type OrgType = 'RETAILER' | 'SUPPLIER' | 'LOGISTICS';

export interface Organization {
    id: number;
    orgName: string;
    orgType: OrgType;
    trustScore?: number;
    createdAt?: string;
    defaultCurrency?: string;
}

export interface OrganizationDetailsResponse {
    organization?: Organization;
    orgType?: OrgType;
    id?: number;
    orgName?: string;
    trustScore?: number;
    createdAt?: string;
    defaultCurrency?: string;
}
