import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

const SPRING_BOOT_API =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

function getErrorMessage(data: unknown, fallback: string): string {
  if (typeof data === "string" && data.trim()) {
    return data;
  }
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    const message = record.error ?? record.message;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }
  return fallback;
}

export async function POST(request: NextRequest) {
  try {
    const { payload } = await request.json();
    if (!payload || typeof payload !== "string") {
      return NextResponse.json(
        { error: "Payload with a non-empty 'payload' field is required" },
        { status: 400 }
      );
    }
    const response = await axios.post(
      `${SPRING_BOOT_API}/iam/encryption-decryption/decrypt`,
      { payload },
      { timeout: 30000 }
    );
    return NextResponse.json(response.data);
  } catch (error: unknown) {
    console.error("[HR DECRYPT] Error:", error);
    if (axios.isAxiosError(error)) {
      return NextResponse.json(
        { error: getErrorMessage(error.response?.data, "Decryption failed") },
        { status: error.response?.status || 500 }
      );
    }
    return NextResponse.json({ error: "Decryption failed" }, { status: 500 });
  }
}
