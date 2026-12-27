'use client';

import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useUserId } from '@/hooks/use-user-metadata';
import { getMyTeams } from '@/services/team-service';
import type { TeamMembership, TeamRole } from '@/types/team';
import { UsersRound } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    formatDate,
    getInitials,
    humanizeEnum,
} from '../../../../lib/profile/profile-utils';
import { has, invalidate, loadOnce, peek } from '@/services/page-cache';

const roleBadgeVariant = (role: TeamRole) => {
    switch (role) {
        case 'TEAM_LEAD':
            return 'default';
        case 'MANAGER':
            return 'secondary';
        default:
            return 'outline';
    }
};

const roleLabel = (role: TeamRole) =>
    role === 'EMPLOYEE' ? 'Member' : humanizeEnum(role);

function InfoTile({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="p-3 rounded-lg bg-muted/50 border border-border/50">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">
                {label}
            </p>
            <p className="text-sm font-medium break-words">
                {value === undefined || value === null || value === ''
                    ? '—'
                    : value}
            </p>
        </div>
    );
}

function TeamBlock({ team }: { team: TeamMembership }) {
    const userId = useUserId();

    const directReports = useMemo(
        () =>
            team.members.filter((member) => member.managerId === team.memberId),
        [team.members, team.memberId]
    );

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <div className="flex items-start gap-2">
                        <p className="text-sm font-medium">{team.teamName}</p>
                        <Badge variant="secondary">Current</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        {team.description || team.departmentName}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Badge variant={roleBadgeVariant(team.role)}>
                        {roleLabel(team.role)}
                    </Badge>
                    <Badge variant="secondary" className="whitespace-nowrap">
                        <UsersRound className="mr-1 h-3 w-3" />
                        {team.memberCount}{' '}
                        {team.memberCount === 1 ? 'member' : 'members'}
                    </Badge>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InfoTile label="Department" value={team.departmentName} />
                <InfoTile
                    label="Your Position"
                    value={team.teamPosition || roleLabel(team.role)}
                />
                <InfoTile
                    label="Reporting To"
                    value={team.manager?.userName ?? '—'}
                />
                <InfoTile
                    label="Team Lead"
                    value={team.teamLead?.userName ?? '—'}
                />
                <InfoTile
                    label="Assigned On"
                    value={formatDate(team.assignedAt ?? undefined)}
                />
                <InfoTile
                    label="Direct Reports"
                    value={String(directReports.length)}
                />
            </div>

            <div className="space-y-2">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Team Roster
                </p>
                {team.members.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        No active members on this team yet.
                    </p>
                ) : (
                    team.members.map((member) => {
                        const isSelf =
                            member.memberId === team.memberId ||
                            (userId !== undefined &&
                                String(member.userId) === userId);
                        const isDirectReport =
                            member.managerId === team.memberId && !isSelf;

                        return (
                            <div
                                key={member.memberId}
                                className="flex items-center gap-3 rounded-lg bg-muted/50 border border-border/50 p-2.5"
                                style={{
                                    marginLeft:
                                        Math.min(member.hierarchyLevel, 4) * 16,
                                }}
                            >
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                                    {getInitials(member.userName || '?')}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="truncate text-sm font-medium">
                                            {member.userName}
                                        </span>
                                        {isSelf && (
                                            <Badge variant="secondary">
                                                You
                                            </Badge>
                                        )}
                                        {isDirectReport && (
                                            <Badge variant="outline">
                                                Direct report
                                            </Badge>
                                        )}
                                    </div>
                                    <p className="truncate text-xs text-muted-foreground">
                                        {member.teamPosition ||
                                            roleLabel(member.role)}
                                        {member.userEmail
                                            ? ` · ${member.userEmail}`
                                            : ''}
                                    </p>
                                </div>
                                <Badge
                                    variant={roleBadgeVariant(member.role)}
                                    className="shrink-0"
                                >
                                    {roleLabel(member.role)}
                                </Badge>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}

function PreviousTeamRow({ team }: { team: TeamMembership }) {
    return (
        <div className="flex flex-wrap items-start justify-between gap-2 rounded-lg bg-muted/50 border border-border/50 p-3">
            <div>
                <p className="text-sm font-medium">{team.teamName}</p>
                <p className="text-xs text-muted-foreground">
                    {team.departmentName}
                    {team.teamPosition ? ` · ${team.teamPosition}` : ''}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                    {formatDate(team.assignedAt ?? undefined)} —{' '}
                    {team.leftAt ? formatDate(team.leftAt) : '—'}
                </p>
            </div>
            <Badge variant="outline" className="shrink-0">
                {roleLabel(team.role)}
            </Badge>
        </div>
    );
}

/**
 * "My Team" section shown inside the Profile Data tab: every team the employee
 * belongs to, their role in it, and the full roster ordered by hierarchy, plus
 * the teams they were a member of earlier.
 */
export function TeamSection() {
    const { toast } = useToast();
    const userId = useUserId();
    const cacheKey = userId ? `profile:teams:${userId}` : null;

    // Seed from the page cache so remounting the tab never flashes a skeleton.
    const [teams, setTeams] = useState<TeamMembership[]>(() =>
        cacheKey ? (peek<TeamMembership[]>(cacheKey) ?? []) : []
    );
    const [loading, setLoading] = useState(() => !has(cacheKey ?? ''));

    const currentTeams = useMemo(
        () => teams.filter((team) => team.isActive),
        [teams]
    );
    const previousTeams = useMemo(
        () => teams.filter((team) => !team.isActive),
        [teams]
    );

    // Network-fetches only on the first mount; tab switches reuse the cache.
    const loadTeams = useCallback(
        async (forceRefresh = false) => {
            if (!userId || !cacheKey) return;

            if (!forceRefresh && has(cacheKey)) {
                setLoading(false);
                return;
            }
            if (forceRefresh) invalidate(cacheKey);

            setLoading(true);
            try {
                const data = await loadOnce(cacheKey, () => getMyTeams(userId));
                setTeams(data);
            } catch (e: unknown) {
                const err = e instanceof Error ? e : new Error(String(e));
                toast({
                    title: 'Failed to load team information',
                    description: err.message || 'Please try again later.',
                    variant: 'destructive',
                });
            } finally {
                setLoading(false);
            }
        },
        [cacheKey, userId, toast]
    );

    useEffect(() => {
        // Defer so setState inside `loadTeams` is not synchronous within the effect.
        queueMicrotask(() => void loadTeams());
    }, [loadTeams]);
    return (
        <Card className="p-4 gap-2">
            <CardHeader className="p-0">
                <CardTitle className="flex items-center gap-2">
                    <UsersRound className="w-4 h-4" />
                    My Team
                </CardTitle>
                <CardDescription>
                    Teams you belong to and the people you work with.
                </CardDescription>
            </CardHeader>
            <CardContent className="p-0 space-y-4">
                {loading ? (
                    <div className="space-y-3">
                        <Skeleton className="h-6 w-48" />
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-16 w-full" />
                    </div>
                ) : teams.length === 0 ? (
                    <div className="rounded-lg bg-muted/50 border border-border/50 p-4 text-center">
                        <p className="text-sm font-medium">
                            No team assignment
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                            You are not part of any team yet. Your HR
                            administrator assigns employees to teams.
                        </p>
                    </div>
                ) : (
                    <>
                        {currentTeams.length === 0 ? (
                            <div className="rounded-lg bg-muted/50 border border-border/50 p-4 text-center">
                                <p className="text-sm font-medium">
                                    No current team
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                    You are not part of any team right now. Your
                                    team history is shown below.
                                </p>
                            </div>
                        ) : (
                            currentTeams.map((team, index) => (
                                <div
                                    key={team.teamId}
                                    className={
                                        index > 0
                                            ? 'border-t border-border/50 pt-4'
                                            : undefined
                                    }
                                >
                                    <TeamBlock team={team} />
                                </div>
                            ))
                        )}

                        {previousTeams.length > 0 && (
                            <div className="space-y-3 border-t border-border/50 pt-4">
                                <div>
                                    <p className="text-sm font-medium">
                                        Previous Teams
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Teams you were a member of earlier.
                                    </p>
                                </div>
                                {previousTeams.map((team) => (
                                    <PreviousTeamRow
                                        key={`${team.teamId}-${team.memberId}`}
                                        team={team}
                                    />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    );
}
