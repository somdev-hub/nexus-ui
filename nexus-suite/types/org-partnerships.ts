export interface OrgPartnership {
    partnershipId: number;
    primaryOrgId?: number;
    secondaryOrgId?: number;
    primaryOrgName?: string;
    secondaryOrgName?: string;
    term?: string;
    discountRate?: number;
    status?: string;
    startDate?: string;
    endDate?: string;
    agreementDocumentId?: number;
    invitationId?: number;
    [key: string]: unknown;
}

export interface PartnershipEditPayload {
    partnershipTerm?: string;
    discountRate?: number;
    endDate?: string;
}
