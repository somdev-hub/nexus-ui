export interface SupplierInvoiceLine {
    invoiceLineItemId?: number;
    poLineItemId?: number;
    grLineItemId?: number;
    lineNumber?: number;
    quantityInvoiced?: number;
    unitPrice?: number;
    lineTotal?: number;
    unitOfMeasure?: string;
    notes?: string;
    description?: string;
}

export interface SupplierInvoice {
    invoiceId: number;
    invoiceNumber: string;
    purchaseOrderId: number;
    poNumber?: string;
    supplierId: number;
    supplierName?: string;
    status: string;
    invoiceDate?: string;
    dueDate?: string;
    totalAmount: number;
    taxAmount?: number;
    otherCharges?: number;
    otherChargesBreakdown?: string;
    currency: string;
    paymentTerms?: string;
    supplierInvoiceNumber?: string;
    notes?: string;
    lineItems?: SupplierInvoiceLine[];
    approvedBy?: string;
    approvedAt?: string;
    rejectionReason?: string;
    submittedAt?: string;
    paidAt?: string;
    createdAt: string;
    updatedAt: string;
}

export interface OtherCharge {
    amount: string;
    description: string;
}
