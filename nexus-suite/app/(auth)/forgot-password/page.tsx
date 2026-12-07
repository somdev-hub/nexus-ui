'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    Eye,
    EyeOff,
    KeyRound,
    Loader2,
    Lock,
    Mail,
    RefreshCw,
    ShieldCheck,
    Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

const RESEND_COOLDOWN_SECONDS = 30;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Step = 'email' | 'select' | 'reset' | 'done';

type AccountCandidate = {
    id: number;
    fullName: string;
    email: string;
};

export default function ForgotPasswordPage() {
    const router = useRouter();
    const [step, setStep] = useState<Step>('email');
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [candidates, setCandidates] = useState<AccountCandidate[]>([]);
    const [selectedUserId, setSelectedUserId] = useState('');

    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
        return () => clearTimeout(timer);
    }, [cooldown]);

    const sendOtp = async (isResend = false) => {
        setError('');
        setInfo('');
        const trimmedEmail = email.trim();
        if (!EMAIL_PATTERN.test(trimmedEmail)) {
            setError('Please enter a valid email address.');
            return;
        }

        if (isResend) setResending(true);
        else setLoading(true);

        try {
            const res = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: trimmedEmail,
                    userId: selectedUserId ? Number(selectedUserId) : undefined,
                }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(
                    json.error ||
                        json.message ||
                        'Request failed. Please try again.'
                );
            }

            setEmail(trimmedEmail);

            if (
                json.requiresSelection &&
                Array.isArray(json.candidates) &&
                json.candidates.length > 0
            ) {
                setCandidates(json.candidates as AccountCandidate[]);
                setSelectedUserId('');
                setStep('select');
                setInfo(
                    json.message ||
                        'Multiple accounts use this email. Please choose the account to reset.'
                );
                return;
            }

            setCandidates([]);
            setStep('reset');
            setInfo(
                isResend
                    ? 'A new one-time code has been sent to the email address on file.'
                    : 'We sent a 6-digit code to the email address on file.'
            );
            setCooldown(RESEND_COOLDOWN_SECONDS);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Request failed. Please try again.'
            );
        } finally {
            if (isResend) setResending(false);
            else setLoading(false);
        }
    };

    const continueWithAccount = async () => {
        setError('');
        setInfo('');
        if (!selectedUserId) {
            setError('Please select the account you want to reset.');
            return;
        }

        setLoading(true);
        try {
            const res = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, userId: Number(selectedUserId) }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(
                    json.error ||
                        json.message ||
                        'Request failed. Please try again.'
                );
            }
            if (json.requiresSelection) {
                setCandidates((json.candidates as AccountCandidate[]) ?? []);
                setError('Please select the account you want to reset.');
                return;
            }
            setStep('reset');
            setInfo('We sent a 6-digit code to the email address on file.');
            setCooldown(RESEND_COOLDOWN_SECONDS);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Request failed. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    const resetPassword = async () => {
        setError('');
        setInfo('');

        if (!/^\d{6}$/.test(otp.trim())) {
            setError('Enter the 6-digit code from your email.');
            return;
        }
        if (password.length < 8) {
            setError('Your new password must be at least 8 characters.');
            return;
        }
        if (password !== confirmPassword) {
            setError('The passwords do not match.');
            return;
        }

        setLoading(true);
        try {
            const res = await fetch('/api/auth/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, otp: otp.trim(), password }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(
                    json.error ||
                        json.message ||
                        'Reset failed. Please try again.'
                );
            }
            setStep('done');
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Reset failed. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    const goBackToEmail = () => {
        setStep('email');
        setOtp('');
        setPassword('');
        setConfirmPassword('');
        setError('');
        setInfo('');
        setCooldown(0);
        setCandidates([]);
        setSelectedUserId('');
    };

    const needsSelection = candidates.length > 1;
    const verifyStepNumber = needsSelection ? '3.' : '2.';

    const title =
        step === 'email'
            ? 'Forgot your password?'
            : step === 'select'
              ? 'Choose your account'
              : step === 'reset'
                ? 'Check your email'
                : 'Password updated';
    const description =
        step === 'email'
            ? "Enter the email linked to your account. We'll send a 6-digit code to the email address on file."
            : step === 'select'
              ? `Several accounts use ${email}. Select the one you want to reset.`
              : step === 'reset'
                ? `We sent a code for ${email} to the email address on file.`
                : 'Your password has been reset. You can now sign in with your new password.';

    return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10">
            <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />

            <Card className="relative w-full max-w-md border-slate-200/70 shadow-xl p-4 gap-2">
                <CardHeader className="space-y-2 pb-4 p-0">
                    <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        {step === 'done' ? (
                            <ShieldCheck className="h-6 w-6" />
                        ) : step === 'select' ? (
                            <Users className="h-6 w-6" />
                        ) : step === 'reset' ? (
                            <KeyRound className="h-6 w-6" />
                        ) : (
                            <Mail className="h-6 w-6" />
                        )}
                    </div>
                    <CardTitle className="text-2xl">{title}</CardTitle>
                    <p className="text-sm text-muted-foreground">
                        {description}
                    </p>
                </CardHeader>

                <CardContent className="space-y-4 p-0">
                    {step !== 'done' && (
                        <div className="flex items-center gap-2 text-xs font-medium">
                            <span
                                className={
                                    step === 'email'
                                        ? 'text-primary'
                                        : 'text-muted-foreground'
                                }
                            >
                                1. Email
                            </span>
                            <span className="h-px flex-1 bg-border" />
                            {needsSelection && (
                                <>
                                    <span
                                        className={
                                            step === 'select'
                                                ? 'text-primary'
                                                : 'text-muted-foreground'
                                        }
                                    >
                                        2. Account
                                    </span>
                                    <span className="h-px flex-1 bg-border" />
                                </>
                            )}
                            <span
                                className={
                                    step === 'reset'
                                        ? 'text-primary'
                                        : 'text-muted-foreground'
                                }
                            >
                                {verifyStepNumber} Verify
                            </span>
                        </div>
                    )}

                    {error && (
                        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {info && !error && (
                        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                            <span>{info}</span>
                        </div>
                    )}

                    {step === 'email' && (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="email">Email address</Label>
                                <div className="relative">
                                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        id="email"
                                        type="email"
                                        autoComplete="email"
                                        placeholder="you@company.com"
                                        className="pl-9"
                                        value={email}
                                        onChange={(event) =>
                                            setEmail(event.target.value)
                                        }
                                        onKeyDown={(event) => {
                                            if (event.key === 'Enter')
                                                void sendOtp();
                                        }}
                                        disabled={loading}
                                    />
                                </div>
                            </div>

                            <Button
                                className="w-full"
                                onClick={() => void sendOtp()}
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Sending code...
                                    </>
                                ) : (
                                    'Send code'
                                )}
                            </Button>

                            <div className="text-center text-sm">
                                <Link
                                    href="/login"
                                    className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    Back to sign in
                                </Link>
                            </div>
                        </div>
                    )}

                    {step === 'select' && (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="account">Account</Label>
                                <Select
                                    value={selectedUserId}
                                    onValueChange={(value) =>
                                        setSelectedUserId(value ?? '')
                                    }
                                    disabled={loading}
                                >
                                    <SelectTrigger
                                        id="account"
                                        className="w-full"
                                    >
                                        <SelectValue placeholder="Select an account" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {candidates.map((candidate) => (
                                            <SelectItem
                                                key={candidate.id}
                                                value={String(candidate.id)}
                                            >
                                                {candidate.fullName}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <p className="text-xs text-muted-foreground">
                                    Email: {email}
                                </p>
                            </div>

                            <Button
                                className="w-full"
                                onClick={() => void continueWithAccount()}
                                disabled={loading || !selectedUserId}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Sending code...
                                    </>
                                ) : (
                                    'Continue'
                                )}
                            </Button>

                            <div className="text-center text-sm">
                                <button
                                    type="button"
                                    onClick={goBackToEmail}
                                    className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    Use a different email
                                </button>
                            </div>
                        </div>
                    )}

                    {step === 'reset' && (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="otp">One-time code</Label>
                                <Input
                                    id="otp"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={6}
                                    placeholder="123456"
                                    className="text-center text-lg tracking-[0.5em]"
                                    value={otp}
                                    onChange={(event) =>
                                        setOtp(
                                            event.target.value
                                                .replace(/\D/g, '')
                                                .slice(0, 6)
                                        )
                                    }
                                    disabled={loading}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="password">New password</Label>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        id="password"
                                        type={
                                            showPassword ? 'text' : 'password'
                                        }
                                        autoComplete="new-password"
                                        placeholder="At least 8 characters"
                                        className="pl-9 pr-10"
                                        value={password}
                                        onChange={(event) =>
                                            setPassword(event.target.value)
                                        }
                                        disabled={loading}
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPassword((value) => !value)
                                        }
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                                        aria-label={
                                            showPassword
                                                ? 'Hide password'
                                                : 'Show password'
                                        }
                                    >
                                        {showPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="confirmPassword">
                                    Confirm new password
                                </Label>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        id="confirmPassword"
                                        type={
                                            showConfirmPassword
                                                ? 'text'
                                                : 'password'
                                        }
                                        autoComplete="new-password"
                                        placeholder="Re-enter your password"
                                        className="pl-9 pr-10"
                                        value={confirmPassword}
                                        onChange={(event) =>
                                            setConfirmPassword(
                                                event.target.value
                                            )
                                        }
                                        disabled={loading}
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowConfirmPassword(
                                                (value) => !value
                                            )
                                        }
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                                        aria-label={
                                            showConfirmPassword
                                                ? 'Hide password'
                                                : 'Show password'
                                        }
                                    >
                                        {showConfirmPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <Button
                                className="w-full"
                                onClick={() => void resetPassword()}
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Resetting...
                                    </>
                                ) : (
                                    'Reset password'
                                )}
                            </Button>

                            <div className="flex flex-col items-center gap-2 text-sm">
                                <div className="flex items-center gap-1 text-muted-foreground">
                                    <span>Didn&apos;t get the code?</span>
                                    <button
                                        type="button"
                                        onClick={() => void sendOtp(true)}
                                        disabled={resending || cooldown > 0}
                                        className="inline-flex items-center gap-1 font-medium text-primary transition-colors hover:underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-60"
                                    >
                                        {resending ? (
                                            <>
                                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                Sending...
                                            </>
                                        ) : cooldown > 0 ? (
                                            `Resend in ${cooldown}s`
                                        ) : (
                                            <>
                                                <RefreshCw className="h-3.5 w-3.5" />
                                                Resend code
                                            </>
                                        )}
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    onClick={goBackToEmail}
                                    className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    Use a different email
                                </button>
                            </div>
                        </div>
                    )}

                    {step === 'done' && (
                        <div className="space-y-4">
                            <div className="flex flex-col items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                                <CheckCircle2 className="h-10 w-10 text-emerald-600" />
                                <p className="text-sm text-emerald-800">
                                    Your password has been reset successfully.
                                </p>
                            </div>
                            <Button
                                className="w-full"
                                onClick={() => router.push('/login')}
                            >
                                Back to sign in
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
