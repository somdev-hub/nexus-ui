'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserMetadata } from '@/hooks/use-user-metadata';
import { cn } from '@/lib/utils';
import { useChatStore } from '@/store/chat-store';
import type { ChatConversation } from '@/components/chat/chat-components/types';
import { Ban, BellOff, ChevronDown, Plus, Users } from 'lucide-react';
import { useEffect } from 'react';
import { ChatOptionsMenu } from './ChatOptionsMenu';
import { NewChatSheet } from './NewChatSheet';

interface ChatSidebarProps {
	conversations: ChatConversation[];
	isLoadingConvs: boolean;
	selectedConvId: number | null;
	onSelectConversation: (convId: number) => void;
	onStartDirectChat: (user: { id: number; name: string; profilePhoto?: string }) => void;
}

/**
 * Normal conversations first, then muted, then blocked, so a muted or blocked
 * conversation never jumps to the top of the list.
 */
function conversationTier(conv: ChatConversation): number {
	if (conv.isBlocked) return 2;
	if (conv.isMuted) return 1;
	return 0;
}

/** Max characters shown for the last-message preview in the sidebar. */
const LAST_MESSAGE_PREVIEW_MAX = 30;

function truncateLastMessage(text: string): string {
	if (text.length <= LAST_MESSAGE_PREVIEW_MAX) return text;
	return text.slice(0, LAST_MESSAGE_PREVIEW_MAX).trimEnd() + '…';
}

function compareConversations(
	a: ChatConversation,
	b: ChatConversation
): number {
	const tierDiff = conversationTier(a) - conversationTier(b);
	if (tierDiff !== 0) return tierDiff;

	// Within a tier: conversations that never had a message come first (new
	// chats), then the rest by most recent message.
	const aNew = !a.lastMessageAt;
	const bNew = !b.lastMessageAt;
	if (aNew !== bNew) return aNew ? -1 : 1;
	if (aNew) {
		const ca = a.createdAt ? new Date(a.createdAt).getTime() : 0;
		const cb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
		return cb - ca;
	}
	const timeA = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
	const timeB = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
	return timeB - timeA;
}

export function ChatSidebar({
	conversations,
	isLoadingConvs,
	selectedConvId,
	onSelectConversation,
	onStartDirectChat,
}: ChatSidebarProps) {
	const { userId: userIdStr, orgId: orgIdStr } = useUserMetadata();
	const userId = userIdStr ? Number(userIdStr) : null;
	const orgId = orgIdStr ? Number(orgIdStr) : null;

	const {
		isLoadingOrgUsers,
		setNewChatStep,
		setIsNewChatSheetOpen,
		loadOrgUsers,
	} = useChatStore();

	useEffect(() => {
		if (!userId || !orgId) return;
		loadOrgUsers(orgId);
	}, [userId, orgId, loadOrgUsers]);

	if (!userId || !orgId) {
		return (
			<div className="flex items-center justify-center h-full">
				<p className="text-muted-foreground">
					Please log in to use chat.
				</p>
			</div>
		);
	}

	return (
		<div className="hidden md:flex md:flex-col md:w-80 lg:w-96 shrink-0 border-r h-full overflow-hidden relative">
			<div className="flex items-center justify-between p-3 border-b">
				<h3 className="font-semibold">Messages</h3>
				<Button
					size="sm"
					variant="outline"
					onClick={() => {
						setNewChatStep('suggested');
						setIsNewChatSheetOpen(true);
					}}
				>
					<Plus className="h-4 w-4 mr-1" />
					New
				</Button>
			</div>

			<NewChatSheet
				onStartDirectChat={onStartDirectChat}
				isLoadingOrgUsers={isLoadingOrgUsers}
			/>

			<ScrollArea className="flex-1">
				<div className="p-2 space-y-1">
					{isLoadingConvs ? (
						<div className="p-2 space-y-3">
							{Array.from({ length: 6 }).map((_, i) => (
								<div key={i} className="flex items-center gap-3 p-2">
									<Skeleton className="h-8 w-8 rounded-full" />
									<div className="flex-1 space-y-1">
										<Skeleton className="h-4 w-3/4" />
										<Skeleton className="h-3 w-1/2" />
									</div>
								</div>
							))}
						</div>
					) : conversations.length === 0 ? (
						<p className="text-sm text-muted-foreground text-center py-8">
							No conversations yet.{' '}
							<span className="font-bold">Start a new chat!</span>
						</p>
					) : (
						[...conversations]
							.sort(compareConversations)
							.map((conv) => {
								const displayName =
									conv.chatConversationName ||
									conv.otherParticipantName ||
									'Conversation';
								const avatarUrl = conv.otherParticipantAvatar;
								const isGroup =
									conv.chatConversationType === 'GROUP';
								const avatarFallback = isGroup
									? null
									: conv.otherParticipantName?.charAt(0) ||
									displayName.charAt(0);
								const lastMsgRaw = conv.lastMessage;
								const lastMsg = lastMsgRaw
									? truncateLastMessage(lastMsgRaw)
									: (
										<span className="text-primary font-medium">
											Start a conversation
										</span>
									);
								const lastMsgTime = conv.lastMessageAt
									? new Date(
										conv.lastMessageAt
									).toLocaleTimeString([], {
										hour: '2-digit',
										minute: '2-digit',
									})
									: '';

								return (
									<div
										key={conv.chatConversationId}
										className={cn(
											'group p-3 rounded-lg cursor-pointer hover:bg-muted transition-colors',
											selectedConvId ===
											conv.chatConversationId &&
											'bg-muted'
										)}
										onClick={() =>
											onSelectConversation(
												conv.chatConversationId
											)
										}
									>
										<div className="flex items-center gap-3">
											<Avatar className="h-10 w-10 shrink-0">
												<AvatarImage src={avatarUrl} />
												<AvatarFallback
													className={
														isGroup
															? 'bg-primary/10'
															: ''
													}
												>
													{isGroup ? (
														<Users className="h-5 w-5 text-primary" />
													) : (
														avatarFallback
													)}
												</AvatarFallback>
											</Avatar>
											<div className="flex-1 min-w-0">
												<div className="flex items-center justify-between gap-2">
													<div className="flex gap-2 items-center">
														<p className="text-sm font-medium truncate">
															{displayName}
														</p>
																{conv.isInterOrg && (
																	<Badge
																		variant="outline"
																		className="text-[10px] bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
																	>
																		External
																	</Badge>
																)}
														{conv.isMuted && (
															<BellOff className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-label="Muted" />
														)}
														{conv.isBlocked && (
															<Ban className="h-3.5 w-3.5 text-destructive shrink-0" aria-label="Blocked" />
														)}
													</div>
													<div className="flex items-center gap-1 shrink-0">
														{lastMsgTime && (
															<span className="text-xs text-muted-foreground">
																{lastMsgTime}
															</span>
														)}
														{(conv.unreadCount ??
															0) > 0 && (
															<Badge
																variant="default"
																className="text-[10px] h-4 min-w-4 px-1.5 rounded-full"
															>
																{
																	conv.unreadCount
																}
															</Badge>
														)}
													</div>
												</div>
												<div className="flex items-center justify-between gap-2 mt-0.5">
													<p className="text-sm text-muted-foreground truncate flex-1">
														{lastMsg}
													</p>
													<ChatOptionsMenu
													    conversation={conv}
													    conversationId={conv.chatConversationId}
													    isMuted={conv.isMuted}
													    isBlocked={conv.isBlocked}
													    userId={userId}
													    orgId={orgId}
													    isExternal={conv.isInterOrg === true}
													    variant="sidebar"
													    trigger={
													        <button
													            type="button"
													            className="p-0.5 rounded hover:bg-muted transition-colors shrink-0 opacity-0 group-hover:opacity-100"
													            aria-label="Conversation options"
													            onClick={(e) => e.stopPropagation()}
													        >
													            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
													        </button>
													    }
													/>
												</div>
											</div>
										</div>
									</div>
								);
							})
					)}
				</div>
			</ScrollArea>
		</div>
	);
}
