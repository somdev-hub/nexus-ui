import axios, {
    AxiosInstance,
    AxiosResponse,
    InternalAxiosRequestConfig,
} from 'axios';

/**
 * Centralized Spring Boot API client configuration
 * Handles connection pooling, timeouts, and enhanced error handling
 */

const SPRING_BOOT_API =
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

function getNetworkErrorDetails(value: unknown): {
    address?: string;
    port?: number;
    syscall?: string;
} {
    if (typeof value !== 'object' || value === null) return {};

    return {
        address:
            'address' in value && typeof value.address === 'string'
                ? value.address
                : undefined,
        port:
            'port' in value && typeof value.port === 'number'
                ? value.port
                : undefined,
        syscall:
            'syscall' in value && typeof value.syscall === 'string'
                ? value.syscall
                : undefined,
    };
}

console.log(
    `[SPRING BOOT CLIENT] Initializing with API URL: ${SPRING_BOOT_API}`
);

const createSpringBootClient = (): AxiosInstance => {
    const instance = axios.create({
        baseURL: SPRING_BOOT_API,
        timeout: 600000, // 10 minutes — NexusBuddy (LLM + tool calls) can be slow
        maxRedirects: 5,
    });

    instance.interceptors.request.use(
        (config: InternalAxiosRequestConfig<unknown>) => {
            console.log(
                `[SPRING BOOT API] ${config.method?.toUpperCase()} ${config.url}`
            );
            return config;
        },
        (error: unknown) => {
            console.error('[SPRING BOOT API] Request error:', error);
            return Promise.reject(error);
        }
    );

    instance.interceptors.response.use(
        (response: AxiosResponse<unknown, unknown>) => {
            console.log(
                `[SPRING BOOT API] Response: ${response.status} from ${response.config.method?.toUpperCase()} ${response.config.url}`
            );
            return response;
        },
        (error: unknown) => {
            if (axios.isAxiosError<unknown, unknown>(error)) {
                const code = error.code;
                const message = error.message;
                const status = error.response?.status;
                const url = error.config?.url;
                console.error('[SPRING BOOT API] Error:', {
                    code,
                    message,
                    status,
                    url,
                    ...getNetworkErrorDetails(error),
                });
            } else {
                console.error('[SPRING BOOT API] Unknown error:', error);
            }
            return Promise.reject(error);
        }
    );

    return instance;
};

let instance: AxiosInstance | null = null;

export const getSpringBootClient = (): AxiosInstance => {
    if (!instance) {
        instance = createSpringBootClient();
    }
    return instance;
};

export default getSpringBootClient;
