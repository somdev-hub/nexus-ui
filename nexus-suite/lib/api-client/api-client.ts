import axios, {
    AxiosError,
    InternalAxiosRequestConfig,
    AxiosResponse,
} from 'axios';
import { toast } from 'sonner';

// Use the Next.js API proxy which adds the accessToken from server-side session
// ALL Spring Boot requests MUST go through this proxy
// On server (SSR / Server Components), axios needs an absolute URL otherwise
// it throws `ERR_INVALID_URL: Invalid URL input '/api/proxy/?path=...'`.
// This helper returns an absolute URL on server and relative on client.
function getAppBaseUrl(): string {
    const appUrl =
        process.env.NEXT_PUBLIC_APP_URL ||
        process.env.BETTER_AUTH_URL ||
        `http://localhost:${process.env.PORT || '3000'}`;
    return appUrl.replace(/\/$/, '');
}

function getProxyBaseUrl(): string {
    if (typeof window !== 'undefined') return '/api/proxy';
    return `${getAppBaseUrl()}/api/proxy`;
}

function getRefreshUrl(): string {
    if (typeof window !== 'undefined') return '/api/auth/refresh';
    return `${getAppBaseUrl()}/api/auth/refresh`;
}

const PROXY_BASE = getProxyBaseUrl();

/**
 * REQUEST FLOW:
 *
 * Client Code: apiClient.get("/iam/users/profile")
 *           ↓
 * Request Interceptor: Converts to ?path=/iam/users/profile
 *           ↓
 * Proxy Route (/api/proxy): Gets accessToken from server-side session
 *           ↓
 * Spring Boot: GET http://localhost:8080/iam/users/profile
 *            (with Authorization: Bearer {accessToken} header)
 *
 * This ensures:
 * ✓ AccessToken NEVER exposed to browser
 * ✓ AccessToken kept in HttpOnly cookies
 * ✓ All requests include valid auth header
 * ✓ Token refresh happens automatically on 401
 */

// Create request interceptor - convert Spring Boot paths to proxy calls
const requestInterceptor = (config: InternalAxiosRequestConfig) => {
    const path = config.url || '';

    if (!path.startsWith('?')) {
        config.url = `?path=${encodeURIComponent(path)}`;
    }

    // On server, ensure baseURL is absolute so axios doesn't throw ERR_INVALID_URL
    // withCredentials doesn't forward cookies server-side; primary fix is the
    // dashboard now being a client component (like hr). This fallback ensures
    // any future server usage doesn't crash with Invalid URL.
    if (typeof window === 'undefined') {
        if (config.baseURL && config.baseURL.startsWith('/')) {
            const appUrl =
                process.env.NEXT_PUBLIC_APP_URL ||
                process.env.BETTER_AUTH_URL ||
                `http://localhost:${process.env.PORT || '3000'}`;
            config.baseURL = `${appUrl.replace(/\/$/, '')}${config.baseURL}`;
        }
    }

    if (config.data instanceof FormData) {
        delete config.headers['Content-Type'];
    }

    // Attach organization context for IAM retailer/core endpoints that require X-Organization-ID
    // Required by Core OrganizationContextFilter and IAM CoreRetailerController (400 if missing)
    try {
        if (typeof window !== 'undefined') {
            const stored = localStorage.getItem('auth_user');
            if (stored) {
                const user = JSON.parse(stored) as {
                    organizationId?: string;
                    orgId?: string;
                    org_id?: string;
                };
                const orgId = user.organizationId || user.orgId || user.org_id;
                if (orgId) {
                    config.headers.set('X-Organization-ID', String(orgId));
                }
            } else {
                // Fallback: try sessionStorage personal data (signup flow)
                const fallbackOrg =
                    sessionStorage.getItem('organizationId') ||
                    sessionStorage.getItem('orgId');
                if (fallbackOrg) {
                    config.headers.set(
                        'X-Organization-ID',
                        String(fallbackOrg)
                    );
                }
            }
        }
    } catch {
        // ignore parsing errors
    }

    // Attach W3C traceparent for end-to-end trace correlation
    // (browser → gateway → backend). Generate one per outgoing request when none
    // is present, so every user action produces a single trace ID across hops.
    try {
        if (!config.headers.get('traceparent') && !config.headers.get('Traceparent')) {
            const traceId = crypto.randomUUID().replace(/-/g, '');
            const spanId = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
            config.headers.set('traceparent', `00-${traceId}-${spanId}-01`);
        }
    } catch {
        // best-effort telemetry header; never block a request over it
    }

    console.log(
        '[API CLIENT] Request:',
        config.method?.toUpperCase(),
        config.baseURL ? `${config.baseURL}${config.url}` : config.url
    );

    return config;
};

const requestErrorHandler = (error: AxiosError<unknown, unknown>) =>
    Promise.reject(error);

const responseInterceptor = (response: AxiosResponse<unknown, unknown>) =>
    response;

const responseErrorHandler = async (error: AxiosError<unknown, unknown>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
        _retry?: boolean;
    };

    if (error.response?.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true;

        try {
            console.log(
                '[API CLIENT] Token expired (401), attempting refresh...'
            );
            console.log(
                '[API CLIENT] Original request method:',
                originalRequest.method?.toUpperCase()
            );
            console.log(
                '[API CLIENT] Original request URL:',
                originalRequest.url
            );

            // Use absolute URL on server to avoid ERR_INVALID_URL (axios needs absolute URL in Node)
            const refreshUrl = getRefreshUrl();
            // Forward cookies when on server (required for session refresh)
            let refreshHeaders: Record<string, string> | undefined;
            if (typeof window === 'undefined') {
                try {
                    // Next 15 cookies() is async, but try sync fallback
                    const mod = await import('next/headers').catch(() => null);
                    if (mod) {
                        const cookieStore = await mod.cookies();
                        const cookieHeader = cookieStore.toString();
                        if (cookieHeader)
                            refreshHeaders = { Cookie: cookieHeader };
                    }
                } catch {
                    // ignore - not in request scope
                }
            }
            const refreshResult = await axios.post<unknown>(
                refreshUrl,
                {},
                {
                    withCredentials: true,
                    ...(refreshHeaders ? { headers: refreshHeaders } : {}),
                }
            );

            console.log(
                '[API CLIENT] Token refresh successful, status:',
                refreshResult.status
            );
            console.log(
                '[API CLIENT] Retrying original request with refreshed token'
            );

            return apiClient(originalRequest);
        } catch (refreshError) {
            console.error('[API CLIENT] Token refresh failed:', refreshError);

            if (axios.isAxiosError<unknown>(refreshError)) {
                console.error(
                    '[API CLIENT] Refresh error status:',
                    refreshError.response?.status
                );
                console.error(
                    '[API CLIENT] Refresh error data:',
                    refreshError.response?.data
                );
            }

            if (typeof window !== 'undefined') {
                console.log(
                    '[API CLIENT] Dispatching auth:logout event and requesting redirect to login'
                );
                window.dispatchEvent(new Event('auth:logout'));
                // Dispatch a custom event for client-side navigation to avoid
                // window.location.href which causes full page reload and violates Next.js conventions
                window.dispatchEvent(
                    new CustomEvent('auth:redirect-to-login', {
                        detail: { href: '/login' },
                    })
                );
            }

            return Promise.reject(refreshError);
        }
    }

    return Promise.reject(error);
};

function notifyServerError(error: AxiosError<unknown, unknown>) {
    // Global safety net: surface every 5xx API failure to the user. Page-level
    // handlers may show their own toast too, but a silent failure is worse.
    if (typeof window === 'undefined') return;
    const status = error.response?.status;
    if (status === undefined || status < 500) return;

    // Suppress toasts for NexusBuddy service (chat) - handled by chat UI
    const url = error.config?.url ?? '';
    if (url.includes('nexusbuddy')) return;

    // Suppress toasts for chat conversation details - handled by ChatInterface component
    if (url.includes('iam/chat/v2/conversation/')) return;

    const data = error.response?.data as
        | { message?: unknown; error?: unknown; description?: unknown }
        | undefined;
    // Prefer 'description' (user-friendly), then 'message', then 'error'
    let message =
        typeof data?.description === 'string' && data.description.trim()
            ? data.description
            : typeof data?.message === 'string' && data.message.trim()
              ? data.message
              : typeof data?.error === 'string' && data.error.trim()
                ? data.error
                : 'Something went wrong on the server. Please try again.';
    if (message.length > 220) message = `${message.slice(0, 217)}…`;
    const rawUrl = error.config?.url ?? '';
    const path = rawUrl.startsWith('?path=')
        ? decodeURIComponent(rawUrl.slice(6))
        : rawUrl;
    toast.error(`Request failed${status ? ` (${status})` : ''}: ${message}`, {
        description: path ? `While calling ${path}` : undefined,
    });
}

const responseErrorHandlerWithNotify = async (error: AxiosError) => {
    notifyServerError(error);
    return responseErrorHandler(error);
};

const apiClient = axios.create({
    baseURL: PROXY_BASE,
    withCredentials: true,
    timeout: 600000, // 10 minutes — NexusBuddy (LLM + tool calls) can be slow
});

const apiClientMultipart = axios.create({
    baseURL: PROXY_BASE,
    withCredentials: true,
    timeout: 600000, // 10 minutes — NexusBuddy (LLM + tool calls) can be slow
});

apiClient.interceptors.request.use(requestInterceptor, requestErrorHandler);
apiClient.interceptors.response.use(
    responseInterceptor,
    responseErrorHandlerWithNotify
);

apiClientMultipart.interceptors.request.use(
    requestInterceptor,
    requestErrorHandler
);
apiClientMultipart.interceptors.response.use(
    responseInterceptor,
    responseErrorHandlerWithNotify
);

/**
 * @deprecated Use the session-based approach instead
 * Tokens are now managed server-side in encrypted cookies
 */
export function setAccessToken() {
    // No-op
}

/**
 * @deprecated Use the session-based approach instead
 * Tokens are now managed server-side in encrypted cookies
 */
export function clearAccessToken() {
    // No-op
}

export { apiClientMultipart };
export default apiClient;
