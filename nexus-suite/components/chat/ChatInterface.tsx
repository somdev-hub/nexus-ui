'use client';

import { useToast } from '@/hooks/use-toast';
import { useUserMetadata } from '@/hooks/use-user-metadata';
import { chatService } from '@/services';
import type { User } from '@/types/chat';
import { Flag, MessageCircle, Pin, X } from 'lucide-react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
    useChatActions,
    useChatStore,
    useChatUI,
    useConversations,
    useMessages,
    useSelectedConvId,
} from '@/store/chatStore';

import { ChatHeader } from './ChatHeader';
import { ChatInput } from './ChatInput';
import { ChatMessages } from './ChatMessages';
import { BotDraftCard } from './BotDraftCard';
import { ChatSidebar } from './ChatSidebar';
import { ConversationDetails } from './ConversationDetails';
import { DeleteConversationDialog } from './DeleteConversationDialog';
import { DeleteMessageDialog } from './DeleteMessageDialog';
import { SearchInChatDrawer } from './SearchInChatDrawer';
import { TypingIndicator } from './TypingIndicator';

export function ChatInterface({
    initialConversationId,
}: {
    initialConversationId?: number | null;
}) {
    const {
        userId: userIdStr,
        orgId: orgIdStr,
        name: userName,
        avatar: userAvatar,
    } = useUserMetadata();
    const userId = userIdStr ? Number(userIdStr) : null;
    const orgId = orgIdStr ? Number(orgIdStr) : null;
    const { toast } = useToast();

    // Inter-org direct-chat consent
    const [interOrgTarget, setInterOrgTarget] = useState<User | null>(null);

    // State from store
    const conversations = useConversations();
    const selectedConvId = useSelectedConvId();
    const messages = useMessages();
    const pinnedMessages = messages.filter((m) => m.isPinned);

    const ui = useChatUI();
    const actions = useChatActions();

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const chatMessagesRef = useRef<{
        scrollToMessage: (messageId: number) => void;
    } | null>(null);

    // Initialize on mount
    useEffect(() => {
        if (initialConversationId) {
            actions.setSelectedConvId(initialConversationId);
        }
        if (userId && orgId) {
            actions.loadConversations(userId, orgId);
            actions.connectWebSocket(userId, orgId);
        }
    }, [initialConversationId, userId, orgId, actions]);

    // Load messages when conversation changes
    useEffect(() => {
        if (!selectedConvId || !userId || !orgId) return;

        actions.loadMessages(selectedConvId, userId, orgId);
        actions.loadConversationDetails(selectedConvId, userId, orgId);
        // Restore drafts created before this session/reconnect; private pushes
        // are fire-and-forget so the store cannot rely on them alone.
        actions.fetchBotDrafts(selectedConvId, userId, orgId);
        // Reset details view when switching conversations (show chat, not details)
        actions.setIsConversationDetailsOpen(false);
    }, [selectedConvId, userId, orgId, actions]);

    // (Re)subscribe only once the socket is actually connected. User queues are
    // session-scoped, so this also re-registers them after a reconnect.
    useEffect(() => {
        if (!selectedConvId || !userId || !orgId || !ui.wsConnected) return;
        return actions.setupSubscriptions(selectedConvId, userId, orgId);
    }, [selectedConvId, userId, orgId, ui.wsConnected, actions]);

    // Heartbeat
    useEffect(() => {
        if (!ui.wsConnected || !userId) return;
        const send = () => actions.sendHeartbeat(userId);
        send();
        const interval = setInterval(send, 20000);
        return () => clearInterval(interval);
    }, [ui.wsConnected, userId, actions]);

    // Live presence updates for the open conversation
    useEffect(() => {
        if (!ui.wsConnected || !userId) return;
        const cleanup = actions.subscribeToPresence();
        return cleanup;
    }, [ui.wsConnected, userId, actions]);

    // Scroll to bottom on new messages
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Global conversation subscriptions
    useEffect(() => {
        if (!ui.wsConnected) return;
        const ids = conversations
            .map((c) => c.chatConversationId)
            .sort((a, b) => a - b);
        const unsubs = chatService.subscribeToGlobalConversations(
            ids,
            (evt: {
                conversationId: number;
                lastMessage?: string;
                lastMessageAt?: string;
                senderId?: number | null;
            }) => {
                actions.updateConversation(evt.conversationId, {
                    lastMessage: evt.lastMessage,
                    lastMessageAt: evt.lastMessageAt,
                    lastMessageSenderId: evt.senderId ?? undefined,
                    unreadCount:
                        evt.conversationId !== selectedConvId &&
                        evt.senderId != null &&
                        evt.senderId !== userId
                            ? (conversations.find(
                                  (c) =>
                                      c.chatConversationId ===
                                      evt.conversationId
                              )?.unreadCount ?? 0) + 1
                            : undefined,
                });
            }
        );
        return () =>
            unsubs.forEach((unsub) => {
                try {
                    unsub();
                } catch {}
            });
    }, [ui.wsConnected, conversations, selectedConvId, userId, actions]);

    const handleCreateDirectChat = useCallback(
        async (targetUser: User) => {
            if (!userId || !orgId) return;
            const isInterOrg =
                targetUser.orgId &&
                targetUser.orgId !== orgId &&
                targetUser.id !== userId;
            // NexusBuddy (participantId -1) is handled by the bot flow, not here.
            if (isInterOrg) {
                setInterOrgTarget(targetUser);
                return;
            }
            const conv = await actions.createDirectConversation(
                targetUser,
                userId,
                orgId,
                userName,
                userAvatar
            );
            if (conv) {
                actions.setSelectedConvId(conv.chatConversationId);
                toast({ title: `Chat started with ${targetUser.name}` });
            } else {
                toast({
                    title: 'Failed to start chat',
                    variant: 'destructive',
                });
            }
        },
        [userId, orgId, userName, userAvatar, actions, toast]
    );

    const handleInterOrgConfirm = async () => {
        if (!interOrgTarget || !userId || !orgId) return;
        setInterOrgTarget(null);
        const conv = await actions.createDirectConversation(
            interOrgTarget,
            userId,
            orgId,
            userName,
            userAvatar
        );
        if (conv) {
            actions.setSelectedConvId(conv.chatConversationId);
            toast({ title: `Chat started with ${interOrgTarget.name}` });
        } else {
            toast({
                title: 'Failed to start chat',
                variant: 'destructive',
            });
        }
    };

    const getOrgBadgeColor = (orgType?: string) => {
        switch (orgType?.toUpperCase()) {
            case 'RETAILER':
                return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
            case 'SUPPLIER':
                return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
            case 'LOGISTICS':
                return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
            default:
                return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
        }
    };

    if (!userId || !orgId) {
        return (
            <div className="flex items-center justify-center h-full">
                <p className="text-muted-foreground">
                    Please log in to use chat.
                </p>
            </div>
        );
    }

    return (
        <div className="relative flex w-full h-full">
            {/* Sidebar - Conversation List */}
            <ChatSidebar
                conversations={conversations}
                isLoadingConvs={useChatStore.getState().isLoadingConvs}
                selectedConvId={selectedConvId}
                onSelectConversation={actions.setSelectedConvId}
                onStartDirectChat={handleCreateDirectChat}
            />

            {/* Main Chat Area */}
            <div className="relative flex-1 flex flex-col border rounded-r-lg overflow-hidden">
                {selectedConvId ? (
                    <>
                        <ChatHeader />

                        {ui.isConversationDetailsOpen ? (
                            <ConversationDetails
                                conversations={conversations}
                            />
                        ) : (
                            <>
                                {/* Pinned Messages Bar */}
                                {pinnedMessages.length > 0 && (
                                    <div className="border-b bg-yellow-50/50 dark:bg-yellow-900/10 p-2">
                                        <div className="flex items-center gap-2">
                                            <Flag className="h-4 w-4 text-yellow-600 dark:text-yellow-400 shrink-0" />
                                            <span className="text-xs font-medium text-yellow-800 dark:text-yellow-300">
                                                Pinned Messages
                                            </span>
                                            <div className="flex-1 h-px bg-yellow-200/50 dark:bg-yellow-800/50" />
                                        </div>
                                        <div className="flex gap-2 overflow-x-auto pb-2 mt-1">
                                            {pinnedMessages.map((msg) => (
                                                <div
                                                    key={msg.chatMessageId}
                                                    className="flex items-center rounded-lg bg-white dark:bg-gray-800 border border-yellow-200 dark:border-yellow-800 text-xs text-yellow-900 dark:text-yellow-200 hover:bg-yellow-50 dark:hover:bg-yellow-900/30 transition-colors whitespace-nowrap shrink-0"
                                                >
                                                    <button
                                                        type="button"
                                                        aria-label={`Jump to pinned message: ${msg.chatMessageText?.slice(0, 50) ?? ''}`}
                                                        onClick={() =>
                                                            chatMessagesRef.current?.scrollToMessage(
                                                                msg.chatMessageId
                                                            )
                                                        }
                                                        className="flex items-center gap-1 px-3 py-1.5"
                                                    >
                                                        <Pin className="h-3 w-3 shrink-0" />
                                                        <span className="truncate max-w-50">
                                                            {msg.chatMessageText?.slice(
                                                                0,
                                                                50
                                                            )}
                                                            ...
                                                        </span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        aria-label="Unpin message"
                                                        onClick={async () => {
                                                            if (
                                                                userId &&
                                                                orgId
                                                            ) {
                                                                try {
                                                                    await actions.pinMessage(
                                                                        selectedConvId!,
                                                                        msg.chatMessageId,
                                                                        userId,
                                                                        orgId,
                                                                        true
                                                                    );
                                                                } catch (err) {
                                                                    toast({
                                                                        title: 'Failed to unpin message',
                                                                        description:
                                                                            err instanceof
                                                                            Error
                                                                                ? err.message
                                                                                : 'Unknown error',
                                                                        variant:
                                                                            'warning',
                                                                    });
                                                                }
                                                            }
                                                        }}
                                                        className="ml-1 p-0.5 hover:bg-yellow-200 dark:hover:bg-yellow-800 rounded text-yellow-600 dark:text-yellow-400"
                                                    >
                                                        <X className="h-3 w-3" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <ChatMessages
                                    ref={chatMessagesRef}
                                    getOrgBadgeColor={getOrgBadgeColor}
                                />

                                <TypingIndicator />

                                {/* Private assistant drafts (visible only to the asker) */}
                                <BotDraftCard />

                                <ChatInput />
                            </>
                        )}
                    </>
                ) : (
                    <div className="flex-1 flex items-center justify-center">
                        <div className="text-center">
                            <MessageCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <p className="text-muted-foreground">
                                Select a conversation or start a new chat
                            </p>
                        </div>
                    </div>
                )}
                {/* Search in Chat Drawer */}
                <SearchInChatDrawer />
            </div>

            {/* Delete Message Confirmation Dialog */}
            <DeleteMessageDialog />

            {/* Delete Conversation Dialog */}
            <DeleteConversationDialog />

            {/* Inter-org direct-chat consent dialog */}
            {interOrgTarget && (
                <AlertDialog
                    open={!!interOrgTarget}
                    onOpenChange={() => setInterOrgTarget(null)}
                >
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                Cross-organisation chat
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                You are about to start a direct chat with{' '}
                                <strong>{interOrgTarget.name}</strong>, who
                                belongs to a different organisation
                                ({interOrgTarget.orgName || `Org ${
                                    interOrgTarget.orgId
                                }`}). The conversation and any assistant
                                drafts will stay within your organisation's
                                scope.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel
                                onClick={() => setInterOrgTarget(null)}
                            >
                                Cancel
                            </AlertDialogCancel>
                            <AlertDialogAction
                                onClick={handleInterOrgConfirm}
                                className="bg-indigo-600 text-white hover:bg-indigo-700"
                            >
                                Start chat
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </div>
    );
}
