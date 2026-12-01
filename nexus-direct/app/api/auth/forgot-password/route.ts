import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

const SPRING_BOOT_API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export async function POST(request: NextRequest) {
    try {
        const { email } = await request.json();
        if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 });
        await axios.post(`${SPRING_BOOT_API}/iam/auth/forgot-password`, { email }, { timeout: 30000 });
        return NextResponse.json({ success: true });
    } catch (error: unknown) {
        if (axios.isAxiosError(error)) {
            return NextResponse.json({ error: error.response?.data?.error || 'Request failed' }, { status: error.response?.status || 500 });
        }
        return NextResponse.json({ error: 'Request failed' }, { status: 500 });
    }
}
