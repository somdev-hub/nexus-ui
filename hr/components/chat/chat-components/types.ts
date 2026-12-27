/**
 * Chat Component Types (v2)
 *
 * Aligned with backend ChatMessage and ChatConversation entities
 * from lib/chat-api.ts
 */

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

export interface ChatUser {
  id: string | number;
  name: string;
  profilePhoto?: string;
  avatar?: string;
  status?: "online" | "away" | "offline";
  email?: string;
  department?: string;
  phone?: string;
  role?: string;
  // Inter-org fields
  orgId?: number;
  orgName?: string;
  orgType?: string;
}

export interface User {
  id: number;
  name: string;
  email?: string;
  avatar?: string;
  profilePhoto?: string;
  orgId?: number;
  orgName?: string;
  orgType?: string;
  phone?: string;
  role?: string;
  status?: "online" | "away" | "offline";
}

export interface CreateConversationPayload {
  chatConversationName?: string;
  chatConversationDescription?: string;
  chatConversationType: "DIRECT" | "GROUP";
  orgId: number;
  isInterOrg?: boolean;
  participantOrgIds?: number[];
  participantIds?: number[];
  participants?: Array<{
    participantId: number;
    participantName: string;
    participantEmail: string;
    isChatCreator?: boolean;
    participantMob?: string;
    participantRole?: string;
    chatParticipantType?: string;
    participantAvatar?: string;
    orgId?: number;
    isAdmin?: boolean;
  }>;
}

export interface UrlPreview {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  fetchedAt?: string;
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
  deletedForEveryone?: boolean;
  isDeleted?: boolean;
  isPinned?: boolean;
  pinnedAt?: string;
  pinnedBy?: number;
  // UI convenience fields (normalized by store)
  id?: number;
  senderId?: number;
  senderName?: string;
  senderAvatar?: string;
  content?: string;
  timestamp?: Date;
  isOwn?: boolean;
  status?: "sent" | "delivered" | "received" | "read";
  attachments?: ChatMessageAttachment[];
  urlPreview?: UrlPreview;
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
  orgId?: number;
  orgName?: string;
  orgType?: string;
  isBlocked?: boolean;
  isMuted?: boolean;
  isAdmin?: boolean;
}

export interface ChatMessageIndividualStatus {
  chatMessageIndividualStatusId: number;
  status: "SENT" | "DELIVERED" | "RECEIVED" | "PARTIALLY_RECEIVED";
  deliveredAt?: string;
  receivedAt?: string;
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
  // Inter-org fields
  isInterOrg?: boolean;
  participantOrgIds?: number[];
  // UI fields
  isMuted?: boolean;
  isBlocked?: boolean;
  // Convenience aliases for chatConversation* fields
  name?: string;
  avatar?: string;
  type?: "DIRECT" | "GROUP";
  participants?: ChatConversationParticipant[];
  description?: string;
  // Convenience alias for chatConversationId
  id?: number;
}

export interface TypingIndicator {
  conversationId: number;
  userId: number;
  isTyping: boolean;
}
