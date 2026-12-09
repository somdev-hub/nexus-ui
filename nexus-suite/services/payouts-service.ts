// ============================================================================
// PAYOUTS SERVICE - Employee monthly payouts & pay slips (nexus-suite)
// Backed by HR payroll records (t_payrolls) exposed via IAM:
//   GET /iam/employee-payroll/payouts?employeeId=..&orgId=..
// Pay slip PDFs are stored in DMS; `salarySlip.documentUrl` is a downloadable link.
// ============================================================================

import apiClient from '@/lib/api-client/api-client';
import type { EmployeePayout } from '@/types/payouts';

export type {
    EmployeePayout,
    PayoutLine,
    PayoutPaymentStatus,
    PayoutPaySlip,
} from '@/types/payouts';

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
