import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { getSpringBootClient } from '@/lib/api-client/spring-boot-client';

type ApiErrorBody = { error?: string; message?: string; description?: string };
type ForgotPasswordResponse = {
    message?: string;
    requiresSelection?: boolean;
    candidates?: Array<{ id: number; fullName: string; email: string }>;
};

export async function POST(request: NextRequest) {
    try {
        const { email, userId } = await request.json();
        if (!email) {
            return NextResponse.json(
                { error: 'Email is required' },
                { status: 400 }
            );
        }
        const springBootClient = getSpringBootClient();
        const response = await springBootClient.post<ForgotPasswordResponse>(
            '/iam/auth/forgot-password',
            { email, userId },
            { timeout: 30000 }
        );
        const data = response.data ?? {};
        return NextResponse.json({
            success: true,
            message: data.message,
            requiresSelection: data.requiresSelection === true,
            candidates: data.candidates ?? [],
        });
    } catch (error: unknown) {
        console.error('[AUTH FORGOT PASSWORD] Error:', error);
        if (axios.isAxiosError(error)) {
            const data = error.response?.data as ApiErrorBody | undefined;
            return NextResponse.json(
                {
                    error:
                        data?.error ||
                        data?.message ||
                        data?.description ||
                        'Request failed',
                },
                { status: error.response?.status || 500 }
            );
        }
        return NextResponse.json({ error: 'Request failed' }, { status: 500 });
    }
}
