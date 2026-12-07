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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { useUserMetadata } from '@/hooks/use-user-metadata';
import { chatService } from '@/services';
import {
    useChatActions,
    useChatStore,
    useMessages,
    useSelectedConvDetails,
    useSelectedConvId,
} from '@/store/chatStore';
import type { ChatConversation } from '@/types/chat';
import { Check, Edit2, Flag, Loader2 } from 'lucide-react';
import { useState } from 'react';

interface ConversationDetailsProps {
    conversations: ChatConversation[];
}

export function ConversationDetails({
    conversations,
}: ConversationDetailsProps) {
    const { userId: userIdStr, orgId: orgIdStr } = useUserMetadata();
    const userId = userIdStr ? Number(userIdStr) : null;
    const orgId = orgIdStr ? Number(orgIdStr) : null;
    const { toast } = useToast();

    const selectedConvId = useSelectedConvId();
    const selectedConvDetails = useSelectedConvDetails();
    const messages = useMessages();
    const pinnedMessages = messages.filter((m) => m.isPinned);
    const actions = useChatActions();

    const selectedConv =
        conversations.find((c) => c.chatConversationId === selectedConvId) ??
        null;

    const isGroup =
        selectedConvDetails?.chatConversationType === 'GROUP' ||
        selectedConv?.chatConversationType === 'GROUP';

    const isDeleteDialogOpen = useChatStore((s) => s.isDeleteDialogOpen);
    const actionLoading = useChatStore((s) => s.actionLoading);
    const isConversationDetailsOpen = useChatStore(
        (s) => s.isConversationDetailsOpen
    );

    // Check if current user is admin or creator of the group
    const currentUserParticipant =
        selectedConvDetails?.chatConversationParticipants?.find(
            (p) => p.participantId === userId
        );
    const isAdminOrCreator =
        currentUserParticipant?.isAdmin ||
        currentUserParticipant?.isChatCreator ||
        false;

    // Local edit state for inline editing
    const [isEditingName, setIsEditingName] = useState(false);
    const [isEditingDescription, setIsEditingDescription] = useState(false);
    const [localName, setLocalName] = useState('');
    const [localDescription, setLocalDescription] = useState('');
    const [avatarFileInput, setAvatarFileInput] =
        useState<HTMLInputElement | null>(null);

    const handleSaveName = async () => {
        if (!selectedConvId || !userId || !orgId) return;
        try {
            await chatService.updateConversation(
                selectedConvId,
                localName.trim() || undefined,
                undefined,
                undefined,
                orgId,
                userId ?? undefined
            );
            setIsEditingName(false);
            toast({ title: 'Name updated' });
        } catch (e: unknown) {
            toast({
                title: 'Failed to update name',
                description: e instanceof Error ? e.message : 'Unknown error',
                variant: 'destructive',
            });
        }
    };

    const handleSaveDescription = async () => {
        if (!selectedConvId || !userId || !orgId) return;
        try {
            await chatService.updateConversation(
                selectedConvId,
                undefined,
                localDescription.trim() || undefined,
                undefined,
                orgId,
                userId ?? undefined
            );
            setIsEditingDescription(false);
            toast({ title: 'Description updated' });
        } catch (e: unknown) {
            toast({
                title: 'Failed to update description',
                description: e instanceof Error ? e.message : 'Unknown error',
                variant: 'destructive',
            });
        }
    };

    const handleAvatarEditClick = () => {
        avatarFileInput?.click();
    };

    const handleAvatarChange = async (
        e: React.ChangeEvent<HTMLInputElement>
    ) => {
        const file = e.target.files?.[0];
        if (!file || !selectedConvId || !userId || !orgId) return;
        try {
            await chatService.updateConversation(
                selectedConvId,
                undefined,
                undefined,
                file,
                orgId,
                userId ?? undefined
            );
            toast({ title: 'Avatar updated' });
        } catch (e: unknown) {
            toast({
                title: 'Failed to update avatar',
                description: e instanceof Error ? e.message : 'Unknown error',
                variant: 'destructive',
            });
        }
    };

    const handleDeleteConversation = async () => {
        if (!selectedConvId || !userId || !orgId) return;
        await actions.deleteConversation(selectedConvId, userId, orgId);
    };

    const handlePinnedMessageClick = () => {
        // scrollToMessage is handled by ChatMessages ref in parent
    };

    return (
        <div className="flex-1 overflow-y-auto">
            {!isConversationDetailsOpen ? null : (
                <div
                    className={`mx-auto transition-all duration-300 ${isConversationDetailsOpen ? 'translate-y-0 opacity-100 pointer-events-auto' : 'translate-y-full opacity-0 pointer-events-none'}`}
                >
                    {/* Cover / Avatar area */}
                    <div className="flex items-center gap-4 p-6">
                        <div className="relative animate-in zoom-in-50 fade-in duration-300 delay-150">
                            <Avatar className="h-24 w-24 ring-4 ring-background shadow-lg">
                                <AvatarImage
                                    src={
                                        selectedConvDetails?.chatConversationAvatar ||
                                        selectedConv?.otherParticipantAvatar
                                    }
                                />
                                <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                                    {selectedConvDetails?.chatConversationName?.charAt(
                                        0
                                    ) ||
                                        selectedConv?.otherParticipantName?.charAt(
                                            0
                                        ) ||
                                        '?'}
                                </AvatarFallback>
                            </Avatar>
                            {isGroup && isAdminOrCreator && (
                                <Button
                                    size="icon"
                                    className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full z-10 h-8 w-8"
                                    onClick={handleAvatarEditClick}
                                    aria-label="Edit avatar"
                                >
                                    <Edit2 className="h-4 w-4" />
                                </Button>
                            )}
                            <input
                                ref={setAvatarFileInput}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleAvatarChange}
                            />
                        </div>
                        {/* Name & Type */}
                        <div className="flex flex-col gap-1 w-full">
                            <div className="flex items-center gap-2">
                                {isEditingName ? (
                                    <div className="flex items-center gap-2 w-full">
                                        <input
                                            autoFocus
                                            value={localName}
                                            onChange={(e) =>
                                                setLocalName(e.target.value)
                                            }
                                            onBlur={() => {
                                                setLocalName(
                                                    selectedConvDetails?.chatConversationName ||
                                                        ''
                                                );
                                                setIsEditingName(false);
                                            }}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleSaveName();
                                                }
                                                if (e.key === 'Escape') {
                                                    setLocalName(
                                                        selectedConvDetails?.chatConversationName ||
                                                            ''
                                                    );
                                                    setIsEditingName(false);
                                                }
                                            }}
                                            className="text-2xl font-bold bg-transparent border-none outline-none w-full"
                                        />
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            onClick={handleSaveName}
                                            aria-label="Save name"
                                        >
                                            <Check className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2 w-full">
                                        <h3 className="text-2xl font-bold w-full">
                                            {selectedConvDetails?.chatConversationName ||
                                                selectedConv?.chatConversationName ||
                                                selectedConv?.otherParticipantName ||
                                                'Conversation'}
                                        </h3>
                                        {isGroup && isAdminOrCreator && (
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                onClick={() => {
                                                    setLocalName(
                                                        selectedConvDetails?.chatConversationName ??
                                                            ''
                                                    );
                                                    setIsEditingName(true);
                                                }}
                                                aria-label="Edit name"
                                            >
                                                <Edit2 className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                                <Badge variant="secondary" className="text-xs">
                                    {selectedConvDetails?.chatConversationType ||
                                        'Direct'}
                                </Badge>
                                {selectedConvDetails?.isInterOrg && (
                                    <Badge
                                        variant="outline"
                                        className="text-xs bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                                    >
                                        Inter-org
                                    </Badge>
                                )}
                            </div>
                            {isEditingDescription ? (
                                <div className="flex items-center gap-2 mt-1 w-full">
                                    <input
                                        autoFocus
                                        value={localDescription}
                                        onChange={(e) =>
                                            setLocalDescription(e.target.value)
                                        }
                                        onBlur={() => {
                                            setLocalDescription(
                                                selectedConvDetails?.chatConversationDescription ??
                                                    ''
                                            );
                                            setIsEditingDescription(false);
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleSaveDescription();
                                            }
                                            if (e.key === 'Escape') {
                                                setLocalDescription(
                                                    selectedConvDetails?.chatConversationDescription ??
                                                        ''
                                                );
                                                setIsEditingDescription(false);
                                            }
                                        }}
                                        className="bg-transparent border-none outline-none w-full text-sm text-muted-foreground"
                                        placeholder="Add a description..."
                                    />
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        onClick={handleSaveDescription}
                                        aria-label="Save description"
                                    >
                                        <Check className="h-4 w-4" />
                                    </Button>
                                </div>
                            ) : selectedConvDetails?.chatConversationDescription ? (
                                <div className="flex items-center gap-2 mt-1 w-full">
                                    <p className="text-sm text-muted-foreground w-full">
                                        {
                                            selectedConvDetails.chatConversationDescription
                                        }
                                    </p>
                                    {isAdminOrCreator && (
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            onClick={() => {
                                                setLocalDescription(
                                                    selectedConvDetails.chatConversationDescription ??
                                                        ''
                                                );
                                                setIsEditingDescription(true);
                                            }}
                                            aria-label="Edit description"
                                        >
                                            <Edit2 className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                            ) : null}
                        </div>
                    </div>

                    <div className=" px-6 pb-6 space-y-6">
                        <Separator />

                        {/* Participants */}
                        <div className="space-y-3">
                            <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                                Participants (
                                {selectedConvDetails
                                    ?.chatConversationParticipants?.length || 0}
                                )
                            </h4>
                            <div className="space-y-2">
                                {selectedConvDetails?.chatConversationParticipants?.map(
                                    (p) => (
                                        <div
                                            key={p.participantId}
                                            className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors"
                                        >
                                            <Avatar className="h-10 w-10">
                                                <AvatarImage
                                                    src={p.participantAvatar}
                                                />
                                                <AvatarFallback>
                                                    {(
                                                        p.participantName || '?'
                                                    ).charAt(0)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <p className="text-sm font-medium truncate">
                                                        {p.participantName ||
                                                            'Unknown'}
                                                    </p>
                                                    {(p.isAdmin ||
                                                        p.isChatCreator) && (
                                                        <Badge
                                                            variant="secondary"
                                                            className="text-[9px] bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200"
                                                        >
                                                            Admin
                                                        </Badge>
                                                    )}
                                                    {p.isChatCreator && (
                                                        <Badge
                                                            variant="secondary"
                                                            className="text-[9px] bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                                                        >
                                                            Creator
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="text-xs text-muted-foreground truncate">
                                                    {p.participantRole}
                                                </p>
                                            </div>
                                            {isGroup &&
                                                isAdminOrCreator &&
                                                p.participantId !== userId && (
                                                    <div className="flex items-center gap-1">
                                                        {(selectedConvDetails?.chatConversationParticipants?.find(
                                                            (p) =>
                                                                p.participantId ===
                                                                userId
                                                        )?.isAdmin ||
                                                            selectedConvDetails?.chatConversationParticipants?.find(
                                                                (p) =>
                                                                    p.participantId ===
                                                                    userId
                                                            )
                                                                ?.isChatCreator) && (
                                                            <>
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    className="h-7 text-xs"
                                                                    disabled={
                                                                        actionLoading?.memberId ===
                                                                        p.participantId
                                                                    }
                                                                    onClick={() =>
                                                                        actions.setGroupAdmin(
                                                                            selectedConvId!,
                                                                            p.participantId,
                                                                            !p.isAdmin,
                                                                            userId!,
                                                                            orgId!
                                                                        )
                                                                    }
                                                                >
                                                                    {actionLoading?.memberId ===
                                                                        p.participantId &&
                                                                    actionLoading?.action ===
                                                                        'admin' ? (
                                                                        <Loader2 className="h-3 w-3 animate-spin" />
                                                                    ) : p.isAdmin ? (
                                                                        'Remove Admin'
                                                                    ) : (
                                                                        'Make Admin'
                                                                    )}
                                                                </Button>
                                                                <Button
                                                                    size="sm"
                                                                    variant="destructive"
                                                                    className="h-7 text-xs"
                                                                    disabled={
                                                                        actionLoading?.memberId ===
                                                                        p.participantId
                                                                    }
                                                                    onClick={() =>
                                                                        actions.removeGroupMember(
                                                                            selectedConvId!,
                                                                            p.participantId,
                                                                            userId!,
                                                                            orgId!
                                                                        )
                                                                    }
                                                                >
                                                                    {actionLoading?.memberId ===
                                                                        p.participantId &&
                                                                    actionLoading?.action ===
                                                                        'remove' ? (
                                                                        <Loader2 className="h-3 w-3 animate-spin" />
                                                                    ) : (
                                                                        'Remove'
                                                                    )}
                                                                </Button>
                                                            </>
                                                        )}
                                                    </div>
                                                )}
                                        </div>
                                    )
                                )}
                            </div>
                        </div>

                        {/* Pinned Messages */}
                        {pinnedMessages.length > 0 && (
                            <div className="space-y-3">
                                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                                    <Flag className="h-4 w-4" />
                                    Pinned Messages ({pinnedMessages.length})
                                </h4>
                                <div className="space-y-2">
                                    {pinnedMessages.map((msg) => (
                                        <button
                                            key={msg.chatMessageId}
                                            onClick={handlePinnedMessageClick}
                                            className="w-full text-left p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors"
                                        >
                                            <p className="text-sm line-clamp-2">
                                                {msg.chatMessageText}
                                            </p>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                {msg.chatConversationParticipant
                                                    ?.participantName ||
                                                    'Unknown'}
                                                &middot;{' '}
                                                {new Date(
                                                    msg.sentAt
                                                ).toLocaleDateString()}
                                            </p>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Delete Confirmation Dialog */}
            <AlertDialog
                open={isDeleteDialogOpen}
                onOpenChange={(open) => {
                    if (!open) actions.setIsDeleteDialogOpen(false);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete this group and all its
                            messages. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteConversation}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
