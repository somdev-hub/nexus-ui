'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Search, X } from 'lucide-react';
import { useChatStore, useChatActions } from '@/store/chatStore';
import { useUserMetadata } from '@/hooks/use-user-metadata';
import { useEffect, useRef } from 'react';

export function SearchInChatDrawer() {
    const { userId: userIdStr, orgId: orgIdStr } = useUserMetadata();
    const userId = userIdStr ? Number(userIdStr) : null;
    const orgId = orgIdStr ? Number(orgIdStr) : null;
    const selectedConvId = useChatStore((s) => s.selectedConvId);
    const isOpen = useChatStore((s) => s.isSearchInChatOpen);
    const searchQuery = useChatStore((s) => s.searchQueryInChat);
    const searchResults = useChatStore((s) => s.searchResultsInChat);
    const isSearching = useChatStore((s) => s.isSearchingInChat);
    const actions = useChatActions();
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Debounced search
    useEffect(() => {
        if (!isOpen || !selectedConvId || !userId || !orgId) return;
        if (!searchQuery.trim()) {
            actions.setSearchResultsInChat([]);
            return;
        }

        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
        }

        debounceRef.current = setTimeout(() => {
            actions.searchMessages(selectedConvId, userId, orgId, searchQuery);
        }, 300);

        return () => {
            if (debounceRef.current) {
                clearTimeout(debounceRef.current);
            }
        };
    }, [searchQuery, isOpen, selectedConvId, userId, orgId, actions]);

    // Clear search state when drawer closes
    useEffect(() => {
        if (!isOpen) {
            actions.setSearchQueryInChat('');
            actions.setSearchResultsInChat([]);
        }
    }, [isOpen, actions]);

    return (
        <div
            className={`absolute right-0 top-0 h-full w-80 md:w-80 lg:w-96 border-l border-border bg-background z-50 shadow-lg flex flex-col transition-all duration-200 ${isOpen ? 'translate-x-0 opacity-100 pointer-events-auto' : 'translate-x-full opacity-0 pointer-events-none'}`}
        >
            <div className="flex items-center gap-3 p-3 border-b bg-background">
                <button
                    onClick={() => actions.setIsSearchInChatOpen(false)}
                    className="rounded-sm p-1 hover:bg-muted"
                >
                    <X className="h-4 w-4" />
                </button>
                <h3 className="font-semibold">Search in Chat</h3>
            </div>
            <div className="p-4 flex-1 min-h-0 flex flex-col gap-4">
                <div className="flex gap-2 shrink-0">
                    <Input
                        placeholder="Search messages..."
                        value={searchQuery}
                        onChange={(e) =>
                            actions.setSearchQueryInChat(e.target.value)
                        }
                        onKeyDown={(e) =>
                            e.key === 'Enter' &&
                            selectedConvId &&
                            userId &&
                            orgId &&
                            actions.searchMessages(
                                selectedConvId,
                                userId,
                                orgId,
                                searchQuery
                            )
                        }
                    />
                    <Button
                        onClick={() =>
                            selectedConvId &&
                            userId &&
                            orgId &&
                            actions.searchMessages(
                                selectedConvId,
                                userId,
                                orgId,
                                searchQuery
                            )
                        }
                        disabled={
                            !searchQuery.trim() ||
                            isSearching ||
                            !selectedConvId ||
                            !userId ||
                            !orgId
                        }
                    >
                        {isSearching ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Search className="h-4 w-4" />
                        )}
                    </Button>
                </div>
                {searchResults.length > 0 && (
                    <ScrollArea className="flex-1 min-h-0">
                        <div className="space-y-2">
                            {searchResults.map((msg) => (
                                <div
                                    key={msg.chatMessageId}
                                    className="p-3 border rounded-lg hover:bg-muted cursor-pointer"
                                    onClick={() => {
                                        actions.setScrollToMessageId(
                                            msg.chatMessageId
                                        );
                                        actions.setIsSearchInChatOpen(false);
                                    }}
                                >
                                    <div className="flex items-center gap-2 mb-1">
                                        <Avatar className="h-6 w-6">
                                            <AvatarImage
                                                src={
                                                    msg
                                                        .chatConversationParticipant
                                                        ?.participantAvatar
                                                }
                                            />
                                            <AvatarFallback>
                                                {msg.chatConversationParticipant?.participantName?.charAt(
                                                    0
                                                ) || '?'}
                                            </AvatarFallback>
                                        </Avatar>
                                        <p className="text-sm font-medium">
                                            {
                                                msg.chatConversationParticipant
                                                    ?.participantName
                                            }
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {new Date(
                                                msg.sentAt
                                            ).toLocaleString()}
                                        </p>
                                    </div>
                                    <p className="text-sm ml-8">
                                        {msg.chatMessageText}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </ScrollArea>
                )}
                {searchQuery && searchResults.length === 0 && !isSearching && (
                    <p className="text-sm text-muted-foreground text-center py-4 flex-1">
                        No results found
                    </p>
                )}
            </div>
        </div>
    );
}
