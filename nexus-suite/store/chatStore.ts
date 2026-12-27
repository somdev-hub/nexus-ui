import { chatService } from '@/services';
import type {
    BotDraftDto,
    BotStatusEvent,
    ChatConversation,
    ChatMessage,
    CreateConversationPayload,
    User,
    UrlPreview,
} from '@/types/chat';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';

// ============ BOT DRAFT POLLING ============
// NexusBuddy answers asynchronously, and its private STOMP queues are
// best-effort: a frame sent while the socket was reconnecting, or before the
// user queue finished subscribing, is simply lost. Polling the drafts endpoint
// is the safety net — it cannot miss an answer, it only delays it by a poll
// interval. It also stops as soon as a push (or the poll) delivers the draft.
const BOT_POLL_INTERVAL_MS = 3000;
const BOT_POLL_TIMEOUT_MS = 180000;
const botPollTimers = new Map<number, ReturnType<typeof setInterval>>();

/** Mirrors the backend's mention detection: `@NexusBuddy` / `@Nexus Buddy`. */
const BOT_MENTION_PATTERN = /@nexus\s?buddy\b/i;

function isBotMention(
    text: string,
    mentionedParticipantIds?: number[]
): boolean {
    return (
        mentionedParticipantIds?.includes(-1) === true ||
        BOT_MENTION_PATTERN.test(text)
    );
}

function stopBotPolling(conversationId: number): void {
    const timer = botPollTimers.get(conversationId);
    if (timer) clearInterval(timer);
    botPollTimers.delete(conversationId);
}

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

    // Bot drafts (private to the asker)
    botDrafts: BotDraftDto[];
    setBotDrafts: (drafts: BotDraftDto[]) => void;
    addBotDraft: (draft: BotDraftDto) => void;
    updateBotDraft: (draftId: number, updates: Partial<BotDraftDto>) => void;
    removeBotDraft: (draftId: number) => void;
    setBotDraftLoading: (loading: boolean) => void;
    botDraftLoading: boolean;
    reviseBotDraft: (
        draftId: number,
        instruction: string,
        participantId: number,
        orgId: number
    ) => Promise<void>;
    approveBotDraft: (
        draftId: number,
        finalText: string | undefined,
        participantId: number,
        orgId: number
    ) => Promise<void>;
    discardBotDraft: (
        draftId: number,
        participantId: number,
        orgId: number
    ) => Promise<void>;
    fetchBotDrafts: (conversationId: number, participantId: number, orgId: number) => Promise<void>;

    /** Latest private status from NexusBuddy for the conversation on screen. */
    botStatus: BotStatusEvent | null;
    setBotStatus: (status: BotStatusEvent | null) => void;

    // UI State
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

    // Org users / partners
    orgUsers: User[];
    setOrgUsers: (users: User[]) => void;
    isLoadingOrgUsers: boolean;
    setIsLoadingOrgUsers: (loading: boolean) => void;
    contactTab: 'my' | 'partner';
    setContactTab: (tab: 'my' | 'partner') => void;
    partnerOrgs: { orgId: number; orgName: string; users: User[] }[];
    setPartnerOrgs: (
        orgs: { orgId: number; orgName: string; users: User[] }[]
    ) => void;
    isLoadingPartners: boolean;
    setIsLoadingPartners: (loading: boolean) => void;
    loadOrgUsers: (orgId: number) => Promise<void>;
    loadPartnerOrgs: (orgId: number) => Promise<void>;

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
    blockConversation: (
        convId: number,
        userId: number,
        orgId: number
    ) => Promise<void>;
    unblockConversation: (
        convId: number,
        userId: number,
        orgId: number
    ) => Promise<void>;
    muteConversation: (
        convId: number,
        userId: number,
        orgId: number
    ) => Promise<void>;
    unmuteConversation: (
        convId: number,
        userId: number,
        orgId: number
    ) => Promise<void>;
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
    botDrafts: [],
    botDraftLoading: false,
    botStatus: null,
    isManageGroupOpen: false,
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
    contactTab: 'my' as const,
    partnerOrgs: [],
    isLoadingPartners: false,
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
                        c.chatConversationId === id ? { ...c, ...updates } : c
                    ),
                })),
            removeConversation: (id) =>
                set((state) => ({
                    conversations: state.conversations.filter(
                        (c) => c.chatConversationId !== id
                    ),
                })),
            setLoadingConvs: (loading) => set({ isLoadingConvs: loading }),

            // Active conversation
            setSelectedConvId: (id) => set({ selectedConvId: id, botStatus: null }),
            setSelectedConvDetails: (details) =>
                set({ selectedConvDetails: details }),

            // Messages
            setMessages: (msgs) => set({ messages: msgs }),
            addMessage: (msg) =>
                set((state) => ({
                    messages: state.messages.some(
                        (m) => m.chatMessageId === msg.chatMessageId
                    )
                        ? state.messages
                        : [...state.messages, msg],
                })),
            updateMessage: (id, updates) =>
                set((state) => ({
                    messages: state.messages.map((m) =>
                        m.chatMessageId === id ? { ...m, ...updates } : m
                    ),
                })),
            removeMessage: (id) =>
                set((state) => ({
                    messages: state.messages.filter(
                        (m) => m.chatMessageId !== id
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

            // Bot drafts
            setBotDrafts: (drafts) => set({ botDrafts: drafts }),
            addBotDraft: (draft) =>
                set((state) => ({
                    botDrafts: state.botDrafts.some((d) => d.draftId === draft.draftId)
                        ? state.botDrafts.map((d) =>
                              d.draftId === draft.draftId ? draft : d
                          )
                        : [...state.botDrafts, draft],
                })),
            updateBotDraft: (draftId, updates) =>
                set((state) => ({
                    botDrafts: state.botDrafts.map((d) =>
                        d.draftId === draftId ? { ...d, ...updates } : d
                    ),
                })),
            removeBotDraft: (draftId) =>
                set((state) => ({
                    botDrafts: state.botDrafts.filter((d) => d.draftId !== draftId),
                })),
            setBotDraftLoading: (loading) => set({ botDraftLoading: loading }),
            setBotStatus: (status) => set({ botStatus: status }),

            fetchBotDrafts: async (conversationId, participantId, orgId) => {
                set({ botDraftLoading: true });
                try {
                    const drafts = await chatService.getBotDrafts(
                        conversationId,
                        participantId,
                        orgId
                    );
                    set((state) => ({
                        // Replace only this conversation's drafts so a fetch
                        // cannot drop another conversation's card.
                        botDrafts: [
                            ...state.botDrafts.filter(
                                (d) => d.conversationId !== conversationId
                            ),
                            ...drafts,
                        ],
                    }));
                    if (drafts.length > 0) {
                        stopBotPolling(conversationId);
                        set((state) => ({
                            botStatus:
                                state.botStatus?.conversationId ===
                                conversationId
                                    ? null
                                    : state.botStatus,
                        }));
                    }
                } catch (e) {
                    // Keep whatever is already on screen: a transient failure
                    // must not make an existing draft disappear.
                    console.error('Failed to fetch bot drafts:', e);
                } finally {
                    set({ botDraftLoading: false });
                }
            },

            reviseBotDraft: async (draftId, instruction, participantId, orgId) => {
                // "Revise" asks the assistant for a new answer, so it takes as
                // long as the first one. Show that immediately; the response
                // replaces the draft in place.
                const reviseConvId = get().botDrafts.find(
                    (d) => d.draftId === draftId
                )?.conversationId;
                set((state) => ({
                    botDraftLoading: true,
                    botStatus:
                        reviseConvId != null
                            ? {
                                  conversationId: reviseConvId,
                                  status: 'THINKING',
                                  message: 'NexusBuddy is rewriting that answer…',
                              }
                            : state.botStatus,
                }));
                try {
                    const updated = await chatService.reviseBotDraft(
                        draftId,
                        instruction,
                        participantId,
                        orgId
                    );
                    set((state) => {
                        const exists = state.botDrafts.some(
                            (d) => d.draftId === draftId
                        );
                        return {
                            botDrafts: exists
                                ? state.botDrafts.map((d) =>
                                      d.draftId === draftId ? updated : d
                                  )
                                : [...state.botDrafts, updated],
                            botStatus:
                                reviseConvId != null &&
                                state.botStatus?.conversationId === reviseConvId
                                    ? null
                                    : state.botStatus,
                        };
                    });
                } catch (e) {
                    set((state) => ({
                        botStatus:
                            reviseConvId != null &&
                            state.botStatus?.conversationId === reviseConvId
                                ? {
                                      conversationId: reviseConvId,
                                      status: 'FAILED',
                                      message:
                                          'NexusBuddy could not revise that answer. Please try again.',
                                  }
                                : state.botStatus,
                    }));
                    throw e;
                } finally {
                    set({ botDraftLoading: false });
                }
            },

            approveBotDraft: async (
                draftId,
                finalText,
                participantId,
                orgId
            ) => {
                const published = await chatService.approveBotDraft(
                    draftId,
                    finalText,
                    participantId,
                    orgId
                );
                const reviewedConversationId = get().botDrafts.find(
                    (d) => d.draftId === draftId
                )?.conversationId;
                if (reviewedConversationId != null) {
                    stopBotPolling(reviewedConversationId);
                }
                set((state) => {
                    const convId =
                        published?.chatConversationId ?? state.selectedConvId;
                    const alreadyThere =
                        published?.chatMessageId != null &&
                        state.messages.some(
                            (m) => m.chatMessageId === published.chatMessageId
                        );
                    return {
                        // The draft is now a real message.
                        botDrafts: state.botDrafts.filter(
                            (d) => d.draftId !== draftId
                        ),
                        // The approver is excluded from the broadcast, so
                        // append the published reply locally.
                        messages:
                            published &&
                            convId === state.selectedConvId &&
                            !alreadyThere
                                ? [...state.messages, published]
                                : state.messages,
                        conversations: published
                            ? state.conversations.map((c) =>
                                  c.chatConversationId === convId
                                      ? {
                                            ...c,
                                            lastMessage:
                                                published.chatMessageText ||
                                                'NexusBuddy replied',
                                            lastMessageAt:
                                                published.sentAt || c.lastMessageAt,
                                            lastMessageSenderId:
                                                published
                                                    .chatConversationParticipant
                                                    ?.participantId ?? -1,
                                        }
                                      : c
                              )
                            : state.conversations,
                    };
                });
            },

            discardBotDraft: async (draftId, participantId, orgId) => {
                const discardedConversationId = get().botDrafts.find(
                    (d) => d.draftId === draftId
                )?.conversationId;
                if (discardedConversationId != null) {
                    stopBotPolling(discardedConversationId);
                }
                await chatService.discardBotDraft(draftId, participantId, orgId);
                set((state) => ({
                    botDrafts: state.botDrafts.filter((d) => d.draftId !== draftId),
                }));
            },

            // UI State
            setIsManageGroupOpen: (open) => set({ isManageGroupOpen: open }),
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
                    typingUsers: state.typingUsers.filter(
                        (id) => id !== userId
                    ),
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
            setIsCreatingGroup: (creating) =>
                set({ isCreatingGroup: creating }),
            setCreatingUserId: (id) => set({ creatingUserId: id }),

            // New chat sheet
            setIsNewChatSheetOpen: (open) => set({ isNewChatSheetOpen: open }),
            setNewChatStep: (step) => set({ newChatStep: step }),
            setGroupAvatar: (file) => set({ groupAvatar: file }),
            setGroupAvatarPreview: (preview) =>
                set({ groupAvatarPreview: preview }),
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

            // Org users / partners
            loadOrgUsers: async (orgId: number) => {
                set({ isLoadingOrgUsers: true });
                try {
                    const users = await chatService.getOrgUsers(orgId);
                    set({ orgUsers: users, isLoadingOrgUsers: false });
                } catch (e) {
                    console.error('Failed to load org users:', e);
                    set({ isLoadingOrgUsers: false });
                }
            },
            loadPartnerOrgs: async (orgId: number) => {
                set({ isLoadingPartners: true });
                try {
                    const orgs = await chatService.getPartnerOrgs(orgId);
                    set({ partnerOrgs: orgs, isLoadingPartners: false });
                } catch (e) {
                    console.error('Failed to load partner orgs:', e);
                    set({ isLoadingPartners: false });
                }
            },

            // User search
            setSearchQuery: (query) => set({ searchQuery: query }),
            setSearchResults: (users) => set({ searchResults: users }),
            setIsSearching: (searching) => set({ isSearching: searching }),
            setIsSearchOpen: (open) => set({ isSearchOpen: open }),

            // Org users / partners
            setOrgUsers: (users) => set({ orgUsers: users }),
            setIsLoadingOrgUsers: (loading) =>
                set({ isLoadingOrgUsers: loading }),
            setContactTab: (tab) => set({ contactTab: tab }),
            setPartnerOrgs: (orgs) => set({ partnerOrgs: orgs }),
            setIsLoadingPartners: (loading) =>
                set({ isLoadingPartners: loading }),

            // Refs
            setFirstUnreadIndex: (index) => set({ firstUnreadIndex: index }),

            // Async actions
            loadConversations: async (userId: number, orgId: number) => {
                set({ isLoadingConvs: true });
                try {
                    const convs = await chatService.getConversations(
                        userId,
                        orgId
                    );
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
                    const msgs = await chatService.getMessages(
                        convId,
                        userId,
                        orgId
                    );
                    // Ignore responses for a conversation the user already left.
                    if (get().selectedConvId !== convId) return;
                    set({ messages: [...msgs].reverse() });
                    // Update unread count for this conversation
                    set((state) => ({
                        conversations: state.conversations.map((c) =>
                            c.chatConversationId === convId
                                ? { ...c, unreadCount: 0 }
                                : c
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
                    const details = await chatService.getConversationDetails(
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
                                await chatService.getPresenceStatuses(ids);
                            details.chatConversationParticipants =
                                details.chatConversationParticipants?.map(
                                    (p) => ({
                                        ...p,
                                        chatParticipantCurrentStatus: statuses[
                                            p.participantId
                                        ]
                                            ? 'ONLINE'
                                            : p.chatParticipantCurrentStatus ||
                                              'OFFLINE',
                                    })
                                );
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
                    const conv = await chatService.createConversation(
                        {
                            chatConversationType: 'DIRECT',
                            orgId,
                            participantIds: [userId, targetUser.id],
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
                                    orgId,
                                    orgName: undefined,
                                    orgType: undefined,
                                },
                                {
                                    participantId: targetUser.id,
                                    participantName: targetUser.name,
                                    participantEmail: targetUser.email,
                                    isChatCreator: false,
                                    participantMob: targetUser.phone || '',
                                    participantRole: targetUser.role || 'USER',
                                    chatParticipantType: 'MEMBER',
                                    participantAvatar: targetUser.profilePhoto,
                                    orgId: targetUser.orgId,
                                    orgName: targetUser.orgName,
                                    orgType: targetUser.orgType,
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
                            orgId,
                            orgName: undefined,
                            orgType: undefined,
                            isAdmin: true,
                        },
                        ...selectedGroupUsers.map((u) => ({
                            participantId: u.id,
                            participantName: u.name,
                            participantEmail: u.email,
                            isChatCreator: false,
                            participantMob: u.phone || '',
                            participantRole: u.role || 'USER',
                            chatParticipantType: 'MEMBER',
                            participantAvatar: u.profilePhoto,
                            orgId: u.orgId,
                            orgName: u.orgName,
                            orgType: u.orgType,
                            isAdmin: admins?.has(u.id) ?? false,
                        })),
                    ];
                    const conv = await chatService.createConversation(
                        {
                            chatConversationName: groupName.trim(),
                            chatConversationDescription:
                                groupDescription.trim() || undefined,
                            chatConversationType: 'GROUP',
                            orgId,
                            participantIds: [
                                userId,
                                ...selectedGroupUsers.map((u) => u.id),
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
                const botMention = isBotMention(text, mentionedParticipantIds);
                // A new send starts a fresh assistant attempt. When the bot was
                // mentioned the "thinking" state is shown immediately, without
                // waiting for a private push that may never arrive; the poll
                // below is what eventually surfaces the answer.
                set({
                    isSending: true,
                    botStatus: botMention
                        ? {
                              conversationId: convId,
                              status: 'THINKING',
                              message: 'NexusBuddy is looking that up…',
                          }
                        : get().botStatus?.conversationId === convId
                          ? null
                          : get().botStatus,
                });
                try {
                    const msg = await chatService.sendMessage(
                        {
                            chatConversationId: convId,
                            participantId: userId,
                            chatMessageText: text,
                            chatMessageType: 'TEXT',
                            chatMessageAttachmentList: [],
                            clientMessageId:
                                typeof crypto !== 'undefined' &&
                                crypto.randomUUID
                                    ? crypto.randomUUID()
                                    : String(Date.now()),
                            ...(mentionedParticipantIds &&
                                mentionedParticipantIds.length > 0 && {
                                    mentionedParticipantIds,
                                }),
                            ...(replyingTo && {
                                chatMessageId: replyingTo.chatMessageId,
                            }),
                            ...(urlPreview && { urlPreview }),
                        },
                        undefined,
                        orgId
                    );
                    set((state) => ({
                        messages: state.messages.some(
                            (m) => m.chatMessageId === msg.chatMessageId
                        )
                            ? state.messages
                            : [...state.messages, msg],
                    }));
                    if (replyingTo) {
                        set((state) => {
                            const next = new Map(state.replyMap);
                            next.set(
                                msg.chatMessageId,
                                replyingTo.chatMessageId
                            );
                            return { replyMap: next };
                        });
                    }
                    set({ newMessage: '', replyingTo: null });
                    set((state) => {
                        const updated = state.conversations.map((c) =>
                            c.chatConversationId === convId
                                ? {
                                      ...c,
                                      lastMessage:
                                          msg.chatMessageText || 'Message',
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

                    if (botMention) {
                        // Start from scratch for this question so only a draft
                        // created after it counts as the answer.
                        stopBotPolling(convId);
                        const knownDraftIds = new Set(
                            get().botDrafts.map((d) => d.draftId)
                        );
                        const startedAt = Date.now();

                        const poll = async () => {
                            // A push may have answered the question already.
                            if (!botPollTimers.has(convId)) return;
                            if (Date.now() - startedAt > BOT_POLL_TIMEOUT_MS) {
                                stopBotPolling(convId);
                                if (
                                    get().botStatus?.conversationId === convId
                                ) {
                                    set({
                                        botStatus: {
                                            conversationId: convId,
                                            status: 'FAILED',
                                            message:
                                                'NexusBuddy is taking longer than expected. Please try again.',
                                        },
                                    });
                                }
                                return;
                            }
                            try {
                                const drafts = await chatService.getBotDrafts(
                                    convId,
                                    userId,
                                    orgId
                                );
                                const hasNewDraft = drafts.some(
                                    (d) => !knownDraftIds.has(d.draftId)
                                );
                                set((state) => ({
                                    botDrafts: [
                                        ...state.botDrafts.filter(
                                            (d) => d.conversationId !== convId
                                        ),
                                        ...drafts,
                                    ],
                                    botStatus:
                                        hasNewDraft &&
                                        state.botStatus?.conversationId === convId
                                            ? null
                                            : state.botStatus,
                                }));
                                if (hasNewDraft) stopBotPolling(convId);
                            } catch (e) {
                                // Transient failure: keep polling until the
                                // deadline, the next attempt usually succeeds.
                                console.warn(
                                    '[CHAT BOT] Draft poll failed:',
                                    e
                                );
                            }
                        };

                        botPollTimers.set(
                            convId,
                            setInterval(poll, BOT_POLL_INTERVAL_MS)
                        );
                    }
                } catch (e) {
                    console.error('Failed to send message:', e);
                    if (botMention) {
                        stopBotPolling(convId);
                        set((state) => ({
                            botStatus:
                                state.botStatus?.conversationId === convId
                                    ? null
                                    : state.botStatus,
                        }));
                    }
                } finally {
                    set({ isSending: false });
                }
            },

            connectWebSocket: async () => {
                try {
                    await chatService.connectWebSocket({
                        onConnect: () => set({ wsConnected: true }),
                        onDisconnect: () => set({ wsConnected: false }),
                        onError: (err) =>
                            console.error('[CHAT WS] error:', err),
                    });
                    set({ wsConnected: true });
                } catch (e) {
                    set({ wsConnected: false });
                    console.error('[CHAT WS] connect failed:', e);
                }
            },

            disconnectWebSocket: () => {
                chatService.disconnectWebSocket();
                set({ wsConnected: false });
            },

            setupSubscriptions: (convId, userId) => {
                const unsubMsg = chatService.subscribeToConversationMessages(
                    convId,
                    (m) => {
                        if (!m || typeof m.chatMessageId !== 'number') return;
                        // Ignore incoming messages from blocked conversations
                        const conv = get().conversations.find(
                            (c) => c.chatConversationId === convId
                        );
                        if (conv?.isBlocked === true) return;
                        const senderParticipantId =
                            m.chatConversationParticipant?.participantId;
                        if (
                            senderParticipantId &&
                            senderParticipantId !== userId
                        ) {
                            chatService.acknowledgeMessage(m.chatMessageId);
                        }
                        const normalized: ChatMessage = {
                            chatMessageId: m.chatMessageId,
                            chatMessageText: m.chatMessageText,
                            chatMessageType: m.chatMessageType || 'TEXT',
                            chatMessageStatus: m.chatMessageStatus || 'SENT',
                            sentAt: m.sentAt,
                            deliveredAt: m.deliveredAt,
                            receivedAt: m.receivedAt,
                            updatedAt: m.updatedAt || m.sentAt,
                            isEdited: false,
                            chatConversationParticipant:
                                m.chatConversationParticipant
                                    ? {
                                          chatConversationParticipantsId: 0,
                                          participantId:
                                              m.chatConversationParticipant
                                                  .participantId,
                                          participantName:
                                              m.chatConversationParticipant
                                                  .participantName,
                                          participantEmail:
                                              m.chatConversationParticipant
                                                  .participantEmail || '',
                                          participantMob: '',
                                          participantRole: '',
                                          participantAvatar:
                                              m.chatConversationParticipant
                                                  .participantAvatar,
                                          isChatCreator: false,
                                          chatParticipantType: 'DIRECT',
                                          joinedAt: '',
                                          lastSeenAt: '',
                                          chatParticipantStatus: 'JOINED',
                                          chatParticipantCurrentStatus:
                                              'OFFLINE',
                                          lastRead: '',
                                          updatedAt: '',
                                          isActive: true,
                                      }
                                    : undefined,
                            chatMessageAttachmentList:
                                m.chatMessageAttachmentList || [],
                            chatMessageIndividualStatuses: [],
                            messageSeenByList: m.messageSeenByList,
                        } as ChatMessage;
                        set((state) => ({
                            messages: state.messages.some(
                                (x) =>
                                    x.chatMessageId === normalized.chatMessageId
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
                                              String(
                                                  normalized.chatMessageType
                                              ),
                                          lastMessageAt: normalized.sentAt,
                                          lastMessageSenderId:
                                              normalized
                                                  .chatConversationParticipant
                                                  ?.participantId,
                                      }
                                    : c
                            ),
                        }));
                    }
                );

                const unsubTyping = chatService.subscribeToTyping(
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
                                : state.typingUsers.filter(
                                      (id) => id !== typingUserId
                                  ),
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

                const unsubStatus = chatService.subscribeToStatusUpdates(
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
                                    if (m.chatMessageId > msgId) return m;

                                    const senderId =
                                        m.chatConversationParticipant
                                            ?.participantId;
                                    const seenBy = m.messageSeenByList
                                        ? [...m.messageSeenByList]
                                        : [];

                                    if (
                                        readerId &&
                                        readerId !== senderId &&
                                        !seenBy.some(
                                            (s) => s.participantId === readerId
                                        )
                                    ) {
                                        const reader = participants.find(
                                            (p) => p.participantId === readerId
                                        );
                                        if (reader) {
                                            seenBy.push({
                                                participantId:
                                                    reader.participantId,
                                                participantName:
                                                    reader.participantName,
                                                participantAvatar:
                                                    reader.participantAvatar,
                                            });
                                        }
                                    }

                                    const recipientIds = participants
                                        .filter(
                                            (p) => p.participantId !== senderId
                                        )
                                        .map((p) => p.participantId);
                                    const seenIds = new Set(
                                        seenBy.map((s) => s.participantId)
                                    );
                                    const allSeen =
                                        recipientIds.length > 0 &&
                                        recipientIds.every((id) =>
                                            seenIds.has(id)
                                        );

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

                const unsubDeleted = chatService.subscribeToMessageDeleted(
                    convId,
                    (evt) => {
                        if (evt.deleteForEveryone) {
                            set((state) => ({
                                messages: state.messages.map((m) =>
                                    m.chatMessageId === evt.messageId
                                        ? {
                                              ...m,
                                              chatMessageText:
                                                  'This message has been deleted',
                                              isDeleted: true,
                                              deletedForEveryone: true,
                                          }
                                        : m
                                ),
                            }));
                        }
                    }
                );

                const unsubPin = chatService.subscribeToPinEvents(
                    convId,
                    (evt) => {
                        set((state) => ({
                            messages: state.messages.map((m) =>
                                m.chatMessageId === evt.messageId
                                    ? { ...m, isPinned: evt.isPinned }
                                    : m
                            ),
                        }));
                    }
                );

                // Private bot queues: only the asker receives their own
                // drafts and status updates.
                const unsubBotDrafts =
                    chatService.subscribeToBotDrafts((draft) => {
                        // The answer arrived over the private queue, so the
                        // polling safety net is no longer needed.
                        stopBotPolling(draft.conversationId);
                        set((state) => ({
                            botDrafts: state.botDrafts.some(
                                (d) => d.draftId === draft.draftId
                            )
                                ? state.botDrafts.map((d) =>
                                      d.draftId === draft.draftId
                                          ? draft
                                          : d
                                  )
                                : [...state.botDrafts, draft],
                            // A draft supersedes the "looking that up" banner.
                            botStatus:
                                state.botStatus?.conversationId ===
                                draft.conversationId
                                    ? null
                                    : state.botStatus,
                        }));
                    });

                const unsubBotStatus =
                    chatService.subscribeToBotStatus((status) => {
                        // A terminal state means the answer is already stored
                        // (or will never come), so stop polling.
                        if (status.status !== 'THINKING') {
                            stopBotPolling(status.conversationId);
                        }
                        set({
                            botStatus:
                                status.status === 'DRAFT_READY'
                                    ? null
                                    : status,
                        });
                    });

                return () => {
                    unsubMsg();
                    unsubTyping();
                    unsubStatus();
                    unsubDeleted();
                    unsubPin();
                    unsubBotDrafts();
                    unsubBotStatus();
                };
            },

            subscribeToPresence: () => {
                return chatService.subscribeToPresence((evt) => {
                    set((state) => {
                        const details = state.selectedConvDetails;
                        const participants =
                            details?.chatConversationParticipants;
                        if (!details || !participants?.length) return {};

                        let changed = false;
                        const updated = participants.map((p) => {
                            if (p.participantId !== evt.userId) return p;
                            if (p.chatParticipantCurrentStatus === evt.status) {
                                return p;
                            }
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

            sendTypingIndicator: (convId, userId, isTyping) => {
                const { wsConnected } = get();
                if (wsConnected) {
                    chatService.sendTypingIndicator(convId, userId, isTyping);
                }
            },

            sendHeartbeat: (userId) => {
                chatService.sendHeartbeat(userId);
            },

            updateConversationDetails: async (
                convId,
                name,
                description,
                userId,
                orgId
            ) => {
                try {
                    const updated = await chatService.updateConversation(
                        convId,
                        name,
                        description,
                        undefined,
                        orgId,
                        userId
                    );
                    set((state) => ({
                        selectedConvDetails: updated,
                        conversations: state.conversations.map((c) =>
                            c.chatConversationId === convId
                                ? {
                                      ...c,
                                      chatConversationName:
                                          updated.chatConversationName,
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
                    await chatService.addParticipants(
                        convId,
                        userIds,
                        orgId,
                        userId
                    );
                    const details = await chatService.getConversationDetails(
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
                    await chatService.setAdmin(
                        convId,
                        memberId,
                        userId,
                        isAdmin,
                        orgId
                    );
                    const details = await chatService.getConversationDetails(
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
                    await chatService.removeParticipant(
                        convId,
                        memberId,
                        orgId,
                        userId
                    );
                    const details = await chatService.getConversationDetails(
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
                    await chatService.clearChatForSelf(convId, userId, orgId);
                    const msgs = await chatService.getMessages(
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
                    await chatService.deleteConversation(convId, userId, orgId);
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
                    const blob = await chatService.downloadChat(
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
                    const results = await chatService.searchMessages(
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
                        await chatService.unpinMessage(
                            convId,
                            messageId,
                            userId,
                            orgId
                        );
                    } else {
                        await chatService.pinMessage(
                            convId,
                            messageId,
                            userId,
                            orgId
                        );
                    }
                } catch (e) {
                    console.error('Failed to pin/unpin message:', e);
                    throw e; // Re-throw so caller can handle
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
                    await chatService.deleteMessage(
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
                                          chatMessageText:
                                              'This message has been deleted',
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
                    await chatService.blockConversation(convId, userId, orgId);
                    set((state) => ({
                        conversations: state.conversations.map((c) =>
                            c.chatConversationId === convId
                                ? { ...c, isBlocked: true }
                                : c
                        ),
                        selectedConvDetails:
                            state.selectedConvDetails?.chatConversationId ===
                            convId
                                ? {
                                      ...state.selectedConvDetails,
                                      isBlocked: true,
                                  }
                                : state.selectedConvDetails,
                    }));
                } catch (e) {
                    console.error('Failed to block conversation:', e);
                    throw e;
                }
            },
            unblockConversation: async (convId, userId, orgId) => {
                try {
                    await chatService.unblockConversation(
                        convId,
                        userId,
                        orgId
                    );
                    set((state) => ({
                        conversations: state.conversations.map((c) =>
                            c.chatConversationId === convId
                                ? { ...c, isBlocked: false }
                                : c
                        ),
                        selectedConvDetails:
                            state.selectedConvDetails?.chatConversationId ===
                            convId
                                ? {
                                      ...state.selectedConvDetails,
                                      isBlocked: false,
                                  }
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
                    await chatService.muteConversation(convId, userId, orgId);
                    set((state) => ({
                        conversations: state.conversations.map((c) =>
                            c.chatConversationId === convId
                                ? { ...c, isMuted: true }
                                : c
                        ),
                        selectedConvDetails:
                            state.selectedConvDetails?.chatConversationId ===
                            convId
                                ? {
                                      ...state.selectedConvDetails,
                                      isMuted: true,
                                  }
                                : state.selectedConvDetails,
                    }));
                } catch (e) {
                    console.error('Failed to mute conversation:', e);
                    throw e;
                }
            },
            unmuteConversation: async (convId, userId, orgId) => {
                try {
                    await chatService.unmuteConversation(convId, userId, orgId);
                    set((state) => ({
                        conversations: state.conversations.map((c) =>
                            c.chatConversationId === convId
                                ? { ...c, isMuted: false }
                                : c
                        ),
                        selectedConvDetails:
                            state.selectedConvDetails?.chatConversationId ===
                            convId
                                ? {
                                      ...state.selectedConvDetails,
                                      isMuted: false,
                                  }
                                : state.selectedConvDetails,
                    }));
                } catch (e) {
                    console.error('Failed to unmute conversation:', e);
                    throw e;
                }
            },
            exitGroup: async (convId, userId, orgId) => {
                try {
                    await chatService.exitGroup(convId, userId, orgId);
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
            resetChatState: () => {
                botPollTimers.forEach((timer) => clearInterval(timer));
                botPollTimers.clear();
                set(initialState as Partial<ChatState>);
            },
        }),
        {
            name: 'chat-store',
            storage: createJSONStorage(() => sessionStorage),
            partialize: (state) => ({
                // Only persist UI preferences, not message data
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

// Selector hooks for common patterns
export const useConversations = () => useChatStore((s) => s.conversations);
export const useSelectedConvId = () => useChatStore((s) => s.selectedConvId);
export const useSelectedConvDetails = () =>
    useChatStore((s) => s.selectedConvDetails);
export const useMessages = () => useChatStore((s) => s.messages);
export const useReplyingTo = () => useChatStore((s) => s.replyingTo);
export const useReplyMap = () => useChatStore((s) => s.replyMap);
export const useNewMessage = () => useChatStore((s) => s.newMessage);
export const useIsSending = () => useChatStore((s) => s.isSending);
export const useChatUI = () =>
    useChatStore(
        useShallow((s) => ({
            isManageGroupOpen: s.isManageGroupOpen,
            isSearchInChatOpen: s.isSearchInChatOpen,
            isConversationDetailsOpen: s.isConversationDetailsOpen,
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
            // Sync actions
            setSelectedConvId: s.setSelectedConvId,
            setSelectedConvDetails: s.setSelectedConvDetails,
            setConversations: s.setConversations,
            updateConversation: s.updateConversation,
            addConversation: s.addConversation,
            addMessage: s.addMessage,
            updateMessage: s.updateMessage,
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
            blockConversation: s.blockConversation,
            unblockConversation: s.unblockConversation,
            muteConversation: s.muteConversation,
            unmuteConversation: s.unmuteConversation,
            exitGroup: s.exitGroup,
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
            setFirstUnreadIndex: s.setFirstUnreadIndex,
            // Async actions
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
            copyMessage: s.copyMessage,
            resetChatState: s.resetChatState,
            // Group creation state
            setIsGroupDialogOpen: s.setIsGroupDialogOpen,
            setGroupName: s.setGroupName,
            setGroupDescription: s.setGroupDescription,
            setSelectedGroupUsers: s.setSelectedGroupUsers,
            setGroupSearchQuery: s.setGroupSearchQuery,
            setGroupSearchResults: s.setGroupSearchResults,
            setIsGroupSearching: s.setIsGroupSearching,
            setIsCreatingGroup: s.setIsCreatingGroup,
            setCreatingUserId: s.setCreatingUserId,
            // Group management state
            setManageGroupName: s.setManageGroupName,
            setManageGroupDescription: s.setManageGroupDescription,
            setManageSearchQuery: s.setManageSearchQuery,
            setManageSearchResults: s.setManageSearchResults,
            setIsManageSearching: s.setIsManageSearching,
            setSelectedToAdd: s.setSelectedToAdd,
            setActionLoading: s.setActionLoading,
            setIsSavingGroupDetails: s.setIsSavingGroupDetails,
            setIsAddingMembers: s.setIsAddingMembers,
            // User search state
            setSearchQuery: s.setSearchQuery,
            setSearchResults: s.setSearchResults,
            setIsSearching: s.setIsSearching,
            setIsSearchOpen: s.setIsSearchOpen,
            // Org users / partners
            loadOrgUsers: s.loadOrgUsers,
            loadPartnerOrgs: s.loadPartnerOrgs,
            setContactTab: s.setContactTab,
            // Bot drafts
            setBotDrafts: s.setBotDrafts,
            addBotDraft: s.addBotDraft,
            updateBotDraft: s.updateBotDraft,
            removeBotDraft: s.removeBotDraft,
            setBotDraftLoading: s.setBotDraftLoading,
            setBotStatus: s.setBotStatus,
            fetchBotDrafts: s.fetchBotDrafts,
            reviseBotDraft: s.reviseBotDraft,
            approveBotDraft: s.approveBotDraft,
            discardBotDraft: s.discardBotDraft,
        }))
    );
