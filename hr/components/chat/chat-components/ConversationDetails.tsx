'use client';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import {
    UserPlus,
    X,
} from 'lucide-react';
import { useEffect } from 'react';
import { useChatStore, useChatActions } from '@/store/chat-store';
import { useUserMetadata } from '@/hooks/use-user-metadata';
import { cn } from '@/lib/utils';

interface ConversationDetailsProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function ConversationDetails({ open, onOpenChange }: ConversationDetailsProps) {
    const { userId: userIdStr } = useUserMetadata();
    const userId = userIdStr ? Number(userIdStr) : null;
    const selectedConvId = useChatStore((s) => s.selectedConvId);
    const conversation = useChatStore((s) => s.conversations.find((c) => c.chatConversationId === selectedConvId));
    const participants = conversation?.participants ?? [];
    const actions = useChatActions();

    useEffect(() => {
        if (selectedConvId) {
            actions.loadConversationDetails(selectedConvId, userId ?? 0, 0);
        }
    }, [selectedConvId, actions, userId]);

    if (!conversation) return null;

    const isGroup = conversation.type === 'GROUP';
    const isAdmin = participants.some(
        (p) => p.participantId === userId && p.isAdmin === true
    );

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Conversation details">
                    <X className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="w-140 max-h-150">
                <DialogHeader>
                    <DialogTitle>Conversation Details</DialogTitle>
                    <DialogDescription>
                        Manage settings and participants for this conversation.
                    </DialogDescription>
                </DialogHeader>
                <div className="flex flex-col h-full">
                    <div className="p-4 border-b">
                        <div className="flex items-center gap-4">
                            <Avatar className="h-12 w-12">
                                <AvatarImage src={conversation.avatar || '/placeholder.svg'} />
                                <AvatarFallback>
                                    {(conversation.name || '?').charAt(0).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                                <p className="text-sm font-medium">{conversation.name}</p>
                                <p className="text-xs text-muted-foreground">
                                    {conversation.type === 'DIRECT' ? 'Direct Message' : 'Group Conversation'}
                                </p>
                                {conversation.isInterOrg && (
                                    <Badge variant="outline" className="text-xs">
                                        Inter-org
                                    </Badge>
                                )}
                            </div>
                        </div>
                    </div>

                    <Separator />

                    <div className="p-4 space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium">Mute Conversation</p>
                                <p className="text-xs text-muted-foreground">
                                    You won&#39;t receive notifications for new messages.
                                </p>
                            </div>
                            <Switch
                                checked={conversation.isMuted === true}
                                onCheckedChange={(checked) => {
                                    if (checked) {
                                        actions.muteConversation(selectedConvId!, userId ?? 0, 0);
                                    } else {
                                        actions.unmuteConversation(selectedConvId!, userId ?? 0, 0);
                                    }
                                }}
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium">Block Conversation</p>
                                <p className="text-xs text-muted-foreground">
                                    You won&#39;t receive messages from this conversation.
                                </p>
                            </div>
                            <Switch
                                checked={conversation.isBlocked === true}
                                onCheckedChange={(checked) => {
                                    if (checked) {
                                        actions.blockConversation(selectedConvId!, userId ?? 0, 0);
                                    } else {
                                        actions.unblockConversation(selectedConvId!, userId ?? 0, 0);
                                    }
                                }}
                            />
                        </div>

                        {isGroup && isAdmin && (
                            <>
                                <Separator />
                                <div className="space-y-2">
                                    <p className="text-sm font-medium">Group Admins</p>
                                    <div className="grid grid-cols-2 gap-2">
                                        {participants.map((p) => (
                                            <button
                                                key={p.participantId}
                                                onClick={() => actions.setGroupAdmin(selectedConvId!, p.participantId!, !p.isAdmin, userId ?? 0, 0)}
                                                className={cn(
                                                    'flex items-center gap-2 p-2 rounded-lg border transition-colors',
                                                    p.isAdmin
                                                        ? 'bg-primary text-primary-foreground border-primary'
                                                        : 'bg-background border-border hover:bg-accent'
                                                )}
                                            >
                                                <div className="flex-1 truncate">
                                                    {p.participantName}
                                                </div>
                                                {p.isAdmin && <span className="text-xs">Admin</span>}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </>
                        )}

                        {isGroup && (
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        // Open add participants dialog
                                    }}
                                >
                                    <UserPlus className="h-3 w-3 mr-1" />
                                    Add Participants
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        actions.exitGroup(selectedConvId!, userId ?? 0, 0);
                                        onOpenChange(false);
                                    }}
                                    className="text-destructive"
                                >
                                    Exit Group
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}

