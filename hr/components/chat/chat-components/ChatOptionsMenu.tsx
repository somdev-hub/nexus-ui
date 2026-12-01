'use client';

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { MoreHorizontal } from 'lucide-react';
import { useChatActions } from '@/store/chat-store';

interface ChatOptionsMenuProps {
    conversationId: number;
    userId: number;
    orgId: number;
    isGroup: boolean;
    isMuted: boolean;
    isBlocked: boolean;
    variant?: string;
    onScrollToTop?: () => void;
}

export function ChatOptionsMenu({
    conversationId,
    userId,
    orgId,
    isGroup,
    isMuted,
    isBlocked,
}: ChatOptionsMenuProps) {
    const actions = useChatActions();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Conversation options">
                    <MoreHorizontal className="h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                    onClick={() => {
                        if (isMuted) {
                            actions.unmuteConversation(conversationId, userId, orgId);
                        } else {
                            actions.muteConversation(conversationId, userId, orgId);
                        }
                    }}
                    className="flex items-center gap-2"
                >
                    {isMuted ? 'Unmute' : 'Mute'}
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => {
                        if (isBlocked) {
                            actions.unblockConversation(conversationId, userId, orgId);
                        } else {
                            actions.blockConversation(conversationId, userId, orgId);
                        }
                    }}
                    className="flex items-center gap-2"
                >
                    {isBlocked ? 'Unblock' : 'Block'}
                </DropdownMenuItem>
                {isGroup && (
                    <>
                        <DropdownMenuItem
                            onClick={() => {
                                actions.exitGroup(conversationId, userId, orgId);
                            }}
                            className="flex items-center gap-2 text-destructive"
                        >
                            Exit Group
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                    </>
                )}
                <DropdownMenuItem
                    onClick={() => {
                        actions.clearChatForSelf(conversationId, userId, orgId);
                    }}
                    className="flex items-center gap-2 text-destructive"
                >
                    Clear Chat for Me
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => {
                        actions.downloadChat(conversationId, userId, orgId);
                    }}
                    className="flex items-center gap-2"
                >
                    Download Chat
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
