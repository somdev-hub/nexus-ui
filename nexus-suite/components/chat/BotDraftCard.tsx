'use client';

import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useChatStore, useChatActions } from '@/store/chatStore';
import { useUserMetadata } from '@/hooks/use-user-metadata';
import { useToast } from '@/hooks/use-toast';
import type { BotDraftDto } from '@/types/chat';
import {
	AlertTriangle,
	Check,
	Loader2,
	Trash2,
	Edit3,
	ShieldCheck,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import Image from 'next/image';

const BOT_ID = -1;

export function BotDraftCard() {
	const { userId: userIdStr, orgId: orgIdStr } = useUserMetadata();
	const userId = userIdStr ? Number(userIdStr) : null;
	const orgId = orgIdStr ? Number(orgIdStr) : null;
	const selectedConvId = useChatStore((s) => s.selectedConvId);
	const botDrafts = useChatStore((s) => s.botDrafts);
	const botDraftLoading = useChatStore((s) => s.botDraftLoading);
	const botStatus = useChatStore((s) => s.botStatus);
	const actions = useChatActions();
	const { toast } = useToast();

	const [approveOpen, setApproveOpen] = useState(false);
	const [reviseOpen, setReviseOpen] = useState(false);
	const [draftIdForAction, setDraftIdForAction] = useState<number | null>(
		null
	);
	const [draftTextForAction, setDraftTextForAction] = useState('');

	const pendingDrafts = useMemo(
		() =>
			botDrafts.filter(
				(d) =>
					d.conversationId === selectedConvId &&
					d.status === 'PENDING' &&
					d.askerParticipantId === userId
			),
		[botDrafts, selectedConvId, userId]
	);

	const activeStatus = useMemo(
		() =>
			botStatus && botStatus.conversationId === selectedConvId
				? botStatus
				: null,
		[botStatus, selectedConvId]
	);

	const openApprove = useCallback(
		(draft: BotDraftDto) => {
			setDraftIdForAction(draft.draftId);
			setDraftTextForAction(draft.draftText);
			setApproveOpen(true);
		},
		[]
	);

	const openRevise = useCallback(
		(draft: BotDraftDto) => {
			setDraftIdForAction(draft.draftId);
			// This field holds an instruction ("shorter", "only this month's
			// orders"), not the draft text — NexusBuddy writes the new answer.
			setDraftTextForAction('');
			setReviseOpen(true);
		},
		[]
	);

	const handleApprove = async () => {
		if (!draftIdForAction || !userId || !orgId) return;
		setApproveOpen(false);
		try {
			await actions.approveBotDraft(
				draftIdForAction,
				draftTextForAction || undefined,
				userId,
				orgId
			);
			toast({
				title: 'Assistant reply published',
				description: 'NexusBuddy has replied in the conversation.',
			});
		} catch (e) {
			toast({
				title: 'Failed to publish reply',
				variant: 'destructive',
			});
		} finally {
			setDraftIdForAction(null);
			setDraftTextForAction('');
		}
	};

	const handleRevise = async () => {
		if (!draftIdForAction || !userId || !orgId) return;
		setReviseOpen(false);
		try {
			await actions.reviseBotDraft(
				draftIdForAction,
				draftTextForAction,
				userId,
				orgId
			);
			toast({
				title: 'NexusBuddy rewrote the draft',
				description: 'Review it, then approve or discard it.',
			});
		} catch (e) {
			toast({
				title: 'NexusBuddy could not revise the draft',
				description:
					e instanceof Error ? e.message : 'Please try again.',
				variant: 'destructive',
			});
		} finally {
			setDraftIdForAction(null);
			setDraftTextForAction('');
		}
	};

	const handleDiscard = async (draft: BotDraftDto) => {
		if (!userId || !orgId) return;
		try {
			await actions.discardBotDraft(draft.draftId, userId, orgId);
			toast({ title: 'Draft discarded' });
		} catch (e) {
			toast({
				title: 'Failed to discard draft',
				variant: 'destructive',
			});
		}
	};

	if (pendingDrafts.length === 0 && !activeStatus) return null;

	return (
		<div className="space-y-3 pt-4">
			{activeStatus?.status === 'THINKING' && (
				<div className="flex items-center gap-2 px-3 py-2 bg-blue-50/60 border border-blue-200/60 rounded-lg text-blue-800 dark:bg-blue-900/20 dark:border-blue-800/40 dark:text-blue-300 text-xs">
					<Loader2 className="h-3.5 w-3.5 animate-spin" />
					<span>
						{activeStatus.message ?? 'NexusBuddy is looking that up…'}
					</span>
				</div>
			)}

			{(activeStatus?.status === 'FAILED' ||
				activeStatus?.status === 'THROTTLED') && (
					<div className="flex items-center gap-2 px-3 py-2 bg-amber-50/60 border border-amber-200/60 rounded-lg text-amber-800 dark:bg-amber-900/20 dark:border-amber-800/40 dark:text-amber-300 text-xs">
						<AlertTriangle className="h-3.5 w-3.5 shrink-0" />
						<span>
							{activeStatus.message ??
								'NexusBuddy could not answer right now.'}
						</span>
					</div>
				)}

			{pendingDrafts.length > 0 && (
				<div className="flex items-center gap-2 px-2 py-1 bg-blue-50/50 border border-blue-200/60 rounded-lg text-blue-800 dark:bg-blue-900/20 dark:border-blue-800/40 dark:text-blue-300 text-xs font-medium">
					<ShieldCheck className="h-3.5 w-3.5" />
					<span>NexusBuddy draft awaiting your approval</span>
				</div>
			)}

			{pendingDrafts.map((draft) => (
				<div
					key={draft.draftId}
					className="border rounded-t-xl p-3 bg-muted/50 dark:bg-muted/30 relative"
				>
					<div className="flex items-start gap-2">
						<div className="shrink-0 mt-0.5">
							<Image
								src="/nexusbuddy-avatar.svg"
								alt="NexusBuddy"
								className="h-7 w-7 rounded-full border border-border"
								width={28}
								height={28}
								priority
							/>
						</div>
						<div className="flex-1 min-w-0">
							<div className="flex items-center gap-2 mb-1">
								<span className="text-xs font-medium text-foreground">
									NexusBuddy
								</span>
								<span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
									Assistant draft
								</span>
								<span className="ml-auto text-xs text-muted-foreground">
									{new Date(
										draft.createdAt
									).toLocaleTimeString([], {
										hour: '2-digit',
										minute: '2-digit',
									})}
								</span>
							</div>
							{draft.question && (
								<div className="mb-2 flex items-start gap-1.5 rounded-lg border-l-2 border-blue-300 bg-blue-50/40 px-2 py-1 text-xs text-muted-foreground dark:border-blue-700 dark:bg-blue-900/10">
									<span className="font-medium shrink-0">
										Answering:
									</span>
									<span className="truncate">
										{draft.question}
									</span>
								</div>
							)}
							<div className="text-sm text-foreground/90 whitespace-pre-line wrap-break-word mb-3">
								{draft.draftText}
							</div>
							<div className="flex items-center gap-2">
								<Button
									size="sm"
									onClick={() => openApprove(draft)}
									className="flex items-center gap-1.5"
								>
									<Check className="h-3.5 w-3.5" />
									Approve
								</Button>
								<Button
									variant="outline"
									size="sm"
									onClick={() => openRevise(draft)}
									className="flex items-center gap-1.5"
									title="Ask NexusBuddy to write a different answer"
								>
									<Edit3 className="h-3.5 w-3.5" />
									Revise
								</Button>
								<Button
									variant="destructive"
									size="sm"
									onClick={() => handleDiscard(draft)}
									className="flex items-center gap-1.5"
								>
									<Trash2 className="h-3.5 w-3.5" />
									Discard
								</Button>
							</div>
						</div>
					</div>
				</div>
			))}

			{botDraftLoading && (
				<div className="flex items-center gap-2 text-xs text-muted-foreground">
					<Loader2 className="h-3 w-3 animate-spin" />
					NexusBuddy is working…
				</div>
			)}

			{/* Approve dialog */}
			<Dialog open={approveOpen} onOpenChange={setApproveOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Publish assistant reply</DialogTitle>
						<DialogDescription>
							Optionally adjust the text before NexusBuddy posts it
							to the conversation.
						</DialogDescription>
					</DialogHeader>
					<Textarea
						value={draftTextForAction}
						onChange={(e) => setDraftTextForAction(e.target.value)}
						placeholder="Reply text..."
						className="mb-4"
						rows={4}
					/>
					<DialogFooter>
						<Button onClick={() => setApproveOpen(false)}>
							Cancel
						</Button>
						<Button onClick={handleApprove} disabled={botDraftLoading}>
							Publish
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Revise dialog: asks the assistant for a new answer, publishes nothing */}
			<Dialog open={reviseOpen} onOpenChange={setReviseOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Ask NexusBuddy to revise</DialogTitle>
						<DialogDescription>
							Tell NexusBuddy what to change. It writes a new
							private draft — nothing is posted until you
							approve it.
						</DialogDescription>
					</DialogHeader>
					<Textarea
						value={draftTextForAction}
						onChange={(e) => setDraftTextForAction(e.target.value)}
						placeholder="What should change? e.g. shorter, focus on the last 3 months, include the contract numbers…"
						className="mb-4"
						rows={4}
					/>
					<DialogFooter>
						<Button onClick={() => setReviseOpen(false)}>
							Cancel
						</Button>
						<Button
							onClick={handleRevise}
							disabled={
								botDraftLoading ||
								draftTextForAction.trim().length === 0
							}
						>
							Ask NexusBuddy again
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
