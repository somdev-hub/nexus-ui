// ─────────────────────────────────────────────────────────────
// Nexus Suite Services - Centralized Export
// ─────────────────────────────────────────────────────────────

// Auth and user profile
export * from './auth-service';
export * from './user-profile-service';
export * from './user-preferences-service';
export * from './hr-request-service';

// Communication and calendar
export * from './chat-service';
export * from './nexus-buddy-service';
export * from './calendar-service';
export * from './counterparty-docs-service';

// Organization and partnerships
export * from './organization-service';
export * from './org-profile-service';
export * from './org-partnerships-service';
export * from './partnership-invitations-service';
export * from './products-service';
export * from './materials-service';
export * from './partnerships-service';
export * from './purchase-orders-service';
export * from './procurement-extended-service';
export * from './production-service';
export * from './billing-service';
export * from './payments-service';
export * from './finances-service';
export * from './payouts-service';
export * from './retailer-analytics-service';
export * from './stock-service';
export * from './warehouses-service';
export * from './attendance-service';

// Supplier services
export * from './supplier-contracts-service';
export * from './supplier-contracts-supplier-service';
export * from './suppliers-service';
export * from './supplier-orders-service';
export * from './supplier-catalog-service';
export * from './supplier-commercial-service';
export * from './supplier-capacity-service';
export * from './supplier-inventory-service';
export * from './supplier-invoices-service';
export * from './supplier-market-service';
export * from './supplier-handover-service';
export * from './supplier-logistics-service';
export * from './supplier-analytics-service';

// Logistics and delivery services
export * from './logistics-service';
export * from './logistics-ops-service';
export * from './logistics-partnership-service';
export * from './shipment-service';
export * from './delivery-appointment-service';
export * from './freight-invoice-service';
export * from './team-service';

// API Client
export { default as apiClient } from '@/lib/api-client/api-client';

// Keep both service implementations accessible where names overlap.
export { getWarehouses } from './warehouses-service';
export { getWarehouses as getStockWarehouses } from './stock-service';
export { updateCapacity } from './supplier-capacity-service';
export { updateCapacity as updateLogisticsCapacity } from './logistics-ops-service';
export { extendCapacityForPartnership } from './supplier-logistics-service';
export { extendCapacityForPartnership as extendLogisticsCapacityForPartnership } from './logistics-ops-service';
export { terminateLogisticsPartnership } from './logistics-partnership-service';
export { terminateLogisticsPartnership as terminateSupplierLogisticsPartnership } from './supplier-logistics-service';
export { transitionShipmentStatus } from './shipment-service';
export { transitionShipmentStatus as transitionLogisticsShipmentStatus } from './logistics-ops-service';
