export interface Warehouse {
    warehouseId: number;
    code?: string;
    location?: string;
    storageCapacity?: number;
    currentUtilization?: number;
    warehouseType?: string;
    capacityMultiplier?: number;
    capacity?: number;
    fillOrder?: number;
}

export interface WarehouseListResponse {
    content?: Warehouse[];
}
