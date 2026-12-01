import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { getSpringBootClient } from '@/lib/spring-boot-client';

export async function POST(request: NextRequest) {
    try {
        const { email } = await request.json();
        if (!email) {
            return NextResponse.json({ error: 'Email is required' }, { status: 400 });
        }
        const springBootClient = getSpringBootClient();
        await springBootClient.post('/iam/auth/forgot-password', { email }, { timeout: 30000 });
        return NextResponse.json({ success: true, message: 'If an account exists for this email, an OTP has been sent.' });
    } catch (error: unknown) {
        console.error('[AUTH FORGOT PASSWORD] Error:', error);
        if (axios.isAxiosError(error)) {
            return NextResponse.json(
                { error: error.response?.data?.error || error.response?.data?.message || 'Request failed' },
                { status: error.response?.status || 500 }
            );
        }
        return NextResponse.json({ error: 'Request failed' }, { status: 500 });
    }
}
