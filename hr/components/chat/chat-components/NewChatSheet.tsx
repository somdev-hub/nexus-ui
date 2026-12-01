'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Search, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useChatStore, useChatActions } from '@/store/chat-store';
import { useUserMetadata } from '@/hooks/use-user-metadata';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { User } from '@/components/chat/chat-components/types';

interface NewChatSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    orgId?: number;
    isLoadingOrgUsers?: boolean;
}

export function NewChatSheet({ open, onOpenChange, orgId: orgIdProp }: NewChatSheetProps) {
    const { userId: userIdStr, orgId: orgIdStr } = useUserMetadata();
    const userId = userIdStr ? Number(userIdStr) : null;
    const orgId = orgIdProp ?? (orgIdStr ? Number(orgIdStr) : null);
    const orgUsers = useChatStore((s) => s.orgUsers);
    const isLoadingOrgUsers = useChatStore((s) => s.isLoadingOrgUsers);
    const selectedUsers = useChatStore((s) => s.selectedGroupUsers);
    const groupName = useChatStore((s) => s.groupName);
    const groupDescription = useChatStore((s) => s.groupDescription);
    const groupAvatar = useChatStore((s) => s.groupAvatar);
    const groupAdmins = useChatStore((s) => s.groupAdmins);
    const actions = useChatActions();
    const { toast } = useToast();

    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        if (orgId && userId) {
            actions.loadOrgUsers(orgId);
        }
    }, [orgId, userId, actions]);

    const filteredUsers = orgUsers.filter((u) =>
        u.name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const isUserSelected = (user: User) =>
        selectedUsers.some((s) => s.id === user.id);

    const toggleUser = (user: User) => {
        if (isUserSelected(user)) {
            actions.setSelectedGroupUsers(selectedUsers.filter((s) => s.id !== user.id));
        } else {
            actions.setSelectedGroupUsers([...selectedUsers, user]);
        }
    };

    const handleCreateDirect = async () => {
        if (selectedUsers.length !== 1) return;
        const targetUser = selectedUsers[0];
        if (!userId || !orgId) return;
        try {
            await actions.createDirectConversation(
                targetUser,
                userId,
                orgId,
                targetUser.name,
                targetUser.profilePhoto
            );
            actions.setNewChatStep('suggested');
            actions.setSelectedGroupUsers([]);
            onOpenChange(false);
        } catch (e) {
            const error = e as { response?: { data?: { description?: string; message?: string } } };
            const responseData = error.response?.data;
            const description =
                typeof responseData === 'string'
                    ? responseData
                    : responseData?.description || responseData?.message || (e instanceof Error ? e.message : 'Failed to create conversation');
            toast({ title: 'Failed to create conversation', description, variant: 'destructive' });
        }
    };

    const handleCreateGroup = async () => {
        if (!groupName.trim() || selectedUsers.length === 0) return;
        if (!userId || !orgId) return;
        try {
            await actions.createGroupConversation(
                groupName,
                groupDescription,
                selectedUsers,
                userId,
                orgId,
                userIdStr || '',
                '',
                groupAvatar,
                groupAdmins
            );
            actions.setNewChatStep('suggested');
            actions.setSelectedGroupUsers([]);
            actions.setGroupName('');
            actions.setGroupDescription('');
            actions.setGroupAvatar(null);
            actions.setGroupAdmins(new Set());
            onOpenChange(false);
        } catch (e) {
            const error = e as { response?: { data?: { description?: string; message?: string } } };
            const responseData = error.response?.data;
            const description =
                typeof responseData === 'string'
                    ? responseData
                    : responseData?.description || responseData?.message || (e instanceof Error ? e.message : 'Failed to create group');
            toast({ title: 'Failed to create group', description, variant: 'destructive' });
        }
    };

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetTrigger asChild>
                <Button variant="outline" size="icon" aria-label="New conversation">
                    <UserPlus className="h-4 w-4" />
                </Button>
            </SheetTrigger>
            <SheetContent className="w-140 max-h-150">
                <SheetHeader>
                    <SheetTitle>New Conversation</SheetTitle>
                    <SheetDescription>Start a direct message or group chat</SheetDescription>
                </SheetHeader>
                <div className="flex flex-col h-full">
                    <div className="border-b p-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search users..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {isLoadingOrgUsers ? (
                            <div className="flex items-center justify-center py-8">
                                <span className="text-muted-foreground">Loading users...</span>
                            </div>
                        ) : filteredUsers.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-8 text-center">
                                <p className="text-sm text-muted-foreground">No users found</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {filteredUsers.map((user) => (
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
                                            <span className="text-primary">
                                                ✓
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="border-t p-4 flex justify-between items-center">
                        <p className="text-xs text-muted-foreground">
                            {selectedUsers.length} selected
                        </p>
                        <Button
                            onClick={selectedUsers.length === 1 ? handleCreateDirect : handleCreateGroup}
                            disabled={selectedUsers.length === 0 || (selectedUsers.length > 1 && !groupName.trim())}
                        >
                            {selectedUsers.length === 1 ? 'Start Chat' : 'Create Group'}
                        </Button>
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
}

