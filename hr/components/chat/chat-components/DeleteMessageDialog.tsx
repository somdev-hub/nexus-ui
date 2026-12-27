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

export function DeleteMessageDialog() {
	const { userId: userIdStr, orgId: orgIdStr } = useUserMetadata();
	const userId = userIdStr ? Number(userIdStr) : null;
	const orgId = orgIdStr ? Number(orgIdStr) : null;
	const messageToDelete = useChatStore((s) => s.messageToDelete);
	const selectedConvId = useChatStore((s) => s.selectedConvId);
	const isOpen = useChatStore((s) => s.isDeleteMessageDialogOpen);
	const setIsDeleteMessageDialogOpen = useChatStore(
		(s) => s.setIsDeleteMessageDialogOpen
	);
	const setMessageToDelete = useChatStore((s) => s.setMessageToDelete);
	const actions = useChatActions();

	const handleDelete = async () => {
		if (!messageToDelete || !selectedConvId || !userId || !orgId) return;
		try {
			await actions.deleteMessage(
				selectedConvId,
				messageToDelete.chatMessageId,
				userId,
				orgId,
				true
			);
			setIsDeleteMessageDialogOpen(false);
			setMessageToDelete(null);
		} catch (e) {
			console.error('Failed to delete message', e);
		}
	};

	return (
		<AlertDialog open={isOpen} onOpenChange={setIsDeleteMessageDialogOpen}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Delete Message</AlertDialogTitle>
					<AlertDialogDescription>
						Are you sure you want to delete this message? This action cannot be undone.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel onClick={() => {
						setIsDeleteMessageDialogOpen(false);
						setMessageToDelete(null);
					}}>
						Cancel
					</AlertDialogCancel>
					<AlertDialogAction
						variant="destructive"
						onClick={handleDelete}
						disabled={!messageToDelete}
					>
						Delete
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
