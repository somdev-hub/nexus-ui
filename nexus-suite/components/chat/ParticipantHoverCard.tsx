'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Popover,
    PopoverAnchor,
    PopoverContent,
} from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useUserMetadata } from '@/hooks/use-user-metadata';
import { chatService } from '@/services';
import { cn } from '@/lib/utils';
import { useChatActions, useChatStore } from '@/store/chatStore';
import type {
    ChatConversation,
    ChatConversationParticipant,
    ChatUserDetails,
} from '@/types/chat';
import { Briefcase, Building2, Globe2, Loader2, Send } from 'lucide-react';
import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';

interface ParticipantHoverCardProps {
    participant: ChatConversationParticipant;
    /** Org of the person viewing the chat, used to flag external members. */
    currentOrgId: number | null;
    getOrgBadgeColor: (orgType?: string) => string;
    /** Side of the trigger the card opens on. */
    side?: 'top' | 'bottom' | 'left' | 'right';
    align?: 'start' | 'center' | 'end';
    /** Extra classes for the hoverable wrapper around the trigger. */
    triggerClassName?: string;
    children: ReactNode;
}

const CLOSE_DELAY_MS = 120;

/** Finds an already loaded DIRECT conversation with the given participant. */
function findDirectConversation(
    conversations: ChatConversation[],
    participantId: number
): ChatConversation | undefined {
    return conversations.find(
        (conversation) =>
            conversation.chatConversationType === 'DIRECT' &&
            (conversation.otherParticipantId === participantId ||
                conversation.chatConversationParticipants?.some(
                    (p) => p.participantId === participantId
                ))
    );
}

/**
 * Placeholder shown while the participant's live profile is loading, so the
 * card never renders half-filled details.
 */
function ParticipantCardSkeleton() {
    return (
        <div role="status" aria-label="Loading participant details">
            <div className="flex items-start gap-3 p-3">
                <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                    <Skeleton className="h-3.5 w-32" />
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-3 w-28" />
                </div>
            </div>
            <div className="flex items-center gap-2 border-t p-2">
                <Skeleton className="h-8 flex-1" />
                <Skeleton className="h-8 w-8 shrink-0" />
            </div>
        </div>
    );
}

/**
 * Wraps any element (a mention chip, an avatar, ...) and shows the person's
 * details plus a quick personal-message composer on hover.
 */
export function ParticipantHoverCard({
    participant,
    currentOrgId,
    getOrgBadgeColor,
    side = 'top',
    align = 'center',
    triggerClassName,
    children,
}: ParticipantHoverCardProps) {
    const {
        userId: userIdStr,
        orgId: orgIdStr,
        name: myName,
        avatar: myAvatar,
    } = useUserMetadata();
    const userId = userIdStr ? Number(userIdStr) : null;
    const orgId = orgIdStr ? Number(orgIdStr) : null;
    const actions = useChatActions();
    const { toast } = useToast();

    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState('');
    const [isSending, setIsSending] = useState(false);
    // Live IAM profile for the participant being hovered, keyed by user id so
    // a stale result for a previously hovered participant is never shown.
    // 'error' falls back to the snapshot data carried by the chat payload.
    const [profile, setProfile] = useState<{
        userId: number;
        status: 'loading' | 'ready' | 'error';
        data?: ChatUserDetails;
    } | null>(null);
    const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const inputFocused = useRef(false);
    const requestedFor = useRef<number | null>(null);

    useEffect(
        () => () => {
            if (closeTimer.current) clearTimeout(closeTimer.current);
        },
        []
    );

    const loadProfile = () => {
        const participantId = participant.participantId;
        if (!participantId || requestedFor.current === participantId) return;
        // NexusBuddy (participantId -1) is not a real Keycloak user, so there
        // is nothing to fetch from IAM. Use the snapshot data from the chat
        // payload instead.
        if (participantId === -1 || participant.chatParticipantType === 'BOT') {
            requestedFor.current = participantId;
            setProfile({
                userId: participantId,
                status: 'error',
            });
            return;
        }

        requestedFor.current = participantId;
        setProfile({ userId: participantId, status: 'loading' });
        chatService
            .getUserDetails(participantId)
            .then((data) => {
                setProfile({ userId: participantId, status: 'ready', data });
            })
            .catch(() => {
                requestedFor.current = null;
                setProfile({ userId: participantId, status: 'error' });
            });
    };

    const isProfileLoading =
        profile?.userId === participant.participantId &&
        profile.status === 'loading';
    const liveDetails =
        profile?.userId === participant.participantId &&
        profile.status === 'ready'
            ? profile.data
            : undefined;
    const displayName =
        liveDetails?.name || participant.participantName || 'Unknown';
    const role = liveDetails?.role || participant.participantRole;
    const orgName = liveDetails?.orgName || participant.orgName;
    const orgType = liveDetails?.orgType || participant.orgType;
    const participantOrgId = liveDetails?.orgId ?? participant.orgId;
    const avatarSrc =
        liveDetails?.profilePhoto || participant.participantAvatar;
    const isExternal =
        participantOrgId != null &&
        currentOrgId != null &&
        participantOrgId !== currentOrgId;
    const firstName = displayName.trim().split(/\s+/)[0] ?? displayName;

    const openCard = () => {
        if (closeTimer.current) {
            clearTimeout(closeTimer.current);
            closeTimer.current = null;
        }
        setOpen(true);
        loadProfile();
    };

    const scheduleClose = () => {
        // Keep the card open while the viewer is writing a personal message.
        if (inputFocused.current) return;
        if (closeTimer.current) clearTimeout(closeTimer.current);
        closeTimer.current = setTimeout(() => {
            setOpen(false);
            closeTimer.current = null;
        }, CLOSE_DELAY_MS);
    };

    const handleQuickMessage = async (event?: FormEvent) => {
        event?.preventDefault();
        const text = draft.trim();
        if (!text || isSending || !userId || !orgId) return;

        setIsSending(true);
        try {
            let conversation = findDirectConversation(
                useChatStore.getState().conversations,
                participant.participantId
            );

            if (!conversation) {
                conversation = await chatService.createConversation(
                    {
                        chatConversationType: 'DIRECT',
                        orgId,
                        participantIds: [userId, participant.participantId],
                        participants: [
                            {
                                participantId: userId,
                                participantName: myName || 'Me',
                                participantEmail: '',
                                isChatCreator: true,
                                participantMob: '',
                                participantRole: 'USER',
                                chatParticipantType: 'MEMBER',
                                participantAvatar: myAvatar,
                                orgId,
                            },
                            {
                                participantId: participant.participantId,
                                participantName: displayName,
                                participantEmail: participant.participantEmail,
                                isChatCreator: false,
                                participantMob: participant.participantMob,
                                participantRole: role || 'USER',
                                chatParticipantType: 'MEMBER',
                                participantAvatar: avatarSrc,
                                orgId: participantOrgId,
                                orgName,
                                orgType,
                            },
                        ],
                    },
                    orgId,
                    userId
                );

                const alreadyLoaded = useChatStore
                    .getState()
                    .conversations.some(
                        (c) =>
                            c.chatConversationId ===
                            conversation?.chatConversationId
                    );
                if (!alreadyLoaded) {
                    actions.addConversation(conversation);
                }
            }

            const sent = await chatService.sendMessage(
                {
                    chatConversationId: conversation.chatConversationId,
                    participantId: userId,
                    chatMessageText: text,
                    chatMessageType: 'TEXT',
                    chatMessageAttachmentList: [],
                    clientMessageId:
                        typeof crypto !== 'undefined' && crypto.randomUUID
                            ? crypto.randomUUID()
                            : String(Date.now()),
                },
                undefined,
                orgId
            );

            actions.updateConversation(conversation.chatConversationId, {
                lastMessage: text,
                lastMessageAt: sent.sentAt ?? new Date().toISOString(),
                lastMessageSenderId: userId,
            });
            setDraft('');
            setOpen(false);
            toast({ title: `Message sent to ${displayName}` });
        } catch (error) {
            toast({
                title: 'Failed to send message',
                description:
                    error instanceof Error ? error.message : String(error),
                variant: 'destructive',
            });
        } finally {
            setIsSending(false);
        }
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverAnchor asChild>
                <span
                    className={cn(
                        'inline-flex cursor-pointer',
                        triggerClassName
                    )}
                    onMouseEnter={openCard}
                    onMouseLeave={scheduleClose}
                    onClick={openCard}
                >
                    {children}
                </span>
            </PopoverAnchor>
            <PopoverContent
                side={side}
                align={align}
                sideOffset={6}
                className="w-72 p-0"
                onMouseEnter={openCard}
                onMouseLeave={scheduleClose}
                onOpenAutoFocus={(event) => event.preventDefault()}
                onCloseAutoFocus={(event) => event.preventDefault()}
            >
                {isProfileLoading ? (
                    <ParticipantCardSkeleton />
                ) : (
                    <>
                        <div className="flex items-start gap-3 p-3">
                            <Avatar className="h-10 w-10 shrink-0">
                                <AvatarImage
                                    src={avatarSrc}
                                    alt={displayName}
                                />
                                <AvatarFallback className="text-sm">
                                    {displayName.charAt(0).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 flex-1 space-y-1">
                                <p className="truncate text-sm font-semibold leading-tight">
                                    {displayName}
                                </p>
                                {role && (
                                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <Briefcase className="h-3 w-3 shrink-0" />
                                        <span className="truncate">{role}</span>
                                    </p>
                                )}
                                {orgName && (
                                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <Building2 className="h-3 w-3 shrink-0" />
                                        <span className="truncate">
                                            {orgName}
                                        </span>
                                    </p>
                                )}
                                {isExternal && (
                                    <div className="flex flex-wrap items-center gap-1 pt-1">
                                        <Badge
                                            variant="outline"
                                            className="gap-1 border-amber-300 bg-amber-50 text-[10px] text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                                        >
                                            <Globe2 className="h-3 w-3" />
                                            External
                                        </Badge>
                                        {orgType && (
                                            <Badge
                                                className={cn(
                                                    'text-[10px]',
                                                    getOrgBadgeColor(orgType)
                                                )}
                                            >
                                                {orgType}
                                            </Badge>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        <form
                            className="flex items-center gap-2 border-t p-2"
                            onSubmit={handleQuickMessage}
                        >
                            <Input
                                value={draft}
                                onChange={(event) =>
                                    setDraft(event.target.value)
                                }
                                onFocus={() => {
                                    inputFocused.current = true;
                                }}
                                onBlur={() => {
                                    inputFocused.current = false;
                                }}
                                onKeyDown={(event) => event.stopPropagation()}
                                placeholder={`Message ${firstName}...`}
                                aria-label={`Send a personal message to ${displayName}`}
                                className="h-8 text-xs"
                                disabled={isSending || !userId || !orgId}
                            />
                            <Button
                                type="submit"
                                size="icon"
                                className="h-8 w-8 shrink-0"
                                disabled={
                                    !draft.trim() ||
                                    isSending ||
                                    !userId ||
                                    !orgId
                                }
                                aria-label={`Send personal message to ${displayName}`}
                            >
                                {isSending ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <Send className="h-4 w-4" />
                                )}
                            </Button>
                        </form>
                    </>
                )}
            </PopoverContent>
        </Popover>
    );
}
