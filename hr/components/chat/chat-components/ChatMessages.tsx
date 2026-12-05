'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useUserMetadata } from '@/hooks/use-user-metadata';
import type { ChatMessage } from '@/lib/chat-api';
import type { UrlPreview } from '@/components/chat/chat-components/types';
import { MessageLinkPreview, cleanUrl } from './MessageLinkPreview';
import { cn } from '@/lib/utils';
import { useChatActions, useChatStore, useChatUI } from '@/store/chat-store';
import {
    Copy,
    Flag,
    MoreHorizontal,
    Reply,
    ShieldAlert,
    Trash2
} from 'lucide-react';
import {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useRef,
} from 'react';

interface ChatMessagesRef {
    scrollToMessage: (messageId: number) => void;
}

export const ChatMessages = forwardRef<ChatMessagesRef, { selectedConvId: number }>(function ChatMessages({ selectedConvId }: { selectedConvId: number }, ref) {
    const { userId: userIdStr, orgId: orgIdStr } = useUserMetadata();
    const userId = userIdStr ? Number(userIdStr) : null;
    const orgId = orgIdStr ? Number(orgIdStr) : null;
    const messages = useChatStore((s) => s.messages);
    const isLoadingMessages = useChatStore((s) => s.isLoadingMessages);
    const ui = useChatUI();
    const actions = useChatActions();
    const firstUnreadIndex = useChatStore((s) => s.firstUnreadIndex);
    const scrollToMessageId = useChatStore((s) => s.scrollToMessageId);
    const { toast } = useToast();

    const selectedConv = useChatStore((s) => {
    	const convs = s.conversations;
    	return (
    		convs.find((c) => c.chatConversationId === selectedConvId) ?? null
    	);
    });

    const isExternal = selectedConv?.isInterOrg === true;

    const messageRefs = useRef<Map<number, HTMLDivElement>>(new Map());

    // URL regex to detect links in message text
    const URL_REGEX = /https?:\/\/[^\s<]+/g;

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
                elements.push(<span key={`text-${i}`}>{part}</span>);
            }
            if (urls[i]) {
                const preview =
                    urlPreview &&
                    cleanUrl(urlPreview.url) === cleanUrl(urls[i])
                        ? urlPreview
                        : undefined;
                elements.push(
                    <span
                        key={`url-${i}`}
                        className={cn(
                            'cursor-pointer break-all transition-colors',
                            onPrimary
                                ? 'text-sky-100 hover:text-white'
                                : 'text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300'
                        )}
                    >
                        {urls[i]}
                    </span>
                );
                if (preview || i === 0) {
                    elements.push(
                        <div key={`preview-${i}`} className="mt-2">
                            <MessageLinkPreview url={urls[i]} preview={preview} />
                        </div>
                    );
                }
            }
        });

        return elements;
    };

    useEffect(() => {
        if (scrollToMessageId) {
            const timer = setTimeout(() => {
                const element = messageRefs.current.get(scrollToMessageId);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    element.classList.add('bg-yellow-100/50', 'dark:bg-yellow-900/20');
                    setTimeout(() => {
                        element.classList.remove('bg-yellow-100/50', 'dark:bg-yellow-900/20');
                    }, 2000);
                }
                actions.setScrollToMessageId(null);
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [scrollToMessageId, actions]);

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
                element.classList.remove('bg-yellow-100/50', 'dark:bg-yellow-900/20');
            }, 2000);
        }
    }, []);

    useImperativeHandle(ref, () => ({
        scrollToMessage,
    }));

    return (
        <ScrollArea data-messages-scroll className="flex-1 min-h-0 p-4">
            {isExternal ? (
                <div className="flex flex-col items-center justify-center h-full p-12 text-center">
                    <ShieldAlert className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">External Conversation</h3>
                    <p className="text-muted-foreground max-w-sm">
                        You cannot see messages of this external group/conversation.
                    </p>
                </div>
            ) : isLoadingMessages ? (
                <div className="space-y-4">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div
                            key={i}
                            className={cn(
                                'flex gap-2',
                                i % 2 === 0 ? 'flex-row' : 'flex-row-reverse'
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
                    {messages.map((msg, index) => {
                        const participant = msg.chatConversationParticipant;
                        const showNewDivider =
                            index === firstUnreadIndex &&
                            firstUnreadIndex !== -1;
                        const isMe = participant?.participantId === userId;
                        const hasLink = /https?:\/\//.test(
                            msg.chatMessageText || ''
                        );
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
                                            {renderMessageContent(msg.chatMessageText || '', msg.urlPreview)}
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
                                        <Avatar className="h-8 w-8 shrink-0 opacity-50">
                                            <AvatarImage
                                                src={
                                                    participant?.participantAvatar
                                                }
                                            />
                                            <AvatarFallback>
                                                {(participant?.participantName || '?').charAt(0)}
                                            </AvatarFallback>
                                        </Avatar>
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
                                                    This message has been deleted
                                                </div>
                                                <div className="flex items-center gap-1 mt-1">
                                                    <p className="text-[10px] text-muted-foreground">
                                                        {new Date(
                                                            msg.sentAt
                                                        ).toLocaleTimeString([], {
                                                            hour: '2-digit',
                                                            minute: '2-digit',
                                                        })}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ) : msg.isDeleted ? (
                                    <div className="flex justify-center">
                                        <span className="text-xs text-muted-foreground italic px-3 py-1">
                                            {renderMessageContent(msg.chatMessageText || '', msg.urlPreview)}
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
                                            actions.setHoveredMessageId(null)
                                        }
                                    >
                                        <Avatar className="h-8 w-8 shrink-0">
                                            <AvatarImage
                                                src={
                                                    participant?.participantAvatar
                                                }
                                            />
                                            <AvatarFallback>
                                                {(participant?.participantName || '?').charAt(0)}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div
                                            className={cn(
                                                hasLink
                                                    ? 'max-w-[70%] sm:max-w-[22rem]'
                                                    : 'max-w-[70%]',
                                                isMe
                                                    ? 'items-end'
                                                    : 'items-start'
                                            )}
                                        >
                                            <div className="flex items-center gap-1 mb-1">
                                                <span className="text-xs font-medium">
                                                    {participant?.participantName || 'Unknown'}
                                                </span>
                                                {/* Pinned badge removed - shown in pinned bar at top */}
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
                                                    <DropdownMenuTrigger asChild>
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
                                                                actions.setReplyingTo(msg)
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
                                                                        msg.isPinned ?? false
                                                                    );
                                                                } catch (e) {
                                                                    const error = e as {
                                                                        response?: {
                                                                            data?: {
                                                                                    description?: string;
                                                                                    message?: string;
                                                                            };
                                                                        };
                                                                    };
                                                                    const responseData =
                                                                        error.response?.data;
                                                                    const description =
                                                                        typeof responseData === 'string'
                                                                            ? responseData
                                                                            : responseData?.description ||
                                                                                responseData?.message ||
                                                                                (e instanceof Error
                                                                                    ? e.message
                                                                                    : 'Maximum of 3 messages can be pinned in a conversation');
                                                                    toast({
                                                                        title: 'Failed to pin message',
                                                                        description,
                                                                        variant: 'warning',
                                                                    });
                                                                }
                                                            }}
                                                            className="flex items-center gap-2"
                                                        >
                                                            <Flag className="h-4 w-4" />
                                                            {msg.isPinned ? 'Unpin' : 'Pin'}
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            onClick={() =>
                                                                actions.copyMessage(
                                                                    msg.chatMessageText || ''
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
                                                                    actions.setMessageToDelete(msg);
                                                                    actions.setIsDeleteMessageDialogOpen(true);
                                                                }}
                                                                className="flex items-center gap-2 text-destructive"
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                                Delete
                                                            </DropdownMenuItem>
                                                        )}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                            <div
                                                className={cn(
                                                    'px-3 py-2 rounded-2xl',
                                                    isMe
                                                        ? 'bg-primary text-primary-foreground rounded-br-md'
                                                        : 'bg-muted rounded-bl-md'
                                                )}
                                            >
                                                <p className="text-sm whitespace-pre-wrap">
                                                    {renderMessageContent(msg.chatMessageText || '', msg.urlPreview, isMe)}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <span>
                                                    {new Date(msg.sentAt).toLocaleTimeString([], {
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    })}
                                                </span>
                                                {msg.isEdited && <span className="italic">(edited)</span>}
                                                {isOwn(msg, userId) && (
                                                    <span>
                                                        {msg.chatMessageStatus === 'SENT' && '✓'}
                                                        {msg.chatMessageStatus === 'DELIVERED' && '✓✓'}
                                                        {msg.chatMessageStatus === 'RECEIVED' && '✓✓'}
                                                        {msg.chatMessageStatus === 'PARTIALLY_RECEIVED' && '✓✓'}
                                                    </span>
                                                )}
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
    );
});

function isOwn(msg: ChatMessage, userId: number | null): boolean {
    if (!userId) return false;
    return msg.chatConversationParticipant?.participantId === userId;
}
