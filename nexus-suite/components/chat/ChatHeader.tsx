'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useUserMetadata } from '@/hooks/use-user-metadata';
import { cn } from '@/lib/utils';
import { useChatActions, useChatStore, useChatUI } from '@/store/chatStore';
import type { ChatConversationParticipant } from '@/types/chat';
import { Users, X } from 'lucide-react';
import { ChatOptionsMenu } from './ChatOptionsMenu';

export function ChatHeader() {
    const { userId: userIdStr, orgId: orgIdStr } = useUserMetadata();
    const userId = userIdStr ? Number(userIdStr) : null;
    const orgId = orgIdStr ? Number(orgIdStr) : null;
    const selectedConvDetails = useChatStore((s) => s.selectedConvDetails);
    const selectedConvId = useChatStore((s) => s.selectedConvId);
    // Derive muted state from the conversations list (reliably updated on mute/unmute)
    const isConversationMuted = useChatStore((s) => {
        const conv = s.conversations.find(
            (c) => c.chatConversationId === s.selectedConvId
        );
        return conv?.isMuted === true;
    });
    // Derive blocked state from the conversations list
    const isConversationBlocked = useChatStore((s) => {
        const conv = s.conversations.find(
            (c) => c.chatConversationId === s.selectedConvId
        );
        return conv?.isBlocked === true;
    });
    const selectedConv = useChatStore((s) => {
        const convs = s.conversations;
        return (
            convs.find((c) => c.chatConversationId === s.selectedConvId) ?? null
        );
    });
    const ui = useChatUI();
    const actions = useChatActions();

    const displayName =
        selectedConvDetails?.chatConversationName ||
        selectedConv?.chatConversationName ||
        selectedConv?.otherParticipantName ||
        'Conversation';
    const avatarUrl =
        selectedConvDetails?.chatConversationAvatar ||
        selectedConv?.otherParticipantAvatar;
    const isGroupChat =
        selectedConvDetails?.chatConversationType === 'GROUP' ||
        selectedConv?.chatConversationType === 'GROUP';
    const avatarFallback = isGroupChat
        ? null
        : selectedConvDetails?.chatConversationName?.charAt(0) ||
          selectedConv?.otherParticipantName?.charAt(0) ||
          displayName.charAt(0);

    const participants = selectedConvDetails?.chatConversationParticipants;

    const getParticipantStatusText = (
        participants: ChatConversationParticipant[] | undefined,
        currentUserId: number | null
    ): string => {
        if (!participants || !participants.length) return '';

        const otherParticipants = participants.filter(
            (p) => p.participantId !== currentUserId
        );
        const isGroup = otherParticipants.length > 1;

        if (isGroup) {
            const onlineCount = otherParticipants.filter(
                (p) => p.chatParticipantCurrentStatus === 'ONLINE'
            ).length;
            return `${otherParticipants.length} members${onlineCount > 0 ? `, ${onlineCount} online` : ''}`;
        }

        const other = otherParticipants[0];
        if (!other) return '';

        switch (other.chatParticipantCurrentStatus) {
            case 'ONLINE':
                return 'Online';
            case 'AWAY':
                return 'Away';
            case 'OFFLINE':
                if (other.lastSeenAt) {
                    const lastSeen = new Date(other.lastSeenAt);
                    const now = new Date();
                    const diffMs = now.getTime() - lastSeen.getTime();
                    const diffMins = Math.floor(diffMs / 60000);
                    const diffHours = Math.floor(diffMins / 60);
                    const diffDays = Math.floor(diffHours / 24);

                    if (diffMins < 1) return 'Last seen just now';
                    if (diffMins < 60) return `Last seen ${diffMins}m ago`;
                    if (diffHours < 24) return `Last seen ${diffHours}h ago`;
                    if (diffDays < 7) return `Last seen ${diffDays}d ago`;
                    return `Last seen ${lastSeen.toLocaleDateString()}`;
                }
                return 'Offline';
            default:
                return 'Offline';
        }
    };

    const statusText = getParticipantStatusText(participants, userId ?? null);

    const isDetailsOpen = ui.isConversationDetailsOpen;

    return (
        <div
            className={cn(
                'flex items-center gap-3 p-3 border-b transition-colors',
                isDetailsOpen
                    ? 'bg-muted/30'
                    : 'cursor-pointer hover:bg-muted/50'
            )}
            onClick={() => {
                if (!isDetailsOpen) {
                    actions.setIsConversationDetailsOpen(true);
                }
            }}
        >
            {isDetailsOpen ? (
                <>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            actions.setIsConversationDetailsOpen(false);
                        }}
                        className="p-2 rounded-full hover:bg-muted transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                    <h2 className="text-lg font-semibold">
                        Conversation Details
                    </h2>
                </>
            ) : (
                <>
                    <div className="relative shrink-0">
                        <Avatar className="h-10 w-10">
                            <AvatarImage src={avatarUrl} />
                            <AvatarFallback
                                className={isGroupChat ? 'bg-primary/10' : ''}
                            >
                                {isGroupChat ? (
                                    <Users className="h-5 w-5 text-primary" />
                                ) : (
                                    avatarFallback
                                )}
                            </AvatarFallback>
                        </Avatar>
                        {participants && participants.length <= 2 && (
                            <span
                                className={cn(
                                    'absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-background',
                                    participants.some(
                                        (p) =>
                                            p.participantId !== userId &&
                                            p.chatParticipantCurrentStatus ===
                                                'ONLINE'
                                    )
                                        ? 'bg-green-500'
                                        : participants.some(
                                                (p) =>
                                                    p.participantId !==
                                                        userId &&
                                                    p.chatParticipantCurrentStatus ===
                                                        'AWAY'
                                            )
                                          ? 'bg-yellow-500'
                                          : 'bg-gray-400'
                                )}
                            />
                        )}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                            <div className="">
                                <div className="flex items-center gap-2 min-w-0">
                                    <h3 className="font-semibold truncate">
                                        {displayName}
                                    </h3>
                                    {selectedConvDetails?.isInterOrg && (
                                        <Badge
                                            variant="secondary"
                                            className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                                        >
                                            Inter-org
                                        </Badge>
                                    )}
                                </div>

                                <p className="text-xs text-muted-foreground truncate">
                                    {statusText ||
                                        selectedConvDetails?.chatConversationDescription ||
                                        'No status available'}
                                </p>
                            </div>
                            <ChatOptionsMenu
                                conversation={
                                    selectedConvDetails || selectedConv
                                }
                                conversationId={
                                    selectedConvDetails?.chatConversationId ??
                                    selectedConv?.chatConversationId ??
                                    selectedConvId
                                }
                                isMuted={isConversationMuted}
                                isBlocked={isConversationBlocked}
                                userId={userId}
                                orgId={orgId}
                                variant="header"
                                onScrollToTop={() => {
                                    const scrollArea = document.querySelector(
                                        '[data-messages-scroll]'
                                    );
                                    const viewport = scrollArea?.querySelector(
                                        '[data-slot="scroll-area-viewport"]'
                                    );
                                    if (viewport) {
                                        viewport.scrollTo({
                                            top: 0,
                                            behavior: 'smooth',
                                        });
                                    }
                                }}
                            />
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
