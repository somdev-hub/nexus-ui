'use client';

import { CentralizedDataTable } from '@/components/centralized-data-table';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { useTables } from '@/hooks/use-tables';
import { useToast } from '@/hooks/use-toast';
import { useOrgId, useUserId } from '@/hooks/use-user-metadata';
import {
    getHrRequests,
    takeHrRequestAction,
} from '@/services/hr-request-service';
import { has, invalidate, loadOnce, peek } from '@/services/page-cache';
import type { HrRequestItem, HrRequestsResponse } from '@/types/hr-request';
import { IconDotsVertical } from '@tabler/icons-react';
import type { ColumnDef } from '@tanstack/react-table';
import { Ban, Copy, Eye } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { HrRequestDialog } from './HrRequestDialog';
import {
    formatDate,
    formatDateTime,
    humanizeEnum,
} from '../../../../lib/profile/profile-utils';

const statusBadgeVariant = (status: string) => {
    switch (status) {
        case 'OPEN':
            return 'default';
        case 'SCRUTINY':
            return 'secondary';
        case 'APPROVED':
            return 'success';
        case 'REJECTED':
            return 'destructive';
        case 'CLOSED':
            return 'outline';
        default:
            return 'secondary';
    }
};

/**
 * The HR service stores resolution remarks URL-encoded
 * (e.g. `Please%20apply%20for%20some%20other%20date`).
 */
const decodeRemarks = (value?: string | null): string => {
    if (!value) return '';
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
};

function DetailRow({
    label,
    value,
}: {
    label: string;
    value: React.ReactNode;
}) {
    return (
        <div className="flex flex-col gap-0.5">
            <span className="text-xs uppercase tracking-wide text-muted-foreground">
                {label}
            </span>
            <span className="text-sm wrap-break-word">
                {value === undefined || value === null || value === ''
                    ? '—'
                    : value}
            </span>
        </div>
    );
}

export function HrRequestsTab() {
    const { toast } = useToast();
    const orgId = useOrgId();
    const userId = useUserId();
    const cacheKey = orgId ? `profile:hr-requests:${orgId}` : null;

    // Seed from the page cache so remounting the tab never flashes a skeleton.
    const cached = cacheKey ? peek<HrRequestsResponse>(cacheKey) : undefined;
    const [requests, setRequests] = useState<HrRequestItem[]>(
        cached?.content ?? []
    );
    const [total, setTotal] = useState(cached?.totalElements ?? 0);
    const [loading, setLoading] = useState(() =>
        cacheKey ? !has(cacheKey) : true
    );
    const [detailsRequest, setDetailsRequest] = useState<HrRequestItem | null>(
        null
    );
    const [revokeRequest, setRevokeRequest] = useState<HrRequestItem | null>(
        null
    );
    const [revoking, setRevoking] = useState(false);

    // Network-fetches only on the first mount; tab switches reuse the cache.
    // Mutations (create/revoke) explicitly refresh it.
    const loadRequests = useCallback(
        async (forceRefresh = false) => {
            if (!orgId || !cacheKey) return;

            if (!forceRefresh && has(cacheKey)) {
                setLoading(false);
                return;
            }
            if (forceRefresh) invalidate(cacheKey);

            setLoading(true);
            try {
                const data = await loadOnce(cacheKey, () =>
                    getHrRequests({
                        orgId,
                        page: 0,
                        offset: 10,
                    })
                );
                setRequests(data.content ?? []);
                setTotal(data.totalElements ?? 0);
            } catch (e: unknown) {
                toast({
                    title: 'Failed to load HR requests',
                    description:
                        e instanceof Error
                            ? e.message
                            : 'Please try again later.',
                    variant: 'destructive',
                });
            } finally {
                setLoading(false);
            }
        },
        [cacheKey, orgId, toast]
    );

    useEffect(() => {
        // Defer so setState inside `loadRequests` is not synchronous within the effect.
        queueMicrotask(() => void loadRequests());
    }, [loadRequests]);
    const handleRevoke = async () => {
        if (!revokeRequest) return;

        setRevoking(true);
        try {
            const message = await takeHrRequestAction(
                revokeRequest.requestId,
                'CLOSED',
                'Withdrawn by employee from profile'
            );
            toast({
                title: 'Request revoked',
                description: message,
            });
            setRevokeRequest(null);
            await loadRequests(true);
        } catch {
            toast({
                title: 'Failed to revoke request',
                description:
                    'The request could not be revoked. Please try again in a moment.',
                variant: 'destructive',
            });
        } finally {
            setRevoking(false);
        }
    };

    const copyRequestId = async (requestId: number) => {
        try {
            await navigator.clipboard.writeText(String(requestId));
            toast({
                title: 'Request ID copied',
                description: `#${requestId} copied to clipboard.`,
            });
        } catch {
            toast({
                title: 'Could not copy request ID',
                description: `The request ID is ${requestId}.`,
                variant: 'destructive',
            });
        }
    };

    const columns: ColumnDef<HrRequestItem>[] = [
        {
            id: 'requestType',
            header: 'Request Type',
            accessorFn: (row) => humanizeEnum(row.requestType),
            cell: ({ row }) => (
                <div>{humanizeEnum(row.original.requestType)}</div>
            ),
        },
        {
            id: 'status',
            header: 'Status',
            accessorFn: (row) => row.status,
            cell: ({ row }) => (
                <Badge variant={statusBadgeVariant(row.original.status)}>
                    {humanizeEnum(row.original.status)}
                </Badge>
            ),
        },
        {
            id: 'appliedOn',
            header: 'Applied On',
            accessorFn: (row) => row.appliedOn,
            cell: ({ row }) => (
                <div className="whitespace-nowrap">
                    {formatDateTime(row.original.appliedOn)}
                </div>
            ),
        },
        {
            id: 'fromDate',
            header: 'From Date',
            accessorFn: (row) => row.fromDate ?? '',
            cell: ({ row }) => (
                <div className="whitespace-nowrap">
                    {formatDate(row.original.fromDate)}
                </div>
            ),
        },
        {
            id: 'toDate',
            header: 'To Date',
            accessorFn: (row) => row.toDate ?? '',
            cell: ({ row }) => (
                <div className="whitespace-nowrap">
                    {formatDate(row.original.toDate)}
                </div>
            ),
        },
        {
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => {
                const request = row.original;
                const isOwn =
                    userId !== undefined && String(request.empId) === userId;
                const canRevoke =
                    isOwn &&
                    (request.status === 'OPEN' ||
                        request.status === 'SCRUTINY');

                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="flex size-8 text-muted-foreground data-[state=open]:bg-muted"
                            >
                                <IconDotsVertical />
                                <span className="sr-only">Open menu</span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem
                                onClick={() => setDetailsRequest(request)}
                            >
                                <Eye className="mr-2 h-4 w-4" />
                                View details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={() =>
                                    void copyRequestId(request.requestId)
                                }
                            >
                                <Copy className="mr-2 h-4 w-4" />
                                Copy request ID
                            </DropdownMenuItem>
                            {canRevoke && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        variant="destructive"
                                        onClick={() =>
                                            setRevokeRequest(request)
                                        }
                                    >
                                        <Ban className="mr-2 h-4 w-4" />
                                        Revoke request
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                );
            },
        },
    ];

    const table = useTables<HrRequestItem>({
        data: requests,
        columns,
        getRowId: (row) => String(row.requestId),
    });

    const detailsLeaveType = detailsRequest
        ? humanizeEnum(detailsRequest.leaveType)
        : '—';

    return (
        <div className="space-y-6 mt-4">
            <div className="grid gap-4 md:grid-cols-3">
                <Card className="p-4 gap-2">
                    <CardHeader className="p-0">
                        <CardTitle className="text-sm">
                            Total Requests
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="text-2xl font-bold">{total}</div>
                    </CardContent>
                </Card>
                <Card className="p-4 gap-2">
                    <CardHeader className="p-0">
                        <CardTitle className="text-sm">Open Requests</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="text-2xl font-bold">
                            {requests.filter((r) => r.status === 'OPEN').length}
                        </div>
                    </CardContent>
                </Card>
                <Card className="p-4 gap-2">
                    <CardHeader className="p-0">
                        <CardTitle className="text-sm">Approved</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="text-2xl font-bold text-green-600">
                            {
                                requests.filter((r) => r.status === 'APPROVED')
                                    .length
                            }
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card className="p-4 gap-2">
                <CardHeader className="p-0 flex justify-between w-full items-center">
                    <div>
                        <CardTitle>Your Requests</CardTitle>
                        <CardDescription>
                            HR requests raised by you.
                        </CardDescription>
                    </div>
                    <HrRequestDialog
                        onSubmitted={() => void loadRequests(true)}
                    />
                </CardHeader>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="space-y-2">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    ) : (
                        <CentralizedDataTable
                            table={table}
                            emptyMessage="No HR requests found"
                        />
                    )}
                </CardContent>
            </Card>

            <Dialog
                open={detailsRequest !== null}
                onOpenChange={(open) => {
                    if (!open) setDetailsRequest(null);
                }}
            >
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            HR Request #{detailsRequest?.requestId}
                        </DialogTitle>
                        <DialogDescription>
                            Details of the request you submitted.
                        </DialogDescription>
                    </DialogHeader>

                    {detailsRequest && (
                        <div className="grid gap-4 sm:grid-cols-2">
                            <DetailRow
                                label="Request type"
                                value={humanizeEnum(detailsRequest.requestType)}
                            />
                            <DetailRow
                                label="Status"
                                value={
                                    <Badge
                                        variant={statusBadgeVariant(
                                            detailsRequest.status
                                        )}
                                    >
                                        {humanizeEnum(detailsRequest.status)}
                                    </Badge>
                                }
                            />
                            <DetailRow
                                label="Applied on"
                                value={formatDateTime(detailsRequest.appliedOn)}
                            />
                            <DetailRow
                                label="From date"
                                value={formatDate(detailsRequest.fromDate)}
                            />
                            <DetailRow
                                label="To date"
                                value={formatDate(detailsRequest.toDate)}
                            />
                            <DetailRow
                                label="Leave type"
                                value={detailsLeaveType}
                            />
                            {detailsRequest.leaveBalanceUsed !== undefined && (
                                <DetailRow
                                    label="Days used"
                                    value={detailsRequest.leaveBalanceUsed}
                                />
                            )}
                            {detailsRequest.halfDay !== undefined &&
                                detailsRequest.halfDay !== null && (
                                    <DetailRow
                                        label="Half day"
                                        value={
                                            detailsRequest.halfDay
                                                ? 'Yes'
                                                : 'No'
                                        }
                                    />
                                )}
                            {(detailsRequest.checkInHours ||
                                detailsRequest.checkOutHours) && (
                                <>
                                    <DetailRow
                                        label="Check-in"
                                        value={detailsRequest.checkInHours}
                                    />
                                    <DetailRow
                                        label="Check-out"
                                        value={detailsRequest.checkOutHours}
                                    />
                                </>
                            )}
                            <div className="sm:col-span-2">
                                <DetailRow
                                    label="Remarks"
                                    value={detailsRequest.remarks}
                                />
                            </div>
                            {(detailsRequest.resolutionRemarks ||
                                detailsRequest.resolvedOn) && (
                                <div className="sm:col-span-2 space-y-4 rounded-lg border bg-muted/30 p-4">
                                    <DetailRow
                                        label="Resolution remarks"
                                        value={decodeRemarks(
                                            detailsRequest.resolutionRemarks
                                        )}
                                    />
                                    <DetailRow
                                        label="Resolved on"
                                        value={formatDateTime(
                                            detailsRequest.resolvedOn ??
                                                undefined
                                        )}
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <AlertDialog
                open={revokeRequest !== null}
                onOpenChange={(open) => {
                    if (!open && !revoking) setRevokeRequest(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Revoke this request?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Request #{revokeRequest?.requestId} (
                            {revokeRequest
                                ? humanizeEnum(revokeRequest.requestType)
                                : ''}
                            ) will be withdrawn and marked as closed. This
                            cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={revoking}>
                            Keep request
                        </AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            disabled={revoking}
                            onClick={(event) => {
                                event.preventDefault();
                                void handleRevoke();
                            }}
                        >
                            {revoking ? 'Revoking…' : 'Revoke request'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
