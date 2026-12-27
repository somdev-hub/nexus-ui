import apiClient from "@/lib/api-client";
import { chatWebSocketService } from "@/lib/chat-websocket";

const CHAT_V2_PATH = "/iam/chat/v2";

/**
 * Chat API Service v2
 *
 * Implements all endpoints from CHAT_FRONTEND_REFERENCE.md
 * All requests go through BFF proxy: /api/proxy → Next.js Server → Spring Boot IAM/CMS
 *
 * Architecture:
 * - REST endpoints use IAM Gateway (port 8080)
 * - WebSocket connects directly to CMS (port 8086) via separate WS proxy
 * - Multimedia upload via REST, then reference in WebSocket message
 */

// ============ TYPES ============

export interface ChatMessageAttachment {
  chatMessageAttachmentId: number;
  fileName: string;
  dmsId: string;
  filePath: string;
  attachmentType: string;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

export interface ChatMessageIndividualStatus {
  chatMessageIndividualStatusId: number;
  status: "SENT" | "DELIVERED" | "RECEIVED" | "PARTIALLY_RECEIVED";
  deliveredAt?: string;
  receivedAt?: string;
}

export interface ChatConversationParticipant {
  chatConversationParticipantsId: number;
  participantId: number;
  participantName: string;
  participantEmail: string;
  participantMob: string;
  participantRole: string;
  participantAvatar?: string;
  isChatCreator: boolean;
  chatParticipantType: "DIRECT" | "GROUP";
  joinedAt: string;
  lastSeenAt: string;
  chatParticipantStatus: "JOINED" | "LEFT";
  chatParticipantCurrentStatus: "ONLINE" | "OFFLINE" | "AWAY";
  lastRead: string;
  lastMessageId?: number;
  updatedAt: string;
  isActive: boolean;
}

export interface ChatMessage {
  chatMessageId: number;
  chatMessageText?: string;
  chatMessageType: "TEXT" | "IMAGE" | "VIDEO" | "FILE";
  chatMessageStatus: "SENT" | "DELIVERED" | "RECEIVED" | "PARTIALLY_RECEIVED";
  sentAt: string;
  deliveredAt?: string;
  receivedAt?: string;
  updatedAt: string;
  isEdited: boolean;
  chatConversationParticipant: ChatConversationParticipant;
  chatMessageAttachmentList: ChatMessageAttachment[];
  chatMessageIndividualStatuses: ChatMessageIndividualStatus[];
  messageSeenByList?: Array<{
    participantId: number;
    participantName: string;
    participantAvatar?: string;
  }>;
  urlPreview?: UrlPreview;
}

export interface UrlPreview {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  fetchedAt?: string;
}

export interface ChatConversation {
  chatConversationId: number;
  chatConversationName: string;
  chatConversationAvatar?: string;
  chatConversationDescription?: string;
  chatConversationType: "DIRECT" | "GROUP";
  createdAt: string;
  lastModifiedAt: string;
  lastMessageAt?: string;
  isActive: boolean;
  totalParticipants: number;
  totalMessages: number;
  orgId: number;
  unreadCount?: number;
  lastMessage?: string;
  lastMessageSenderId?: number;
  lastMessageSenderName?: string;
  otherParticipantId?: number;
  otherParticipantName?: string;
  otherParticipantAvatar?: string;
  chatConversationParticipants?: ChatConversationParticipant[];
  imageAndVideoAttachments?: ChatMessageAttachment[];
  fileAttachments?: ChatMessageAttachment[];
}

export interface CreateConversationPayload {
  chatConversationName?: string;
  chatConversationDescription?: string;
  chatConversationType: "DIRECT" | "GROUP";
  orgId: number;
  participantIds: number[];
  chatConversationAvatar?: File;
  participants?: Array<{
    participantId: number;
    participantName: string;
    participantEmail: string;
    isChatCreator?: boolean;
    participantMob?: string;
    participantRole?: string;
    chatParticipantType?: string;
    participantAvatar?: string;
  }>;
}

export interface CreateMessagePayload {
  chatConversationId: number;
  participantId: number;
  orgId?: number;
  chatMessageId?: number;
  chatMessageText: string;
  chatMessageType: "TEXT" | "IMAGE" | "VIDEO" | "FILE";
  chatMessageAttachmentList: ChatMessageAttachment[];
  mentionedParticipantIds?: number[];
}

export interface User {
  id: number;
  name: string;
  email: string;
  profilePhoto?: string;
  department?: string;
  role?: string;
  address?: string;
  phone?: string;
}

/** Live user profile returned by IAM, used to enrich the chat hover card. */
export interface ChatUserDetails {
  id: number;
  name: string;
  email?: string;
  role?: string;
  department?: string;
  phone?: string;
  address?: string;
  profilePhoto?: string;
}

interface PaginationResponse<T> {
  messages: T[];
  hasMore: boolean;
  nextCursor?: number;
}

export interface PresenceStatusResponse {
  [userId: number]: boolean;
}

// ============ API SERVICE ============

class ChatApiService {
  private readonly apiPath = CHAT_V2_PATH;
  // Session-scoped cache so hovering the same person repeatedly does not
  // re-query IAM.
  private readonly userDetailsCache = new Map<
    number,
    Promise<ChatUserDetails>
  >();

  /**
   * CONVERSATIONS
   */

  /**
   * Create a new conversation (DIRECT or GROUP)
   */
  async createConversation(
    payload: Omit<CreateConversationPayload, "chatConversationAvatar">,
    orgId: number,
    participantId: number,
    avatar?: File,
  ): Promise<ChatConversation> {
    try {
      const formData = new FormData();

      // Build participant objects from provided data
      const chatConversationParticipants = (
        payload.participants ||
        payload.participantIds.map((id, idx) => ({
          participantId: id,
          participantName: `User ${id}`,
          participantEmail: `user${id}@nexus.local`,
          isChatCreator: idx === 0,
          participantMob: "",
          participantRole: "USER",
          chatParticipantType: "MEMBER",
          participantAvatar: undefined,
        }))
      ).map((p) => ({
        participantId: p.participantId,
        participantName: p.participantName || `User ${p.participantId}`,
        participantEmail:
          p.participantEmail || `user${p.participantId}@nexus.local`,
        isChatCreator: p.isChatCreator || false,
        participantMob: p.participantMob || "",
        participantRole: p.participantRole || "USER",
        chatParticipantType: p.chatParticipantType || "MEMBER",
        participantAvatar: p.participantAvatar,
        chatParticipantStatus: "JOINED",
      }));

      // Add request JSON with proper structure
      const requestObj = {
        chatConversationName: payload.chatConversationName,
        chatConversationDescription: payload.chatConversationDescription,
        chatConversationType: payload.chatConversationType,
        orgId: orgId,
        chatConversationParticipants: chatConversationParticipants,
        isActive: true,
      };

      console.log("[CHAT API] Creating conversation with payload:", requestObj);

      // Append request as Blob (multipart part) so Spring can deserialize via @RequestPart
      formData.append(
        "request",
        new Blob([JSON.stringify(requestObj)], { type: "application/json" }),
      );

      // Add avatar file if provided
      if (avatar) {
        formData.append("chatConversationAvatar", avatar);
      }

      // Let axios auto-detect multipart FormData and set proper Content-Type header
      // with correct boundary - do NOT set Content-Type manually
      const response = await apiClient.post<ChatConversation>(
        `${this.apiPath}/conversation`,
        formData,
      );
      console.log(
        "[CHAT API] Created conversation:",
        response.data.chatConversationId,
      );
      return response.data;
    } catch (error) {
      console.error("[CHAT API] Error creating conversation:", error);
      throw error;
    }
  }

  /**
   * Get all conversations for a participant
   */
  async getConversations(
    participantId: number,
    orgId: number,
  ): Promise<ChatConversation[]> {
    try {
      // Use new v2 API endpoint that returns list directly
      const response = await apiClient.get<ChatConversation[]>(
        `${this.apiPath}/conversations/${participantId}?orgId=${orgId}`,
      );
      console.log("[CHAT API] Fetched conversations response:", response.data);
      const conversations = Array.isArray(response.data) ? response.data : [];
      console.log(
        "[CHAT API] Parsed conversations:",
        conversations.length,
        conversations,
      );
      return conversations;
    } catch (error) {
      console.error("[CHAT API] Error fetching conversations:", error);
      throw error;
    }
  }

  /**
   * Get online/offline status for a batch of users.
   */
  async getPresenceStatuses(
    userIds: number[],
  ): Promise<PresenceStatusResponse> {
    try {
      if (!userIds.length) return {};

      const params = userIds
        .map((id) => `userIds=${encodeURIComponent(id)}`)
        .join("&");
      const response = await apiClient.get<PresenceStatusResponse>(
        `${this.apiPath}/presence/batch?${params}`,
      );
      console.log("[CHAT API] Fetched presence statuses:", response.data);
      return response.data || {};
    } catch (error) {
      console.error("[CHAT API] Error fetching presence statuses:", error);
      throw error;
    }
  }

  /**
   * Get conversation details
   */
  async getConversationDetails(
    conversationId: number,
    participantId: number,
    orgId: number,
  ): Promise<ChatConversation> {
    try {
      const response = await apiClient.get<ChatConversation>(
        `${this.apiPath}/conversation/${conversationId}?participantId=${participantId}&orgId=${orgId}`,
      );
      console.log("[CHAT API] Fetched conversation details:", conversationId);
      return response.data;
    } catch (error) {
      console.error("[CHAT API] Error fetching conversation details:", error);
      throw error;
    }
  }

  /**
   * Update conversation
   */
  async updateConversation(
    conversationId: number,
    name?: string,
    description?: string,
    avatar?: File,
    orgId?: number,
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
        "request",
        new Blob([JSON.stringify(requestObj)], { type: "application/json" }),
      );

      if (avatar) {
        formData.append("chatConversationAvatar", avatar);
      }

      const response = await apiClient.put<ChatConversation>(
        `${this.apiPath}/conversation`,
        formData,
      );
      console.log("[CHAT API] Updated conversation:", conversationId);
      return response.data;
    } catch (error) {
      console.error("[CHAT API] Error updating conversation:", error);
      throw error;
    }
  }

  /**
   * Mark conversation as viewed (set lastRead timestamp)
   */
  async markConversationAsViewed(
    conversationId: number,
    participantId: number,
    orgId: number,
  ): Promise<void> {
    try {
      await apiClient.post(
        `${this.apiPath}/view?participantId=${participantId}&conversationId=${conversationId}&orgId=${orgId}`,
        {},
      );
      console.log("[CHAT API] Marked conversation as viewed:", conversationId);
    } catch (error) {
      console.error("[CHAT API] Error marking conversation as viewed:", error);
      throw error;
    }
  }

  /**
   * MESSAGES
   */

  /****
   * Fetch link preview (Open Graph metadata) for a URL
   */
  async getLinkPreview(url: string): Promise<UrlPreview> {
    try {
      const response = await apiClient.get<UrlPreview>(
        `${CHAT_V2_PATH}/link-preview?url=${encodeURIComponent(url)}`,
      );
      console.log("[CHAT API] Fetched link preview:", response.data);
      return response.data;
    } catch (error) {
      console.error("[CHAT API] Error fetching link preview:", error);
      throw error;
    }
  }

  /**
   * Send message via REST (fallback if WebSocket fails)
   */
  async sendMessage(
    payload: CreateMessagePayload,
    files?: File[],
    orgId?: number,
  ): Promise<ChatMessage> {
    try {
      const formData = new FormData();
      formData.append(
        "message",
        new Blob([JSON.stringify(payload)], { type: "application/json" }),
      );

      if (files && files.length > 0) {
        files.forEach((file) => {
          formData.append("files", file);
        });
      }

      const params = new URLSearchParams();
      params.append("participantId", String(payload.participantId));
      if (orgId) {
        params.append("orgId", String(orgId));
      }

      const response = await apiClient.post<ChatMessage>(
        `${this.apiPath}/message?${params.toString()}`,
        formData,
      );
      console.log("[CHAT API] Sent message:", response.data.chatMessageId);
      return response.data;
    } catch (error) {
      console.error("[CHAT API] Error sending message:", error);
      throw error;
    }
  }

  /**
   * Upload multimedia files (pre-upload before sending message)
   * Returns attachment metadata to include in message payload
   */
  async uploadMultimedia(
    files: File[],
    participantId: number,
    orgId: number,
  ): Promise<ChatMessageAttachment[]> {
    try {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append("files", file);
      });

      const response = await apiClient.post<ChatMessageAttachment[]>(
        `${this.apiPath}/message/multimedia?participantId=${participantId}&orgId=${orgId}`,
        formData,
      );
      console.log(
        "[CHAT API] Uploaded multimedia:",
        response.data.length,
        "files",
      );
      return response.data;
    } catch (error) {
      console.error("[CHAT API] Error uploading multimedia:", error);
      throw error;
    }
  }

  /**
   * Edit message
   */
  async editMessage(
    conversationId: number,
    messageId: number,
    text: string,
    participantId: number,
  ): Promise<ChatMessage> {
    try {
      const payload = {
        chatConversationId: conversationId,
        participantId: participantId,
        chatMessageId: messageId,
        chatMessageText: text,
        chatMessageType: "TEXT",
        chatMessageAttachmentList: [],
      };

      const response = await apiClient.put<ChatMessage>(
        `${this.apiPath}/message/`,
        payload,
      );
      console.log("[CHAT API] Edited message:", messageId);
      return response.data;
    } catch (error) {
      console.error("[CHAT API] Error editing message:", error);
      throw error;
    }
  }

  /**
   * Get messages with cursor-based pagination
   */
  async getMessages(
    conversationId: number,
    participantId: number,
    orgId: number,
    beforeId?: number,
    limit: number = 50,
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
      console.log(
        "[CHAT API] Fetched messages:",
        response.data.messages?.length || 0,
      );
      return response.data.messages || [];
    } catch (error) {
      console.error("[CHAT API] Error fetching messages:", error);
      throw error;
    }
  }

  /**
   * Search users for conversation creation
   */
  async searchUsers(name: string): Promise<User[]> {
    try {
      const response = await apiClient.get<User[]>(
        `/iam/users/get-user-by-name?name=${encodeURIComponent(name)}`,
      );
      console.log(
        "[CHAT API] Searched users:",
        response.data.length,
        "results",
      );
      return response.data;
    } catch (error) {
      console.error("[CHAT API] Error searching users:", error);
      throw error;
    }
  }

  /**
   * Get all users in an org (HR: intra-org only)
   */
  async getOrgUsers(orgId: number): Promise<User[]> {
    try {
      const response = await apiClient.get<User[]>(
        `/iam/users/chat-contacts?orgId=${orgId}`,
      );
      return response.data || [];
    } catch (error) {
      console.error("[CHAT API] Error fetching org users:", error);
      throw error;
    }
  }

  /**
   * Live IAM profile (role, avatar) for the chat hover card.
   */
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

  /**
   * Add participants to a conversation
   */
  async addParticipants(
    conversationId: number,
    participantIds: number[],
    orgId: number,
    participantId: number,
  ): Promise<void> {
    try {
      await apiClient.post(
        `${this.apiPath}/conversation/${conversationId}/participants`,
        {
          participantIds,
          orgId,
          participantId,
        },
      );
    } catch (error) {
      console.error("[CHAT API] Error adding participants:", error);
      throw error;
    }
  }

  /**
   * Remove a participant from a conversation
   */
  async removeParticipant(
    conversationId: number,
    participantId: number,
    orgId: number,
    currentUserId: number,
  ): Promise<void> {
    try {
      await apiClient.delete(
        `${this.apiPath}/conversation/${conversationId}/participants/${participantId}?orgId=${orgId}&currentUserId=${currentUserId}`,
      );
    } catch (error) {
      console.error("[CHAT API] Error removing participant:", error);
      throw error;
    }
  }

  /**
   * Set admin status for a participant
   */
  async setAdmin(
    conversationId: number,
    memberId: number,
    participantId: number,
    isAdmin: boolean,
    orgId: number,
  ): Promise<void> {
    try {
      await apiClient.put(
        `${this.apiPath}/conversation/${conversationId}/participants/${memberId}/admin?orgId=${orgId}&participantId=${participantId}&isAdmin=${isAdmin}`,
        {},
      );
    } catch (error) {
      console.error("[CHAT API] Error setting admin:", error);
      throw error;
    }
  }

  /**
   * Block a conversation
   */
  async blockConversation(
    conversationId: number,
    participantId: number,
    orgId: number,
  ): Promise<void> {
    try {
      await apiClient.post(
        `${this.apiPath}/conversation/${conversationId}/block?participantId=${participantId}&orgId=${orgId}`,
        {},
      );
    } catch (error) {
      console.error("[CHAT API] Error blocking conversation:", error);
      throw error;
    }
  }

  /**
   * Unblock a conversation
   */
  async unblockConversation(
    conversationId: number,
    participantId: number,
    orgId: number,
  ): Promise<void> {
    try {
      await apiClient.post(
        `${this.apiPath}/conversation/${conversationId}/unblock?participantId=${participantId}&orgId=${orgId}`,
        {},
      );
    } catch (error) {
      console.error("[CHAT API] Error unblocking conversation:", error);
      throw error;
    }
  }

  /**
   * Mute a conversation
   */
  async muteConversation(
    conversationId: number,
    participantId: number,
    orgId: number,
  ): Promise<void> {
    try {
      await apiClient.post(
        `${this.apiPath}/conversation/${conversationId}/mute?participantId=${participantId}&orgId=${orgId}`,
        {},
      );
    } catch (error) {
      console.error("[CHAT API] Error muting conversation:", error);
      throw error;
    }
  }

  /**
   * Unmute a conversation
   */
  async unmuteConversation(
    conversationId: number,
    participantId: number,
    orgId: number,
  ): Promise<void> {
    try {
      await apiClient.post(
        `${this.apiPath}/conversation/${conversationId}/unmute?participantId=${participantId}&orgId=${orgId}`,
        {},
      );
    } catch (error) {
      console.error("[CHAT API] Error unmuting conversation:", error);
      throw error;
    }
  }

  /**
   * Exit a group conversation
   */
  async exitGroup(
    conversationId: number,
    participantId: number,
    orgId: number,
  ): Promise<void> {
    try {
      await apiClient.post(
        `${this.apiPath}/conversation/${conversationId}/exit?participantId=${participantId}&orgId=${orgId}`,
        {},
      );
    } catch (error) {
      console.error("[CHAT API] Error exiting group:", error);
      throw error;
    }
  }

  /**
   * Download chat history
   */
  async downloadChat(
    conversationId: number,
    participantId: number,
    orgId: number,
  ): Promise<Blob> {
    try {
      const response = await apiClient.get(
        `${this.apiPath}/conversation/${conversationId}/download?participantId=${participantId}&orgId=${orgId}`,
        { responseType: "blob" },
      );
      return response.data as Blob;
    } catch (error) {
      console.error("[CHAT API] Error downloading chat:", error);
      throw error;
    }
  }

  /**
   * Search messages in a conversation
   */
  async searchMessages(
    conversationId: number,
    participantId: number,
    orgId: number,
    query: string,
  ): Promise<ChatMessage[]> {
    try {
      const response = await apiClient.get<ChatMessage[]>(
        `${this.apiPath}/conversation/${conversationId}/search?participantId=${participantId}&orgId=${orgId}&query=${encodeURIComponent(query)}`,
      );
      return response.data || [];
    } catch (error) {
      console.error("[CHAT API] Error searching messages:", error);
      throw error;
    }
  }

  /**
   * Pin a message
   */
  async pinMessage(
    conversationId: number,
    messageId: number,
    participantId: number,
    orgId: number,
  ): Promise<void> {
    try {
      await apiClient.post(
        `${this.apiPath}/conversation/${conversationId}/message/${messageId}/pin?participantId=${participantId}&orgId=${orgId}`,
        {},
      );
    } catch (error) {
      console.error("[CHAT API] Error pinning message:", error);
      throw error;
    }
  }

  /**
   * Unpin a message
   */
  async unpinMessage(
    conversationId: number,
    messageId: number,
    participantId: number,
    orgId: number,
  ): Promise<void> {
    try {
      await apiClient.post(
        `${this.apiPath}/conversation/${conversationId}/message/${messageId}/unpin?participantId=${participantId}&orgId=${orgId}`,
        {},
      );
    } catch (error) {
      console.error("[CHAT API] Error unpinning message:", error);
      throw error;
    }
  }

  /**
   * Delete a message
   */
  async deleteMessage(
    conversationId: number,
    messageId: number,
    participantId: number,
    orgId: number,
    deleteForEveryone: boolean,
  ): Promise<void> {
    try {
      await apiClient.delete(
        `${this.apiPath}/conversation/${conversationId}/message/${messageId}?participantId=${participantId}&orgId=${orgId}&deleteForEveryone=${deleteForEveryone}`,
      );
    } catch (error) {
      console.error("[CHAT API] Error deleting message:", error);
      throw error;
    }
  }

  /**
   * Clear chat for self
   */
  async clearChatForSelf(
    conversationId: number,
    participantId: number,
    orgId: number,
  ): Promise<void> {
    try {
      await apiClient.post(
        `${this.apiPath}/conversation/${conversationId}/clear?participantId=${participantId}&orgId=${orgId}`,
        {},
      );
    } catch (error) {
      console.error("[CHAT API] Error clearing chat:", error);
      throw error;
    }
  }

  /**
   * Delete conversation
   */
  async deleteConversation(
    conversationId: number,
    participantId: number,
    orgId: number,
  ): Promise<void> {
    try {
      await apiClient.delete(
        `${this.apiPath}/conversation/${conversationId}?participantId=${participantId}&orgId=${orgId}`,
      );
    } catch (error) {
      console.error("[CHAT API] Error deleting conversation:", error);
      throw error;
    }
  }

  /**
   * Connect WebSocket (STOMP over SockJS)
   */
  async connectWebSocket(options: {
    onConnect?: () => void;
    onDisconnect?: () => void;
    onError?: (err: unknown) => void;
  }): Promise<void> {
    await chatWebSocketService.connect({
      onConnect: options.onConnect,
      onDisconnect: options.onDisconnect,
      onError: (error) => options.onError?.(error),
    });
  }

  /**
   * Disconnect WebSocket
   */
  disconnectWebSocket(): void {
    chatWebSocketService.disconnect();
  }

  /**
   * Subscribe to global presence updates (/topic/presence)
   */
  subscribeToPresence(
    callback: (event: {
      userId: number;
      status: "ONLINE" | "OFFLINE" | "AWAY";
    }) => void,
  ): () => void {
    const unsubscribe = chatWebSocketService.subscribe(
      "/topic/presence",
      (data) => {
        const evt = (data ?? {}) as {
          userId?: number;
          status?: "ONLINE" | "OFFLINE" | "AWAY";
        };
        if (evt.userId) {
          callback({
            userId: evt.userId,
            status: evt.status || "OFFLINE",
          });
        }
      },
    );
    return unsubscribe ?? (() => {});
  }

  /**
   * Subscribe to conversation messages
   */
  subscribeToConversationMessages(
    conversationId: number,
    callback: (message: any) => void,
  ): () => void {
    // WebSocket subscription handled by caller
    return () => {};
  }

  /**
   * Subscribe to typing events
   */
  subscribeToTyping(
    conversationId: number,
    callback: (event: any) => void,
  ): () => void {
    return () => {};
  }

  /**
   * Subscribe to message status updates (/topic/conversations/{id})
   */
  subscribeToStatusUpdates(
    conversationId: number,
    callback: (event: {
      messageId: number;
      status: string;
      conversationId?: number;
      participantId?: number;
    }) => void,
  ): () => void {
    const unsubscribe = chatWebSocketService.subscribe(
      `/topic/conversations/${conversationId}`,
      (data) => {
        const evt = (data ?? {}) as {
          messageId?: number;
          status?: string;
          message?: unknown;
          conversationId?: number;
          participantId?: number;
        };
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
      },
    );
    return unsubscribe ?? (() => {});
  }

  /**
   * Subscribe to message deleted events
   */
  subscribeToMessageDeleted(
    conversationId: number,
    callback: (event: any) => void,
  ): () => void {
    return () => {};
  }

  /**
   * Subscribe to pin events
   */
  subscribeToPinEvents(
    conversationId: number,
    callback: (event: any) => void,
  ): () => void {
    return () => {};
  }

  /**
   * Send typing indicator
   */
  sendTypingIndicator(
    conversationId: number,
    userId: number,
    isTyping: boolean,
  ): void {
    // WebSocket typing handled by caller
  }

  /**
   * Send heartbeat
   */
  sendHeartbeat(userId: number): void {
    chatWebSocketService.send("/app/heartbeat", { userId });
  }

  /**
   * Acknowledge message
   */
  acknowledgeMessage(messageId: number): void {
    // WebSocket ack handled by caller
  }
}

export const chatApiService = new ChatApiService();
