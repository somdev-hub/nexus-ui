'use client';

import { chatApiService } from '@/lib/chat-api';
import type {
  ChatConversation,
  ChatMessage,
  ChatMessageAttachment,
  CreateConversationPayload,
  User,
  UrlPreview,
} from '@/components/chat/chat-components/types';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';

interface ChatState {
  // Conversations
  conversations: ChatConversation[];
  isLoadingConvs: boolean;
  setConversations: (convs: ChatConversation[]) => void;
  addConversation: (conv: ChatConversation) => void;
  updateConversation: (
    id: number,
    updates: Partial<ChatConversation>
  ) => void;
  removeConversation: (id: number) => void;
  setLoadingConvs: (loading: boolean) => void;

  // Active conversation
  selectedConvId: number | null;
  setSelectedConvId: (id: number | null) => void;
  selectedConvDetails: ChatConversation | null;
  setSelectedConvDetails: (details: ChatConversation | null) => void;

  // Messages
  messages: ChatMessage[];
  isLoadingMessages: boolean;
  setMessages: (msgs: ChatMessage[]) => void;
  addMessage: (msg: ChatMessage) => void;
  updateMessage: (id: number, updates: Partial<ChatMessage>) => void;
  removeMessage: (id: number) => void;
  setLoadingMessages: (loading: boolean) => void;

  // Reply state
  replyingTo: ChatMessage | null;
  setReplyingTo: (msg: ChatMessage | null) => void;
  replyMap: Map<number, number>;
  addReplyMapping: (messageId: number, replyToId: number) => void;

  // Input
  newMessage: string;
  setNewMessage: (text: string) => void;
  isSending: boolean;
  setIsSending: (sending: boolean) => void;

  // UI State
  contactTab: 'my' | 'all';
  setContactTab: (tab: 'my' | 'all') => void;
  isManageGroupOpen: boolean;
  setIsManageGroupOpen: (open: boolean) => void;
  isSearchInChatOpen: boolean;
  setIsSearchInChatOpen: (open: boolean) => void;
  isConversationDetailsOpen: boolean;
  setIsConversationDetailsOpen: (open: boolean) => void;
  searchQueryInChat: string;
  setSearchQueryInChat: (query: string) => void;
  searchResultsInChat: ChatMessage[];
  setSearchResultsInChat: (results: ChatMessage[]) => void;
  isSearchingInChat: boolean;
  setIsSearchingInChat: (searching: boolean) => void;
  scrollToMessageId: number | null;
  setScrollToMessageId: (id: number | null) => void;

  isDeleteDialogOpen: boolean;
  setIsDeleteDialogOpen: (open: boolean) => void;
  isClearingChat: boolean;
  setIsClearingChat: (clearing: boolean) => void;
  isDeletingConversation: boolean;
  setIsDeletingConversation: (deleting: boolean) => void;
  isDownloadingChat: boolean;
  setIsDownloadingChat: (downloading: boolean) => void;

  // Message actions
  hoveredMessageId: number | null;
  setHoveredMessageId: (id: number | null) => void;
  messageActionMenuId: number | null;
  setMessageActionMenuId: (id: number | null) => void;
  messageToDelete: ChatMessage | null;
  setMessageToDelete: (msg: ChatMessage | null) => void;
  isDeleteMessageDialogOpen: boolean;
  setIsDeleteMessageDialogOpen: (open: boolean) => void;

  // WebSocket
  wsConnected: boolean;
  setWsConnected: (connected: boolean) => void;
  typingUsers: number[];
  setTypingUsers: (users: number[]) => void;
  addTypingUser: (userId: number) => void;
  removeTypingUser: (userId: number) => void;

  // Group creation
  isGroupDialogOpen: boolean;
  setIsGroupDialogOpen: (open: boolean) => void;
  groupName: string;
  setGroupName: (name: string) => void;
  groupDescription: string;
  setGroupDescription: (desc: string) => void;
  selectedGroupUsers: User[];
  setSelectedGroupUsers: (users: User[]) => void;
  groupSearchQuery: string;
  setGroupSearchQuery: (query: string) => void;
  groupSearchResults: User[];
  setGroupSearchResults: (users: User[]) => void;
  isGroupSearching: boolean;
  setIsGroupSearching: (searching: boolean) => void;
  isCreatingGroup: boolean;
  setIsCreatingGroup: (creating: boolean) => void;
  creatingUserId: number | null;
  setCreatingUserId: (id: number | null) => void;

  // New chat sheet
  isNewChatSheetOpen: boolean;
  setIsNewChatSheetOpen: (open: boolean) => void;
  newChatStep: 'suggested' | 'select-users' | 'group-details';
  setNewChatStep: (
    step: 'suggested' | 'select-users' | 'group-details'
  ) => void;
  groupAvatar: File | null;
  setGroupAvatar: (file: File | null) => void;
  groupAvatarPreview: string | null;
  setGroupAvatarPreview: (preview: string | null) => void;
  groupAdmins: Set<number>;
  setGroupAdmins: (admins: Set<number>) => void;

  // Group management
  manageGroupName: string;
  setManageGroupName: (name: string) => void;
  manageGroupDescription: string;
  setManageGroupDescription: (desc: string) => void;
  manageSearchQuery: string;
  setManageSearchQuery: (query: string) => void;
  manageSearchResults: User[];
  setManageSearchResults: (users: User[]) => void;
  isManageSearching: boolean;
  setIsManageSearching: (searching: boolean) => void;
  selectedToAdd: User[];
  setSelectedToAdd: (users: User[]) => void;
  actionLoading: { memberId: number; action: 'admin' | 'remove' } | null;
  setActionLoading: (
    loading: { memberId: number; action: 'admin' | 'remove' } | null
  ) => void;
  isSavingGroupDetails: boolean;
  setIsSavingGroupDetails: (saving: boolean) => void;
  isAddingMembers: boolean;
  setIsAddingMembers: (adding: boolean) => void;

  // User search
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: User[];
  setSearchResults: (users: User[]) => void;
  isSearching: boolean;
  setIsSearching: (searching: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;

  // Org users (HR: intra-org only, no partner orgs)
  orgUsers: User[];
  setOrgUsers: (users: User[]) => void;
  isLoadingOrgUsers: boolean;
  setIsLoadingOrgUsers: (loading: boolean) => void;
  loadOrgUsers: (orgId: number) => Promise<void>;

  // Refs (not persisted)
  firstUnreadIndex: number;
  setFirstUnreadIndex: (index: number) => void;

  // Reset
  resetChatState: () => void;

  // Async actions
  loadConversations: (userId: number, orgId: number) => Promise<void>;
  loadMessages: (
    convId: number,
    userId: number,
    orgId: number
  ) => Promise<void>;
  loadConversationDetails: (
    convId: number,
    userId: number,
    orgId: number
  ) => Promise<void>;
  createDirectConversation: (
    targetUser: User,
    userId: number,
    orgId: number,
    userName: string | undefined,
    userAvatar: string | undefined
  ) => Promise<ChatConversation | null>;
  createGroupConversation: (
    groupName: string,
    groupDescription: string,
    selectedGroupUsers: User[],
    userId: number,
    orgId: number,
    userName: string | undefined,
    userAvatar: string | undefined,
    avatar?: File | null,
    admins?: Set<number>
  ) => Promise<ChatConversation | null>;
  sendMessage: (
    text: string,
    convId: number,
    userId: number,
    orgId: number,
    replyingTo: ChatMessage | null,
    urlPreview?: UrlPreview,
    mentionedParticipantIds?: number[]
  ) => Promise<void>;
  connectWebSocket: (userId: number, orgId: number) => Promise<void>;
  disconnectWebSocket: () => void;
  setupSubscriptions: (
    convId: number,
    userId: number,
    orgId: number
  ) => () => void;
  subscribeToPresence: () => () => void;
  subscribeToStatusUpdates: (
    convId: number,
    userId: number
  ) => () => void;
  sendTypingIndicator: (
    convId: number,
    userId: number,
    isTyping: boolean
  ) => void;
  sendHeartbeat: (userId: number) => void;
  updateConversationDetails: (
    convId: number,
    name: string | undefined,
    description: string | undefined,
    userId: number,
    orgId: number
  ) => Promise<void>;
  addGroupMembers: (
    convId: number,
    userIds: number[],
    userId: number,
    orgId: number
  ) => Promise<void>;
  setGroupAdmin: (
    convId: number,
    memberId: number,
    isAdmin: boolean,
    userId: number,
    orgId: number
  ) => Promise<void>;
  removeGroupMember: (
    convId: number,
    memberId: number,
    userId: number,
    orgId: number
  ) => Promise<void>;
  clearChatForSelf: (
    convId: number,
    userId: number,
    orgId: number
  ) => Promise<void>;
  deleteConversation: (
    convId: number,
    userId: number,
    orgId: number
  ) => Promise<void>;
  downloadChat: (
    convId: number,
    userId: number,
    orgId: number
  ) => Promise<void>;
  searchMessages: (
    convId: number,
    userId: number,
    orgId: number,
    query: string
  ) => Promise<void>;
  pinMessage: (
    convId: number,
    messageId: number,
    userId: number,
    orgId: number,
    isPinned: boolean
  ) => Promise<void>;
  deleteMessage: (
    convId: number,
    messageId: number,
    userId: number,
    orgId: number,
    deleteForEveryone: boolean
  ) => Promise<void>;
  blockConversation: (convId: number, userId: number, orgId: number) => Promise<void>;
  unblockConversation: (convId: number, userId: number, orgId: number) => Promise<void>;
  muteConversation: (convId: number, userId: number, orgId: number) => Promise<void>;
  unmuteConversation: (convId: number, userId: number, orgId: number) => Promise<void>;
  exitGroup: (convId: number, userId: number, orgId: number) => Promise<void>;
  copyMessage: (text: string) => Promise<void>;
}

const initialState = {
  conversations: [],
  isLoadingConvs: true,
  selectedConvId: null,
  selectedConvDetails: null,
  messages: [],
  isLoadingMessages: false,
  replyingTo: null,
  replyMap: new Map<number, number>(),
  newMessage: '',
  isSending: false,
  isManageGroupOpen: false,
  contactTab: 'my' as const,
  isSearchInChatOpen: false,
  isConversationDetailsOpen: false,
  searchQueryInChat: '',
  searchResultsInChat: [],
  isSearchingInChat: false,
  scrollToMessageId: null,
  isDeleteDialogOpen: false,
  isClearingChat: false,
  isDeletingConversation: false,
  isDownloadingChat: false,
  hoveredMessageId: null,
  messageActionMenuId: null,
  messageToDelete: null,
  isDeleteMessageDialogOpen: false,
  wsConnected: false,
  typingUsers: [],
  isGroupDialogOpen: false,
  groupName: '',
  groupDescription: '',
  selectedGroupUsers: [],
  groupSearchQuery: '',
  groupSearchResults: [],
  isGroupSearching: false,
  isCreatingGroup: false,
  creatingUserId: null,
  isNewChatSheetOpen: false,
  newChatStep: 'suggested' as const,
  groupAvatar: null,
  groupAvatarPreview: null,
  groupAdmins: new Set<number>(),
  manageGroupName: '',
  manageGroupDescription: '',
  manageSearchQuery: '',
  manageSearchResults: [],
  isManageSearching: false,
  selectedToAdd: [],
  actionLoading: null,
  isSavingGroupDetails: false,
  isAddingMembers: false,
  searchQuery: '',
  searchResults: [],
  isSearching: false,
  isSearchOpen: false,
  orgUsers: [],
  isLoadingOrgUsers: false,
  firstUnreadIndex: -1,
};

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      ...initialState,

      // Conversations
      setConversations: (convs) => set({ conversations: convs }),
      addConversation: (conv) =>
        set((state) => ({
          conversations: [conv, ...state.conversations],
        })),
      updateConversation: (id, updates) =>
        set((state) => ({
          conversations: state.conversations.map((c) =>
            c.chatConversationId === Number(id)
              ? { ...c, ...updates }
              : c
          ),
        })),
      removeConversation: (id) =>
        set((state) => ({
          conversations: state.conversations.filter(
            (c) => c.chatConversationId !== Number(id)
          ),
        })),
      setLoadingConvs: (loading) => set({ isLoadingConvs: loading }),

      // Active conversation
      setSelectedConvId: (id) => set({ selectedConvId: id }),
      setSelectedConvDetails: (details) =>
        set({ selectedConvDetails: details }),

      // Messages
      setMessages: (msgs) => set({ messages: msgs }),
      addMessage: (msg) =>
        set((state) => ({
          messages: state.messages.some(
            (m) => m.id === msg.id
          )
            ? state.messages
            : [...state.messages, msg],
        })),
      updateMessage: (id, updates) =>
        set((state) => ({
          messages: state.messages.map((m) =>
            m.chatMessageId === Number(id) ? { ...m, ...updates } : m
          ),
        })),
      removeMessage: (id) =>
        set((state) => ({
          messages: state.messages.filter(
            (m) => m.chatMessageId !== Number(id)
          ),
        })),
      setLoadingMessages: (loading) =>
        set({ isLoadingMessages: loading }),

      // Reply state
      setReplyingTo: (msg) => set({ replyingTo: msg }),
      addReplyMapping: (messageId, replyToId) =>
        set((state) => {
          const next = new Map(state.replyMap);
          next.set(messageId, replyToId);
          return { replyMap: next };
        }),

      // Input
      setNewMessage: (text) => set({ newMessage: text }),
      setIsSending: (sending) => set({ isSending: sending }),

      // UI State
      setIsManageGroupOpen: (open) => set({ isManageGroupOpen: open }),
      setContactTab: (tab) => set({ contactTab: tab }),
      setIsSearchInChatOpen: (open) => set({ isSearchInChatOpen: open }),
      setIsConversationDetailsOpen: (open) =>
        set({ isConversationDetailsOpen: open }),
      setSearchQueryInChat: (query) => set({ searchQueryInChat: query }),
      setSearchResultsInChat: (results) =>
        set({ searchResultsInChat: results }),
      setIsSearchingInChat: (searching) =>
        set({ isSearchingInChat: searching }),
      setScrollToMessageId: (id) => set({ scrollToMessageId: id }),
      setIsDeleteDialogOpen: (open) => set({ isDeleteDialogOpen: open }),
      setIsClearingChat: (clearing) => set({ isClearingChat: clearing }),
      setIsDeletingConversation: (deleting) =>
        set({ isDeletingConversation: deleting }),
      setIsDownloadingChat: (downloading) =>
        set({ isDownloadingChat: downloading }),

      // Message actions
      setHoveredMessageId: (id) => set({ hoveredMessageId: id }),
      setMessageActionMenuId: (id) => set({ messageActionMenuId: id }),
      setMessageToDelete: (msg) => set({ messageToDelete: msg }),
      setIsDeleteMessageDialogOpen: (open) =>
        set({ isDeleteMessageDialogOpen: open }),

      // WebSocket
      setWsConnected: (connected) => set({ wsConnected: connected }),
      setTypingUsers: (users) => set({ typingUsers: users }),
      addTypingUser: (userId) =>
        set((state) => ({
          typingUsers: state.typingUsers.includes(userId)
            ? state.typingUsers
            : [...state.typingUsers, userId],
        })),
      removeTypingUser: (userId) =>
        set((state) => ({
          typingUsers: state.typingUsers.filter((id) => id !== userId),
        })),

      // Group creation
      setIsGroupDialogOpen: (open) => set({ isGroupDialogOpen: open }),
      setGroupName: (name) => set({ groupName: name }),
      setGroupDescription: (desc) => set({ groupDescription: desc }),
      setSelectedGroupUsers: (users) =>
        set({ selectedGroupUsers: users }),
      setGroupSearchQuery: (query) => set({ groupSearchQuery: query }),
      setGroupSearchResults: (users) =>
        set({ groupSearchResults: users }),
      setIsGroupSearching: (searching) =>
        set({ isGroupSearching: searching }),
      setIsCreatingGroup: (creating) => set({ isCreatingGroup: creating }),
      setCreatingUserId: (id) => set({ creatingUserId: id }),

      // New chat sheet
      setIsNewChatSheetOpen: (open) => set({ isNewChatSheetOpen: open }),
      setNewChatStep: (step) => set({ newChatStep: step }),
      setGroupAvatar: (file) => set({ groupAvatar: file }),
      setGroupAvatarPreview: (preview) => set({ groupAvatarPreview: preview }),
      setGroupAdmins: (admins) => set({ groupAdmins: admins }),

      // Group management
      setManageGroupName: (name) => set({ manageGroupName: name }),
      setManageGroupDescription: (desc) =>
        set({ manageGroupDescription: desc }),
      setManageSearchQuery: (query) => set({ manageSearchQuery: query }),
      setManageSearchResults: (users) =>
        set({ manageSearchResults: users }),
      setIsManageSearching: (searching) =>
        set({ isManageSearching: searching }),
      setSelectedToAdd: (users) => set({ selectedToAdd: users }),
      setActionLoading: (loading) => set({ actionLoading: loading }),
      setIsSavingGroupDetails: (saving) =>
        set({ isSavingGroupDetails: saving }),
      setIsAddingMembers: (adding) => set({ isAddingMembers: adding }),

      // User search
      setSearchQuery: (query) => set({ searchQuery: query }),
      setSearchResults: (users) => set({ searchResults: users }),
      setIsSearching: (searching) => set({ isSearching: searching }),
      setIsSearchOpen: (open) => set({ isSearchOpen: open }),

      // Org users (HR: intra-org only)
      setOrgUsers: (users) => set({ orgUsers: users }),
      setIsLoadingOrgUsers: (loading) =>
        set({ isLoadingOrgUsers: loading }),
      loadOrgUsers: async (orgId: number) => {
        set({ isLoadingOrgUsers: true });
        try {
          const users = await chatApiService.getOrgUsers(orgId);
          set({ orgUsers: users, isLoadingOrgUsers: false });
        } catch (e) {
          console.error('Failed to load org users:', e);
          set({ isLoadingOrgUsers: false });
        }
      },

      // Refs
      setFirstUnreadIndex: (index) => set({ firstUnreadIndex: index }),

      // Async actions
      loadConversations: async (userId: number, orgId: number) => {
        set({ isLoadingConvs: true });
        try {
          const convs = await chatApiService.getConversations(userId, orgId);
          set({ conversations: convs });
        } catch (e) {
          console.error('Failed to load conversations:', e);
        } finally {
          set({ isLoadingConvs: false });
        }
      },

      loadMessages: async (
        convId: number,
        userId: number,
        orgId: number
      ) => {
        // Clear messages from the previously selected conversation first.
        // A failed load (e.g. blocked conversation) must never leave the
        // previous conversation's messages in the chat area.
        set({ isLoadingMessages: true, messages: [] });
        try {
          const msgs = await chatApiService.getMessages(
            convId,
            userId,
            orgId
          );
          // Ignore responses for a conversation the user already left.
          if (get().selectedConvId !== convId) return;
          set({ messages: [...msgs].reverse() });
          set((state) => ({
            conversations: state.conversations.map((c) =>
              c.chatConversationId === convId ? { ...c, unreadCount: 0 } : c
            ),
          }));
        } catch (e) {
          console.error('Failed to load messages:', e);
          if (get().selectedConvId === convId) {
            set({ messages: [] });
          }
        } finally {
          if (get().selectedConvId === convId) {
            set({ isLoadingMessages: false });
          }
        }
      },

      loadConversationDetails: async (
        convId: number,
        userId: number,
        orgId: number
      ) => {
        try {
          const details = await chatApiService.getConversationDetails(
            convId,
            userId,
            orgId
          );
          try {
            const ids =
              details.chatConversationParticipants?.map(
                (p) => p.participantId
              ) ?? [];
            if (ids.length) {
              const statuses =
                await chatApiService.getPresenceStatuses(ids);
              details.chatConversationParticipants =
                details.chatConversationParticipants?.map((p) => ({
                  ...p,
                  chatParticipantCurrentStatus: statuses[p.participantId]
                    ? 'ONLINE'
                    : p.chatParticipantCurrentStatus || 'OFFLINE',
                }));
            }
          } catch (e) {
            console.warn('Failed to fetch presence statuses', e);
          }
          set({ selectedConvDetails: details });
        } catch (e) {
          console.error('Failed to load conversation details:', e);
          set({ selectedConvDetails: null });
        }
      },

      createDirectConversation: async (
        targetUser,
        userId,
        orgId,
        userName,
        userAvatar
      ) => {
        try {
          const conv = await chatApiService.createConversation(
            {
              chatConversationType: 'DIRECT',
              orgId,
              participantIds: [userId, targetUser.id as number],
              participants: [
                {
                  participantId: userId,
                  participantName: userName || 'Me',
                  participantEmail: '',
                  isChatCreator: true,
                  participantMob: '',
                  participantRole: 'USER',
                  chatParticipantType: 'MEMBER',
                  participantAvatar: userAvatar,
                },
                {
                  participantId: targetUser.id as number,
                  participantName: targetUser.name,
                  participantEmail: targetUser.email || '',
                  isChatCreator: false,
                  participantMob: targetUser.phone || '',
                  participantRole: targetUser.role || 'USER',
                  chatParticipantType: 'MEMBER',
                  participantAvatar: targetUser.profilePhoto,
                },
              ],
            },
            orgId,
            userId
          );
          set((state) => ({
            conversations: [conv, ...state.conversations],
          }));
          return conv;
        } catch (e) {
          console.error('Failed to create direct conversation:', e);
          return null;
        }
      },

      createGroupConversation: async (
        groupName,
        groupDescription,
        selectedGroupUsers,
        userId,
        orgId,
        userName,
        userAvatar,
        avatar,
        admins
      ) => {
        set({ isCreatingGroup: true });
        try {
          const participants = [
            {
              participantId: userId,
              participantName: userName || 'Me',
              participantEmail: '',
              isChatCreator: true,
              participantMob: '',
              participantRole: 'USER',
              chatParticipantType: 'MEMBER',
              participantAvatar: userAvatar,
            },
            ...selectedGroupUsers.map((u) => ({
              participantId: u.id as number,
              participantName: u.name,
              participantEmail: u.email || '',
              isChatCreator: false,
              participantMob: u.phone || '',
              participantRole: u.role || 'USER',
              chatParticipantType: 'MEMBER',
              participantAvatar: u.profilePhoto,
            })),
          ];
          const conv = await chatApiService.createConversation(
            {
              chatConversationName: groupName.trim(),
              chatConversationDescription:
                groupDescription.trim() || undefined,
              chatConversationType: 'GROUP',
              orgId,
              participantIds: [
                userId,
                ...selectedGroupUsers.map((u) => u.id as number),
              ],
              participants: participants as NonNullable<
                CreateConversationPayload['participants']
              >,
            },
            orgId,
            userId,
            avatar ?? undefined
          );
          set((state) => ({
            conversations: [conv, ...state.conversations],
          }));
          return conv;
        } catch (e) {
          console.error('Failed to create group:', e);
          return null;
        } finally {
          set({ isCreatingGroup: false });
        }
      },

      sendMessage: async (
        text: string,
        convId: number,
        userId: number,
        orgId: number,
        replyingTo: ChatMessage | null,
        urlPreview?: UrlPreview,
        mentionedParticipantIds?: number[]
      ) => {
        set({ isSending: true });
        try {
          const msg = await chatApiService.sendMessage(
            {
              chatConversationId: convId,
              participantId: userId,
              chatMessageText: text,
              chatMessageType: 'TEXT',
              chatMessageAttachmentList: [],
              ...(mentionedParticipantIds &&
                mentionedParticipantIds.length > 0 && {
                  mentionedParticipantIds,
                }),
              ...(replyingTo && {
                chatMessageId: replyingTo.id as number,
              }),
              ...(urlPreview && { urlPreview }),
            },
            undefined,
            orgId
          );
          set((state) => ({
            messages: state.messages.some(
              (m) => m.id === msg.chatMessageId
            )
              ? state.messages
              : [...state.messages, msg],
          }));
          if (replyingTo) {
            set((state) => {
              const next = new Map(state.replyMap);
              next.set(msg.chatMessageId, replyingTo.id as number);
              return { replyMap: next };
            });
          }
          set({ newMessage: '', replyingTo: null });
          set((state) => {
            const updated = state.conversations.map((c) =>
              c.chatConversationId === convId
                ? {
                    ...c,
                    lastMessage: msg.chatMessageText || 'Message',
                    lastMessageAt: msg.sentAt,
                    lastMessageSenderId: userId,
                  }
                : c
            );
            const idx = updated.findIndex(
              (c) => c.chatConversationId === convId
            );
            if (idx > 0) {
              const [item] = updated.splice(idx, 1);
              updated.unshift(item);
            }
            return { conversations: updated };
          });
        } catch (e) {
          console.error('Failed to send message:', e);
        } finally {
          set({ isSending: false });
        }
      },

      connectWebSocket: async (userId: number, orgId: number) => {
        try {
          await chatApiService.connectWebSocket({
            onConnect: () => set({ wsConnected: true }),
            onDisconnect: () => set({ wsConnected: false }),
            onError: (err) => console.error('[CHAT WS] error:', err),
          });
          set({ wsConnected: true });
        } catch (e) {
          set({ wsConnected: false });
          console.error('[CHAT WS] connect failed:', e);
        }
      },

      disconnectWebSocket: () => {
        chatApiService.disconnectWebSocket();
        set({ wsConnected: false });
      },

      setupSubscriptions: (convId, userId) => {
        const unsubMsg = chatApiService.subscribeToConversationMessages(
          convId,
          (m) => {
            if (!m || typeof m.chatMessageId !== 'number') return;
            const senderParticipantId =
              m.chatConversationParticipant?.participantId;
            if (
              senderParticipantId &&
              senderParticipantId !== userId
            ) {
              chatApiService.acknowledgeMessage(m.chatMessageId);
            }
            const normalized: ChatMessage = {
              id: m.chatMessageId,
              senderId: m.chatConversationParticipant?.participantId ?? 0,
              senderName:
                m.chatConversationParticipant?.participantName ?? 'Unknown',
              senderAvatar:
                m.chatConversationParticipant?.participantAvatar,
              content: m.chatMessageText || '',
              timestamp: new Date(m.sentAt || m.updatedAt || new Date()),
              isOwn:
                m.chatConversationParticipant?.participantId === userId,
              status: (m.chatMessageStatus || 'SENT').toLowerCase() as
                | 'sent'
                | 'delivered'
                | 'received'
                | 'read',
              attachments: m.chatMessageAttachmentList?.map(
                (att: ChatMessageAttachment) => ({
                  chatMessageAttachmentId: att.chatMessageAttachmentId,
                  fileName: att.fileName,
                  dmsId: att.dmsId,
                  filePath: att.filePath,
                  attachmentType: att.attachmentType,
                  createdAt: att.createdAt,
                  updatedAt: att.updatedAt,
                  isActive: att.isActive,
                })
              ) ?? [],
              isEdited: m.isEdited ?? false,
              messageSeenByList: m.messageSeenByList,
            } as ChatMessage;
            set((state) => ({
              messages: state.messages.some(
                (x) => x.id === normalized.id
              )
                ? state.messages
                : [...state.messages, normalized],
            }));
            set((state) => ({
              conversations: state.conversations.map((c) =>
                c.chatConversationId === convId
                  ? {
                      ...c,
                      lastMessage:
                        normalized.chatMessageText ||
                        String(normalized.chatMessageType),
                      lastMessageAt: normalized.sentAt,
                      lastMessageSenderId: normalized.senderId,
                    }
                  : c
              ),
            }));
          }
        );

        const unsubTyping = chatApiService.subscribeToTyping(
          convId,
          (evt) => {
            const typingUserId = evt.userId;
            if (
              typeof typingUserId !== 'number' ||
              typingUserId === userId
            )
              return;
            set((state) => ({
              typingUsers: evt.isTyping
                ? state.typingUsers.includes(typingUserId)
                  ? state.typingUsers
                  : [...state.typingUsers, typingUserId]
                : state.typingUsers.filter((id) => id !== typingUserId),
            }));
            if (evt.isTyping) {
              setTimeout(
                () =>
                  set((state) => ({
                    typingUsers: state.typingUsers.filter(
                      (id) => id !== typingUserId
                    ),
                  })),
                6000
              );
            }
          }
        );

        const unsubDeleted = chatApiService.subscribeToMessageDeleted(
          convId,
          (evt) => {
            if (evt.deleteForEveryone) {
              set((state) => ({
                messages: state.messages.map((m) =>
                  m.id === evt.messageId
                    ? {
                        ...m,
                        content: 'This message has been deleted',
                        isDeleted: true,
                        deletedForEveryone: true,
                      }
                    : m
                ),
              }));
            }
          }
        );

        const unsubPin = chatApiService.subscribeToPinEvents(
          convId,
          (evt) => {
            set((state) => ({
              messages: state.messages.map((m) =>
                m.id === evt.messageId
                  ? { ...m, isPinned: evt.isPinned }
                  : m
              ),
            }));
          }
        );

        return () => {
          unsubMsg();
          unsubTyping();
          unsubDeleted();
          unsubPin();
        };
      },

      subscribeToPresence: () => {
        return chatApiService.subscribeToPresence((evt) => {
          set((state) => {
            const details = state.selectedConvDetails;
            const participants = details?.chatConversationParticipants;
            if (!details || !participants?.length) return {};

            let changed = false;
            const updated = participants.map((p) => {
              if (p.participantId !== evt.userId) return p;
              if (p.chatParticipantCurrentStatus === evt.status) return p;
              changed = true;
              return {
                ...p,
                chatParticipantCurrentStatus: evt.status,
              };
            });
            if (!changed) return {};

            return {
              selectedConvDetails: {
                ...details,
                chatConversationParticipants: updated,
              },
            };
          });
        });
      },

      subscribeToStatusUpdates: (convId, userId) => {
        return chatApiService.subscribeToStatusUpdates(
          convId,
          (evt) => {
            const msgId = evt.messageId;
            const readerId = evt.participantId;
            set((state) => {
              const participants =
                state.selectedConvDetails
                  ?.chatConversationParticipants ?? [];
              return {
                messages: state.messages.map((m) => {
                  const messageId = m.chatMessageId;
                  if (messageId > msgId) return m;

                  const senderId =
                    m.senderId ?? m.chatConversationParticipant?.participantId;
                  const seenBy = m.messageSeenByList
                    ? [...m.messageSeenByList]
                    : [];

                  if (
                    readerId &&
                    readerId !== senderId &&
                    !seenBy.some((s) => s.participantId === readerId)
                  ) {
                    const reader = participants.find(
                      (p) => p.participantId === readerId
                    );
                    if (reader) {
                      seenBy.push({
                        participantId: reader.participantId,
                        participantName: reader.participantName,
                        participantAvatar: reader.participantAvatar,
                      });
                    }
                  }

                  const recipientIds = participants
                    .filter((p) => p.participantId !== senderId)
                    .map((p) => p.participantId);
                  const seenIds = new Set(
                    seenBy.map((s) => s.participantId)
                  );
                  const allSeen =
                    recipientIds.length > 0 &&
                    recipientIds.every((id) => seenIds.has(id));

                  return {
                    ...m,
                    chatMessageStatus: allSeen
                      ? 'RECEIVED'
                      : seenBy.length > 0
                        ? 'PARTIALLY_RECEIVED'
                        : m.chatMessageStatus,
                    messageSeenByList: seenBy,
                  };
                }),
              };
            });
          }
        );
      },

      sendTypingIndicator: (convId, userId, isTyping) => {
        const { wsConnected } = get();
        if (wsConnected) {
          chatApiService.sendTypingIndicator(convId, userId, isTyping);
        }
      },

      sendHeartbeat: (userId) => {
        chatApiService.sendHeartbeat(userId);
      },

      updateConversationDetails: async (
        convId,
        name,
        description,
        userId,
        orgId
      ) => {
        try {
          const updated = await chatApiService.updateConversation(
            convId,
            name,
            description,
            undefined,
            orgId
          );
          set((state) => ({
            selectedConvDetails: updated,
            conversations: state.conversations.map((c) =>
              c.chatConversationId === convId
                ? {
                    ...c,
                    name: updated.chatConversationName,
                  }
                : c
            ),
          }));
        } catch (e) {
          console.error('Failed to update conversation:', e);
        }
      },

      addGroupMembers: async (convId, userIds, userId, orgId) => {
        try {
          await chatApiService.addParticipants(
            convId,
            userIds,
            orgId,
            userId
          );
          const details = await chatApiService.getConversationDetails(
            convId,
            userId,
            orgId
          );
          set({ selectedConvDetails: details });
        } catch (e) {
          console.error('Failed to add group members:', e);
        }
      },

      setGroupAdmin: async (convId, memberId, isAdmin, userId, orgId) => {
        try {
          await chatApiService.setAdmin(
            convId,
            memberId,
            userId,
            isAdmin,
            orgId
          );
          const details = await chatApiService.getConversationDetails(
            convId,
            userId,
            orgId
          );
          set({ selectedConvDetails: details });
        } catch (e) {
          console.error('Failed to update admin:', e);
        }
      },

      removeGroupMember: async (convId, memberId, userId, orgId) => {
        try {
          await chatApiService.removeParticipant(
            convId,
            memberId,
            orgId,
            userId
          );
          const details = await chatApiService.getConversationDetails(
            convId,
            userId,
            orgId
          );
          set({ selectedConvDetails: details });
        } catch (e) {
          console.error('Failed to remove member:', e);
        }
      },

      clearChatForSelf: async (convId, userId, orgId) => {
        set({ isClearingChat: true });
        try {
          await chatApiService.clearChatForSelf(convId, userId, orgId);
          const msgs = await chatApiService.getMessages(
            convId,
            userId,
            orgId
          );
          set({ messages: [...msgs].reverse() });
        } catch (e) {
          console.error('Failed to clear chat:', e);
        } finally {
          set({ isClearingChat: false });
        }
      },

      deleteConversation: async (convId, userId, orgId) => {
        set({ isDeletingConversation: true });
        try {
          await chatApiService.deleteConversation(convId, userId, orgId);
          set((state) => ({
            conversations: state.conversations.filter(
              (c) => c.chatConversationId !== convId
            ),
            selectedConvId: null,
            selectedConvDetails: null,
            messages: [],
          }));
        } catch (e) {
          console.error('Failed to delete conversation:', e);
        } finally {
          set({
            isDeletingConversation: false,
            isDeleteDialogOpen: false,
          });
        }
      },

      downloadChat: async (convId, userId, orgId) => {
        set({ isDownloadingChat: true });
        try {
          const blob = await chatApiService.downloadChat(
            convId,
            userId,
            orgId
          );
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `chat-${convId}.txt`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
        } catch (e) {
          console.error('Failed to download chat:', e);
        } finally {
          set({ isDownloadingChat: false });
        }
      },

      searchMessages: async (convId, userId, orgId, query) => {
        set({ isSearchingInChat: true });
        try {
          const results = await chatApiService.searchMessages(
            convId,
            userId,
            orgId,
            query
          );
          set({ searchResultsInChat: results });
        } catch (e) {
          console.error('Search failed:', e);
        } finally {
          set({ isSearchingInChat: false });
        }
      },

      pinMessage: async (convId, messageId, userId, orgId, isPinned) => {
        try {
          if (isPinned) {
            await chatApiService.unpinMessage(
              convId,
              messageId,
              userId,
              orgId
            );
          } else {
            await chatApiService.pinMessage(
              convId,
              messageId,
              userId,
              orgId
            );
          }
        } catch (e) {
          console.error('Failed to pin/unpin message:', e);
          throw e;
        }
      },

      deleteMessage: async (
        convId,
        messageId,
        userId,
        orgId,
        deleteForEveryone
      ) => {
        try {
          await chatApiService.deleteMessage(
            convId,
            messageId,
            userId,
            orgId,
            deleteForEveryone
          );
          if (deleteForEveryone) {
            set((state) => ({
              messages: state.messages.map((m) =>
                m.chatMessageId === messageId
                  ? {
                      ...m,
                      content: 'This message has been deleted',
                      isDeleted: true,
                      deletedForEveryone: true,
                    }
                  : m
              ),
            }));
          } else {
            set((state) => ({
              messages: state.messages.filter(
                (m) => m.chatMessageId !== messageId
              ),
            }));
          }
        } catch (e) {
          console.error('Failed to delete message:', e);
        }
      },
      blockConversation: async (convId, userId, orgId) => {
        try {
          await chatApiService.blockConversation(convId, userId, orgId);
          set((state) => ({
            conversations: state.conversations.map((c) =>
              c.chatConversationId === convId ? { ...c, isBlocked: true } : c
            ),
            selectedConvDetails:
              state.selectedConvDetails?.chatConversationId === convId
                ? { ...state.selectedConvDetails, isBlocked: true }
                : state.selectedConvDetails,
          }));
        } catch (e) {
          console.error('Failed to block conversation:', e);
          throw e;
        }
      },
      unblockConversation: async (convId, userId, orgId) => {
        try {
          await chatApiService.unblockConversation(convId, userId, orgId);
          set((state) => ({
            conversations: state.conversations.map((c) =>
              c.chatConversationId === convId ? { ...c, isBlocked: false } : c
            ),
            selectedConvDetails:
              state.selectedConvDetails?.chatConversationId === convId
                ? { ...state.selectedConvDetails, isBlocked: false }
                : state.selectedConvDetails,
          }));
          // Reload messages if the unblocked conversation is currently open.
          if (get().selectedConvId === convId) {
            await get().loadMessages(convId, userId, orgId);
          }
        } catch (e) {
          console.error('Failed to unblock conversation:', e);
          throw e;
        }
      },
      muteConversation: async (convId, userId, orgId) => {
        try {
          await chatApiService.muteConversation(convId, userId, orgId);
          set((state) => ({
            conversations: state.conversations.map((c) =>
              c.chatConversationId === convId ? { ...c, isMuted: true } : c
            ),
            selectedConvDetails:
              state.selectedConvDetails?.chatConversationId === convId
                ? { ...state.selectedConvDetails, isMuted: true }
                : state.selectedConvDetails,
          }));
        } catch (e) {
          console.error('Failed to mute conversation:', e);
          throw e;
        }
      },
      unmuteConversation: async (convId, userId, orgId) => {
        try {
          await chatApiService.unmuteConversation(convId, userId, orgId);
          set((state) => ({
            conversations: state.conversations.map((c) =>
              c.chatConversationId === convId ? { ...c, isMuted: false } : c
            ),
            selectedConvDetails:
              state.selectedConvDetails?.chatConversationId === convId
                ? { ...state.selectedConvDetails, isMuted: false }
                : state.selectedConvDetails,
          }));
        } catch (e) {
          console.error('Failed to unmute conversation:', e);
          throw e;
        }
      },
      exitGroup: async (convId, userId, orgId) => {
        try {
          await chatApiService.exitGroup(convId, userId, orgId);
        } catch (e) {
          console.error('Failed to exit group:', e);
          throw e;
        }
      },

      copyMessage: async (text) => {
        try {
          if (navigator?.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
          } else {
            const ta = document.createElement('textarea');
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
          }
        } catch (e) {
          console.error('Copy failed:', e);
        }
      },

      // Reset
      resetChatState: () => set(initialState as Partial<ChatState>),
    }),
    {
      name: 'chat-store',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        isManageGroupOpen: state.isManageGroupOpen,
        isSearchInChatOpen: state.isSearchInChatOpen,
        isConversationDetailsOpen: state.isConversationDetailsOpen,
        searchQueryInChat: state.searchQueryInChat,
        groupName: state.groupName,
        groupDescription: state.groupDescription,
      }),
    }
  )
);

// Convenience hooks
export const useConversations = () => useChatStore((s) => s.conversations);
export const useSelectedConvId = () => useChatStore((s) => s.selectedConvId);
export const useSelectedConvDetails = () =>
  useChatStore((s) => s.selectedConvDetails);
export const useChatUI = () =>
  useChatStore(
    useShallow((s) => ({
      isManageGroupOpen: s.isManageGroupOpen,
      isSearchInChatOpen: s.isSearchInChatOpen,
      isConversationDetailsOpen: s.isConversationDetailsOpen,
      searchQueryInChat: s.searchQueryInChat,
      searchResultsInChat: s.searchResultsInChat,
      isSearchingInChat: s.isSearchingInChat,
      scrollToMessageId: s.scrollToMessageId,
      isDeleteDialogOpen: s.isDeleteDialogOpen,
      isClearingChat: s.isClearingChat,
      isDeletingConversation: s.isDeletingConversation,
      isDownloadingChat: s.isDownloadingChat,
      hoveredMessageId: s.hoveredMessageId,
      messageActionMenuId: s.messageActionMenuId,
      messageToDelete: s.messageToDelete,
      isDeleteMessageDialogOpen: s.isDeleteMessageDialogOpen,
      wsConnected: s.wsConnected,
      typingUsers: s.typingUsers,
    }))
  );
export const useChatActions = () =>
  useChatStore(
    useShallow((s) => ({
      setConversations: s.setConversations,
      addConversation: s.addConversation,
      updateConversation: s.updateConversation,
      removeConversation: s.removeConversation,
      setLoadingConvs: s.setLoadingConvs,
      setSelectedConvId: s.setSelectedConvId,
      setSelectedConvDetails: s.setSelectedConvDetails,
      setMessages: s.setMessages,
      addMessage: s.addMessage,
      updateMessage: s.updateMessage,
      removeMessage: s.removeMessage,
      setLoadingMessages: s.setLoadingMessages,
      setReplyingTo: s.setReplyingTo,
      addReplyMapping: s.addReplyMapping,
      setNewMessage: s.setNewMessage,
      setIsSending: s.setIsSending,
      setIsManageGroupOpen: s.setIsManageGroupOpen,
      setIsSearchInChatOpen: s.setIsSearchInChatOpen,
      setIsConversationDetailsOpen: s.setIsConversationDetailsOpen,
      setSearchQueryInChat: s.setSearchQueryInChat,
      setSearchResultsInChat: s.setSearchResultsInChat,
      setIsSearchingInChat: s.setIsSearchingInChat,
      setScrollToMessageId: s.setScrollToMessageId,
      setIsDeleteDialogOpen: s.setIsDeleteDialogOpen,
      setIsClearingChat: s.setIsClearingChat,
      setIsDeletingConversation: s.setIsDeletingConversation,
      setIsDownloadingChat: s.setIsDownloadingChat,
      setHoveredMessageId: s.setHoveredMessageId,
      setMessageActionMenuId: s.setMessageActionMenuId,
      setMessageToDelete: s.setMessageToDelete,
      setIsDeleteMessageDialogOpen: s.setIsDeleteMessageDialogOpen,
      setWsConnected: s.setWsConnected,
      setTypingUsers: s.setTypingUsers,
      addTypingUser: s.addTypingUser,
      removeTypingUser: s.removeTypingUser,
      setIsGroupDialogOpen: s.setIsGroupDialogOpen,
      setGroupName: s.setGroupName,
      setGroupDescription: s.setGroupDescription,
      setSelectedGroupUsers: s.setSelectedGroupUsers,
      setGroupSearchQuery: s.setGroupSearchQuery,
      setGroupSearchResults: s.setGroupSearchResults,
      setIsGroupSearching: s.setIsGroupSearching,
      setIsCreatingGroup: s.setIsCreatingGroup,
      setCreatingUserId: s.setCreatingUserId,
      setIsNewChatSheetOpen: s.setIsNewChatSheetOpen,
      setNewChatStep: s.setNewChatStep,
      setGroupAvatar: s.setGroupAvatar,
      setGroupAvatarPreview: s.setGroupAvatarPreview,
      setGroupAdmins: s.setGroupAdmins,
      setManageGroupName: s.setManageGroupName,
      setManageGroupDescription: s.setManageGroupDescription,
      setManageSearchQuery: s.setManageSearchQuery,
      setManageSearchResults: s.setManageSearchResults,
      setIsManageSearching: s.setIsManageSearching,
      setSelectedToAdd: s.setSelectedToAdd,
      setActionLoading: s.setActionLoading,
      setIsSavingGroupDetails: s.setIsSavingGroupDetails,
      setIsAddingMembers: s.setIsAddingMembers,
      setSearchQuery: s.setSearchQuery,
      setSearchResults: s.setSearchResults,
      setIsSearching: s.setIsSearching,
      setIsSearchOpen: s.setIsSearchOpen,
      setOrgUsers: s.setOrgUsers,
      setIsLoadingOrgUsers: s.setIsLoadingOrgUsers,
      loadOrgUsers: s.loadOrgUsers,
      setFirstUnreadIndex: s.setFirstUnreadIndex,
      loadConversations: s.loadConversations,
      loadMessages: s.loadMessages,
      loadConversationDetails: s.loadConversationDetails,
      createDirectConversation: s.createDirectConversation,
      createGroupConversation: s.createGroupConversation,
      sendMessage: s.sendMessage,
      connectWebSocket: s.connectWebSocket,
      disconnectWebSocket: s.disconnectWebSocket,
      setupSubscriptions: s.setupSubscriptions,
      subscribeToPresence: s.subscribeToPresence,
      subscribeToStatusUpdates: s.subscribeToStatusUpdates,
      sendTypingIndicator: s.sendTypingIndicator,
      sendHeartbeat: s.sendHeartbeat,
      updateConversationDetails: s.updateConversationDetails,
      addGroupMembers: s.addGroupMembers,
      setGroupAdmin: s.setGroupAdmin,
      removeGroupMember: s.removeGroupMember,
      clearChatForSelf: s.clearChatForSelf,
      deleteConversation: s.deleteConversation,
      downloadChat: s.downloadChat,
      searchMessages: s.searchMessages,
      pinMessage: s.pinMessage,
      deleteMessage: s.deleteMessage,
      blockConversation: s.blockConversation,
      unblockConversation: s.unblockConversation,
      muteConversation: s.muteConversation,
      unmuteConversation: s.unmuteConversation,
      exitGroup: s.exitGroup,
      copyMessage: s.copyMessage,
      resetChatState: s.resetChatState,
    }))
  );
