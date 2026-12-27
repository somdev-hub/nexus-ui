'use client';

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
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { useChatActions, useChatUI } from '@/store/chatStore';
import type { ChatConversation } from '@/types/chat';
import { IconDotsVertical } from '@tabler/icons-react';
import {
    ArrowUpToLine,
    Ban,
    Bell,
    BellOff,
    Download,
    Loader2,
    LogOut,
    Search,
    Trash2,
} from 'lucide-react';

interface ChatOptionsMenuProps {
    conversation: ChatConversation | null;
    conversationId?: number | null;
    isMuted?: boolean;
    isBlocked?: boolean;
    userId: number | null;
    orgId: number | null;
    variant?: 'header' | 'sidebar';
    onScrollToTop?: () => void;
    className?: string;
    trigger?: React.ReactNode;
}

export function ChatOptionsMenu({
    conversation,
    conversationId,
    isMuted: isMutedProp,
    isBlocked: isBlockedProp,
    variant = 'header',
    userId,
    orgId,
    onScrollToTop,
    className,
    trigger,
}: ChatOptionsMenuProps) {
    const ui = useChatUI();
    const actions = useChatActions();
    const { toast } = useToast();
    const [showBlockDialog, setShowBlockDialog] = useState(false);

    const convId = conversationId ?? conversation?.chatConversationId;
    const isGroup = conversation?.chatConversationType === 'GROUP';
    const isAdminOrCreator = conversation?.chatConversationParticipants?.some(
        (p) => p.participantId === userId && (p.isAdmin || p.isChatCreator)
    );
    const isCreator = conversation?.chatConversationParticipants?.find(
        (p) => p.participantId === userId
    )?.isChatCreator;
    const isMuted = isMutedProp === true || conversation?.isMuted === true;
    const isBlocked =
        isBlockedProp === true || conversation?.isBlocked === true;

    const handleMute = async () => {
        if (!userId || !orgId || !convId) {
            toast({
                title: 'Cannot mute',
                description: `userId: ${userId}, orgId: ${orgId}, convId: ${convId}`,
                variant: 'destructive',
            });
            return;
        }
        try {
            if (isMuted) {
                await actions.unmuteConversation(convId, userId, orgId);
                toast({ title: 'Conversation unmuted', variant: 'default' });
            } else {
                await actions.muteConversation(convId, userId, orgId);
                toast({ title: 'Conversation muted', variant: 'default' });
            }
        } catch (e) {
            toast({
                title: 'Failed to update mute',
                description:
                    (e as { message?: string })?.message || 'Unknown error',
                variant: 'destructive',
            });
        }
    };

    const handleBlock = async () => {
        if (!userId || !orgId || !convId) return;
        try {
            if (isBlocked) {
                await actions.unblockConversation(convId, userId, orgId);
                toast({ title: 'Conversation unblocked', variant: 'default' });
            } else {
                await actions.blockConversation(convId, userId, orgId);
                toast({ title: 'Conversation blocked', variant: 'default' });
            }
        } catch (e) {
            toast({
                title: 'Failed to update block state',
                description:
                    (e as { message?: string })?.message || 'Unknown error',
                variant: 'destructive',
            });
        }
    };

    const handleClearChat = async () => {
        if (!userId || !orgId || !convId) return;
        try {
            await actions.clearChatForSelf(convId, userId, orgId);
            toast({ title: 'Chat cleared', variant: 'default' });
        } catch (e) {
            toast({ title: 'Failed to clear', variant: 'destructive' });
        }
    };

    const handleExitGroup = async () => {
        if (!userId || !orgId || !convId) return;
        try {
            await actions.exitGroup(convId, userId, orgId);
            toast({ title: 'Left the group', variant: 'default' });
        } catch (e) {
            toast({ title: 'Failed to exit group', variant: 'destructive' });
        }
    };

    const handleDownload = async () => {
        if (!userId || !orgId || !convId) return;
        try {
            await actions.downloadChat(convId, userId, orgId);
        } catch (e) {
            toast({ title: 'Failed to download', variant: 'destructive' });
        }
    };

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger
                    asChild
                    onClick={(e) => e.stopPropagation()}
                >
                    {trigger ? (
                        trigger
                    ) : (
                        <Button
                            size="icon"
                            variant="ghost"
                            className={cn('h-9 w-9', className)}
                            aria-label="Conversation options"
                        >
                            <IconDotsVertical className="h-5 w-5" />
                        </Button>
                    )}
                </DropdownMenuTrigger>
                <DropdownMenuContent
                    className="w-56"
                    align="end"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Normal options */}
                    <DropdownMenuItem
                        onClick={handleMute}
                        className="flex items-center gap-2"
                    >
                        {isMuted ? (
                            <Bell className="h-4 w-4" />
                        ) : (
                            <BellOff className="h-4 w-4" />
                        )}
                        {isMuted ? 'Unmute Conversation' : 'Mute Conversation'}
                    </DropdownMenuItem>

                    {variant === 'header' && (
                        <DropdownMenuItem
                            onClick={handleDownload}
                            disabled={ui.isDownloadingChat}
                            className="flex items-center gap-2"
                        >
                            {ui.isDownloadingChat ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Download className="h-4 w-4" />
                            )}
                            Download Chat
                        </DropdownMenuItem>
                    )}

                    {variant === 'header' && (
                        <DropdownMenuItem
                            onClick={() => actions.setIsSearchInChatOpen(true)}
                            className="flex items-center gap-2"
                        >
                            <Search className="h-4 w-4" />
                            Search in Chat
                        </DropdownMenuItem>
                    )}

                    {onScrollToTop && (
                        <DropdownMenuItem
                            onClick={onScrollToTop}
                            className="flex items-center gap-2"
                        >
                            <ArrowUpToLine className="h-4 w-4" />
                            Go to First Message
                        </DropdownMenuItem>
                    )}

                    {/* Separator before destructive options */}
                    <DropdownMenuSeparator />

                    {/* Destructive options */}
                    {variant === 'header' && (
                        <DropdownMenuItem
                            onClick={handleClearChat}
                            disabled={ui.isClearingChat}
                            className="flex items-center gap-2 text-destructive"
                        >
                            {ui.isClearingChat ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Trash2 className="h-4 w-4" />
                            )}
                            Clear Chat
                        </DropdownMenuItem>
                    )}

                    <DropdownMenuItem
                        onClick={() => {
                            if (isBlocked) {
                                handleBlock();
                            } else {
                                setShowBlockDialog(true);
                            }
                        }}
                        className={cn(
                            'flex items-center gap-2',
                            isBlocked ? '' : 'text-destructive'
                        )}
                    >
                        <Ban className="h-4 w-4" />
                        {isBlocked
                            ? 'Unblock Conversation'
                            : 'Block Conversation'}
                    </DropdownMenuItem>

                    {isAdminOrCreator && (
                        <DropdownMenuItem
                            onClick={() => actions.setIsDeleteDialogOpen(true)}
                            disabled={ui.isDeletingConversation}
                            className="flex items-center gap-2 text-destructive"
                        >
                            {ui.isDeletingConversation ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Trash2 className="h-4 w-4" />
                            )}
                            {conversation?.chatConversationType === 'GROUP'
                                ? 'Delete Group'
                                : 'Delete Conversation'}
                        </DropdownMenuItem>
                    )}

                    {isGroup && !isCreator && (
                        <DropdownMenuItem
                            onClick={handleExitGroup}
                            className="flex items-center gap-2 text-destructive"
                        >
                            <LogOut className="h-4 w-4" />
                            Exit Group
                        </DropdownMenuItem>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>

            <AlertDialog
                open={showBlockDialog}
                onOpenChange={setShowBlockDialog}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Block conversation?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will block this conversation and hide its
                            messages. You won&apos;t receive notifications from
                            it. You can unblock it at any time from the
                            conversation options.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleBlock}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            Block
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
