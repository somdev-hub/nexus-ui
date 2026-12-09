export interface SupplierDirectoryEntry {
    id: number;
    orgName: string;
    orgType?: string;
    city?: string;
    country?: string;
    trustScore?: number;
    [key: string]: unknown;
}

export interface SupplierBrowseItem {
    catalogId?: number;
    id?: number;
    name?: string;
    code?: string;
    sku?: string;
    category?: string;
    family?: string;
    description?: string;
    basePrice?: number;
    unitOfMeasure?: string;
    currency?: string;
    status?: string;
    accessLevel?: string;
    supplierOrgId?: number;
    supplierOrgName?: string;
    updatedAt?: string;
    [key: string]: unknown;
}

export interface BrowseCatalogFilter {
    search?: string;
    category?: string;
    family?: string;
    supplierOrgId?: number | string;
    pageNo?: number;
    pageOffset?: number;
}
