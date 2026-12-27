import { PaginatedResponse } from './paginated-response';

export interface Product {
    productId: number;
    productCode: string;
    productName: string;
    description: string;
    category: string;
    subCategory?: string;
    brand?: string;
    unitOfMeasure: string;
    unitPrice: number;
    currency: string;
    taxRate: number;
    isActive: boolean;
    minOrderQuantity: number;
    maxOrderQuantity?: number;
    leadTimeDays: number;
    weight?: number;
    dimensions?: string;
    barcode?: string;
    sku?: string;
    tags?: string[];
    materials?: {
        materialId: number;
        materialName?: string;
        quantity: number;
    }[];
    createdAt: string;
    updatedAt: string;
    createdBy: string;
    updatedBy: string;
}

export interface ProductMaterialRequirementApiDto {
    materialId?: number;
    materialName?: string;
    material?: string | { materialId?: number; name?: string } | null;
    quantity?: number;
}

export interface ProductApiDto {
    productId?: number;
    id?: number;
    productCode?: string;
    code?: string;
    productName?: string;
    name?: string;
    description?: string;
    category?: string;
    productCategory?: string;
    subCategory?: string;
    brand?: string;
    unitOfMeasure?: string;
    unitPrice?: number;
    price?: number;
    sellingPrice?: number;
    currency?: string;
    taxRate?: number;
    taxPercentage?: number;
    isActive?: boolean;
    productStatus?: string;
    minOrderQuantity?: number;
    maxOrderQuantity?: number;
    leadTimeDays?: number;
    weight?: number;
    dimensions?: string;
    barcode?: string;
    sku?: string;
    tags?: string[];
    materialRequirements?: ProductMaterialRequirementApiDto[];
    createdAt?: string;
    updatedAt?: string;
    createdBy?: string;
    updatedBy?: string;
}

export interface ProductCreateRequest {
    productCode: string;
    productName: string;
    description: string;
    category: string;
    subCategory?: string;
    brand?: string;
    unitOfMeasure: string;
    unitPrice: number;
    currency: string;
    taxRate: number;
    isActive: boolean;
    minOrderQuantity: number;
    maxOrderQuantity?: number;
    leadTimeDays: number;
    weight?: number;
    dimensions?: string;
    barcode?: string;
    sku?: string;
    tags?: string[];
    materials?: { materialId: number; quantity: number }[];
}

export interface ProductUpdateRequest {
    productName?: string;
    description?: string;
    category?: string;
    subCategory?: string;
    brand?: string;
    unitOfMeasure?: string;
    unitPrice?: number;
    currency?: string;
    taxRate?: number;
    isActive?: boolean;
    minOrderQuantity?: number;
    maxOrderQuantity?: number;
    leadTimeDays?: number;
    weight?: number;
    dimensions?: string;
    barcode?: string;
    sku?: string;
    tags?: string[];
    materials?: { materialId: number; quantity: number }[];
}

export interface ProductFilter {
    category?: string;
    subCategory?: string;
    brand?: string;
    isActive?: boolean;
    search?: string;
    pageNo?: number;
    pageOffset?: number;
    sortBy?: string;
    sortDirection?: 'asc' | 'desc';
}

export type ProductPaginatedResponse = PaginatedResponse<Product>;
