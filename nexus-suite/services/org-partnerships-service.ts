import apiClient from '@/lib/api-client/api-client';
import type { PaginatedResponse } from '@/types/paginated-response';
import type {
    OrgPartnership,
    PartnershipEditPayload,
} from '@/types/org-partnerships';

export type { OrgPartnership, PartnershipEditPayload } from '@/types/org-partnerships';

// ─────────────────────────────────────────────────────────────
// Org partnerships (supplier/logistics view): partnerships where the
// caller's org is on EITHER side (primary or secondary).
// Backend: Core GET /core/partnerships/mine via IAM passthroughs.
// Response shape is Core PartnershipDto (primaryOrg/secondaryOrg ids,
// partnershipTerm, status, dates) — NOT the retailer Partnership type.
// ─────────────────────────────────────────────────────────────

function toOrgPartnership(raw: unknown): OrgPartnership {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
        throw new TypeError('Expected partnership response to be an object');
    }
    const record = raw as Record<string, unknown>;
    return {
        ...record,
        partnershipId:
            asNumber(record.partnershipId) ?? asNumber(record.id) ?? 0,
        primaryOrgId:
            asNumber(record.primaryOrg) ?? asNumber(record.primaryOrgId),
        secondaryOrgId:
            asNumber(record.secondaryOrg) ?? asNumber(record.secondaryOrgId),
        primaryOrgName: asString(record.primaryOrgName),
        secondaryOrgName: asString(record.secondaryOrgName),
        term:
            asString(record.partnershipTerm) ??
            asString(record.term) ??
            asString(record.title) ??
            '',
        discountRate: asNumber(record.discountRate),
        status: asString(record.status) ?? '',
        startDate: asString(record.startDate) ?? '',
        endDate: asString(record.endDate),
        agreementDocumentId: asNumber(record.agreementDocumentId),
        invitationId: asNumber(record.invitationId),
    };
}

function asNumber(value: unknown): number | undefined {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() !== '') {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : undefined;
    }
    return undefined;
}

function asString(value: unknown): string | undefined {
    return typeof value === 'string' ? value : undefined;
}

/** Counterparty org id relative to `ownOrgId`. */
export function counterpartyOf(
    partnership: OrgPartnership,
    ownOrgId?: number | string | null
): number | undefined {
    const own = Number(ownOrgId);
    if (Number.isFinite(own)) {
        if (
            partnership.primaryOrgId !== undefined &&
            Number(partnership.primaryOrgId) !== own
        )
            return Number(partnership.primaryOrgId);
        if (
            partnership.secondaryOrgId !== undefined &&
            Number(partnership.secondaryOrgId) !== own
        )
            return Number(partnership.secondaryOrgId);
    }
    return partnership.secondaryOrgId ?? partnership.primaryOrgId ?? undefined;
}

/** Display label for the counterparty: name when known, else Org #id. */
export function counterpartyLabelOf(
    partnership: OrgPartnership,
    ownOrgId?: number | string | null
): string {
    const own = Number(ownOrgId);
    let id = counterpartyOf(partnership, ownOrgId);
    let name: string | undefined;
    if (
        Number.isFinite(own) &&
        partnership.primaryOrgId !== undefined &&
        Number(partnership.primaryOrgId) !== own
    ) {
        name = partnership.primaryOrgName;
    } else if (
        Number.isFinite(own) &&
        partnership.secondaryOrgId !== undefined &&
        Number(partnership.secondaryOrgId) !== own
    ) {
        name = partnership.secondaryOrgName;
    } else {
        name = partnership.secondaryOrgName ?? partnership.primaryOrgName;
        id =
            id ??
            partnership.secondaryOrgId ??
            partnership.primaryOrgId ??
            undefined;
    }
    if (name) return id !== undefined ? `${name} (#${id})` : name;
    return id !== undefined ? `Org #${id}` : '—';
}

async function getOrgPartnerships(
    basePath: string
): Promise<PaginatedResponse<OrgPartnership>> {
    const response = await apiClient.get<unknown>(
        `${basePath}/all?pageNo=0&pageOffset=20`
    );
    const data: unknown = response.data;
    const objectData =
        typeof data === 'object' && data !== null
            ? (data as Partial<PaginatedResponse<unknown>>)
            : undefined;
    const content: unknown[] = Array.isArray(data)
        ? data
        : (objectData?.content ?? []);
    const partnerships = content
        .map(toOrgPartnership);
    return {
        content: partnerships,
        pageNo: 0,
        pageOffset: partnerships.length,
        totalElements: Array.isArray(data)
            ? partnerships.length
            : (objectData?.totalElements ?? partnerships.length),
        totalPages: 1,
        last: true,
        first: true,
        empty: partnerships.length === 0,
        numberOfElements: partnerships.length,
        size: partnerships.length,
        sort: { sorted: false, unsorted: true, empty: true },
    };
}

export function getSupplierPartnerships(): Promise<
    PaginatedResponse<OrgPartnership>
> {
    return getOrgPartnerships('/iam/core/supplier/partnerships');
}

export function getLogisticsPartnerships(): Promise<
    PaginatedResponse<OrgPartnership>
> {
    return getOrgPartnerships('/iam/core/logistics/partnerships');
}

async function updateOrgPartnership(
    basePath: string,
    partnershipId: number,
    data: PartnershipEditPayload
): Promise<OrgPartnership> {
    const response = await apiClient.put<unknown>(
        `${basePath}/${partnershipId}/update`,
        data
    );
    return toOrgPartnership(response.data);
}

export function updateSupplierPartnership(
    partnershipId: number,
    data: PartnershipEditPayload
): Promise<OrgPartnership> {
    return updateOrgPartnership(
        '/iam/core/supplier/partnerships',
        partnershipId,
        data
    );
}

export function updateLogisticsPartnership(
    partnershipId: number,
    data: PartnershipEditPayload
): Promise<OrgPartnership> {
    return updateOrgPartnership(
        '/iam/core/logistics/partnerships',
        partnershipId,
        data
    );
}

async function updateOrgPartnershipStatus(
    basePath: string,
    partnershipId: number,
    status: string
): Promise<OrgPartnership> {
    const response = await apiClient.post<unknown>(
        `${basePath}/${partnershipId}/status`,
        { status }
    );
    return toOrgPartnership(response.data);
}

export function updateSupplierPartnershipStatus(
    partnershipId: number,
    status: string
): Promise<OrgPartnership> {
    return updateOrgPartnershipStatus(
        '/iam/core/supplier/partnerships',
        partnershipId,
        status
    );
}

export function updateLogisticsPartnershipStatus(
    partnershipId: number,
    status: string
): Promise<OrgPartnership> {
    return updateOrgPartnershipStatus(
        '/iam/core/logistics/partnerships',
        partnershipId,
        status
    );
}
