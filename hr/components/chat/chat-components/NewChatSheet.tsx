'use client';

import { useCallback, useMemo, memo } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useChatStore, useChatActions } from '@/store/chat-store';
import type { User } from '@/components/chat/chat-components/types';
import { useUserMetadata } from '@/hooks/use-user-metadata';
import {
	ChevronLeft,
	ChevronRight,
	Plus,
	Search,
	Users,
	X
} from 'lucide-react';

interface NewChatSheetProps {
	onStartDirectChat: (user: User) => void;
	isLoadingOrgUsers: boolean;
}

export function NewChatSheet({
	onStartDirectChat,
	isLoadingOrgUsers,
}: NewChatSheetProps) {
	const {
		isNewChatSheetOpen,
		setIsNewChatSheetOpen,
		newChatStep,
		setNewChatStep,
		setSelectedGroupUsers,
	} = useChatStore();
	const actions = useChatActions();

	const { userId: userIdStr, orgId: orgIdStr, name: userName, avatar: userAvatar } =
		useUserMetadata();
	const userId = userIdStr ? Number(userIdStr) : null;
	const orgIdNum = orgIdStr ? Number(orgIdStr) : null;

	const handleCreateGroup = useCallback(
		async (payload: {
			name: string;
			description: string;
			avatar: File | null;
			participants: User[];
			admins: Set<number>;
		}) => {
			if (!userId || !orgIdNum) return;
			try {
				await actions.createGroupConversation(
					payload.name,
					payload.description,
					payload.participants,
					userId,
					orgIdNum,
					userName,
					userAvatar,
					payload.avatar,
					payload.admins
				);
				setIsNewChatSheetOpen(false);
				setNewChatStep('suggested');
			} catch (e) {
				console.error('Failed to create group:', e);
			}
		},
		[
			actions,
			userId,
			orgIdNum,
			userName,
			userAvatar,
			setIsNewChatSheetOpen,
			setNewChatStep,
		]
	);

	return (
		<div className={`absolute left-0 top-0 h-full w-full border-l border-border bg-background z-50 shadow-lg flex flex-col transition-all duration-200 ${isNewChatSheetOpen ? 'translate-x-0 opacity-100 pointer-events-auto' : '-translate-x-full opacity-0 pointer-events-none'}`}>
			<div className="flex items-center gap-3 p-3 border-b bg-background">
				{newChatStep !== 'suggested' && (
					<button
						onClick={() => {
							if (newChatStep === 'select-users') {
								setNewChatStep('suggested');
							} else if (newChatStep === 'group-details') {
								setNewChatStep('select-users');
							}
						}}
						className="rounded-sm p-1 hover:bg-muted"
					>
						<ChevronLeft className="h-4 w-4" />
					</button>
				)}
				{newChatStep === 'suggested' && (
					<button
						onClick={() => setIsNewChatSheetOpen(false)}
						className="rounded-sm p-1 hover:bg-muted"
					>
						<X className="h-4 w-4" />
					</button>
				)}
				<h3 className="font-semibold">
					{newChatStep === 'suggested' && 'New conversation'}
					{newChatStep === 'select-users' && 'Select users'}
					{newChatStep === 'group-details' && 'Group details'}
				</h3>
			</div>
			{newChatStep === 'suggested' && (
				<SuggestedUsersStep
					onStartDirectChat={onStartDirectChat}
					isLoadingOrgUsers={isLoadingOrgUsers}
				/>
			)}
			{newChatStep === 'select-users' && (
				<SelectUsersStep
					onNext={(selectedUsers) => {
						setSelectedGroupUsers(selectedUsers);
						setNewChatStep('group-details');
					}}
				/>
			)}
			{newChatStep === 'group-details' && (
				<GroupDetailsStep
					onBack={() => setNewChatStep('select-users')}
					onCreate={(payload) => {
						handleCreateGroup(payload);
					}}
				/>
			)}
		</div>
	);
}

const SuggestedUsersStep = memo(function SuggestedUsersStep({
	onStartDirectChat,
	isLoadingOrgUsers,
}: {
	onStartDirectChat: (user: User) => void;
	isLoadingOrgUsers: boolean;
}) {
	const { setNewChatStep, setIsNewChatSheetOpen, orgUsers } = useChatStore();

	const suggestedUsers = useMemo(() => orgUsers, [orgUsers]);

	const groupedSuggestedUsers = useMemo(() => {
		const sorted = [...suggestedUsers].sort((a, b) =>
			a.name.localeCompare(b.name)
		);
		const groups = new Map<string, User[]>();
		for (const user of sorted) {
			const letter = user.name.charAt(0).toUpperCase();
			if (!groups.has(letter)) groups.set(letter, []);
			groups.get(letter)!.push(user);
		}
		return Array.from(groups.entries()).sort(([a], [b]) =>
			a.localeCompare(b)
		);
	}, [suggestedUsers]);

	return (
		<div className="p-4 flex flex-col gap-4 flex-1 min-h-0">
			<Button
				onClick={() => setNewChatStep('select-users')}
				className="w-full flex items-center justify-between shrink-0"
			>
				<span className="flex items-center gap-2">
					<Users className="h-4 w-4" />
					Create group
				</span>
				<ChevronRight className="h-4 w-4" />
			</Button>
			<div className="border-t pt-4 flex flex-col flex-1 min-h-0">
				<p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3 shrink-0">
					Suggested users
				</p>
				<ScrollArea className="flex-1 min-h-0">
					<div className="space-y-1">
						{groupedSuggestedUsers.length === 0 &&
							!isLoadingOrgUsers && (
								<p className="text-sm text-muted-foreground text-center py-4">
									{isLoadingOrgUsers ? 'Loading...' : 'No users found'}
								</p>
							)}
						{groupedSuggestedUsers.map(([letter, users]) => (
							<div key={letter}>
								<div className="px-2 py-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider shrink-0 border-b border-border">
									{letter}
								</div>
								<div className="space-y-1">
									{users.map((user) => (
										<div
											key={user.id}
											className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted cursor-pointer"
											onClick={() => {
												onStartDirectChat(user);
												setIsNewChatSheetOpen(false);
											}}
										>
											<Avatar className="h-8 w-8">
												<AvatarImage
													src={user.profilePhoto}
												/>
												<AvatarFallback>
													{user.name.charAt(0)}
												</AvatarFallback>
											</Avatar>
											<div className="flex-1 min-w-0">
												<p className="text-sm font-medium truncate">
													{user.name}
												</p>
												<p className="text-xs text-muted-foreground truncate">
													{user.email}
												</p>
											</div>
											<Plus className="h-4 w-4 text-muted-foreground" />
										</div>
									))}
								</div>
							</div>
						))}
					</div>
				</ScrollArea>
			</div>
		</div>
	);
});

function SelectUsersStep({
	onNext,
}: {
	onNext: (selectedUsers: User[]) => void;
}) {
	const { orgUsers, selectedGroupUsers, setSelectedGroupUsers } = useChatStore();

	const isUserSelected = (user: User) =>
		selectedGroupUsers.some((s) => s.id === user.id);

	const toggleUser = (user: User) => {
		if (isUserSelected(user)) {
			setSelectedGroupUsers(selectedGroupUsers.filter((s) => s.id !== user.id));
		} else {
			setSelectedGroupUsers([...selectedGroupUsers, user]);
		}
	};

	return (
		<div className="p-4 flex flex-col gap-4 flex-1 min-h-0">
			<div className="relative shrink-0 mb-3">
				<Input
					value=""
					onChange={() => {}}
					placeholder="Search users..."
					className="h-9 pl-8 pr-2 text-sm"
				/>
				<Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
			</div>
			<p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3 shrink-0">
				Select users for group
			</p>
			<ScrollArea className="flex-1 min-h-0">
				<div className="space-y-1">
					{orgUsers.map((user) => (
						<div
							key={user.id}
							className={cn(
								'flex items-center gap-3 p-3 rounded-lg cursor-pointer hover:bg-accent transition-colors',
								isUserSelected(user) ? 'bg-accent text-accent-foreground' : ''
							)}
							onClick={() => toggleUser(user)}
						>
							<div className="flex-1">
								<p className="text-sm font-medium truncate">{user.name}</p>
								<p className="text-xs text-muted-foreground truncate">{user.email || ''}</p>
							</div>
							{isUserSelected(user) && (
								<span className="text-primary">✓</span>
							)}
						</div>
					))}
				</div>
			</ScrollArea>
			<div className="border-t p-4 flex justify-between items-center">
				<p className="text-xs text-muted-foreground">
					{selectedGroupUsers.length} selected
				</p>
				<Button
					onClick={() => onNext(selectedGroupUsers)}
					disabled={selectedGroupUsers.length === 0}
				>
					Next
				</Button>
			</div>
		</div>
	);
}

function GroupDetailsStep({
	onBack,
	onCreate,
}: {
	onBack: () => void;
	onCreate: (payload: {
		name: string;
		description: string;
		avatar: File | null;
		participants: User[];
		admins: Set<number>;
	}) => void;
}) {
	const { groupName, setGroupName, groupDescription, setGroupDescription, groupAvatar, groupAdmins } = useChatStore();

	return (
		<div className="p-4 flex flex-col gap-4 flex-1 min-h-0">
			<div className="space-y-3">
				<div>
					<label className="block text-sm font-medium mb-1">Group name</label>
					<Input
						value={groupName}
						onChange={(e) => setGroupName(e.target.value)}
						placeholder="Enter group name"
					/>
				</div>
				<div>
					<label className="block text-sm font-medium mb-1">Description</label>
					<Input
						value={groupDescription}
						onChange={(e) => setGroupDescription(e.target.value)}
						placeholder="Enter group description"
					/>
				</div>
			</div>
			<div className="border-t pt-4 flex justify-between items-center">
				<Button
					variant="outline"
					onClick={onBack}
				>
					Back
				</Button>
				<Button onClick={() => onCreate({
					name: groupName,
					description: groupDescription,
					avatar: groupAvatar,
					participants: [],
					admins: groupAdmins,
				})} disabled={!groupName.trim()}>
					Create Group
				</Button>
			</div>
		</div>
	);
}

