'use client';

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useChatStore, useChatActions } from '@/store/chat-store';
import { useUserMetadata } from '@/hooks/use-user-metadata';

interface DeleteConversationDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function DeleteConversationDialog({ open, onOpenChange }: DeleteConversationDialogProps) {
    const { userId: userIdStr, orgId: orgIdStr } = useUserMetadata();
    const userId = userIdStr ? Number(userIdStr) : null;
    const orgId = orgIdStr ? Number(orgIdStr) : null;
    const selectedConvId = useChatStore((s) => s.selectedConvId);
    const isDeleteDialogOpen = useChatStore((s) => s.isDeleteDialogOpen);
    const setIsDeleteDialogOpen = useChatStore((s) => s.setIsDeleteDialogOpen);
    const actions = useChatActions();

    const handleDelete = async () => {
        if (!selectedConvId) return;
        try {
            await actions.deleteConversation(selectedConvId, userId ?? 0, orgId ?? 0);
            setIsDeleteDialogOpen(false);
        } catch (e) {
            console.error('Failed to delete conversation', e);
        }
    };

    return (
        <Dialog open={open || isDeleteDialogOpen} onOpenChange={(v) => {
            onOpenChange(v);
            setIsDeleteDialogOpen(v);
        }}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Delete Conversation</DialogTitle>
                    <DialogDescription>
                        Are you sure you want to delete this conversation? This action cannot be undone.
                    </DialogDescription>
                </DialogHeader>
                <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                        Cancel
                    </Button>
                    <Button variant="destructive" onClick={handleDelete} disabled={!selectedConvId}>
                        Delete
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
