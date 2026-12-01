'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';

export default function ForgetPasswordPage() {
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [password, setPassword] = useState('');
    const [step, setStep] = useState<'email' | 'reset'>('email');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const requestOtp = async () => {
        setError(''); setMessage(''); setLoading(true);
        try {
            const res = await fetch('/api/auth/forgot-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(json.error || 'Request failed');
            setStep('reset');
            setMessage('OTP sent to your email.');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Request failed');
        } finally { setLoading(false); }
    };

    const reset = async () => {
        setError(''); setMessage(''); setLoading(true);
        try {
            const res = await fetch('/api/auth/reset-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, otp, password }) });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(json.error || 'Reset failed');
            setMessage('Password reset successful. You can now log in.');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Reset failed');
        } finally { setLoading(false); }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-50">
            <Card className="w-full max-w-md p-6">
                <h1 className="text-2xl font-bold mb-4">Forgot Password</h1>
                {error && <div className="text-red-600 text-sm mb-2">{error}</div>}
                {message && <div className="text-green-600 text-sm mb-2">{message}</div>}
                {step === 'email' ? (
                    <div className="space-y-3">
                        <Input type="email" placeholder="m@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                        <Button onClick={requestOtp} disabled={loading} className="w-full">{loading ? 'Sending...' : 'Send OTP'}</Button>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <Input placeholder="OTP" value={otp} onChange={(e) => setOtp(e.target.value)} />
                        <Input type="password" placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} />
                        <Button onClick={reset} disabled={loading} className="w-full">{loading ? 'Resetting...' : 'Reset Password'}</Button>
                    </div>
                )}
            </Card>
        </div>
    );
}
