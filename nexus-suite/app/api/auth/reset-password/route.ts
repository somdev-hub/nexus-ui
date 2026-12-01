import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { getSpringBootClient } from '@/lib/spring-boot-client';

export async function POST(request: NextRequest) {
    try {
        const { email, otp, password } = await request.json();
        if (!email || !otp || !password) {
            return NextResponse.json({ error: 'Email, OTP and new password are required' }, { status: 400 });
        }
        const springBootClient = getSpringBootClient();
        await springBootClient.post('/iam/auth/reset-password', { email, otp, password }, { timeout: 30000 });
        return NextResponse.json({ success: true, message: 'Password has been reset successfully.' });
    } catch (error: unknown) {
        console.error('[AUTH RESET PASSWORD] Error:', error);
        if (axios.isAxiosError(error)) {
            return NextResponse.json(
                { error: error.response?.data?.error || error.response?.data?.message || 'Reset failed' },
                { status: error.response?.status || 500 }
            );
        }
        return NextResponse.json({ error: 'Reset failed' }, { status: 500 });
    }
}
