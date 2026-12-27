// ============================================================================
// HR REQUEST TYPES - Nexus-Suite
// Mirrors the HR request types from nexus-ui/hr
// ============================================================================

export type RequestType =
    | 'LEAVE_APPLICATION'
    | 'SALARY_ADVANCE'
    | 'RESIGNATION'
    | 'TRANSFER_REQUEST'
    | 'PROMOTION_REQUEST'
    | 'TRAINING_REQUEST'
    | 'BULK_REGULARIZATION'
    | 'WEEKLY_OFF';

export type RequestStatus =
    'OPEN' | 'SCRUTINY' | 'APPROVED' | 'REJECTED' | 'CLOSED';

export type LeaveType =
    | 'SICK_LEAVE'
    | 'BEREAVEMENT_LEAVE'
    | 'EARNED_LEAVE'
    | 'MATERNITY_LEAVE'
    | 'PATERNITY_LEAVE'
    | 'UNPAID_LEAVE'
    | 'COMPENSATORY_OFF';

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

export interface TodayHrRequest {
    requestId: number;
    requestType: RequestType;
    status: RequestStatus;
    appliedOn: string;
    fromDate: string | null;
    toDate: string | null;
    checkInHours: string | null;
    checkOutHours: string | null;
    halfDay: boolean | null;
    leaveBalanceUsed: number | null;
    leaveType: string | null;
    remarks: string | null;
    resolutionRemarks: string | null;
    resolvedOn: string | null;
}

export interface HrRequestItem {
    appliedOn: string;
    department: string;
    empId: number;
    employeeEmail: string;
    employeeName: string;
    fromDate?: string;
    leaveBalanceUsed?: number;
    leaveType?: string;
    remarks: string;
    requestId: number;
    requestType: string;
    role: string;
    status: string;
    toDate?: string;
    checkInHours?: string;
    checkOutHours?: string;
    halfDay?: boolean | null;
    resolutionRemarks?: string | null;
    resolvedOn?: string | null;
}

export interface HrRequestsResponse {
    content: HrRequestItem[];
    totalElements: number;
    totalPages: number;
    empty: boolean;
    first: boolean;
    last: boolean;
    number: number;
    numberOfElements: number;
    pageable: {
        offset: number;
        pageNumber: number;
        pageSize: number;
        paged: boolean;
        sort: {
            empty: boolean;
            sorted: boolean;
            unsorted: boolean;
        };
    };
}
