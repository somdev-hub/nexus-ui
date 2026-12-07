// ============================================================================
// TEAM TYPES - Nexus-Suite (employee "My Team" view)
// Mirrors the subset of team types exposed by nexus-ui/hr that the profile
// page needs. Backed by IAM `/iam/team/user/{userId}/teams`.
// ============================================================================

export type TeamRole = 'TEAM_LEAD' | 'MANAGER' | 'EMPLOYEE';

/** Trimmed member reference (manager / team lead). */
export interface TeamMemberSummary {
    id: number;
    userId: number;
    userName: string;
    userEmail: string;
    role: TeamRole;
    hierarchyLevel: number;
    teamPosition: string | null;
}

/** A row in the team roster. */
export interface TeamMemberEntry {
    memberId: number;
    userId: number;
    userName: string;
    userEmail: string;
    role: TeamRole;
    hierarchyLevel: number;
    teamPosition: string | null;
    managerId: number | null;
}

/** One team the signed-in employee belongs to. */
export interface TeamMembership {
    teamId: number;
    teamName: string;
    description: string | null;
    departmentId: number;
    departmentName: string;
    memberCount: number;

    /** The signed-in employee's own membership. */
    memberId: number;
    role: TeamRole;
    hierarchyLevel: number;
    teamPosition: string | null;
    assignedAt: string | null;
    isLead: boolean;
    /** False once the membership ended or the team was deleted. */
    isActive: boolean;
    /** Best-known end of the membership; only set for previous teams. */
    leftAt: string | null;

    manager: TeamMemberSummary | null;
    teamLead: TeamMemberSummary | null;
    members: TeamMemberEntry[];
}
