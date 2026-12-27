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
import { useChatStore, useChatActions } from '@/store/chat-store';
import { useUserMetadata } from '@/hooks/use-user-metadata';

export function DeleteConversationDialog() {
	const { userId: userIdStr, orgId: orgIdStr } = useUserMetadata();
	const userId = userIdStr ? Number(userIdStr) : null;
	const orgId = orgIdStr ? Number(orgIdStr) : null;
	const selectedConvId = useChatStore((s) => s.selectedConvId);
	const isOpen = useChatStore((s) => s.isDeleteDialogOpen);
	const setIsDeleteDialogOpen = useChatStore((s) => s.setIsDeleteDialogOpen);
	const actions = useChatActions();

	const handleDelete = async () => {
		if (!selectedConvId || !userId || !orgId) return;
		try {
			await actions.deleteConversation(selectedConvId, userId, orgId);
			setIsDeleteDialogOpen(false);
		} catch (e) {
			console.error('Failed to delete conversation', e);
		}
	};

	return (
		<AlertDialog open={isOpen} onOpenChange={setIsDeleteDialogOpen}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Delete Conversation</AlertDialogTitle>
					<AlertDialogDescription>
						Are you sure you want to delete this conversation? This action cannot be undone.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel onClick={() => setIsDeleteDialogOpen(false)}>
						Cancel
					</AlertDialogCancel>
					<AlertDialogAction
						variant="destructive"
						onClick={handleDelete}
						disabled={!selectedConvId}
					>
						Delete
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
