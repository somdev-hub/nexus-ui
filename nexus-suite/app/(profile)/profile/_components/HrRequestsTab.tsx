'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type { ColumnDef } from '@tanstack/react-table';
import { useTables } from '@/hooks/use-tables';
import { CentralizedDataTable } from '@/components/centralized-data-table';
import {
    getHrRequests,
    getTodayHrRequests,
} from '@/lib/services/hr-request-service';
import type { HrRequestItem, HrRequestsResponse, RequestType } from '@/types/hr-request';
import { useToast } from '@/hooks/use-toast';
import { useOrgId } from '@/hooks/use-user-metadata';
import { HrRequestDialog } from './HrRequestDialog';

const formatLabel = (value: string) =>
    value
        .split('_')
        .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
        .join(' ');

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

export function HrRequestsTab() {
    const { toast } = useToast();
    const orgId = useOrgId();
    const [requests, setRequests] = useState<HrRequestItem[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!orgId) return;

        (async () => {
            try {
                const data: HrRequestsResponse = await getHrRequests({
                    orgId,
                    page: 0,
                    offset: 10,
                });
                setRequests(data.content ?? []);
                setTotal(data.totalElements ?? 0);
            } catch (e: unknown) {
                toast({
                    title: 'Failed to load HR requests',
                    description: e instanceof Error ? e.message : 'Please try again later.',
                    variant: 'destructive',
                });
            } finally {
                setLoading(false);
            }
        })();
    }, [orgId, toast]);

    const columns: ColumnDef<HrRequestItem>[] = [
        {
            id: 'requestType',
            header: 'Request Type',
            accessorFn: (row) => formatLabel(row.requestType),
            cell: ({ row }) => <div>{formatLabel(row.original.requestType)}</div>,
        },
        {
            id: 'status',
            header: 'Status',
            accessorFn: (row) => row.status,
            cell: ({ row }) => (
                <Badge variant={statusBadgeVariant(row.original.status)}>
                    {formatLabel(row.original.status)}
                </Badge>
            ),
        },
        {
            id: 'appliedOn',
            header: 'Applied On',
            accessorFn: (row) => row.appliedOn,
            cell: ({ row }) => <div>{row.original.appliedOn}</div>,
        },
        {
            id: 'fromDate',
            header: 'From Date',
            accessorFn: (row) => row.fromDate ?? '-',
            cell: ({ row }) => <div>{row.original.fromDate ?? '-'}</div>,
        },
        {
            id: 'toDate',
            header: 'To Date',
            accessorFn: (row) => row.toDate ?? '-',
            cell: ({ row }) => <div>{row.original.toDate ?? '-'}</div>,
        },
        {
            id: 'remarks',
            header: 'Remarks',
            accessorFn: (row) => row.remarks,
            cell: ({ row }) => <div>{row.original.remarks}</div>,
        },
        {
            id: 'actions',
            header: 'Actions',
            cell: () => <div className="text-muted-foreground">-</div>,
        },
    ];

    const table = useTables<HrRequestItem>({
        data: requests,
        columns,
        getRowId: (row) => String(row.requestId),
    });

    return (
        <div className="space-y-6 mt-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h2 className="text-xl font-semibold">HR Requests</h2>
                    <p className="text-sm text-muted-foreground">
                        View and manage your HR requests.
                    </p>
                </div>
                <HrRequestDialog />
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <Card className="p-4 gap-2">
                    <CardHeader className="p-0">
                        <CardTitle className="text-sm">Total Requests</CardTitle>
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
                            {requests.filter((r) => r.status === 'APPROVED').length}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card className="p-4 gap-2">
                <CardHeader className="p-0">
                    <CardTitle>Your Requests</CardTitle>
                    <CardDescription>
                        HR requests raised by you.
                    </CardDescription>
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
        </div>
    );
}
