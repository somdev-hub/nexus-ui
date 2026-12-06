'use client';

import { cn } from '@/lib/utils';
import type { ChatConversationParticipant } from '@/types/chat';
import { ParticipantHoverCard } from './ParticipantHoverCard';

interface MentionChipProps {
    /** Rendered mention text, e.g. '@John' or '@John Doe'. */
    label: string;
    participant?: ChatConversationParticipant;
    /** True when the current user is the one being mentioned. */
    isOwnMention: boolean;
    /** True when the chip sits inside the blue (own) message bubble. */
    onPrimary: boolean;
    /** Org of the person viewing the chat, used to flag external members. */
    currentOrgId: number | null;
    getOrgBadgeColor: (orgType?: string) => string;
}

/**
 * A highlighted '@mention'. Mentions of the current user are rendered as a
 * plain chip; other mentions reveal the participant card on hover.
 */
export function MentionChip({
    label,
    participant,
    isOwnMention,
    onPrimary,
    currentOrgId,
    getOrgBadgeColor,
}: MentionChipProps) {
    const chipClassName = cn(
        'font-semibold rounded px-0.5',
        isOwnMention
            ? onPrimary
                ? 'bg-red-500 text-white'
                : 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300'
            : onPrimary
              ? 'bg-white/25 text-white'
              : 'bg-primary/10 text-primary'
    );

    if (!participant || isOwnMention) {
        return <span className={chipClassName}>{label}</span>;
    }

    return (
        <ParticipantHoverCard
            participant={participant}
            currentOrgId={currentOrgId}
            getOrgBadgeColor={getOrgBadgeColor}
            side="top"
            triggerClassName="align-baseline"
        >
            <span className={chipClassName}>{label}</span>
        </ParticipantHoverCard>
    );
}
