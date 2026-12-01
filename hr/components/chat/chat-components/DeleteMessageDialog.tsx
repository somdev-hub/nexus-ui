'use client';

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { useChatStore, useChatActions } from '@/store/chat-store';
import { useUserMetadata } from '@/hooks/use-user-metadata';

interface DeleteMessageDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function DeleteMessageDialog({ open, onOpenChange }: DeleteMessageDialogProps) {
    const { userId: userIdStr, orgId: orgIdStr } = useUserMetadata();
    const userId = userIdStr ? Number(userIdStr) : null;
    const orgId = orgIdStr ? Number(orgIdStr) : null;
    const messageToDelete = useChatStore((s) => s.messageToDelete);
    const selectedConvId = useChatStore((s) => s.selectedConvId);
    const isDeleteMessageDialogOpen = useChatStore((s) => s.isDeleteMessageDialogOpen);
    const setIsDeleteMessageDialogOpen = useChatStore((s) => s.setIsDeleteMessageDialogOpen);
    const setMessageToDelete = useChatStore((s) => s.setMessageToDelete);
    const actions = useChatActions();

    const handleDelete = async () => {
        if (!messageToDelete || !selectedConvId || !userId || !orgId) return;
        try {
            await actions.deleteMessage(selectedConvId, messageToDelete.chatMessageId, userId, orgId, true);
            setIsDeleteMessageDialogOpen(false);
            setMessageToDelete(null);
        } catch (e) {
            console.error('Failed to delete message', e);
        }
    };

    return (
        <Dialog open={open || isDeleteMessageDialogOpen} onOpenChange={(v) => {
            onOpenChange(v);
            setIsDeleteMessageDialogOpen(v);
        }}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Delete message">
                    <Trash2 className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Delete Message</DialogTitle>
                    <DialogDescription>
                        Are you sure you want to delete this message? This action cannot be undone.
                    </DialogDescription>
                </DialogHeader>
                <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => {
                        setIsDeleteMessageDialogOpen(false);
                        setMessageToDelete(null);
                    }}>
                        Cancel
                    </Button>
                    <Button
                        variant="destructive"
                        onClick={handleDelete}
                        disabled={!messageToDelete}
                    >
                        Delete
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
