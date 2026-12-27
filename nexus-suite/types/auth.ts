export interface LoginRequest {
    email: string;
    password: string;
}

export type UserRole =
    | 'ROLE_ADMIN'
    | 'ROLE_DIRECTOR'
    | 'ROLE_PRODUCT_MANAGER'
    | 'ROLE_CLERK'
    | 'ROLE_ACCOUNT_MANAGER'
    | 'ROLE_OPERATION_MANAGER'
    | 'ROLE_WAREHOUSE_MANAGER'
    | 'ROLE_FLEET_MANAGER'
    | 'ROLE_DRIVER';

export interface AuthResponse {
    accessToken: string;
    refreshToken: string;
    tokenType: string;
    expiresIn: number;
    user: User;
}

export interface User {
    id: string;
    email: string;
    name: string;
    role: UserRole | string;
    orgId: string;
    orgType?: string;
    phone?: string;
    avatar?: string;
}
