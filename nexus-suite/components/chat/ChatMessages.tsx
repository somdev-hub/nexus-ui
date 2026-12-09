'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { formatChatDateLabel, isSameDay } from '@/lib/chat/chat-date';
import {
    splitTextByMentions,
    buildMentionNames,
    findMentionParticipant,
    isMentionOf,
} from '@/lib/chat/chat-mentions';
import { cn } from '@/lib/utils';
import type { UrlPreview } from '@/types/chat';
import { MentionChip } from './MentionChip';
import { MessageLinkPreview, cleanUrl } from './MessageLinkPreview';
import { ParticipantHoverCard } from './ParticipantHoverCard';
import {
    ArrowDown,
    Check,
    CheckCheck,
    Copy,
    Flag,
    MoreHorizontal,
    Reply,
    ShieldAlert,
    Trash2,
} from 'lucide-react';
import {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useRef,
    useState,
} from 'react';
import { useChatStore, useChatUI, useChatActions } from '@/store/chatStore';
import { useUserMetadata } from '@/hooks/use-user-metadata';
import { useToast } from '@/hooks/use-toast';

interface ChatMessagesRef {
    scrollToMessage: (messageId: number) => void;
}

export const ChatMessages = forwardRef<
    ChatMessagesRef,
    { getOrgBadgeColor: (orgType?: string) => string }
>(({ getOrgBadgeColor }, ref) => {
    const { userId: userIdStr, orgId: orgIdStr } = useUserMetadata();
    const userId = userIdStr ? Number(userIdStr) : null;
    const orgId = orgIdStr ? Number(orgIdStr) : null;
    const selectedConvId = useChatStore((s) => s.selectedConvId);
    const messages = useChatStore((s) => s.messages);
    const isLoadingMessages = useChatStore((s) => s.isLoadingMessages);
    const replyMap = useChatStore((s) => s.replyMap);
    const ui = useChatUI();
    const actions = useChatActions();
    const firstUnreadIndex = useChatStore((s) => s.firstUnreadIndex);
    const scrollToMessageId = useChatStore((s) => s.scrollToMessageId);
    const selectedConvDetails = useChatStore((s) => s.selectedConvDetails);
    const isBlocked = useChatStore((s) => {
        const conv = s.conversations.find(
            (c) => c.chatConversationId === s.selectedConvId
        );
        return conv?.isBlocked === true;
    });
    const { toast } = useToast();

    const messageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [showScrollToBottom, setShowScrollToBottom] = useState(false);

    const getViewport = useCallback((): HTMLElement | null => {
        return (
            scrollContainerRef.current?.querySelector<HTMLElement>(
                '[data-radix-scroll-area-viewport]'
            ) ?? null
        );
    }, []);

    const scrollToBottom = useCallback(
        (behavior: ScrollBehavior = 'smooth') => {
            const viewport = getViewport();
            if (viewport) {
                viewport.scrollTo({ top: viewport.scrollHeight, behavior });
            }
        },
        [getViewport]
    );

    // Show the jump-to-latest arrow whenever the viewport is scrolled away
    // from the bottom. The scroll event also fires for programmatic scrolls,
    // so the arrow hides again after scrolling down.
    useEffect(() => {
        const viewport = getViewport();
        if (!viewport) return;

        const update = () => {
            const distanceFromBottom =
                viewport.scrollHeight -
                viewport.scrollTop -
                viewport.clientHeight;
            setShowScrollToBottom(distanceFromBottom > 80);
        };

        update();
        viewport.addEventListener('scroll', update, { passive: true });
        const observer = new ResizeObserver(update);
        observer.observe(viewport);

        return () => {
            viewport.removeEventListener('scroll', update);
            observer.disconnect();
        };
    }, [getViewport]);

    // URL regex to detect links in message text
    const URL_REGEX = /https?:\/\/[^\s<]+/g;

    // Names that should be highlighted when rendered as '@Name'.
    // Mentions only apply to group conversations. Both full names and first
    // names are included, so a mention trimmed to '@John' still renders.
    const mentionParticipants =
        selectedConvDetails?.chatConversationType === 'GROUP'
            ? (selectedConvDetails.chatConversationParticipants ?? [])
            : [];
    const mentionNames = buildMentionNames(mentionParticipants);

    // Name of the current user, used to flag mentions of them in red.
    const myMentionName =
        mentionParticipants.find((p) => p.participantId === userId)
            ?.participantName ?? null;

    // Render message text with URLs as clickable links and link previews
    const renderMessageContent = (
        text: string,
        urlPreview?: UrlPreview,
        onPrimary = false
    ) => {
        const parts = text.split(URL_REGEX);
        const urls = text.match(URL_REGEX) ?? [];
        const elements: React.ReactNode[] = [];

        parts.forEach((part, i) => {
            if (part) {
                splitTextByMentions(part, mentionNames).forEach((piece, j) => {
                    const isMyMention =
                        piece.type === 'mention' &&
                        isMentionOf(piece.value, [myMentionName]);
                    elements.push(
                        piece.type === 'mention' ? (
                            <MentionChip
                                key={`mention-${i}-${j}`}
                                label={piece.value}
                                participant={findMentionParticipant(
                                    piece.value,
                                    mentionParticipants
                                )}
                                isOwnMention={isMyMention}
                                onPrimary={onPrimary}
                                currentOrgId={orgId}
                                getOrgBadgeColor={getOrgBadgeColor}
                            />
                        ) : (
                            <span key={`text-${i}-${j}`}>{piece.value}</span>
                        )
                    );
                });
            }
            if (urls[i]) {
                const preview =
                    urlPreview && cleanUrl(urlPreview.url) === cleanUrl(urls[i])
                        ? urlPreview
                        : undefined;
                elements.push(
                    <a
                        key={`url-${i}`}
                        href={cleanUrl(urls[i])}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                            'cursor-pointer break-all transition-colors',
                            onPrimary
                                ? 'text-sky-100 hover:text-white'
                                : 'text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300'
                        )}
                    >
                        {urls[i]}
                    </a>
                );
                if (preview || i === 0) {
                    elements.push(
                        <div key={`preview-${i}`} className="mt-2">
                            <MessageLinkPreview
                                url={urls[i]}
                                preview={preview}
                            />
                        </div>
                    );
                }
            }
        });

        return elements;
    };

    // Scroll to a specific message when scrollToMessageId changes (from search results)
    useEffect(() => {
        if (scrollToMessageId) {
            const timer = setTimeout(() => {
                const element = messageRefs.current.get(scrollToMessageId);
                if (element) {
                    element.scrollIntoView({
                        behavior: 'smooth',
                        block: 'center',
                    });
                    element.classList.add(
                        'bg-yellow-100/50',
                        'dark:bg-yellow-900/20'
                    );
                    setTimeout(() => {
                        element.classList.remove(
                            'bg-yellow-100/50',
                            'dark:bg-yellow-900/20'
                        );
                    }, 2000);
                }
                actions.setScrollToMessageId(null);
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [scrollToMessageId, actions]);

    // Scroll to bottom when messages change (show latest messages)
    useEffect(() => {
        const timer = setTimeout(() => {
            const scrollArea = document.querySelector('[data-messages-scroll]');
            if (scrollArea) {
                const viewport = scrollArea.querySelector(
                    '[data-radix-scroll-area-viewport]'
                );
                if (viewport) {
                    viewport.scrollTop = viewport.scrollHeight;
                }
            }
        }, 100);
        return () => clearTimeout(timer);
    }, [messages, isLoadingMessages]);

    const scrollToMessage = useCallback((messageId: number) => {
        const element = messageRefs.current.get(messageId);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.classList.add('bg-yellow-100/50', 'dark:bg-yellow-900/20');
            setTimeout(() => {
                element.classList.remove(
                    'bg-yellow-100/50',
                    'dark:bg-yellow-900/20'
                );
            }, 2000);
        }
    }, []);

    useImperativeHandle(ref, () => ({
        scrollToMessage,
    }));

    return (
        <div ref={scrollContainerRef} className="relative flex-1 min-h-0">
            <ScrollArea data-messages-scroll className="h-full p-4">
                {isBlocked ? (
                    <div className="flex flex-col items-center justify-center h-full p-12 text-center">
                        <ShieldAlert className="h-12 w-12 text-muted-foreground mb-4" />
                        <h3 className="text-lg font-semibold mb-2">
                            Conversation blocked
                        </h3>
                        <p className="text-muted-foreground max-w-sm">
                            You blocked this conversation. Unblock it from the
                            conversation options to view and send messages.
                        </p>
                    </div>
                ) : isLoadingMessages ? (
                    <div className="space-y-4">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <div
                                key={i}
                                className={cn(
                                    'flex gap-2',
                                    i % 2 === 0
                                        ? 'flex-row'
                                        : 'flex-row-reverse'
                                )}
                            >
                                <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                                <div className="space-y-1">
                                    <Skeleton className="h-3 w-20" />
                                    <Skeleton
                                        className={cn(
                                            'h-10 rounded-2xl',
                                            i % 2 === 0 ? 'w-48' : 'w-36'
                                        )}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : messages.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">
                        No messages yet. Start the conversation!
                    </p>
                ) : (
                    <div className="space-y-4">
                        {/* All messages in chronological order (including pinned) */}
                        {messages.map((msg, index) => {
                            const participant = msg.chatConversationParticipant;
                            const showNewDivider =
                                index === firstUnreadIndex &&
                                firstUnreadIndex !== -1;
                            const isMe = participant?.participantId === userId;
                            const isBot =
                                participant?.participantId === -1 ||
                                participant?.chatParticipantType === 'BOT';
                            // Sender avatar; hovering someone else's avatar shows the
                            // same participant card as mentions.
                            const renderAvatar = (extraClassName?: string) => {
                                const isBot =
                                    participant?.participantId === -1 ||
                                    participant?.chatParticipantType === 'BOT';
                                const avatar = (
                                    <Avatar
                                        className={cn(
                                            'h-8 w-8 shrink-0',
                                            extraClassName
                                        )}
                                    >
                                        <AvatarImage
                                            src={
                                                isBot
                                                    ? '/nexusbuddy-avatar.svg'
                                                    : participant?.participantAvatar
                                            }
                                        />
                                        <AvatarFallback>
                                            {(isBot ? 'NB' : (participant?.participantName || '?').charAt(0))}
                                        </AvatarFallback>
                                    </Avatar>
                                );
                                if (!participant || isMe) return avatar;
                                return (
                                    <ParticipantHoverCard
                                        participant={participant}
                                        currentOrgId={orgId}
                                        getOrgBadgeColor={getOrgBadgeColor}
                                        side="top"
                                        align="start"
                                        triggerClassName="shrink-0"
                                    >
                                        {avatar}
                                    </ParticipantHoverCard>
                                );
                            };
                            const hasLink = /https?:\/\//.test(
                                msg.chatMessageText || ''
                            );
                            const sentAt = new Date(msg.sentAt);
                            const previousSentAt =
                                index > 0
                                    ? new Date(messages[index - 1].sentAt)
                                    : null;
                            const showDateDivider =
                                !previousSentAt ||
                                !isSameDay(previousSentAt, sentAt);
                            return (
                                <div
                                    key={msg.chatMessageId}
                                    ref={(el) => {
                                        if (el)
                                            messageRefs.current.set(
                                                msg.chatMessageId,
                                                el
                                            );
                                    }}
                                    className="space-y-2"
                                >
                                    {showDateDivider && (
                                        <div className="flex items-center justify-center py-2">
                                            <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
                                                {formatChatDateLabel(sentAt)}
                                            </span>
                                        </div>
                                    )}
                                    {showNewDivider && (
                                        <div className="flex items-center gap-2 py-2">
                                            <div className="flex-1 h-px bg-border" />
                                            <span className="text-xs text-muted-foreground font-medium">
                                                New Messages
                                            </span>
                                            <div className="flex-1 h-px bg-border" />
                                        </div>
                                    )}
                                    {!msg.chatConversationParticipant ? (
                                        <div className="flex justify-center">
                                            <span className="text-xs text-muted-foreground italic px-3 py-1">
                                                {renderMessageContent(
                                                    msg.chatMessageText || '',
                                                    msg.urlPreview
                                                )}
                                            </span>
                                        </div>
                                    ) : msg.deletedForEveryone ||
                                      msg.chatMessageText ===
                                          'This message has been deleted' ? (
                                        <div
                                            className={cn(
                                                'flex gap-2 items-center relative group',
                                                isMe
                                                    ? 'flex-row-reverse'
                                                    : 'flex-row'
                                            )}
                                        >
                                            {renderAvatar('opacity-50')}
                                            <div
                                                className={cn(
                                                    'max-w-[70%]',
                                                    isMe
                                                        ? 'items-end'
                                                        : 'items-start'
                                                )}
                                            >
                                                <div className="relative group">
                                                    <div className="rounded-2xl px-3 py-2 text-sm italic text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800/50 border border-dashed border-gray-300 dark:border-gray-600">
                                                        This message has been
                                                        deleted
                                                    </div>
                                                    <div className="flex items-center gap-1 mt-1">
                                                        <p className="text-[10px] text-muted-foreground">
                                                            {new Date(
                                                                msg.sentAt
                                                            ).toLocaleTimeString(
                                                                [],
                                                                {
                                                                    hour: '2-digit',
                                                                    minute: '2-digit',
                                                                }
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ) : msg.isDeleted ? (
                                        <div className="flex justify-center">
                                            <span className="text-xs text-muted-foreground italic px-3 py-1">
                                                {renderMessageContent(
                                                    msg.chatMessageText || '',
                                                    msg.urlPreview
                                                )}
                                            </span>
                                        </div>
                                    ) : (
                                        <div
                                            className={cn(
                                                'flex gap-2 items-center relative group',
                                                isMe
                                                    ? 'flex-row-reverse'
                                                    : 'flex-row'
                                            )}
                                            onMouseEnter={() =>
                                                actions.setHoveredMessageId(
                                                    msg.chatMessageId
                                                )
                                            }
                                            onMouseLeave={() =>
                                                actions.setHoveredMessageId(
                                                    null
                                                )
                                            }
                                        >
                                            {renderAvatar()}
                                            <div
                                                className={cn(
                                                    hasLink
                                                        ? 'max-w-[70%] sm:max-w-88'
                                                        : 'max-w-[70%]',
                                                    isMe
                                                        ? 'items-end'
                                                        : 'items-start'
                                                )}
                                            >
                                                <div className="flex items-center gap-1 mb-1">
                                                    <span className="text-xs font-medium">
                                                        {participant?.participantName ||
                                                            'Unknown'}
                                                    </span>
                                                    {participant?.orgType && (
                                                        <Badge
                                                            className={cn(
                                                                'text-[9px] px-1',
                                                                getOrgBadgeColor(
                                                                    participant.orgType
                                                                )
                                                            )}
                                                        >
                                                            {
                                                                participant.orgType
                                                            }
                                                        </Badge>
                                                    )}
                                                    {isBot && (
                                                        <Badge
                                                            className={cn(
                                                                'text-[9px] px-1',
                                                                'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200'
                                                            )}
                                                        >
                                                            BOT
                                                        </Badge>
                                                    )}
                                                    {/* Pinned badge removed - shown in pinned bar at top */}
                                                    {/* Message Action Menu - shows on hover of message row */}
                                                    <DropdownMenu
                                                        open={
                                                            ui.messageActionMenuId ===
                                                            msg.chatMessageId
                                                        }
                                                        onOpenChange={(open) =>
                                                            actions.setMessageActionMenuId(
                                                                open
                                                                    ? msg.chatMessageId
                                                                    : null
                                                            )
                                                        }
                                                    >
                                                        <DropdownMenuTrigger
                                                            asChild
                                                        >
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity -ml-0.5"
                                                                aria-label="Message options"
                                                            >
                                                                <MoreHorizontal className="h-3.5 w-3.5" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent
                                                            align="end"
                                                            className="w-48"
                                                        >
                                                            <DropdownMenuItem
                                                                onClick={() =>
                                                                    actions.setReplyingTo(
                                                                        msg
                                                                    )
                                                                }
                                                                className="flex items-center gap-2"
                                                            >
                                                                <Reply className="h-4 w-4" />
                                                                Reply
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={async () => {
                                                                    try {
                                                                        await actions.pinMessage(
                                                                            selectedConvId!,
                                                                            msg.chatMessageId,
                                                                            userId!,
                                                                            orgId!,
                                                                            msg.isPinned ??
                                                                                false
                                                                        );
                                                                    } catch (e) {
                                                                        const error =
                                                                            e as {
                                                                                response?: {
                                                                                    data?: {
                                                                                        description?: string;
                                                                                        message?: string;
                                                                                    };
                                                                                };
                                                                            };
                                                                        const responseData =
                                                                            error
                                                                                .response
                                                                                ?.data;
                                                                        const description =
                                                                            typeof responseData ===
                                                                            'string'
                                                                                ? responseData
                                                                                : responseData?.description ||
                                                                                  responseData?.message ||
                                                                                  (e instanceof
                                                                                  Error
                                                                                      ? e.message
                                                                                      : 'Maximum of 3 messages can be pinned in a conversation');
                                                                        toast({
                                                                            title: 'Failed to pin message',
                                                                            description,
                                                                            variant:
                                                                                'warning',
                                                                        });
                                                                    }
                                                                }}
                                                                className="flex items-center gap-2"
                                                            >
                                                                <Flag className="h-4 w-4" />
                                                                {msg.isPinned
                                                                    ? 'Unpin'
                                                                    : 'Pin'}
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={() =>
                                                                    actions.copyMessage(
                                                                        msg.chatMessageText ||
                                                                            ''
                                                                    )
                                                                }
                                                                className="flex items-center gap-2"
                                                            >
                                                                <Copy className="h-4 w-4" />
                                                                Copy
                                                            </DropdownMenuItem>
                                                            {isMe && (
                                                                <DropdownMenuItem
                                                                    onClick={() => {
                                                                        actions.setMessageToDelete(
                                                                            msg
                                                                        );
                                                                        actions.setIsDeleteMessageDialogOpen(
                                                                            true
                                                                        );
                                                                    }}
                                                                    className="flex items-center gap-2 text-destructive"
                                                                >
                                                                    <Trash2 className="h-4 w-4" />
                                                                    Delete
                                                                    message
                                                                </DropdownMenuItem>
                                                            )}
                                                            {!isMe && (
                                                                <DropdownMenuItem
                                                                    onClick={() => {
                                                                        actions.setMessageToDelete(
                                                                            msg
                                                                        );
                                                                        actions.setIsDeleteMessageDialogOpen(
                                                                            true
                                                                        );
                                                                    }}
                                                                    className="flex items-center gap-2 text-destructive"
                                                                >
                                                                    <Trash2 className="h-4 w-4" />
                                                                    Delete for
                                                                    me
                                                                </DropdownMenuItem>
                                                            )}
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                                {/* Reply Indicator */}
                                                {(() => {
                                                    const repliedToId =
                                                        replyMap.get(
                                                            msg.chatMessageId
                                                        ) ??
                                                        msg.repliedToMessageId;
                                                    if (!repliedToId) return null;
                                                    const repliedMsg =
                                                        messages.find(
                                                            (m) =>
                                                                m.chatMessageId ===
                                                                repliedToId
                                                        );
                                                    const repliedName =
                                                        repliedMsg
                                                            ?.chatConversationParticipant
                                                            ?.participantName ||
                                                        'a previous message';
                                                    const repliedText =
                                                        repliedMsg?.chatMessageText ||
                                                        '';
                                                    const preview =
                                                        repliedText.length > 60
                                                            ? repliedText.slice(
                                                                  0,
                                                                  60
                                                              ) + '...'
                                                            : repliedText;
                                                    return (
                                                        <div className="mb-1 flex items-center gap-1 px-2 py-1 bg-black/5 rounded-xl text-xs">
                                                            <Reply className="h-3 w-3 flex-shrink-0 text-muted-foreground" />
                                                            <span className="font-medium text-muted-foreground flex-shrink-0">
                                                                Replying to{' '}
                                                                {repliedName}
                                                            </span>
                                                            {preview && (
                                                                <span className="text-muted-foreground truncate max-w-50">
                                                                    {preview}
                                                                </span>
                                                            )}
                                                        </div>
                                                    );
                                                })()}
                                                <div className="relative group">
                                                    <div
                                                        className={cn(
                                                            'rounded-2xl px-3 py-2 text-sm',
                                                            isMe
                                                                ? 'bg-primary text-primary-foreground'
                                                                : 'bg-muted'
                                                        )}
                                                    >
                                                        {renderMessageContent(
                                                            msg.chatMessageText ||
                                                                '',
                                                            msg.urlPreview,
                                                            isMe
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-1 mt-1">
                                                        <p className="text-[10px] text-muted-foreground">
                                                            {new Date(
                                                                msg.sentAt
                                                            ).toLocaleTimeString(
                                                                [],
                                                                {
                                                                    hour: '2-digit',
                                                                    minute: '2-digit',
                                                                }
                                                            )}
                                                        </p>
                                                        {isMe && (
                                                            <span className="text-muted-foreground">
                                                                {(() => {
                                                                    const recipientCount =
                                                                        (
                                                                            selectedConvDetails?.chatConversationParticipants ??
                                                                            []
                                                                        ).filter(
                                                                            (
                                                                                p
                                                                            ) =>
                                                                                p.participantId !==
                                                                                participant?.participantId
                                                                        ).length;
                                                                    const seenCount =
                                                                        msg
                                                                            .messageSeenByList
                                                                            ?.length ??
                                                                        0;
                                                                    const allSeen =
                                                                        recipientCount >
                                                                            0 &&
                                                                        seenCount >=
                                                                            recipientCount;
                                                                    if (
                                                                        allSeen
                                                                    ) {
                                                                        return (
                                                                            <CheckCheck className="h-3 w-3 text-blue-500" />
                                                                        );
                                                                    }
                                                                    if (
                                                                        seenCount >
                                                                            0 ||
                                                                        msg.chatMessageStatus ===
                                                                            'DELIVERED' ||
                                                                        msg.chatMessageStatus ===
                                                                            'RECEIVED' ||
                                                                        msg.chatMessageStatus ===
                                                                            'PARTIALLY_RECEIVED'
                                                                    ) {
                                                                        return (
                                                                            <CheckCheck className="h-3 w-3" />
                                                                        );
                                                                    }
                                                                    return (
                                                                        <Check className="h-3 w-3" />
                                                                    );
                                                                })()}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </ScrollArea>
            {showScrollToBottom && !isBlocked && !isLoadingMessages && (
                <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    onClick={() => scrollToBottom('smooth')}
                    className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 h-9 w-9 cursor-pointer rounded-full border shadow-md"
                    aria-label="Scroll to latest messages"
                >
                    <ArrowDown className="h-4 w-4" />
                </Button>
            )}
        </div>
    );
});

ChatMessages.displayName = 'ChatMessages';
