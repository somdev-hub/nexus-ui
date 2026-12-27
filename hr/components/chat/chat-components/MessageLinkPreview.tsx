'use client';

import { useEffect, useState } from 'react';
import { chatApiService } from '@/lib/chat-api';
import type { UrlPreview as UrlPreviewData } from '@/components/chat/chat-components/types';
import { UrlPreview as UrlPreviewCard } from './UrlPreview';

/** Cache resolved previews (null = no usable metadata) so a URL is fetched once per session. */
const cache = new Map<string, UrlPreviewData | null>();
const inFlight = new Map<string, Promise<UrlPreviewData | null>>();

/** Trim punctuation that the URL regex may capture from the surrounding sentence. */
export function cleanUrl(url: string): string {
    return url.replace(/[.,;:!?)\]}'"]+$/, '');
}

function hasContent(
    preview: UrlPreviewData | null | undefined
): preview is UrlPreviewData {
    // Only show a preview when the full card can be rendered: a title and an
    // image. Sites without Open Graph data (or that block fetching) return
    // empty/partial metadata, and a bare text card is just noise.
    return Boolean(preview && preview.title && preview.image);
}

function fetchPreview(url: string): Promise<UrlPreviewData | null> {
    if (cache.has(url)) {
        return Promise.resolve(cache.get(url) ?? null);
    }

    const pending = inFlight.get(url);
    if (pending) return pending;

    const request = chatApiService
        .getLinkPreview(url)
        .then((preview) => {
            const result = hasContent(preview) ? preview : null;
            cache.set(url, result);
            return result;
        })
        .catch(() => {
            cache.set(url, null);
            return null;
        })
        .finally(() => {
            inFlight.delete(url);
        });

    inFlight.set(url, request);
    return request;
}

interface MessageLinkPreviewProps {
    url: string;
    preview?: UrlPreviewData;
}

export function MessageLinkPreview({ url, preview }: MessageLinkPreviewProps) {
    const target = cleanUrl(url);
    const provided = hasContent(preview) ? preview : undefined;
    const [loaded, setLoaded] = useState<UrlPreviewData | null>(
        () => provided ?? cache.get(target) ?? null
    );

    useEffect(() => {
        if (provided) return;

        let active = true;
        void fetchPreview(target).then((result) => {
            if (active) setLoaded(result);
        });

        return () => {
            active = false;
        };
    }, [target, provided]);

    if (!loaded) return null;

    return <UrlPreviewCard preview={loaded} />;
}
