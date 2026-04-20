import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const threadId = searchParams.get("threadId");

    if (!threadId) {
      return NextResponse.json(
        { ok: false, error: "Missing threadId" },
        { status: 400 }
      );
    }

    const thread = await prisma.thread.findUnique({
      where: { id: threadId },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!thread) {
      return NextResponse.json(
        { ok: false, error: "Thread not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      messages: thread.messages,
    });
  } catch (err) {
    console.error("Messaging GET API Error:", err);
    return NextResponse.json(
      { ok: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { threadId, content, sender } = body;

    if (!threadId) {
      return NextResponse.json(
        { ok: false, error: "threadId is required" },
        { status: 400 }
      );
    }

    if (!content || !content.trim()) {
      return NextResponse.json(
        { ok: false, error: "content is required" },
        { status: 400 }
      );
    }

    if (!sender) {
      return NextResponse.json(
        { ok: false, error: "sender is required" },
        { status: 400 }
      );
    }

    const thread = await prisma.thread.findUnique({
      where: { id: threadId },
    });

    if (!thread) {
      return NextResponse.json(
        { ok: false, error: "Thread not found" },
        { status: 404 }
      );
    }

    const message = await prisma.message.create({
      data: {
        threadId,
        content: content.trim(),
        sender,
      },
    });

    return NextResponse.json({
      ok: true,
      message,
    });
  } catch (err) {
    console.error("Messaging POST API Error:", err);
    return NextResponse.json(
      { ok: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}