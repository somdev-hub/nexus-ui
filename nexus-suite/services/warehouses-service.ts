import apiClient from '@/lib/api-client/api-client';
import type { Warehouse, WarehouseListResponse } from '@/types/warehouses';

export type { Warehouse } from '@/types/warehouses';

const BASE = '/iam/core/retailer/warehouses';

export async function getWarehouses(): Promise<Warehouse[]> {
    const res = await apiClient.get<WarehouseListResponse | Warehouse[]>(
        `${BASE}/all?size=100`
    );
    const page = res.data;
    return Array.isArray(page) ? page : (page.content ?? []);
}

export async function createWarehouse(
    data: Partial<Warehouse>
): Promise<Warehouse> {
    const res = await apiClient.post<Warehouse>(`${BASE}/add`, data);
    return res.data;
}

export async function setProductionCapacity(
    capacity: number
): Promise<unknown> {
    const res = await apiClient.post<unknown>(
        `${BASE}/capacity?capacity=${capacity}`,
        {}
    );
    return res.data;
}
