"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    ArrowRightLeft,
    Check,
    Copy,
    KeyRound,
    Loader2,
    Lock,
    ShieldCheck,
    Trash2,
    TriangleAlert,
    Unlock,
} from "lucide-react";
import { toast } from "sonner";

type Mode = "encrypt" | "decrypt";

function extractResult(data: unknown): string {
    if (typeof data === "string") return data;
    if (data && typeof data === "object") {
        const record = data as Record<string, unknown>;
        const value =
            record.encrypted ??
            record.decrypted ??
            record.payload ??
            record.result;
        if (typeof value === "string") return value;
    }
    return "";
}

export default function EncryptionDecryptionPage() {
    const [encryptInput, setEncryptInput] = useState("");
    const [encryptResult, setEncryptResult] = useState("");
    const [decryptInput, setDecryptInput] = useState("");
    const [decryptResult, setDecryptResult] = useState("");
    const [encryptLoading, setEncryptLoading] = useState(false);
    const [decryptLoading, setDecryptLoading] = useState(false);
    const [encryptError, setEncryptError] = useState("");
    const [decryptError, setDecryptError] = useState("");
    const [copied, setCopied] = useState<Mode | null>(null);

    const copyToClipboard = async (text: string, mode: Mode) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(mode);
            toast.success("Copied to clipboard");
            window.setTimeout(() => {
                setCopied((current) => (current === mode ? null : current));
            }, 2000);
        } catch {
            toast.error("Could not copy to clipboard");
        }
    };

    const handleEncrypt = async () => {
        setEncryptError("");
        setEncryptResult("");
        setEncryptLoading(true);
        try {
            const res = await fetch("/api/encryption-decryption/encrypt", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ payload: encryptInput }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(
                    typeof data === "string"
                        ? data
                        : data.error || "Encryption failed"
                );
            }
            const result = extractResult(data);
            if (!result) {
                throw new Error("No encrypted result returned");
            }
            setEncryptResult(result);
            toast.success("Text encrypted");
        } catch (err) {
            setEncryptError(
                err instanceof Error ? err.message : "Encryption failed"
            );
        } finally {
            setEncryptLoading(false);
        }
    };

    const handleDecrypt = async () => {
        setDecryptError("");
        setDecryptResult("");
        setDecryptLoading(true);
        try {
            const res = await fetch("/api/encryption-decryption/decrypt", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ payload: decryptInput }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(
                    typeof data === "string"
                        ? data
                        : data.error || "Decryption failed"
                );
            }
            const result = extractResult(data);
            if (!result) {
                throw new Error("No decrypted result returned");
            }
            setDecryptResult(result);
            toast.success("Text decrypted");
        } catch (err) {
            setDecryptError(
                err instanceof Error ? err.message : "Decryption failed"
            );
        } finally {
            setDecryptLoading(false);
        }
    };

    const clearEncrypt = () => {
        setEncryptInput("");
        setEncryptResult("");
        setEncryptError("");
    };

    const clearDecrypt = () => {
        setDecryptInput("");
        setDecryptResult("");
        setDecryptError("");
    };

    const useInDecrypt = () => {
        setDecryptInput(encryptResult);
        setDecryptResult("");
        setDecryptError("");
        toast.success("Moved to the decrypt panel");
        document
            .getElementById("decrypt-card")
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
    };

    return (
        <div className="flex flex-col gap-8 p-6">
            {/* Header */}
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-4">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                        <KeyRound className="size-6" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">
                            Encryption / Decryption
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Encrypt plain text or decrypt NexusEncryption
                            payloads using AES-256 GCM.
                        </p>
                    </div>
                </div>
                <Badge
                    variant="secondary"
                    className="w-fit shrink-0 gap-1.5 px-3 py-1 text-xs"
                >
                    <ShieldCheck className="size-3.5" />
                    HR-only tool
                </Badge>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Encrypt */}
                <Card className="overflow-hidden">
                    <CardHeader className="border-b bg-muted/40 px-6 pt-6">
                        <CardTitle className="flex items-center gap-3 text-base">
                            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Lock className="size-4" />
                            </span>
                            Encrypt
                        </CardTitle>
                        <CardDescription>
                            Convert readable text into a secure Base64
                            payload.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 pb-6">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="encrypt-input">Plain text</Label>
                                <span className="text-xs tabular-nums text-muted-foreground">
                                    {encryptInput.length} chars
                                </span>
                            </div>
                            <Textarea
                                id="encrypt-input"
                                value={encryptInput}
                                onChange={(e) => setEncryptInput(e.target.value)}
                                placeholder="Enter the text you want to encrypt..."
                                className="min-h-32 resize-y font-mono text-sm"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                onClick={handleEncrypt}
                                disabled={encryptLoading || !encryptInput.trim()}
                                className="gap-2"
                            >
                                {encryptLoading ? (
                                    <Loader2 className="size-4 animate-spin" />
                                ) : (
                                    <Lock className="size-4" />
                                )}
                                {encryptLoading ? "Encrypting..." : "Encrypt"}
                            </Button>
                            <Button
                                variant="ghost"
                                onClick={clearEncrypt}
                                disabled={!encryptInput && !encryptResult}
                                className="gap-2"
                            >
                                <Trash2 className="size-4" />
                                Clear
                            </Button>
                        </div>

                        {encryptError && (
                            <div
                                role="alert"
                                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
                            >
                                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                                <span>{encryptError}</span>
                            </div>
                        )}

                        {encryptResult && (
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label>Encrypted result</Label>
                                    <span className="text-xs tabular-nums text-muted-foreground">
                                        {encryptResult.length} chars · Base64
                                    </span>
                                </div>
                                <div className="relative">
                                    <Textarea
                                        readOnly
                                        value={encryptResult}
                                        className="min-h-32 resize-y bg-muted/40 pr-12 font-mono text-xs break-all"
                                    />
                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        onClick={() =>
                                            copyToClipboard(encryptResult, "encrypt")
                                        }
                                        aria-label="Copy encrypted text"
                                        className="absolute top-2 right-2"
                                    >
                                        {copied === "encrypt" ? (
                                            <Check className="size-4 text-emerald-600" />
                                        ) : (
                                            <Copy className="size-4" />
                                        )}
                                    </Button>
                                </div>
                                {copied === "encrypt" && (
                                    <p className="text-xs text-emerald-600">
                                        Copied to clipboard
                                    </p>
                                )}
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={useInDecrypt}
                                    className="gap-2"
                                >
                                    <ArrowRightLeft className="size-3.5" />
                                    Use in decrypt
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Decrypt */}
                <Card id="decrypt-card" className="overflow-hidden">
                    <CardHeader className="border-b bg-muted/40 px-6 pt-6">
                        <CardTitle className="flex items-center gap-3 text-base">
                            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Unlock className="size-4" />
                            </span>
                            Decrypt
                        </CardTitle>
                        <CardDescription>
                            Restore a Base64 payload back into readable text.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 pb-6">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="decrypt-input">
                                    Encrypted text (Base64)
                                </Label>
                                <span className="text-xs tabular-nums text-muted-foreground">
                                    {decryptInput.length} chars
                                </span>
                            </div>
                            <Textarea
                                id="decrypt-input"
                                value={decryptInput}
                                onChange={(e) => setDecryptInput(e.target.value)}
                                placeholder="Paste the encrypted Base64 text..."
                                className="min-h-32 resize-y font-mono text-xs break-all"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                onClick={handleDecrypt}
                                disabled={decryptLoading || !decryptInput.trim()}
                                className="gap-2"
                            >
                                {decryptLoading ? (
                                    <Loader2 className="size-4 animate-spin" />
                                ) : (
                                    <Unlock className="size-4" />
                                )}
                                {decryptLoading ? "Decrypting..." : "Decrypt"}
                            </Button>
                            <Button
                                variant="ghost"
                                onClick={clearDecrypt}
                                disabled={!decryptInput && !decryptResult}
                                className="gap-2"
                            >
                                <Trash2 className="size-4" />
                                Clear
                            </Button>
                        </div>

                        {decryptError && (
                            <div
                                role="alert"
                                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
                            >
                                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                                <span>{decryptError}</span>
                            </div>
                        )}

                        {decryptResult && (
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label>Decrypted result</Label>
                                    <span className="text-xs tabular-nums text-muted-foreground">
                                        {decryptResult.length} chars
                                    </span>
                                </div>
                                <div className="relative">
                                    <Textarea
                                        readOnly
                                        value={decryptResult}
                                        className="min-h-32 resize-y bg-muted/40 pr-12 font-mono text-xs break-all"
                                    />
                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        onClick={() =>
                                            copyToClipboard(decryptResult, "decrypt")
                                        }
                                        aria-label="Copy decrypted text"
                                        className="absolute top-2 right-2"
                                    >
                                        {copied === "decrypt" ? (
                                            <Check className="size-4 text-emerald-600" />
                                        ) : (
                                            <Copy className="size-4" />
                                        )}
                                    </Button>
                                </div>
                                {copied === "decrypt" && (
                                    <p className="text-xs text-emerald-600">
                                        Copied to clipboard
                                    </p>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* How it works */}
            <Card className="border-dashed bg-muted/20">
                <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-start">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <ShieldCheck className="size-5" />
                    </div>
                    <div className="space-y-2">
                        <h3 className="text-sm font-semibold">About this tool</h3>
                        <ul className="grid gap-1.5 text-xs text-muted-foreground sm:grid-cols-2">
                            <li className="flex items-center gap-2">
                                <span className="size-1 shrink-0 rounded-full bg-muted-foreground/60" />
                                Uses NexusEncryption (AES-256 GCM) with the platform
                                secret key.
                            </li>
                            <li className="flex items-center gap-2">
                                <span className="size-1 shrink-0 rounded-full bg-muted-foreground/60" />
                                Encrypted output is Base64 (IV + ciphertext + auth
                                tag).
                            </li>
                            <li className="flex items-center gap-2">
                                <span className="size-1 shrink-0 rounded-full bg-muted-foreground/60" />
                                Decryption requires the exact Base64 string produced
                                by encryption.
                            </li>
                            <li className="flex items-center gap-2">
                                <span className="size-1 shrink-0 rounded-full bg-muted-foreground/60" />
                                Powered by IAM
                                <code className="rounded bg-muted px-1 py-0.5 text-[11px] break-all">
                                    /iam/encryption-decryption
                                </code>
                            </li>
                        </ul>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
