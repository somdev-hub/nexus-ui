export interface CalendarActivity {
    id: string;
    /** Activity kind, e.g. 'pickup', 'order', 'purchase', 'invoice' */
    kind: string;
    title: string;
    /** ISO datetime string */
    start: string;
    /** ISO datetime string (optional, for ranged activities) */
    end?: string;
    allDay?: boolean;
    status?: string;
    shipmentId?: number;
    shipmentNumber?: string;
    description?: string;
    location?: string;
    /** Deep link to the owning portal page */
    href?: string;
}

export interface CalendarKindMeta {
    value: string;
    label: string;
}
