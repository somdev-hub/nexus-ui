// ============================================================================
// HR REQUEST SERVICE - HR Requests for Nexus-Suite (account/profile page)
// Mirrors the HR request feature from nexus-ui/hr
// ============================================================================

import apiClient from '@/lib/api-client/api-client';
import type {
    HrRequestsResponse,
    TodayHrRequest,
    RequestStatus,
    RequestType,
} from '@/types/hr-request';

export interface ApplyHrRequestPayload {
    empId: number;
    hrRequestType: RequestType;
    remarks?: string;
    fromDate?: string;
    toDate?: string;
    checkInHours?: string;
    checkOutHours?: string;
    halfDay?: boolean;
    leaveType?: string;
}

/**
 * Create a new HR request (POST /iam/organizations/hr-request)
 */
export async function applyHrRequest(
    payload: ApplyHrRequestPayload
): Promise<string> {
    const response = await apiClient.post<string | { message: string }>(
        '/iam/organizations/hr-request',
        payload
    );

    if (typeof response.data === 'string') {
        return response.data;
    }

    return response.data?.message || 'HR request submitted successfully';
}

/**
 * Get all HR requests for the organization (GET /iam/organizations/hr-requests)
 */
export async function getHrRequests(params: {
    orgId: string;
    requestType?: RequestType;
    status?: RequestStatus;
    page?: number;
    offset?: number;
}): Promise<HrRequestsResponse> {
    const query = new URLSearchParams();
    query.set('orgId', params.orgId);
    query.set('page', String(params.page ?? 0));
    // `offset` is used by the backend as page size and must be >= 1
    query.set('offset', String(params.offset ?? 10));
    if (params.requestType) query.set('requestType', params.requestType);
    if (params.status) query.set('status', params.status);

    const response = await apiClient.get<HrRequestsResponse>(
        `/iam/organizations/hr-requests?${query.toString()}`
    );
    return response.data;
}

/**
 * Take an action on an HR request, e.g. close/revoke it.
 * (POST /iam/organizations/hr-request/action)
 */
export async function takeHrRequestAction(
    requestId: number,
    action: RequestStatus,
    resolutionRemarks: string
): Promise<string> {
    const query = new URLSearchParams({
        requestId: String(requestId),
        action,
        resolutionRemarks,
    });

    const response = await apiClient.post<string | { message: string }>(
        `/iam/organizations/hr-request/action?${query.toString()}`,
        {}
    );

    if (typeof response.data === 'string') {
        return response.data;
    }

    return response.data?.message || 'HR request updated successfully';
}

/**
 * Get today's HR requests (GET /iam/organizations/hr-requests/today)
 */
export async function getTodayHrRequests(params: {
    orgId: string;
    page?: number;
    offset?: number;
    status?: RequestStatus;
    empId?: number;
}): Promise<TodayHrRequest[]> {
    const query = new URLSearchParams();
    query.set('orgId', params.orgId);
    query.set('page', String(params.page ?? 0));
    // `offset` is used by the backend as page size and must be >= 1
    query.set('offset', String(params.offset ?? 10));
    if (params.status) query.set('status', params.status);
    if (params.empId !== undefined) query.set('empId', String(params.empId));

    const response = await apiClient.get<TodayHrRequest[]>(
        `/iam/organizations/hr-requests/today?${query.toString()}`
    );
    return response.data;
}
