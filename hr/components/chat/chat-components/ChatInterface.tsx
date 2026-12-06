'use client';

import {
    MessageCircle,
} from 'lucide-react';
import { useCallback, useEffect } from 'react';
import { useChatActions, useChatUI, useConversations, useSelectedConvId } from '@/store/chat-store';
import { useUserMetadata } from '@/hooks/use-user-metadata';
import { useToast } from '@/hooks/use-toast';
import { ChatHeader } from './ChatHeader';
import { ChatSidebar } from './ChatSidebar';
import { ChatMessages } from './ChatMessages';
import { ChatInput } from './ChatInput';
import { ConversationDetails } from './ConversationDetails';
import { TypingIndicator } from './TypingIndicator';
import { SearchInChatDrawer } from './SearchInChatDrawer';
import { DeleteMessageDialog } from './DeleteMessageDialog';
import { DeleteConversationDialog } from './DeleteConversationDialog';

export function ChatInterface({ initialConversationId }: { initialConversationId?: number | null } = {}) {
    const {
        userId: userIdStr,
        orgId: orgIdStr,
    } = useUserMetadata();
    const userId = userIdStr ? Number(userIdStr) : null;
    const orgId = orgIdStr ? Number(orgIdStr) : null;
    const { toast } = useToast();
    const conversations = useConversations();
    const selectedConvId = useSelectedConvId();
    const ui = useChatUI();
    const actions = useChatActions();

    useEffect(() => {
        if (initialConversationId) {
            actions.setSelectedConvId(initialConversationId);
        }
        if (userId && orgId) {
            actions.loadConversations(userId, orgId);
            actions.connectWebSocket(userId, orgId);
        }
    }, [initialConversationId, userId, orgId, actions]);

    // Heartbeat keeps the user marked online while the chat is open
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

    // Live message status (tick) updates for the open conversation
    useEffect(() => {
        if (!ui.wsConnected || !userId || !selectedConvId) return;
        const cleanup = actions.subscribeToStatusUpdates(selectedConvId, userId);
        return cleanup;
    }, [ui.wsConnected, userId, selectedConvId, actions]);

    useEffect(() => {
        if (selectedConvId && userId && orgId) {
            actions.loadConversationDetails(selectedConvId, userId, orgId);
            actions.loadMessages(selectedConvId, userId, orgId);
            actions.setIsConversationDetailsOpen(false);
        }
    }, [selectedConvId, userId, orgId, actions]);

    const handleCreateDirectChat = useCallback(
        async (targetUser: { id: number; name: string; profilePhoto?: string }) => {
            if (!userId || !orgId) return;
            const conv = await actions.createDirectConversation(
                targetUser,
                userId,
                orgId,
                targetUser.name,
                targetUser.profilePhoto ?? undefined
            );
            if (conv) {
                actions.setSelectedConvId(conv.chatConversationId);
                toast({ title: `Chat started with ${targetUser.name}` });
            } else {
                toast({ title: 'Failed to start chat', variant: 'destructive' });
            }
        },
        [userId, orgId, actions, toast]
    );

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
                isLoadingConvs={false}
                selectedConvId={selectedConvId ?? null}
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
                                selectedConvId={selectedConvId}
                            />
                        ) : (
                            <>
                                <ChatMessages selectedConvId={selectedConvId} />
                                <TypingIndicator />
                                <ChatInput selectedConvId={selectedConvId} />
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
        </div>
    );
}
