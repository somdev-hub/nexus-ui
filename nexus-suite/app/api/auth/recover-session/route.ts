import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { createSession, getSession } from '@/lib/auth/better-auth';
import { COOKIE_NAMES } from '@/lib/auth/better-auth';
import { randomUUID } from 'crypto';

const SESSION_COOKIE_NAME = COOKIE_NAMES.SESSION;
const REFRESH_TOKEN_COOKIE_NAME = COOKIE_NAMES.REFRESH;
const SPRING_BOOT_API =
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export async function POST(request: NextRequest) {
    try {
        console.log('[AUTH RECOVER] Session recovery request received');

        const refreshToken = request.cookies.get(
            REFRESH_TOKEN_COOKIE_NAME
        )?.value;
        const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;

        if (sessionToken) {
            const existingSession = getSession(sessionToken);
            if (existingSession) {
                console.log('[AUTH RECOVER] Session already exists in memory');
                return NextResponse.json({
                    success: true,
                    user: existingSession.user,
                    recovered: false,
                });
            }
        }

        if (!refreshToken) {
            console.error('[AUTH RECOVER] No refresh token found');
            return NextResponse.json(
                { error: 'No refresh token available' },
                { status: 401 }
            );
        }

        console.log(
            '[AUTH RECOVER] Attempting to recover session using refresh token'
        );

        try {
            const refreshResponse = await axios.post(
                `${SPRING_BOOT_API}/iam/auth/refresh`,
                { refreshToken },
                {
                    headers: {
                        'Content-Type': 'application/json',
                    },
                }
            );

            console.log(
                '[AUTH RECOVER] Spring Boot refresh response status:',
                refreshResponse.status
            );

            const {
                accessToken: newAccessToken,
                expiresIn,
                refreshToken: newRefreshToken,
                userId,
                orgId,
                email,
                name,
                role,
            } = refreshResponse.data;

            const user = {
                id: userId.toString(),
                email,
                name,
                role,
                orgId: orgId.toString(),
                avatar: `/avatars/${name}.jpg`,
            };

            const newSessionToken = randomUUID();

            console.log(
                '[AUTH RECOVER] Creating recovered session with new token'
            );

            createSession(
                newSessionToken,
                userId.toString(),
                user,
                newAccessToken,
                newRefreshToken,
                expiresIn
            );

            const response = NextResponse.json({
                success: true,
                user,
                recovered: true,
            });

            response.cookies.set(SESSION_COOKIE_NAME, newSessionToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: expiresIn,
                path: '/',
            });

            if (newRefreshToken) {
                response.cookies.set(
                    REFRESH_TOKEN_COOKIE_NAME,
                    newRefreshToken,
                    {
                        httpOnly: true,
                        secure: process.env.NODE_ENV === 'production',
                        sameSite: 'lax',
                        maxAge: 30 * 24 * 60 * 60,
                        path: '/',
                    }
                );
            }

            console.log('[AUTH RECOVER] Session successfully recovered');
            return response;
        } catch (refreshError: unknown) {
            console.error('[AUTH RECOVER] Recovery failed:', refreshError);

            if (axios.isAxiosError(refreshError)) {
                console.error(
                    '[AUTH RECOVER] Axios error status:',
                    refreshError.response?.status
                );
                console.error(
                    '[AUTH RECOVER] Axios error data:',
                    refreshError.response?.data
                );
            }

            const response = NextResponse.json(
                { error: 'Session recovery failed' },
                { status: 401 }
            );
            response.cookies.delete(SESSION_COOKIE_NAME);
            response.cookies.delete(REFRESH_TOKEN_COOKIE_NAME);
            return response;
        }
    } catch (error) {
        console.error('[AUTH RECOVER] Unexpected error:', error);
        return NextResponse.json(
            { error: 'Session recovery error' },
            { status: 500 }
        );
    }
}
