import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { getSpringBootClient } from '@/lib/api-client/spring-boot-client';

type ApiErrorBody = { error?: string; message?: string; description?: string };

export async function POST(request: NextRequest) {
    try {
        const { email, otp, password } = await request.json();
        if (!email || !otp || !password) {
            return NextResponse.json(
                { error: 'Email, OTP and new password are required' },
                { status: 400 }
            );
        }
        const springBootClient = getSpringBootClient();
        const response = await springBootClient.post(
            '/iam/auth/reset-password',
            { email, otp, password },
            { timeout: 30000 }
        );
        return NextResponse.json({
            success: true,
            message: response.data?.message,
        });
    } catch (error: unknown) {
        console.error('[AUTH RESET PASSWORD] Error:', error);
        if (axios.isAxiosError(error)) {
            const data = error.response?.data as ApiErrorBody | undefined;
            return NextResponse.json(
                {
                    error:
                        data?.error ||
                        data?.message ||
                        data?.description ||
                        'Reset failed',
                },
                { status: error.response?.status || 500 }
            );
        }
        return NextResponse.json({ error: 'Reset failed' }, { status: 500 });
    }
}
