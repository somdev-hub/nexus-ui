'use client';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetDescription } from '@/components/ui/sheet';
import {
    MessageCircle,
    Plus,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useChatActions, useConversations, useSelectedConvId, useSelectedConvDetails } from '@/store/chat-store';
import { useUserMetadata } from '@/hooks/use-user-metadata';
import { ChatHeader } from './ChatHeader';
import { ChatSidebar } from './ChatSidebar';
import { ChatMessages } from './ChatMessages';
import { ChatInput } from './ChatInput';
import { ConversationDetails } from './ConversationDetails';
import { ChatOptionsMenu } from './ChatOptionsMenu';
import { TypingIndicator } from './TypingIndicator';
import { SearchInChatDrawer } from './SearchInChatDrawer';
import { DeleteMessageDialog } from './DeleteMessageDialog';
import { DeleteConversationDialog } from './DeleteConversationDialog';

export function ChatInterface() {
    const { userId: userIdStr, orgId: orgIdStr } = useUserMetadata();
    const userId = userIdStr ? Number(userIdStr) : null;
    const orgId = orgIdStr ? Number(orgIdStr) : null;
    const selectedConvId = useSelectedConvId();
    const selectedConv = useSelectedConvDetails();
    const conversations = useConversations();
    const actions = useChatActions();
    const [newChatOpen, setNewChatOpen] = useState(false);
    const [convDetailsOpen, setConvDetailsOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);

    useEffect(() => {
        if (orgId && userId) {
            actions.loadConversations(orgId, userId);
        }
    }, [orgId, userId, actions]);

    const handleConversationClick = (convId: number) => {
        actions.setSelectedConvId(convId);
    };

    return (
        <div className="flex h-[calc(100vh-4rem)] w-full">
            {/* Sidebar */}
            <div className="hidden lg:flex flex-col w-80 border-r border-border bg-background">
                <div className="flex items-center justify-between p-4 border-b border-border">
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">
                            C
                        </div>
                        <span className="text-lg font-bold tracking-tight">Nexus Chat</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <SearchInChatDrawer open={searchOpen} onOpenChange={setSearchOpen} />
                        <Sheet open={newChatOpen} onOpenChange={setNewChatOpen}>
                            <SheetTrigger asChild>
                                <Button variant="outline" size="icon" aria-label="New conversation">
                                    <Plus className="h-4 w-4" />
                                </Button>
                            </SheetTrigger>
                            <SheetContent className="w-140">
                                <SheetHeader>
                                    <SheetTitle>New Conversation</SheetTitle>
                                    <SheetDescription>Start a direct message or group chat</SheetDescription>
                                </SheetHeader>
                                <div className="p-4">
                                    <p className="text-sm text-muted-foreground">Coming soon - direct and group chat creation</p>
                                </div>
                            </SheetContent>
                        </Sheet>
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto p-2">
                    <ChatSidebar
                        conversations={conversations}
                        isLoadingConvs={false}
                        selectedConvId={selectedConvId ?? null}
                        onSelectConversation={handleConversationClick}
                    />
                </div>
            </div>

            {/* Main content */}
            <div className="flex-1 flex flex-col bg-background">
                {selectedConv ? (
                    <>
                        <div className="flex items-center justify-between p-4 border-b border-border bg-background">
                            <ChatHeader />
                            <div className="flex items-center gap-2">
                                <ConversationDetails open={convDetailsOpen} onOpenChange={setConvDetailsOpen} />
                                <ChatOptionsMenu
                                    conversationId={selectedConv.chatConversationId}
                                    userId={userId ?? 0}
                                    orgId={orgId ?? 0}
                                    isGroup={selectedConv.chatConversationType === 'GROUP'}
                                    isMuted={selectedConv.isMuted === true}
                                    isBlocked={selectedConv.isBlocked === true}
                                />
                                <DeleteMessageDialog open={false} onOpenChange={() => {}} />
                                <DeleteConversationDialog open={false} onOpenChange={() => {}} />
                            </div>
                        </div>
                        <div className="flex-1 flex flex-col min-h-0">
                            <TypingIndicator />
                            <Separator className="my-2" />
                            <ChatMessages />
                            <Separator className="my-2" />
                            <ChatInput />
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
                        <MessageCircle className="h-12 w-12 opacity-20 mb-2" />
                        <p className="text-sm">Select a conversation to start messaging</p>
                    </div>
                )}
            </div>
        </div>
    );
}
