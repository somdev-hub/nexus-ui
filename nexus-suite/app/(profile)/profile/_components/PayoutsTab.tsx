'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Download, Receipt } from 'lucide-react';
import { IconDotsVertical } from '@tabler/icons-react';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { TabsContent } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CentralizedDataTable } from '@/components/centralized-data-table';
import { useTables, DEFAULT_TABLE_PAGE_SIZE } from '@/hooks/use-tables';
import { TableSkeleton } from '@/components/ui/table-skeleton';
import { formatMoney } from '@/lib/currency';
import type { UserProfile } from '@/services/user-profile-service';
import {
    getEmployeePayouts,
    type EmployeePayout,
    type PayoutPaymentStatus,
} from '@/services/payouts-service';
import { has, invalidate, loadOnce, peek } from '@/services/page-cache';

type PayoutsTabProps = {
    profile: UserProfile;
    showFinancialFigures: boolean;
};

const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];

function formatPeriod(payout: EmployeePayout): string {
    const monthIndex =
        payout.monthNumber != null
            ? payout.monthNumber - 1
            : MONTH_NAMES.findIndex(
                  (m) => m.toUpperCase() === (payout.month || '').toUpperCase()
              );
    const monthLabel =
        monthIndex >= 0 && monthIndex < 12
            ? MONTH_NAMES[monthIndex]
            : payout.month
              ? payout.month.charAt(0) + payout.month.slice(1).toLowerCase()
              : '—';
    return `${monthLabel} ${payout.year ?? ''}`.trim();
}

function periodSortValue(payout: EmployeePayout): number {
    const month =
        payout.monthNumber ??
        MONTH_NAMES.findIndex(
            (m) => m.toUpperCase() === (payout.month || '').toUpperCase()
        ) + 1;
    return (payout.year ?? 0) * 12 + (month > 0 ? month : 0);
}

function formatDate(value?: string | null): string {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString();
}

function statusVariant(
    status?: PayoutPaymentStatus
): 'success' | 'destructive' | 'secondary' | 'outline' {
    switch (status) {
        case 'COMPLETED':
            return 'success';
        case 'FAILED':
        case 'CANCELLED':
            return 'destructive';
        case 'PENDING':
            return 'secondary';
        default:
            return 'outline';
    }
}

function statusLabel(status?: PayoutPaymentStatus): string {
    if (!status) return 'NOT_PROCESSED';
    return status.replace(/_/g, ' ');
}

function paySlipFileName(payout: EmployeePayout): string {
    return (
        payout.salarySlip?.documentName ||
        `Payslip_${payout.month ?? ''}_${payout.year ?? ''}_${payout.employeeId ?? ''}.pdf`
    );
}

export function PayoutsTab({ profile, showFinancialFigures }: PayoutsTabProps) {
    const currency = profile.defaultCurrency || 'USD';
    const employeeId = profile.id;
    const cacheKey = employeeId ? `profile:payouts:${employeeId}` : null;

    // Seed from the page cache so remounting the tab never flashes a skeleton.
    const [payouts, setPayouts] = useState<EmployeePayout[]>(() =>
        cacheKey ? (peek<EmployeePayout[]>(cacheKey) ?? []) : []
    );
    const [loading, setLoading] = useState(() =>
        cacheKey ? !has(cacheKey) : true
    );
    const [error, setError] = useState<string | null>(null);

    // Network-fetches only on the first mount; tab switches reuse the cache.
    const load = useCallback(
        async (forceRefresh = false) => {
            if (!cacheKey) return;

            if (!forceRefresh && has(cacheKey)) {
                setLoading(false);
                return;
            }
            if (forceRefresh) invalidate(cacheKey);

            setLoading(true);
            try {
                const data = await loadOnce(cacheKey, () =>
                    getEmployeePayouts(employeeId)
                );
                setPayouts(data);
                setError(null);
            } catch (err) {
                console.error('Failed to load payouts:', err);
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Failed to load payouts. Please try again.'
                );
                setPayouts([]);
            } finally {
                setLoading(false);
            }
        },
        [cacheKey, employeeId]
    );

    useEffect(() => {
        // Defer so setState inside `load` is not synchronous within the effect.
        queueMicrotask(() => void load());
    }, [load]);
    const payoutColumns = useMemo<ColumnDef<EmployeePayout>[]>(
        () => [
            {
                id: 'period',
                header: 'Payout period',
                accessorFn: (row) => periodSortValue(row),
                cell: ({ row }) => (
                    <div className="flex items-center gap-2 font-medium">
                        <Receipt className="h-4 w-4 text-muted-foreground" />
                        {formatPeriod(row.original)}
                    </div>
                ),
            },
            {
                id: 'netPay',
                header: 'Payout (Net)',
                accessorFn: (row) => row.netPay ?? 0,
                cell: ({ row }) => (
                    <span className="font-semibold text-green-600">
                        {showFinancialFigures
                            ? formatMoney(row.original.netPay ?? 0, currency)
                            : '***'}
                    </span>
                ),
            },
            {
                id: 'grossPay',
                header: 'Gross pay',
                accessorFn: (row) => row.grossPay ?? 0,
                cell: ({ row }) =>
                    showFinancialFigures
                        ? formatMoney(row.original.grossPay ?? 0, currency)
                        : '***',
            },
            {
                id: 'totalBonuses',
                header: 'Bonuses',
                accessorFn: (row) => row.totalBonuses ?? 0,
                cell: ({ row }) =>
                    showFinancialFigures
                        ? formatMoney(row.original.totalBonuses ?? 0, currency)
                        : '***',
            },
            {
                id: 'totalDeductions',
                header: 'Deductions',
                accessorFn: (row) => row.totalDeductions ?? 0,
                cell: ({ row }) => (
                    <span className="text-red-600">
                        {showFinancialFigures
                            ? formatMoney(
                                  row.original.totalDeductions ?? 0,
                                  currency
                              )
                            : '***'}
                    </span>
                ),
            },
            {
                id: 'paymentStatus',
                header: 'Status',
                accessorFn: (row) => row.paymentStatus ?? 'NOT_PROCESSED',
                cell: ({ row }) => (
                    <Badge variant={statusVariant(row.original.paymentStatus)}>
                        {statusLabel(row.original.paymentStatus)}
                    </Badge>
                ),
            },
            {
                id: 'paidOn',
                header: 'Paid on',
                accessorFn: (row) => row.paidOn ?? '',
                cell: ({ row }) => formatDate(row.original.paidOn),
            },
            {
                id: 'actions',
                header: 'Actions',
                cell: ({ row }) => {
                    const payout = row.original;
                    const slipUrl = payout.salarySlip?.documentUrl;
                    return (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="data-[state=open]:bg-muted text-muted-foreground flex size-8"
                                >
                                    <IconDotsVertical />
                                    <span className="sr-only">Open menu</span>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                                {slipUrl ? (
                                    <DropdownMenuItem asChild>
                                        <a
                                            href={slipUrl}
                                            download={paySlipFileName(payout)}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            <Download className="mr-2 h-4 w-4" />
                                            Download pay slip
                                        </a>
                                    </DropdownMenuItem>
                                ) : (
                                    <DropdownMenuItem disabled>
                                        <Download className="mr-2 h-4 w-4" />
                                        Pay slip unavailable
                                    </DropdownMenuItem>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    );
                },
            },
        ],
        [currency, showFinancialFigures]
    );

    // Hooks must be called before any early returns
    const payoutsTable = useTables<EmployeePayout>({
        data: payouts,
        columns: payoutColumns,
        pageSize: DEFAULT_TABLE_PAGE_SIZE,
        getRowId: (row, index) => String(row.payrollId ?? index),
    });

    const handleRetry = useCallback(() => {
        setError(null);
        void load(true);
    }, [load]);

    const stats = useMemo(() => {
        const completed = payouts.filter(
            (p) => p.paymentStatus === 'COMPLETED'
        );
        const totalPaid = completed.reduce(
            (sum, p) => sum + (p.netPay ?? 0),
            0
        );
        const latest = payouts[0];
        return {
            count: payouts.length,
            paidCount: completed.length,
            totalPaid,
            latest,
        };
    }, [payouts]);

    return (
        <TabsContent value="payouts" className="mt-6 space-y-6">
            {/* Summary cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="p-4 gap-2">
                    <CardHeader className="p-0">
                        <CardTitle>Total payouts</CardTitle>
                        <CardDescription>
                            Monthly payouts received so far.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        {loading ? (
                            <Skeleton className="h-8 w-16" />
                        ) : (
                            <p className="text-2xl font-bold">
                                {showFinancialFigures ? stats.count : '***'}
                            </p>
                        )}
                    </CardContent>
                </Card>
                <Card className="p-4 gap-2">
                    <CardHeader className="p-0">
                        <CardTitle>Total paid</CardTitle>
                        <CardDescription>
                            Sum of net payouts marked completed.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        {loading ? (
                            <Skeleton className="h-8 w-24" />
                        ) : (
                            <p className="text-2xl font-bold text-green-600">
                                {showFinancialFigures
                                    ? formatMoney(stats.totalPaid, currency)
                                    : '***'}
                            </p>
                        )}
                    </CardContent>
                </Card>
                <Card className="p-4 gap-2">
                    <CardHeader className="p-0">
                        <CardTitle>Latest payout</CardTitle>
                        <CardDescription>
                            Most recent payout to you.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        {loading ? (
                            <Skeleton className="h-8 w-24" />
                        ) : stats.latest ? (
                            <>
                                <p className="text-2xl font-bold">
                                    {showFinancialFigures
                                        ? formatMoney(
                                              stats.latest.netPay ?? 0,
                                              currency
                                          )
                                        : '***'}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {formatPeriod(stats.latest)}
                                </p>
                            </>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                No payouts yet
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>

            <Card className="p-4 gap-2">
                <CardHeader className="p-0">
                    <CardTitle>Payouts</CardTitle>
                    <CardDescription>
                        All your monthly payouts. Download your pay slip for any
                        completed payout.
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    {loading ? (
                        <TableSkeleton rows={6} />
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center py-10 text-center">
                            <p className="text-sm text-muted-foreground">
                                {error}
                            </p>
                            <Button
                                variant="outline"
                                size="sm"
                                className="mt-4"
                                onClick={handleRetry}
                            >
                                Retry
                            </Button>
                        </div>
                    ) : (
                        <CentralizedDataTable
                            table={payoutsTable}
                            emptyMessage="No payouts found yet."
                        />
                    )}
                </CardContent>
            </Card>
        </TabsContent>
    );
}
