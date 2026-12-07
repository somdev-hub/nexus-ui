'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { UrlPreview } from '@/types/chat';

interface UrlPreviewProps {
    preview: UrlPreview;
    onOpen?: () => void;
}

export function UrlPreview({ preview, onOpen }: UrlPreviewProps) {
    const [imageFailed, setImageFailed] = useState(false);

    // If the preview image cannot be loaded, the card is not showable — hide it entirely.
    if (preview.image && imageFailed) {
        return null;
    }

    return (
        <a
            href={preview.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
                if (onOpen) {
                    e.preventDefault();
                    onOpen();
                }
            }}
            className={cn(
                'flex flex-col gap-2 rounded-lg border border-border/50 bg-muted/50 p-3 text-sm hover:bg-muted/70 transition-colors',
                onOpen ? 'cursor-pointer' : ''
            )}
        >
            {preview.image && (
                <div className="relative aspect-[1.91/1] w-full overflow-hidden rounded-md">
                    <img
                        src={preview.image}
                        alt={preview.title || 'Link preview'}
                        className="h-full w-full object-cover"
                        onError={() => setImageFailed(true)}
                    />
                </div>
            )}
            <div className="flex flex-col gap-1">
                {preview.siteName && (
                    <Badge
                        variant="outline"
                        className="text-[10px] px-2 py-0.5"
                    >
                        {preview.siteName}
                    </Badge>
                )}
                <span
                    className={cn(
                        'font-medium leading-tight line-clamp-2',
                        onOpen
                            ? 'text-blue-600 hover:underline hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 cursor-pointer'
                            : 'text-foreground'
                    )}
                >
                    {preview.title || preview.url}
                </span>
                {preview.description && (
                    <span className="text-muted-foreground text-xs leading-relaxed line-clamp-2">
                        {preview.description}
                    </span>
                )}
            </div>
        </a>
    );
}
