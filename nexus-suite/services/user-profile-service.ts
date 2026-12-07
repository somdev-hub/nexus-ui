// ============================================================================
// USER PROFILE SERVICE - Profile Management for Nexus-Suite
// ============================================================================

import apiClient from '@/lib/api-client/api-client';
import type { User } from '@/lib/auth/auth-service';

export interface AttendanceRecord {
    date: string;
    status: string;
    checkInTime?: string;
    checkOutTime?: string;
    hoursWorked?: number;
    breakHours?: number;
    overtimeHours?: number;
}

export interface LeaveRecord {
    leaveType: string;
    totalLeaves: number;
    leavesTaken: number;
    remainingLeaves: number;
}

export interface PositionHeld {
    title: string;
    department: string;
    fromDate?: string;
    toDate?: string;
    duration?: number;
}

export interface HrDocument {
    documentName: string;
    documentUrl: string;
    uploadedOn?: string;
    documentType: string;
}

export interface CompensationBonus {
    /** Display name. HR returns `bonusType`, normalized here for the UI. */
    bonusName?: string;
    bonusType?: string;
    amount?: number;
    percentageOfSalary?: number;
    issuedOn?: string;
}

export interface CompensationDeduction {
    /** Display name. HR returns `deductionType`, normalized here for the UI. */
    deductionName?: string;
    deductionType?: string;
    description?: string;
    amount?: number;
    percentageOfSalary?: number;
    issuedOn?: string;
}

export interface CompensationBankRecord {
    accountHolderName?: string;
    accountNumber?: string;
    accountType?: string;
    bankName?: string;
    branchAddress?: string;
    ifscCode?: string;
}

export interface Compensation {
    netPay?: number;
    basePay?: number;
    hra?: number;
    gratuity?: number;
    insurancePremium?: number;
    annualPackage?: string;
    totalBonuses?: number;
    totalDeductions?: number;
    pf?: number;
    grossPay?: number;
    others?: number;
    bonuses?: CompensationBonus[];
    deductions?: CompensationDeduction[];
    bankRecords?: CompensationBankRecord[];
}

export interface UserProfile {
    id: string;
    email: string;
    name: string;
    role?: string;
    orgId: string;
    orgName?: string;
    orgType?: string;
    defaultCurrency?: string;
    userRoles?: string[];
    phone?: string;
    address?: string;
    profilePhoto?: string;
    personalEmail?: string;
    department?: string;
    gender?: string;
    age?: number;
    dateOfBirth?: string;
    notes?: string;
    createdAt?: string;
    // HR details
    jobTitle?: string;
    joiningDate?: string;
    annualSalary?: number;
    positionsHeld?: PositionHeld[];
    hrDocuments?: HrDocument[];
    attendanceRecords?: AttendanceRecord[];
    compensation?: Compensation;
    leaveRecords?: LeaveRecord[];
}

export interface UpdateProfileRequest {
    name?: string;
    phone?: string;
    address?: string;
    personalEmail?: string;
    gender?: string;
    dateOfBirth?: string;
}

export interface UploadAvatarResponse {
    avatar: string;
    message: string;
}

function toNumber(value: unknown): number | undefined {
    if (value === null || value === undefined || value === '') return undefined;
    const parsed = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
}

function toStringOrUndefined(value: unknown): string | undefined {
    if (value === null || value === undefined) return undefined;
    const text = String(value);
    return text.trim() ? text : undefined;
}

/**
 * Normalize the HR compensation payload for the profile UI.
 *
 * HR returns bonus/deduction lines as `bonusType`/`deductionType`, while the UI
 * renders `bonusName`/`deductionName`. The payload has no totals either, so they
 * are derived from the line items.
 */
function normalizeCompensation(raw: Record<string, unknown>): Compensation {
    const bonuses: CompensationBonus[] | undefined = Array.isArray(raw.bonuses)
        ? raw.bonuses.map((entry) => {
              const bonus = (entry ?? {}) as Record<string, unknown>;
              const type = toStringOrUndefined(bonus.bonusType);
              return {
                  bonusName: toStringOrUndefined(bonus.bonusName) ?? type,
                  bonusType: type,
                  amount: toNumber(bonus.amount),
                  percentageOfSalary: toNumber(bonus.percentageOfSalary),
                  issuedOn: toStringOrUndefined(bonus.issuedOn),
              };
          })
        : undefined;

    const deductions: CompensationDeduction[] | undefined = Array.isArray(
        raw.deductions
    )
        ? raw.deductions.map((entry) => {
              const deduction = (entry ?? {}) as Record<string, unknown>;
              const type = toStringOrUndefined(deduction.deductionType);
              return {
                  deductionName:
                      toStringOrUndefined(deduction.deductionName) ??
                      type ??
                      toStringOrUndefined(deduction.description),
                  deductionType: type,
                  description: toStringOrUndefined(deduction.description),
                  amount: toNumber(deduction.amount),
                  percentageOfSalary: toNumber(deduction.percentageOfSalary),
                  issuedOn: toStringOrUndefined(deduction.issuedOn),
              };
          })
        : undefined;

    const sum = (lines?: Array<{ amount?: number }>) =>
        lines?.reduce((total, line) => total + (line.amount ?? 0), 0);

    return {
        basePay: toNumber(raw.basePay),
        hra: toNumber(raw.hra),
        pf: toNumber(raw.pf),
        gratuity: toNumber(raw.gratuity),
        insurancePremium: toNumber(raw.insurancePremium),
        grossPay: toNumber(raw.grossPay),
        netPay: toNumber(raw.netPay),
        annualPackage: toStringOrUndefined(raw.annualPackage),
        bonuses,
        deductions,
        totalBonuses: toNumber(raw.totalBonuses) ?? sum(bonuses),
        totalDeductions: toNumber(raw.totalDeductions) ?? sum(deductions),
        bankRecords: Array.isArray(raw.bankRecords)
            ? (raw.bankRecords as CompensationBankRecord[])
            : undefined,
    };
}

/**
 * Get current user's profile from backend
 * Fetches employee details (which includes HR data) and organization details in parallel
 */
export async function getUserProfile(userId: string): Promise<UserProfile> {
    try {
        const [employeeResponse, orgResponse] = await Promise.allSettled([
            apiClient.get<Record<string, unknown>>(
                `/iam/organizations/employee/details?userId=${userId}`
            ),
            apiClient.get<{
                orgName: string;
                orgId: number;
                defaultCurrency: string;
                userRoles: string[];
                orgType: string;
            }>(`/iam/organizations/user-org/details?userId=${userId}`),
        ]);

        const profile: UserProfile = {} as UserProfile;

        if (
            employeeResponse.status === 'fulfilled' &&
            employeeResponse.value.data
        ) {
            const data = employeeResponse.value.data;
            profile.id = String(data.empId || data.id || userId);
            profile.name = String(data.fullName || data.name || '');
            profile.email = String(data.email || '');
            profile.phone = data.phone ? String(data.phone) : undefined;
            profile.address = data.address ? String(data.address) : undefined;
            profile.personalEmail = data.personalEmail
                ? String(data.personalEmail)
                : undefined;
            profile.gender = data.gender ? String(data.gender) : undefined;
            profile.age = data.age ? Number(data.age) : undefined;
            profile.dateOfBirth = data.dateOfBirth
                ? String(data.dateOfBirth)
                : undefined;
            profile.profilePhoto = data.profileImageUrl
                ? String(data.profileImageUrl)
                : undefined;
            profile.department = data.department
                ? String(data.department)
                : undefined;
            profile.jobTitle = data.jobTitle
                ? String(data.jobTitle)
                : undefined;
            profile.joiningDate = data.joiningDate
                ? String(data.joiningDate)
                : undefined;
            profile.annualSalary = data.annualSalary
                ? Number(data.annualSalary)
                : undefined;
            profile.role = data.role ? String(data.role) : undefined;

            // Parse nested arrays
            if (Array.isArray(data.positionsHeld)) {
                profile.positionsHeld = data.positionsHeld as PositionHeld[];
            }
            if (Array.isArray(data.hrDocuments)) {
                profile.hrDocuments = data.hrDocuments as HrDocument[];
            }
            if (Array.isArray(data.attendanceRecords)) {
                profile.attendanceRecords =
                    data.attendanceRecords as AttendanceRecord[];
            }
            if (Array.isArray(data.leaveRecords)) {
                profile.leaveRecords = data.leaveRecords as LeaveRecord[];
            }
            if (data.compensation && typeof data.compensation === 'object') {
                profile.compensation = normalizeCompensation(
                    data.compensation as Record<string, unknown>
                );
            }
        }

        if (orgResponse.status === 'fulfilled' && orgResponse.value.data) {
            const orgData = orgResponse.value.data;
            profile.orgName = orgData.orgName || profile.orgName;
            profile.orgId = String(orgData.orgId || profile.orgId || userId);
            profile.orgType = orgData.orgType || profile.orgType;
            profile.defaultCurrency = orgData.defaultCurrency;
            profile.userRoles = orgData.userRoles;

            // The HR employee-details payload has no role; the organization roles do.
            // Normalize to the `ROLE_*` form used by the auth session so labels resolve.
            if (!profile.role && orgData.userRoles?.length) {
                const [primaryRole] = orgData.userRoles.filter(Boolean);
                if (primaryRole) {
                    profile.role = primaryRole.startsWith('ROLE_')
                        ? primaryRole
                        : `ROLE_${primaryRole}`;
                }
            }
        }

        // Fallback for id
        if (!profile.id) profile.id = userId;

        return profile;
    } catch (error: unknown) {
        const errorMsg =
            error instanceof Error
                ? error.message
                : 'Failed to fetch user profile';
        console.error('Get user profile error:', error);
        throw new Error(errorMsg);
    }
}

/**
 * Update current user's profile
 */
export async function updateUserProfile(
    userId: string,
    data: UpdateProfileRequest
): Promise<UserProfile> {
    try {
        const response = await apiClient.put<UserProfile>(
            `/iam/users/update?userId=${userId}`,
            data
        );
        return response.data;
    } catch (error: unknown) {
        const errorMsg =
            error instanceof Error
                ? error.message
                : 'Failed to update user profile';
        console.error('Update user profile error:', error);
        throw new Error(errorMsg);
    }
}

/**
 * Upload user avatar
 */
export async function uploadAvatar(
    file: File,
    userId: string
): Promise<UploadAvatarResponse> {
    try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('userId', userId);

        const response = await apiClient.post<UploadAvatarResponse>(
            '/iam/users/update/profile-photo',
            formData
        );
        return response.data;
    } catch (error: unknown) {
        const errorMsg =
            error instanceof Error ? error.message : 'Failed to upload avatar';
        console.error('Upload avatar error:', error);
        throw new Error(errorMsg);
    }
}

/**
 * Change password
 */
export async function changePassword(data: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}): Promise<{ message: string }> {
    try {
        const { currentPassword, newPassword } = data;
        const response = await apiClient.post<{ message: string }>(
            '/iam/users/update/password',
            { currentPassword, newPassword }
        );
        return response.data;
    } catch (error: unknown) {
        const errorMsg =
            error instanceof Error
                ? error.message
                : 'Failed to change password';
        console.error('Change password error:', error);
        throw new Error(errorMsg);
    }
}

/**
 * Convert User from auth context to UserProfile
 */
export function authUserToProfile(user: User): UserProfile {
    return {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        orgId: user.orgId,
        orgType: user.orgType,
        phone: user.phone,
        profilePhoto: user.avatar,
    };
}
