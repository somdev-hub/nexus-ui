/** Helpers for grouping chat messages by calendar day. */

function startOfDay(date: Date): Date {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
}

/** true when both dates fall on the same calendar day (local time). */
export function isSameDay(a: Date, b: Date): boolean {
    return (
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate()
    );
}

/**
 * Human-friendly label for a chat date separator.
 * Today / Yesterday / weekday name (last week) / "Nov 27" / "Nov 27, 2025".
 */
export function formatChatDateLabel(
    value: string | Date,
    now: Date = new Date()
): string {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';

    const day = startOfDay(date);
    const today = startOfDay(now);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    if (isSameDay(day, today)) return 'Today';
    if (isSameDay(day, yesterday)) return 'Yesterday';

    const diffDays = Math.round(
        (today.getTime() - day.getTime()) / 86_400_000
    );
    if (diffDays > 1 && diffDays < 7) {
        return day.toLocaleDateString([], { weekday: 'long' });
    }
    if (day.getFullYear() === today.getFullYear()) {
        return day.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
    return day.toLocaleDateString([], {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}
