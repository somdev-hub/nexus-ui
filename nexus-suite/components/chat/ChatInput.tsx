'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    filterMentionCandidates,
    findMentionedParticipantIds,
    firstNameOf,
    getActiveMention,
    insertMention,
    mentionIdsFromRanges,
    splitTextByMentionRanges,
    updateMentionRanges,
    validateMentionRanges,
    type ActiveMention,
    type MentionRange,
} from '@/lib/chat/chat-mentions';
import { cn } from '@/lib/utils';
import { Ban, Loader2, Send, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    useChatStore,
    useChatActions,
    useSelectedConvDetails,
} from '@/store/chatStore';
import { useUserMetadata } from '@/hooks/use-user-metadata';
import type { ChatConversationParticipant } from '@/types/chat';

export function ChatInput() {
    const { userId: userIdStr, orgId: orgIdStr } = useUserMetadata();
    const userId = userIdStr ? Number(userIdStr) : null;
    const orgId = orgIdStr ? Number(orgIdStr) : null;
    const newMessage = useChatStore((s) => s.newMessage);
    const isSending = useChatStore((s) => s.isSending);
    const replyingTo = useChatStore((s) => s.replyingTo);
    const wsConnected = useChatStore((s) => s.wsConnected);
    const selectedConvId = useChatStore((s) => s.selectedConvId);
    const selectedConvDetails = useSelectedConvDetails();
    const isBlocked = useChatStore((s) => {
        const conv = s.conversations.find(
            (c) => c.chatConversationId === s.selectedConvId
        );
        return conv?.isBlocked === true;
    });
    const isGroup = useChatStore((s) => {
        const conv = s.conversations.find(
            (c) => c.chatConversationId === s.selectedConvId
        );
        return (
            (conv?.chatConversationType ??
                s.selectedConvDetails?.chatConversationType) === 'GROUP'
        );
    });
    const actions = useChatActions();

    const inputRef = useRef<HTMLInputElement>(null);
    const mirrorRef = useRef<HTMLDivElement>(null);
    const [activeMention, setActiveMention] = useState<ActiveMention | null>(
        null
    );
    const [highlightedIndex, setHighlightedIndex] = useState(0);
    // Mentions inserted from the list, tracked so they keep pointing at the
    // participant even when the displayed name is shortened.
    const [mentionRanges, setMentionRanges] = useState<MentionRange[]>([]);

    // NexusBuddy is always mentionable (direct chats and groups), even when
    // the backend hasn't returned the bot participant row yet.
    const botCandidate: ChatConversationParticipant = {
        chatConversationParticipantsId: 0,
        participantId: -1,
        participantName: 'NexusBuddy',
        participantEmail: 'nexusbuddy@bot.nexus',
        participantMob: '',
        participantRole: 'ASSISTANT',
        participantAvatar: '/nexusbuddy-avatar.svg',
        isChatCreator: false,
        chatParticipantType: 'BOT',
        joinedAt: '',
        lastSeenAt: '',
        chatParticipantStatus: 'JOINED',
        chatParticipantCurrentStatus: 'OFFLINE',
        lastRead: '',
        updatedAt: '',
        isActive: true,
    };

    // Members that can be tagged. In a group, any other member. In a direct
    // chat, only NexusBuddy (participantId -1) is mentionable.
    const mentionCandidates = useMemo(() => {
        const participants =
            selectedConvDetails?.chatConversationParticipants ?? [];
        if (isGroup) {
            const candidates = participants.filter(
                (p) =>
                    p.participantId !== userId &&
                    p.chatParticipantStatus !== 'LEFT' &&
                    !!p.participantName
            );
            // Ensure NexusBuddy is always mentionable in groups too
            if (!candidates.some((p) => p.participantId === -1)) {
                return [...candidates, botCandidate];
            }
            return candidates;
        }
        // Direct chat: NexusBuddy is the only mentionable participant
        const existingBot = participants.find((p) => p.participantId === -1);
        return existingBot ? [existingBot] : [botCandidate];
    }, [selectedConvDetails, userId, isGroup]);

    const suggestions = useMemo(() => {
        if (!activeMention) return [];
        return filterMentionCandidates(mentionCandidates, activeMention.query);
    }, [activeMention, mentionCandidates]);

    // Ranges that still resolve against the current text and members.
    const activeMentionRanges = useMemo(() => {
        const knownIds = new Set(mentionCandidates.map((p) => p.participantId));
        return validateMentionRanges(newMessage, mentionRanges).filter(
            (range) => knownIds.has(range.participantId)
        );
    }, [newMessage, mentionRanges, mentionCandidates]);

    // Keep the styled text overlay aligned when the input scrolls horizontally.
    const syncMirrorScroll = () => {
        const input = inputRef.current;
        const mirror = mirrorRef.current;
        if (input && mirror) {
            mirror.scrollLeft = input.scrollLeft;
        }
    };

    useEffect(() => {
        if (replyingTo) {
            setTimeout(() => inputRef.current?.focus(), 0);
        }
    }, [replyingTo]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        actions.setNewMessage(value);
        setMentionRanges((prev) =>
            updateMentionRanges(prev, newMessage, value)
        );
        const caret = e.target.selectionStart ?? value.length;
        setActiveMention(getActiveMention(value, caret));
        setHighlightedIndex(0);
        if (wsConnected && selectedConvId && userId) {
            actions.sendTypingIndicator(selectedConvId, userId, true);
        }
        requestAnimationFrame(syncMirrorScroll);
    };

    const selectSuggestion = (
        candidate: (typeof mentionCandidates)[number]
    ) => {
        if (!activeMention) return;
        const input = inputRef.current;
        const caret = input?.selectionStart ?? newMessage.length;
        const result = insertMention(
            newMessage,
            activeMention,
            caret,
            candidate.participantName
        );
        const range: MentionRange = {
            participantId: candidate.participantId,
            participantName: candidate.participantName,
            start: activeMention.start,
            end: activeMention.start + 1 + candidate.participantName.length,
        };
        setMentionRanges((prev) =>
            updateMentionRanges(prev, newMessage, result.value)
                .filter(
                    (existing) =>
                        existing.end <= range.start ||
                        existing.start >= range.end
                )
                .concat(range)
        );
        actions.setNewMessage(result.value);
        setActiveMention(null);
        setHighlightedIndex(0);
        requestAnimationFrame(() => {
            input?.focus();
            input?.setSelectionRange(result.caret, result.caret);
            syncMirrorScroll();
        });
    };

    const handleSend = () => {
        if (!selectedConvId || !userId || !orgId) return;
        const mentionedParticipantIds = [
            ...new Set([
                ...mentionIdsFromRanges(activeMentionRanges),
                ...findMentionedParticipantIds(newMessage, mentionCandidates),
                // Literal text fallback: @NexusBuddy or @Nexus Buddy (case-insensitive)
                ...(/@nexus\s*buddy\b/i.test(newMessage) ? [-1] : []),
            ]),
        ];
        setActiveMention(null);
        setMentionRanges([]);
        actions.sendMessage(
            newMessage,
            selectedConvId,
            userId,
            orgId,
            replyingTo,
            undefined,
            mentionedParticipantIds
        );
    };

    /**
     * Teams-like trimming: pressing backspace right after a full-name mention
     * drops the last name (`@John Doe` -> `@John`) while keeping the mention.
     */
    const trimMentionOnBackspace = (
        e: React.KeyboardEvent<HTMLInputElement>
    ): boolean => {
        if (activeMentionRanges.length === 0) return false;
        const input = inputRef.current;
        if (!input) return false;
        const caret = input.selectionStart ?? 0;
        if (caret !== (input.selectionEnd ?? 0)) return false;

        const range = [...activeMentionRanges]
            .sort((a, b) => a.end - b.end)
            .find(
                (candidate) =>
                    candidate.end === caret ||
                    (candidate.end + 1 === caret &&
                        newMessage[candidate.end] === ' ')
            );
        if (!range) return false;

        const first = firstNameOf(range.participantName);
        const typed = newMessage.slice(range.start + 1, range.end);
        if (typed.length <= first.length) return false;

        e.preventDefault();
        const nextValue =
            newMessage.slice(0, range.start) +
            `@${first}` +
            newMessage.slice(range.end);
        const nextCaret =
            range.start +
            1 +
            first.length +
            (newMessage[range.end] === ' ' ? 1 : 0);
        actions.setNewMessage(nextValue);
        setMentionRanges((prev) =>
            updateMentionRanges(prev, newMessage, nextValue)
        );
        setActiveMention(null);
        requestAnimationFrame(() => {
            input.focus();
            input.setSelectionRange(nextCaret, nextCaret);
            syncMirrorScroll();
        });
        return true;
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (suggestions.length > 0) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setHighlightedIndex((i) => (i + 1) % suggestions.length);
                return;
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                setHighlightedIndex(
                    (i) => (i - 1 + suggestions.length) % suggestions.length
                );
                return;
            }
            if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault();
                selectSuggestion(
                    suggestions[
                        Math.min(highlightedIndex, suggestions.length - 1)
                    ]
                );
                return;
            }
            if (e.key === 'Escape') {
                e.preventDefault();
                setActiveMention(null);
                return;
            }
        }
        if (e.key === 'Backspace' && trimMentionOnBackspace(e)) {
            return;
        }
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    // Blocked conversations cannot send messages
    if (isBlocked) {
        return (
            <div className="p-4 border-t bg-muted/30 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Ban className="h-4 w-4 text-destructive" />
                You blocked this conversation. Unblock it from the conversation
                options to send messages.
            </div>
        );
    }

    return (
        <>
            {/* Reply Preview Bar */}
            {replyingTo && (
                <div className="p-2 border-t bg-muted/50 flex items-center gap-2">
                    <div className="flex-1 flex items-center gap-2 min-w-0 border-l-2 border-primary pl-2">
                        <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-primary truncate">
                                {replyingTo.chatConversationParticipant
                                    ?.participantName || 'Unknown'}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                                {replyingTo.chatMessageText || ''}
                            </p>
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 shrink-0"
                            onClick={() => actions.setReplyingTo(null)}
                            aria-label="Cancel reply"
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            )}
            <div className="p-3 border-t flex gap-2">
                <div className="relative flex-1">
                    {suggestions.length > 0 && (
                        <div
                            role="listbox"
                            aria-label="Tag a group member"
                            className="absolute bottom-full left-0 right-0 z-30 mb-2 max-h-56 overflow-y-auto rounded-md border bg-popover p-1 shadow-md"
                        >
                            {suggestions.map((participant, index) => (
                                <button
                                    key={participant.participantId}
                                    type="button"
                                    role="option"
                                    aria-selected={index === highlightedIndex}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onMouseEnter={() =>
                                        setHighlightedIndex(index)
                                    }
                                    onClick={() =>
                                        selectSuggestion(participant)
                                    }
                                    className={cn(
                                        'flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm transition-colors',
                                        index === highlightedIndex &&
                                            'bg-accent text-accent-foreground'
                                    )}
                                >
                                    <Avatar className="h-6 w-6 shrink-0">
                                        <AvatarImage
                                            src={participant.participantAvatar}
                                        />
                                        <AvatarFallback className="text-[10px]">
                                            {participant.participantName.charAt(
                                                0
                                            )}
                                        </AvatarFallback>
                                    </Avatar>
                                    <span className="truncate">
                                        {participant.participantName}
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                    {newMessage && (
                        <div
                            ref={mirrorRef}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 z-0 flex items-center overflow-hidden rounded-md border border-transparent px-3 py-1 text-base text-foreground md:text-sm"
                        >
                            <span className="shrink-0 whitespace-pre">
                                {splitTextByMentionRanges(
                                    newMessage,
                                    activeMentionRanges
                                ).map((piece, index) =>
                                    piece.type === 'mention' ? (
                                        <span
                                            key={index}
                                            className="font-semibold text-blue-600 dark:text-blue-400"
                                        >
                                            {piece.value}
                                        </span>
                                    ) : (
                                        <span key={index}>{piece.value}</span>
                                    )
                                )}
                            </span>
                        </div>
                    )}
                    <Input
                        ref={inputRef}
                        placeholder={
                            isGroup
                                ? 'Type a message... Use @ to mention someone'
                                : 'Type a message...'
                        }
                        value={newMessage}
                        onChange={handleChange}
                        onKeyDown={handleKeyDown}
                        onScroll={syncMirrorScroll}
                        disabled={isSending}
                        className="relative z-10 flex-1 text-transparent caret-foreground"
                    />
                </div>
                <Button
                    onClick={handleSend}
                    disabled={!newMessage.trim() || isSending}
                >
                    {isSending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <Send className="h-4 w-4" />
                    )}
                </Button>
            </div>
        </>
    );
}
