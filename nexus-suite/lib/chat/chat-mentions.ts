/** Helpers for @mention autocomplete and rendering in group chats. */

export interface MentionParticipant {
    participantId: number;
    participantName: string;
}

export interface ActiveMention {
    /** Index of the '@' character in the message text. */
    start: number;
    /** Text typed after '@' up to the caret. */
    query: string;
}

export interface MentionTextPart {
    type: 'text' | 'mention';
    value: string;
}

/**
 * A mention inserted from the suggestion list. Tracking its position keeps the
 * mention linked to the participant even when the displayed text is shortened
 * (e.g. dropping the last name with backspace).
 */
export interface MentionRange {
    participantId: number;
    participantName: string;
    /** Index of the '@' character in the message text. */
    start: number;
    /** Exclusive end of the mention text, excluding a trailing space. */
    end: number;
}

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function uniqueNames(names: string[]): string[] {
    return [...new Set(names.filter((name) => name && name.trim()))].sort(
        (a, b) => b.length - a.length
    );
}

/** First word of a display name, used as the short mention form. */
export function firstNameOf(name: string): string {
    return name.trim().split(/\s+/)[0] ?? '';
}

/**
 * A mention text (starting with '@') still belongs to a participant while the
 * typed part is a prefix of their full name and at least as long as their first
 * name. This allows '@John Doe' -> '@John' to keep pointing at John Doe.
 */
export function isMentionPrefix(
    text: string,
    participantName: string
): boolean {
    if (!text.startsWith('@')) return false;
    const typed = text.slice(1).trimEnd().toLowerCase();
    if (!typed) return false;
    const full = participantName.trim().toLowerCase();
    const first = firstNameOf(participantName).toLowerCase();
    return typed.length >= first.length && full.startsWith(typed);
}

/**
 * Returns the '@...' token currently being typed before the caret, or null.
 * The '@' must start a word, and a fully typed token (trailing whitespace)
 * no longer triggers suggestions.
 */
export function getActiveMention(
    value: string,
    caret: number
): ActiveMention | null {
    if (caret <= 0) return null;
    const before = value.slice(0, caret);
    const at = before.lastIndexOf('@');
    if (at === -1) return null;
    const preceding = at > 0 ? before[at - 1] : '';
    if (preceding && !/\s/.test(preceding)) return null;
    const query = before.slice(at + 1);
    if (/[\r\n]/.test(query) || /\s$/.test(query) || query.length > 60) {
        return null;
    }
    return { start: at, query };
}

/** Replaces the active '@query' token with '@name ' and returns the new caret. */
export function insertMention(
    value: string,
    mention: ActiveMention,
    caret: number,
    name: string
): { value: string; caret: number } {
    const before = value.slice(0, mention.start);
    const after = value.slice(caret);
    const token = `@${name} `;
    return {
        value: before + token + after,
        caret: before.length + token.length,
    };
}

/** Filters group members by the current query, prefix matches first. */
export function filterMentionCandidates<T extends MentionParticipant>(
    participants: T[],
    query: string,
    limit = 6
): T[] {
    const needle = query.trim().toLowerCase();
    return participants
        .filter((participant) => participant.participantName)
        .filter(
            (participant) =>
                !needle ||
                participant.participantName.toLowerCase().includes(needle)
        )
        .sort((a, b) => {
            const aName = a.participantName.toLowerCase();
            const bName = b.participantName.toLowerCase();
            const aStarts = aName.startsWith(needle) ? 0 : 1;
            const bStarts = bName.startsWith(needle) ? 0 : 1;
            return aStarts - bStarts || aName.localeCompare(bName);
        })
        .slice(0, limit);
}

/** Resolves participant ids for every '@Full Name' present in the text. */
export function findMentionedParticipantIds(
    text: string,
    participants: MentionParticipant[]
): number[] {
    const names = uniqueNames(
        participants.map((participant) => participant.participantName)
    );
    if (!names.length || !text.includes('@')) return [];

    const pattern = new RegExp(
        `(^|\\s)@(${names.map(escapeRegExp).join('|')})(?=\\s|$|[.,!?;:])`,
        'gi'
    );
    const ids = new Set<number>();
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
        const name = match[2].toLowerCase();
        participants
            .filter(
                (participant) =>
                    participant.participantName.toLowerCase() === name
            )
            .forEach((participant) => ids.add(participant.participantId));
    }
    return [...ids];
}

/** Drops ranges that no longer match the current text. */
export function validateMentionRanges(
    text: string,
    ranges: MentionRange[]
): MentionRange[] {
    return ranges.filter(
        (range) =>
            range.start >= 0 &&
            range.end <= text.length &&
            range.end > range.start &&
            isMentionPrefix(
                text.slice(range.start, range.end),
                range.participantName
            )
    );
}

/**
 * Re-anchors tracked mentions after a single contiguous edit, so that trimming
 * a name keeps the mention attached to the same participant until the text
 * stops being a prefix of their name.
 */
export function updateMentionRanges(
    ranges: MentionRange[],
    previousText: string,
    nextText: string
): MentionRange[] {
    if (!ranges.length || previousText === nextText) return ranges;

    const shorter = Math.min(previousText.length, nextText.length);
    let prefix = 0;
    while (prefix < shorter && previousText[prefix] === nextText[prefix]) {
        prefix++;
    }
    let suffix = 0;
    while (
        suffix < shorter - prefix &&
        previousText[previousText.length - 1 - suffix] ===
            nextText[nextText.length - 1 - suffix]
    ) {
        suffix++;
    }

    const removedEnd = previousText.length - suffix;
    const delta = nextText.length - previousText.length;
    const next: MentionRange[] = [];

    for (const range of ranges) {
        // Edit happened entirely before the mention: shift it.
        if (removedEnd <= range.start) {
            next.push({
                ...range,
                start: range.start + delta,
                end: range.end + delta,
            });
            continue;
        }
        // Edit happened entirely after the mention: keep it.
        if (prefix >= range.end) {
            next.push(range);
            continue;
        }
        // Edit touched the mention: keep the surviving, still-valid part.
        const start = Math.min(range.start, prefix);
        const raw = nextText.slice(start, Math.max(start, range.end + delta));
        const text = raw.replace(/\s+$/, '');
        if (text && isMentionPrefix(text, range.participantName)) {
            next.push({ ...range, start, end: start + text.length });
        }
    }

    return next;
}

/** Participant ids referenced by tracked mention ranges. */
export function mentionIdsFromRanges(ranges: MentionRange[]): number[] {
    return [...new Set(ranges.map((range) => range.participantId))];
}

/** Splits text into plain and '@mention' segments for rendering. */
export function splitTextByMentions(
    text: string,
    names: string[]
): MentionTextPart[] {
    const validNames = uniqueNames(names);
    if (!validNames.length || !text.includes('@')) {
        return [{ type: 'text', value: text }];
    }

    const pattern = new RegExp(
        `(^|\\s)@(${validNames.map(escapeRegExp).join('|')})(?=\\s|$|[.,!?;:])`,
        'gi'
    );
    const parts: MentionTextPart[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
        const mentionStart = match.index + match[1].length;
        const mentionEnd = mentionStart + 1 + match[2].length;
        if (mentionStart > lastIndex) {
            parts.push({
                type: 'text',
                value: text.slice(lastIndex, mentionStart),
            });
        }
        parts.push({
            type: 'mention',
            value: text.slice(mentionStart, mentionEnd),
        });
        lastIndex = mentionEnd;
    }
    if (lastIndex < text.length) {
        parts.push({ type: 'text', value: text.slice(lastIndex) });
    }
    return parts;
}

/** Splits text into plain and mention segments using tracked ranges. */
export function splitTextByMentionRanges(
    text: string,
    ranges: MentionRange[]
): MentionTextPart[] {
    const valid = validateMentionRanges(text, ranges)
        .slice()
        .sort((a, b) => a.start - b.start);
    if (!valid.length) return [{ type: 'text', value: text }];

    const parts: MentionTextPart[] = [];
    let cursor = 0;
    for (const range of valid) {
        if (range.start < cursor) continue;
        if (range.start > cursor) {
            parts.push({
                type: 'text',
                value: text.slice(cursor, range.start),
            });
        }
        parts.push({
            type: 'mention',
            value: text.slice(range.start, range.end),
        });
        cursor = range.end;
    }
    if (cursor < text.length) {
        parts.push({ type: 'text', value: text.slice(cursor) });
    }
    return parts;
}

/**
 * Names to highlight in rendered messages. Both the full name and the first
 * name are included so '@John Doe' and '@John' both render as mentions.
 */
export function buildMentionNames(
    participants: MentionParticipant[]
): string[] {
    const names: string[] = [];
    for (const participant of participants) {
        const full = participant.participantName?.trim();
        if (!full) continue;
        names.push(full);
        const first = firstNameOf(full);
        if (first && first !== full) names.push(first);
    }
    return uniqueNames(names);
}

/** True when a rendered '@...' mention refers to one of the given names. */
export function isMentionOf(
    value: string,
    names: Array<string | null | undefined>
): boolean {
    if (!value.startsWith('@')) return false;
    const typed = value.slice(1).trim().toLowerCase();
    return names.some((name) => {
        if (!name) return false;
        const full = name.trim().toLowerCase();
        return typed === full || typed === firstNameOf(name).toLowerCase();
    });
}

/**
 * Finds the participant a rendered '@...' mention points at. Prefers an exact
 * full-name match, then falls back to a first-name match.
 */
export function findMentionParticipant<T extends MentionParticipant>(
    value: string,
    participants: T[]
): T | undefined {
    if (!value.startsWith('@')) return undefined;
    const typed = value.slice(1).trim().toLowerCase();
    if (!typed) return undefined;

    const fullMatch = participants.find(
        (participant) =>
            participant.participantName?.trim().toLowerCase() === typed
    );
    if (fullMatch) return fullMatch;

    return participants.find((participant) => {
        const first = firstNameOf(participant.participantName ?? '');
        return first.length > 0 && first.toLowerCase() === typed;
    });
}
