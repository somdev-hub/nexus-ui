'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import Link from 'next/link';

const emailSchema = z.object({
    email: z.string().email('Please enter a valid email address'),
});

const resetSchema = z
    .object({
        otp: z.string().min(4, 'Enter the OTP sent to your email'),
        password: z.string().min(8, 'Password must be at least 8 characters'),
        confirmPassword: z.string().min(8, 'Confirm your password'),
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: 'Passwords do not match',
        path: ['confirmPassword'],
    });

type EmailFormData = z.infer<typeof emailSchema>;
type ResetFormData = z.infer<typeof resetSchema>;

export default function ForgotPasswordPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [step, setStep] = useState<'email' | 'reset'>('email');
    const [email, setEmail] = useState('');

    const emailForm = useForm<EmailFormData>({
        resolver: zodResolver(emailSchema),
        defaultValues: { email: '' },
    });

    const resetForm = useForm<ResetFormData>({
        resolver: zodResolver(resetSchema),
        defaultValues: { otp: '', password: '', confirmPassword: '' },
    });

    const onEmailSubmit = async (data: EmailFormData) => {
        setError('');
        setIsLoading(true);
        try {
            const res = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: data.email }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(json.error || 'Request failed. Please try again.');
            }
            setEmail(data.email);
            setStep('reset');
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Request failed. Please try again.'
            );
        } finally {
            setIsLoading(false);
        }
    };

    const onResetSubmit = async (data: ResetFormData) => {
        setError('');
        setIsLoading(true);
        try {
            const res = await fetch('/api/auth/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email,
                    otp: data.otp,
                    password: data.password,
                }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(json.error || 'Reset failed. Please try again.');
            }
            setSuccess(true);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Reset failed. Please try again.'
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-background">
            <Card className="w-full max-w-md p-4 gap-2">
                <CardHeader className="p-0">
                    <CardTitle className="text-2xl">Forgot Password</CardTitle>
                    <CardDescription>
                        {step === 'email'
                            ? 'Enter your email to receive a one-time password'
                            : 'Enter the OTP and your new password'}
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    {success ? (
                        <div className="space-y-4">
                            <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded text-sm">
                                Your password has been reset successfully.
                            </div>
                            <Button
                                variant="outline"
                                className="w-full"
                                onClick={() => router.push('/login')}
                            >
                                Back to Login
                            </Button>
                        </div>
                    ) : step === 'email' ? (
                        <Form {...emailForm}>
                            <form
                                onSubmit={emailForm.handleSubmit(onEmailSubmit)}
                                className="space-y-4"
                            >
                                {error && (
                                    <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
                                        {error}
                                    </div>
                                )}
                                <FormField
                                    control={emailForm.control}
                                    name="email"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Email</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="email"
                                                    placeholder="m@example.com"
                                                    disabled={isLoading}
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <Button
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full"
                                >
                                    {isLoading ? 'Sending...' : 'Send OTP'}
                                </Button>
                                <div className="text-center text-sm">
                                    <Link
                                        href="/login"
                                        className="text-primary hover:underline"
                                    >
                                        Back to Login
                                    </Link>
                                </div>
                            </form>
                        </Form>
                    ) : (
                        <Form {...resetForm}>
                            <form
                                onSubmit={resetForm.handleSubmit(onResetSubmit)}
                                className="space-y-4"
                            >
                                {error && (
                                    <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
                                        {error}
                                    </div>
                                )}
                                <div className="text-sm text-muted-foreground">
                                    OTP sent to {email}
                                </div>
                                <FormField
                                    control={resetForm.control}
                                    name="otp"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>OTP</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="text"
                                                    placeholder="123456"
                                                    disabled={isLoading}
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={resetForm.control}
                                    name="password"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>New Password</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="password"
                                                    disabled={isLoading}
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={resetForm.control}
                                    name="confirmPassword"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Confirm Password</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="password"
                                                    disabled={isLoading}
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <Button
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full"
                                >
                                    {isLoading ? 'Resetting...' : 'Reset Password'}
                                </Button>
                                <div className="text-center text-sm">
                                    <button
                                        type="button"
                                        className="text-primary hover:underline"
                                        onClick={() => setStep('email')}
                                    >
                                        Back
                                    </button>
                                </div>
                            </form>
                        </Form>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
