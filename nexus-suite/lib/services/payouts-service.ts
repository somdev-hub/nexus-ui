// ============================================================================
// PAYOUTS SERVICE - Employee monthly payouts & pay slips (nexus-suite)
// Backed by HR payroll records (t_payrolls) exposed via IAM:
//   GET /iam/employee-payroll/payouts?employeeId=..&orgId=..
// Pay slip PDFs are stored in DMS; `salarySlip.documentUrl` is a downloadable link.
// ============================================================================

import apiClient from '@/lib/api-client';

export type PayoutPaymentStatus =
    | 'PENDING'
    | 'COMPLETED'
    | 'FAILED'
    | 'CANCELLED'
    | 'NOT_PROCESSED'
    | string;

export interface PayoutPaySlip {
    hrDocumentId?: number;
    documentName?: string;
    hrDocumentType?: string;
    documentUrl?: string;
}

export interface PayoutLine {
    type?: string;
    amount?: number;
    description?: string;
}

export interface EmployeePayout {
    payrollId: number;
    employeeId?: number;
    orgId?: number;
    /** Period month name, e.g. JANUARY. */
    month: string;
    /** Period month number 1-12. */
    monthNumber?: number;
    year: number;
    basePay?: number;
    hra?: number;
    totalBonuses?: number;
    totalDeductions?: number;
    pf?: number;
    others?: number;
    grossPay?: number;
    /** Net amount paid out. */
    netPay?: number;
    paymentStatus?: PayoutPaymentStatus;
    /** ISO-8601 timestamp of payment, null when not paid yet. */
    paidOn?: string | null;
    paymentReferenceId?: string | null;
    /** Pay slip document (PDF in DMS); null when no pay slip generated. */
    salarySlip?: PayoutPaySlip | null;
    bonuses?: PayoutLine[];
    deductions?: PayoutLine[];
}

/**
 * Fetch all monthly payouts for an employee (latest first).
 */
export async function getEmployeePayouts(
    employeeId: string | number
): Promise<EmployeePayout[]> {
    const response = await apiClient.get<EmployeePayout[]>(
        `/iam/employee-payroll/payouts?employeeId=${encodeURIComponent(String(employeeId))}`
    );
    const data = response.data;
    return Array.isArray(data) ? data : [];
}
