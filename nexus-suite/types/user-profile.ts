import type { User } from './auth';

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

export interface UpdateProfileApiResponse extends Partial<User> {
    user?: Partial<User>;
    [key: string]: unknown;
}

export interface UploadAvatarApiResponse {
    avatar?: string;
    profilePhoto?: string;
    message?: string;
}
