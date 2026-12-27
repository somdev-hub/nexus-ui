import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

const SPRING_BOOT_API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

type ApiErrorBody = { error?: string; message?: string; description?: string };

export async function POST(request: NextRequest) {
    try {
        const { email, otp, password } = await request.json();
        if (!email || !otp || !password) return NextResponse.json({ error: 'Email, OTP and new password are required' }, { status: 400 });
        const response = await axios.post(`${SPRING_BOOT_API}/iam/auth/reset-password`, { email, otp, password }, { timeout: 30000 });
        return NextResponse.json({ success: true, message: response.data?.message });
    } catch (error: unknown) {
        if (axios.isAxiosError(error)) {
            const data = error.response?.data as ApiErrorBody | undefined;
            return NextResponse.json(
                { error: data?.error || data?.message || data?.description || 'Reset failed' },
                { status: error.response?.status || 500 }
            );
        }
        return NextResponse.json({ error: 'Reset failed' }, { status: 500 });
    }
}
