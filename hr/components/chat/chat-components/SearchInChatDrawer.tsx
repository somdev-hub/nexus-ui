'use client';

import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { useChatStore } from '@/store/chat-store';

interface SearchInChatDrawerProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function SearchInChatDrawer({ open, onOpenChange }: SearchInChatDrawerProps) {
    const searchQuery = useChatStore((s) => s.searchQuery);
    const setSearchQuery = useChatStore((s) => s.setSearchQuery);
    const messages = useChatStore((s) => s.messages);
    const isSearching = useChatStore((s) => s.isSearching);

    const filteredMessages = messages.filter((m) =>
        m.chatMessageText?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <Drawer open={open} onOpenChange={onOpenChange}>
            <DrawerTrigger asChild>
                <button className="text-muted-foreground hover:text-primary transition-colors" aria-label="Search in chat">
                    <Search className="h-4 w-4" />
                </button>
            </DrawerTrigger>
            <DrawerContent className="w-125">
                <DrawerHeader>
                    <DrawerTitle>Search Messages</DrawerTitle>
                    <DrawerDescription>Search through messages in this conversation</DrawerDescription>
                </DrawerHeader>
                <div className="p-4 border-b">
                    <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search messages..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {isSearching ? (
                        <div className="flex items-center justify-center py-8">
                            <span className="text-muted-foreground">Searching...</span>
                        </div>
                    ) : searchQuery.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-8 text-center">
                            <p className="text-sm text-muted-foreground">Type to search messages</p>
                        </div>
                    ) : filteredMessages.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-8 text-center">
                            <p className="text-sm text-muted-foreground">No messages found</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {filteredMessages.map((msg) => (
                                <div key={msg.chatMessageId} className="p-3 rounded-lg border border-border bg-muted/50">
                                    <p className="text-sm text-muted-foreground">
                                        {new Date(msg.sentAt).toLocaleString([], {
                                            month: 'short',
                                            day: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        })}
                                    </p>
                                    <p className="text-sm">{msg.chatMessageText}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </DrawerContent>
        </Drawer>
    );
}
