'use client';

import { useChatStore } from '@/store/chat-store';
import { useUserMetadata } from '@/hooks/use-user-metadata';

export function TypingIndicator() {
    const typingUsers = useChatStore((s) => s.typingUsers);
    const { userId: userIdStr } = useUserMetadata();
    const userId = userIdStr ? Number(userIdStr) : null;

    const otherTyping = typingUsers.filter((id) => id !== userId);

    if (otherTyping.length === 0) return null;

    return (
        <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
            <span className="flex gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" style={{ animationDelay: '0.2s' }} />
                <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" style={{ animationDelay: '0.4s' }} />
            </span>
            <span>
                {otherTyping.length === 1 ? 'is typing...' : `${otherTyping.length} people are typing...`}
            </span>
        </div>
    );
}
