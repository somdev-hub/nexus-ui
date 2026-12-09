import apiClient from '@/lib/api-client/api-client';
import {
    ChatEventHandler,
    chatWebSocketService,
    WebSocketConfig,
} from '@/lib/chat/chat-websocket';
import type {
    BotDraftDto,
    BotStatusEvent,
    ChatConversation,
    ChatMessage,
    ChatMessageAttachment,
    ChatUserDetails,
    CreateConversationPayload,
    CreateMessagePayload,
    UrlPreview,
    User,
    WsConversationEvent,
    WsMessageDeletedEvent,
    WsMessagePayload,
    WsPresenceEvent,
    WsStatusUpdateEvent,
    WsTypingEvent,
} from '@/types/chat';
import type { Partnership } from '@/types/partnerships';
import type { PaginatedResponse } from '@/types/paginated-response';

const CHAT_V2_PATH = '/iam/chat/v2';

class ChatApiService {
    private readonly apiPath = CHAT_V2_PATH;
    // Session-scoped cache so hovering the same person repeatedly does not
    // re-query IAM.
    private readonly userDetailsCache = new Map<
        number,
        Promise<ChatUserDetails>
    >();

    async createConversation(
        payload: Omit<CreateConversationPayload, 'chatConversationAvatar'>,
        orgId: number,
        participantId: number,
        avatar?: File
    ): Promise<ChatConversation> {
        try {
            const formData = new FormData();

            const chatConversationParticipants = (
                payload.participants ||
                payload.participantIds.map((id, idx) => ({
                    participantId: id,
                    participantName: `User ${id}`,
                    participantEmail: `user${id}@nexus.local`,
                    isChatCreator: idx === 0,
                    participantMob: '',
                    participantRole: 'USER',
                    chatParticipantType: 'MEMBER',
                    participantAvatar: undefined,
                    orgId: undefined,
                    orgName: undefined,
                    orgType: undefined,
                }))
            ).map((p) => ({
                participantId: p.participantId,
                participantName: p.participantName || `User ${p.participantId}`,
                participantEmail:
                    p.participantEmail || `user${p.participantId}@nexus.local`,
                isChatCreator: p.isChatCreator || false,
                participantMob: p.participantMob || '',
                participantRole: p.participantRole || 'USER',
                chatParticipantType: p.chatParticipantType || 'MEMBER',
                participantAvatar: p.participantAvatar,
                chatParticipantStatus: 'JOINED',
                orgId: p.orgId,
                orgName: p.orgName,
                orgType: p.orgType,
            }));

            const requestObj = {
                chatConversationName: payload.chatConversationName,
                chatConversationDescription:
                    payload.chatConversationDescription,
                chatConversationType: payload.chatConversationType,
                orgId: orgId,
                isInterOrg: payload.participantIds.some(() => {
                    const orgs = new Set(
                        payload.participants
                            ?.map((p) => p.orgId)
                            .filter(Boolean)
                    );
                    return orgs.size > 1;
                }),
                chatConversationParticipants: chatConversationParticipants,
                isActive: true,
            };

            formData.append(
                'request',
                new Blob([JSON.stringify(requestObj)], {
                    type: 'application/json',
                })
            );

            if (avatar) {
                formData.append('chatConversationAvatar', avatar);
            }

            const response = await apiClient.post<ChatConversation>(
                `${this.apiPath}/conversation`,
                formData
            );
            return response.data;
        } catch (error) {
            const err = error as {
                response?: {
                    data?: {
                        description?: string;
                        message?: string;
                        serviceName?: string;
                        serviceMethod?: string;
                    };
                };
                message?: string;
            };
            const errorMsg =
                err?.response?.data?.description ||
                err?.response?.data?.message ||
                err?.message ||
                'Unknown error';
            console.error(
                '[CHAT API] Error creating conversation:',
                JSON.stringify(err?.response?.data),
                error
            );
            throw new Error(errorMsg);
        }
    }

    async getConversations(
        participantId: number,
        orgId: number
    ): Promise<ChatConversation[]> {
        try {
            const response = await apiClient.get<ChatConversation[]>(
                `${this.apiPath}/conversations/${participantId}?orgId=${orgId}`
            );
            const conversations = Array.isArray(response.data)
                ? response.data
                : [];
            return conversations;
        } catch (error) {
            console.error('[CHAT API] Error fetching conversations:', error);
            throw error;
        }
    }

    async getPresenceStatuses(
        userIds: number[]
    ): Promise<Record<number, boolean>> {
        try {
            if (!userIds.length) return {};
            const params = userIds
                .map((id) => `userIds=${encodeURIComponent(id)}`)
                .join('&');
            const response = await apiClient.get<Record<number, boolean>>(
                `${this.apiPath}/presence/batch?${params}`
            );
            return response.data || {};
        } catch (error) {
            console.error(
                '[CHAT API] Error fetching presence statuses:',
                error
            );
            throw error;
        }
    }

    async getConversationDetails(
        conversationId: number,
        participantId: number,
        orgId: number
    ): Promise<ChatConversation> {
        try {
            const response = await apiClient.get<ChatConversation>(
                `${this.apiPath}/conversation/${conversationId}?participantId=${participantId}&orgId=${orgId}`
            );
            return response.data;
        } catch (error) {
            console.error(
                '[CHAT API] Error fetching conversation details:',
                error
            );
            throw error;
        }
    }

    async updateConversation(
        conversationId: number,
        name?: string,
        description?: string,
        avatar?: File,
        orgId?: number,
        participantId?: number
    ): Promise<ChatConversation> {
        try {
            const formData = new FormData();
            const requestObj = {
                chatConversationId: conversationId,
                chatConversationName: name,
                chatConversationDescription: description,
                orgId: orgId,
            };
            formData.append(
                'request',
                new Blob([JSON.stringify(requestObj)], {
                    type: 'application/json',
                })
            );

            if (avatar) {
                formData.append('chatConversationAvatar', avatar);
            }

            let url = `${this.apiPath}/conversation`;
            const params = new URLSearchParams();
            if (participantId)
                params.append('participantId', String(participantId));
            if (orgId) params.append('orgId', String(orgId));
            if (params.toString()) url += `?${params.toString()}`;

            const response = await apiClient.put<ChatConversation>(
                url,
                formData
            );
            return response.data;
        } catch (error) {
            console.error('[CHAT API] Error updating conversation:', error);
            throw error;
        }
    }

    async markConversationAsViewed(
        conversationId: number,
        participantId: number,
        orgId: number
    ): Promise<void> {
        try {
            await apiClient.post(
                `${this.apiPath}/view?participantId=${participantId}&conversationId=${conversationId}&orgId=${orgId}`,
                {}
            );
        } catch (error) {
            console.error(
                '[CHAT API] Error marking conversation as viewed:',
                error
            );
            throw error;
        }
    }

    async getLinkPreview(url: string): Promise<UrlPreview> {
        try {
            const response = await apiClient.get<UrlPreview>(
                `${this.apiPath}/link-preview?url=${encodeURIComponent(url)}`
            );
            return response.data;
        } catch (error) {
            console.error('[CHAT API] Error fetching link preview:', error);
            throw error;
        }
    }

    async sendMessage(
        payload: CreateMessagePayload,
        files?: File[],
        orgId?: number
    ): Promise<ChatMessage> {
        try {
            const formData = new FormData();
            formData.append(
                'message',
                new Blob([JSON.stringify(payload)], {
                    type: 'application/json',
                })
            );

            if (files && files.length > 0) {
                files.forEach((file) => {
                    formData.append('files', file);
                });
            }

            const params = new URLSearchParams();
            params.append('participantId', String(payload.participantId));
            if (orgId) {
                params.append('orgId', String(orgId));
            }

            const response = await apiClient.post<ChatMessage>(
                `${this.apiPath}/message?${params.toString()}`,
                formData
            );
            return response.data;
        } catch (error) {
            console.error('[CHAT API] Error sending message:', error);
            throw error;
        }
    }

    async uploadMultimedia(
        files: File[],
        participantId: number,
        orgId: number
    ): Promise<ChatMessageAttachment[]> {
        try {
            const formData = new FormData();
            files.forEach((file) => {
                formData.append('files', file);
            });

            const response = await apiClient.post<ChatMessageAttachment[]>(
                `${this.apiPath}/message/multimedia?participantId=${participantId}&orgId=${orgId}`,
                formData
            );
            return response.data;
        } catch (error) {
            console.error('[CHAT API] Error uploading multimedia:', error);
            throw error;
        }
    }

    async editMessage(
        conversationId: number,
        messageId: number,
        text: string,
        participantId: number
    ): Promise<ChatMessage> {
        try {
            const payload = {
                chatConversationId: conversationId,
                participantId: participantId,
                chatMessageId: messageId,
                chatMessageText: text,
                chatMessageType: 'TEXT',
                chatMessageAttachmentList: [],
            };

            const response = await apiClient.put<ChatMessage>(
                `${this.apiPath}/message`,
                payload
            );
            return response.data;
        } catch (error) {
            console.error('[CHAT API] Error editing message:', error);
            throw error;
        }
    }

    async getMessages(
        conversationId: number,
        participantId: number,
        orgId: number,
        beforeId?: number,
        limit: number = 50
    ): Promise<ChatMessage[]> {
        try {
            let url = `${this.apiPath}/conversation/messages?conversationId=${conversationId}&participantId=${participantId}&orgId=${orgId}&limit=${limit}`;
            if (beforeId) {
                url += `&beforeId=${beforeId}`;
            }

            const response = await apiClient.get<{
                messages: ChatMessage[];
                nextCursor: number | null;
                hasMore: boolean;
            }>(url);
            return response.data.messages || [];
        } catch (error) {
            console.error('[CHAT API] Error fetching messages:', error);
            throw error;
        }
    }

    async addParticipants(
        conversationId: number,
        participantIds: number[],
        orgId: number,
        participantId: number
    ): Promise<ChatConversation> {
        try {
            const body = participantIds.map((id) => ({
                participantId: id,
                participantName: `User ${id}`,
                participantEmail: '',
                chatParticipantType: 'GROUP',
            }));
            const response = await apiClient.post<ChatConversation>(
                `${this.apiPath}/conversation/${conversationId}/participants?participantId=${participantId}&orgId=${orgId}`,
                body
            );
            return response.data;
        } catch (error) {
            console.error('[CHAT API] Error adding participants:', error);
            throw error;
        }
    }

    async removeParticipant(
        conversationId: number,
        participantIdToRemove: number,
        orgId: number,
        participantId: number
    ): Promise<void> {
        try {
            await apiClient.delete(
                `${this.apiPath}/conversation/${conversationId}/participants/${participantIdToRemove}?participantId=${participantId}&orgId=${orgId}`
            );
        } catch (error) {
            console.error('[CHAT API] Error removing participant:', error);
            throw error;
        }
    }

    async setAdmin(
        conversationId: number,
        participantId: number,
        adminId: number,
        isAdmin: boolean,
        orgId: number
    ): Promise<void> {
        try {
            await apiClient.put(
                `${this.apiPath}/conversation/${conversationId}/participants/${participantId}/admin?adminId=${adminId}&isAdmin=${isAdmin}&orgId=${orgId}`,
                {}
            );
        } catch (error) {
            console.error('[CHAT API] Error setting admin:', error);
            throw error;
        }
    }

    async deleteMessage(
        conversationId: number,
        messageId: number,
        participantId: number,
        orgId: number,
        deleteForEveryone: boolean
    ): Promise<void> {
        try {
            const endpoint = deleteForEveryone
                ? `${this.apiPath}/message/${messageId}?participantId=${participantId}&orgId=${orgId}&deleteForEveryone=true`
                : `${this.apiPath}/message/${messageId}/clear?participantId=${participantId}&orgId=${orgId}`;
            await apiClient.delete(endpoint);
        } catch (error) {
            console.error('[CHAT API] Error deleting message:', error);
            throw error;
        }
    }

    async pinMessage(
        conversationId: number,
        messageId: number,
        participantId: number,
        orgId: number
    ): Promise<void> {
        try {
            await apiClient.post(
                `${this.apiPath}/message/${messageId}/pin?participantId=${participantId}&orgId=${orgId}`,
                {}
            );
        } catch (error) {
            console.error('[CHAT API] Error pinning message:', error);
            throw error;
        }
    }

    async unpinMessage(
        conversationId: number,
        messageId: number,
        participantId: number,
        orgId: number
    ): Promise<void> {
        try {
            await apiClient.post(
                `${this.apiPath}/message/${messageId}/unpin?participantId=${participantId}&orgId=${orgId}`,
                {}
            );
        } catch (error) {
            console.error('[CHAT API] Error unpinning message:', error);
            throw error;
        }
    }

    async blockConversation(
        conversationId: number,
        participantId: number,
        orgId: number
    ): Promise<void> {
        try {
            await apiClient.post(
                `${this.apiPath}/conversation/${conversationId}/block?participantId=${participantId}&orgId=${orgId}`,
                {}
            );
        } catch (error) {
            console.error('[CHAT API] Error blocking conversation:', error);
            throw error;
        }
    }

    async unblockConversation(
        conversationId: number,
        participantId: number,
        orgId: number
    ): Promise<void> {
        try {
            await apiClient.post(
                `${this.apiPath}/conversation/${conversationId}/unblock?participantId=${participantId}&orgId=${orgId}`,
                {}
            );
        } catch (error) {
            console.error('[CHAT API] Error unblocking conversation:', error);
            throw error;
        }
    }

    async muteConversation(
        conversationId: number,
        participantId: number,
        orgId: number
    ): Promise<void> {
        try {
            await apiClient.post(
                `${this.apiPath}/conversation/${conversationId}/mute?participantId=${participantId}&orgId=${orgId}`,
                {}
            );
        } catch (error) {
            console.error('[CHAT API] Error muting conversation:', error);
            throw error;
        }
    }

    async unmuteConversation(
        conversationId: number,
        participantId: number,
        orgId: number
    ): Promise<void> {
        try {
            await apiClient.post(
                `${this.apiPath}/conversation/${conversationId}/unmute?participantId=${participantId}&orgId=${orgId}`,
                {}
            );
        } catch (error) {
            console.error('[CHAT API] Error unmuting conversation:', error);
            throw error;
        }
    }

    async exitGroup(
        conversationId: number,
        participantId: number,
        orgId: number
    ): Promise<void> {
        try {
            await apiClient.post(
                `${this.apiPath}/conversation/${conversationId}/exit?participantId=${participantId}&orgId=${orgId}`,
                {}
            );
        } catch (error) {
            console.error('[CHAT API] Error exiting group:', error);
            throw error;
        }
    }

    async deleteConversation(
        conversationId: number,
        participantId: number,
        orgId: number
    ): Promise<void> {
        try {
            await apiClient.delete(
                `${this.apiPath}/conversation/${conversationId}?participantId=${participantId}&orgId=${orgId}`
            );
        } catch (error) {
            console.error('[CHAT API] Error deleting conversation:', error);
            throw error;
        }
    }

    async clearChatForSelf(
        conversationId: number,
        participantId: number,
        orgId: number
    ): Promise<void> {
        try {
            await apiClient.post(
                `${this.apiPath}/conversation/${conversationId}/clear?participantId=${participantId}&orgId=${orgId}`,
                {}
            );
        } catch (error) {
            console.error('[CHAT API] Error clearing chat:', error);
            throw error;
        }
    }

    async downloadChat(
        conversationId: number,
        participantId: number,
        orgId: number
    ): Promise<Blob> {
        try {
            const response = await apiClient.get(
                `${this.apiPath}/conversation/${conversationId}/download?participantId=${participantId}&orgId=${orgId}`,
                {
                    responseType: 'text',
                }
            );
            let text = response.data;
            if (typeof text === 'string') {
                if (text.startsWith('"') && text.endsWith('"')) {
                    try {
                        text = JSON.parse(text);
                    } catch {
                        // Not JSON, use as-is
                    }
                }
                text = text.replace(/\\n/g, '\n');
            } else {
                text = JSON.stringify(text);
            }
            return new Blob([text], { type: 'text/plain;charset=utf-8' });
        } catch (error) {
            console.error('[CHAT API] Error downloading chat:', error);
            throw error;
        }
    }

    async searchMessages(
        conversationId: number,
        participantId: number,
        orgId: number,
        query: string
    ): Promise<ChatMessage[]> {
        try {
            const response = await apiClient.get(
                `${this.apiPath}/conversation/${conversationId}/search?participantId=${participantId}&orgId=${orgId}&query=${encodeURIComponent(query)}`
            );
            return response.data;
        } catch (error) {
            console.error('[CHAT API] Error searching messages:', error);
            throw error;
        }
    }

    // ============ BOT DRAFTS ============

    async getBotDrafts(
        conversationId: number,
        participantId: number,
        orgId: number
    ): Promise<BotDraftDto[]> {
        try {
            const response = await apiClient.get<BotDraftDto[]>(
                `${this.apiPath}/conversation/${conversationId}/bot-drafts?orgId=${orgId}&participantId=${participantId}`
            );
            return response.data || [];
        } catch (error) {
            console.error('[CHAT API] Error fetching bot drafts:', error);
            return [];
        }
    }

    /**
     * Ask NexusBuddy to redo a draft. The text is an instruction ("shorter",
     * "focus on last month"), not the replacement answer: the server asks the
     * model again and returns the regenerated pending draft. Nothing is
     * published.
     */
    async reviseBotDraft(
        draftId: number,
        instruction: string,
        participantId: number,
        orgId: number
    ): Promise<BotDraftDto> {
        try {
            const response = await apiClient.put<BotDraftDto>(
                `${this.apiPath}/bot-drafts/${draftId}?orgId=${orgId}&participantId=${participantId}`,
                { instruction }
            );
            return response.data;
        } catch (error) {
            console.error('[CHAT API] Error revising bot draft:', error);
            throw error;
        }
    }

    /**
     * Approve a private draft. The server publishes it as a real message authored
     * by the assistant, replying to the question that triggered it, and returns
     * that message.
     */
    async approveBotDraft(
        draftId: number,
        finalText: string | undefined,
        participantId: number,
        orgId: number
    ): Promise<ChatMessage> {
        try {
            const response = await apiClient.post<ChatMessage>(
                `${this.apiPath}/bot-drafts/${draftId}/approve?orgId=${orgId}&participantId=${participantId}`,
                { finalText }
            );
            return response.data;
        } catch (error) {
            console.error('[CHAT API] Error approving bot draft:', error);
            throw error;
        }
    }

    async discardBotDraft(
        draftId: number,
        participantId: number,
        orgId: number
    ): Promise<void> {
        try {
            await apiClient.delete(
                `${this.apiPath}/bot-drafts/${draftId}?orgId=${orgId}&participantId=${participantId}`
            );
        } catch (error) {
            console.error('[CHAT API] Error discarding bot draft:', error);
            throw error;
        }
    }

    async searchUsers(name: string): Promise<User[]> {
        try {
            const response = await apiClient.get<User[]>(
                `/iam/users/search-cross-org?name=${encodeURIComponent(name)}`
            );
            console.log(
                '[CHAT API] Searched users:',
                response.data?.length ?? 0,
                'results'
            );
            return response.data || [];
        } catch (error) {
            console.error('[CHAT API] Error searching users:', error);
            throw error;
        }
    }

    /** Live IAM profile (role, organization, avatar) for the chat hover card. */
    async getUserDetails(userId: number): Promise<ChatUserDetails> {
        const cached = this.userDetailsCache.get(userId);
        if (cached) return cached;

        const request = apiClient
            .get<ChatUserDetails>(`/iam/users/get-user?userId=${userId}`)
            .then((response) => response.data)
            .catch((error) => {
                this.userDetailsCache.delete(userId);
                throw error;
            });
        this.userDetailsCache.set(userId, request);
        return request;
    }

    async getOrgUsers(orgId: number): Promise<User[]> {
        try {
            const response = await apiClient.get<User[]>(
                `/iam/users/chat-contacts?orgId=${orgId}`
            );
            const content = response.data ?? [];
            return content.map((u: User) => ({
                id: u.id,
                name: u.name,
                email: u.email,
                profilePhoto: u.profilePhoto,
                orgId: u.orgId ?? orgId,
                orgName: u.orgName,
                orgType: u.orgType,
                role: u.role,
            }));
        } catch (error) {
            console.error('[CHAT API] Error fetching org users:', error);
            throw error;
        }
    }

    async getPartnerOrgs(
        orgId: number
    ): Promise<{ orgId: number; orgName: string; users: User[] }[]> {
        try {
            const partnerships: PaginatedResponse<Partnership> = await (
                await import('@/services/partnerships-service')
            ).getPartnerships({
                status: 'ACTIVE',
                pageOffset: 100,
            });
            const content = partnerships.content ?? [];
            const partnerOrgIds = new Set<number>();
            const orgNameMap = new Map<number, string>();
            content.forEach((p: Partnership) => {
                const otherOrgId =
                    p.primaryOrg === orgId ? p.secondaryOrg : p.primaryOrg;
                const otherOrgName =
                    p.primaryOrg === orgId
                        ? p.secondaryOrgName
                        : p.primaryOrgName;
                if (otherOrgId) {
                    partnerOrgIds.add(otherOrgId);
                    orgNameMap.set(
                        otherOrgId,
                        otherOrgName || `Org ${otherOrgId}`
                    );
                }
            });
            const orgs: { orgId: number; orgName: string; users: User[] }[] =
                [];
            for (const partnerOrgId of partnerOrgIds) {
                try {
                    const users = await this.getOrgUsers(partnerOrgId);
                    const filtered = users
                        .map((u) => ({
                            ...u,
                            orgName: orgNameMap.get(partnerOrgId),
                        }))
                        .filter((u) => u.id !== undefined);
                    orgs.push({
                        orgId: partnerOrgId,
                        orgName:
                            orgNameMap.get(partnerOrgId) ||
                            `Org ${partnerOrgId}`,
                        users: filtered,
                    });
                } catch {
                    // skip
                }
            }
            return orgs;
        } catch (error) {
            console.error('[CHAT API] Error fetching partner orgs:', error);
            throw error;
        }
    }

    // ============ WEBSOCKET METHODS ============

    // ============ BOT DRAFT / STATUS PRIVATE QUEUES ============
    // These are user-scoped STOMP queues (/queue/...) so only the asker
    // receives their own drafts and status updates.

    subscribeToBotDrafts(
        callback: (draft: BotDraftDto) => void
    ): () => void {
        return this.subscribeToWebSocket(
            '/user/queue/chat/bot-drafts',
            (data) => {
                const draft = (data ?? {}) as BotDraftDto;
                if (draft && typeof draft.draftId === 'number') {
                    callback(draft);
                }
            }
        );
    }

    subscribeToBotStatus(
        callback: (status: BotStatusEvent) => void
    ): () => void {
        return this.subscribeToWebSocket(
            '/user/queue/chat/bot-status',
            (data) => {
                const evt = (data ?? {}) as Partial<BotStatusEvent>;
                if (!evt || !evt.status) return;
                if (typeof evt.conversationId !== 'number') return;
                callback({
                    conversationId: evt.conversationId,
                    status: evt.status,
                    message: evt.message,
                    draftId: evt.draftId,
                });
            }
        );
    }

    async connectWebSocket(config: WebSocketConfig): Promise<void> {
        return chatWebSocketService.connect(config);
    }

    disconnectWebSocket(): void {
        chatWebSocketService.disconnect();
    }

    isWebSocketConnected(): boolean {
        return chatWebSocketService.isConnected;
    }

    subscribeToWebSocket(
        destination: string,
        callback: ChatEventHandler
    ): () => void {
        return chatWebSocketService.subscribe(destination, callback);
    }

    sendWebSocketMessage(destination: string, body: unknown): void {
        chatWebSocketService.send(destination, body);
    }

    subscribeToPresence(
        callback: (event: WsPresenceEvent) => void
    ): () => void {
        return this.subscribeToWebSocket('/topic/presence', (data) => {
            const evt = (data ?? {}) as WsPresenceEvent;
            if (evt.userId) {
                callback({
                    userId: evt.userId,
                    status: evt.status || 'OFFLINE',
                    at: evt.at,
                });
            }
        });
    }

    subscribeToConversationMessages(
        conversationId: number,
        callback: (message: WsMessagePayload) => void
    ): () => void {
        return this.subscribeToWebSocket(
            `/topic/conversations/${conversationId}`,
            (data) => {
                const evt = (data ?? {}) as WsConversationEvent;
                const message = evt.message ?? evt;
                if (
                    message &&
                    (message.chatMessageId ||
                        message.chatMessageText ||
                        message.content)
                ) {
                    callback(message as WsMessagePayload);
                }
            }
        );
    }

    subscribeToTyping(
        conversationId: number,
        callback: (event: WsTypingEvent) => void
    ): () => void {
        return this.subscribeToWebSocket(
            `/topic/conversations/${conversationId}/typing`,
            (data) => {
                const evt = (data ?? {}) as WsTypingEvent;
                if (typeof evt.userId === 'number') {
                    callback({
                        userId: evt.userId,
                        isTyping: evt.isTyping ?? false,
                    });
                }
            }
        );
    }

    subscribeToStatusUpdates(
        conversationId: number,
        callback: (event: WsStatusUpdateEvent) => void
    ): () => void {
        return this.subscribeToWebSocket(
            `/topic/conversations/${conversationId}`,
            (data) => {
                const evt = (data ?? {}) as WsConversationEvent;
                if (
                    typeof evt.messageId === 'number' &&
                    evt.status &&
                    !evt.message &&
                    !evt.conversationId
                ) {
                    callback({
                        messageId: evt.messageId,
                        status: evt.status,
                        conversationId: evt.conversationId,
                        participantId: evt.participantId,
                    });
                }
            }
        );
    }

    /**
     * Subscribe to message deletion events
     */
    subscribeToMessageDeleted(
        conversationId: number,
        callback: (event: WsMessageDeletedEvent) => void
    ): () => void {
        return this.subscribeToWebSocket(
            `/topic/conversations/${conversationId}`,
            (data) => {
                const evt = (data ?? {}) as WsConversationEvent &
                    WsMessageDeletedEvent;
                // Handle message deletion event
                if (
                    evt.messageId &&
                    evt.deletedAt &&
                    (evt.deleteForEveryone !== undefined || evt.deletedBy)
                ) {
                    callback({
                        messageId: evt.messageId,
                        conversationId: evt.conversationId || conversationId,
                        deletedBy: evt.deletedBy,
                        deleteForEveryone: evt.deleteForEveryone ?? true,
                        deletedAt: evt.deletedAt,
                    });
                }
            }
        );
    }

    /**
     * Subscribe to pin/unpin events
     */
    subscribeToPinEvents(
        conversationId: number,
        callback: (event: {
            messageId: number;
            isPinned: boolean;
            participantId: number;
        }) => void
    ): () => void {
        return this.subscribeToWebSocket(
            `/topic/conversations/${conversationId}/pin`,
            (data) => {
                const evt = (data ?? {}) as {
                    messageId?: number;
                    isPinned?: boolean;
                    participantId?: number;
                };
                if (
                    evt.messageId &&
                    typeof evt.isPinned === 'boolean' &&
                    evt.participantId
                ) {
                    callback({
                        messageId: evt.messageId,
                        isPinned: evt.isPinned,
                        participantId: evt.participantId,
                    });
                }
            }
        );
    }

    subscribeToGlobalConversations(
        conversationIds: number[],
        callback: (event: {
            conversationId: number;
            lastMessage: string;
            lastMessageAt: string;
            senderId: number;
        }) => void
    ): Array<() => void> {
        return conversationIds.map((id) =>
            this.subscribeToWebSocket(`/topic/conversations/${id}`, (data) => {
                const evt = (data ?? {}) as WsConversationEvent;
                const m = evt?.message ?? evt;
                if (!m || !(m.chatMessageText || m.content || m.chatMessageId))
                    return;
                const convId =
                    evt?.conversationId ?? m?.chatConversationId ?? id;
                const senderId =
                    evt?.participantId ??
                    m?.chatConversationParticipant?.participantId;
                const text = m?.chatMessageText ?? m?.content;
                const sentAt = m?.sentAt ?? m?.timestamp;
                if (text && sentAt && senderId != null) {
                    callback({
                        conversationId: convId,
                        lastMessage: text,
                        lastMessageAt: sentAt,
                        senderId,
                    });
                }
            })
        );
    }

    sendHeartbeat(userId: number): void {
        this.sendWebSocketMessage('/app/heartbeat', { userId });
    }

    sendTypingIndicator(
        conversationId: number,
        userId: number,
        isTyping: boolean
    ): void {
        this.sendWebSocketMessage(`/app/cms/chat/ws/typing/${conversationId}`, {
            userId,
            isTyping,
        });
    }

    acknowledgeMessage(messageId: number): void {
        this.sendWebSocketMessage(`/app/cms/chat/ws/ack/${messageId}`, {});
    }
}

export const chatService = new ChatApiService();
