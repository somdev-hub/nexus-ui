// ============================================================================
// TEAM SERVICE - Nexus-Suite (employee "My Team" view)
// Descriptive wrapper over the IAM team endpoints used by the HR suite.
// ============================================================================

import apiClient from '@/lib/api-client/api-client';
import type { TeamMembership } from '@/types/team';

/**
 * Teams the given user is an active member of, enriched with the roster and
 * the user's own role/manager inside each team.
 * (GET /iam/team/user/{userId}/teams)
 */
export async function getMyTeams(
    userId: string | number
): Promise<TeamMembership[]> {
    const response = await apiClient.get<TeamMembership[]>(
        `/iam/team/user/${userId}/teams`
    );
    return response.data ?? [];
}
