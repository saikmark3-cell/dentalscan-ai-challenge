"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Send, MessageSquare, Circle } from "lucide-react";

type Message = {
  id: string;
  threadId: string;
  content: string;
  sender: string;
  createdAt: string;
  pending?: boolean;
  failed?: boolean;
};

type MessageSidebarProps = {
  threadId: string;
};

export default function MessageSidebar({ threadId }: MessageSidebarProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    async function loadMessages() {
      try {
        setLoading(true);
        setError("");

        const res = await fetch(`/api/messaging?threadId=${threadId}`);
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Failed to load messages");
        }

        setMessages(data.messages || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load messages");
      } finally {
        setLoading(false);
      }
    }

    if (threadId) {
      loadMessages();
    }
  }, [threadId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const canSend = useMemo(() => content.trim().length > 0 && !sending, [content, sending]);

  async function handleSend() {
    const trimmed = content.trim();
    if (!trimmed) return;

    setError("");
    setSending(true);

    const optimisticMessage: Message = {
      id: `temp-${Date.now()}`,
      threadId,
      content: trimmed,
      sender: "patient",
      createdAt: new Date().toISOString(),
      pending: true,
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    setContent("");

    try {
      const res = await fetch("/api/messaging", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          threadId,
          content: trimmed,
          sender: "patient",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to send message");
      }

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === optimisticMessage.id
            ? { ...data.message, pending: false, failed: false }
            : msg
        )
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to send message";

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === optimisticMessage.id
            ? { ...msg, pending: false, failed: true }
            : msg
        )
      );

      setError(message);
    } finally {
      setSending(false);
    }
  }

  function formatTime(value: string) {
    const date = new Date(value);
    return date.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  return (
    <div className="flex h-screen flex-col bg-black text-white">
      <div className="border-b border-zinc-800 px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-blue-500/10 p-2">
            <MessageSquare className="h-5 w-5 text-blue-400" />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-white">Clinic Messages</h2>
            <p className="text-xs text-zinc-400">Quick-message sidebar</p>

            <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-300">
              <Circle className="h-2.5 w-2.5 fill-green-400 text-green-400" />
              Clinic channel active
            </div>
          </div>
        </div>
      </div>

      <div className="border-b border-zinc-900 px-4 py-3">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-500">
          Recent Messages
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {loading ? (
          <div className="text-sm text-zinc-400">Loading conversation...</div>
        ) : messages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950 p-5 text-sm text-zinc-400">
            No messages yet. Start the conversation with the clinic after completing the scan.
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((message, index) => {
              const isPatient = message.sender.toLowerCase() === "patient";
              const showDateDivider = index === 0;

              return (
                <div key={message.id}>
                  {showDateDivider ? (
                    <div className="mb-3 flex items-center justify-center">
                      <span className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-[11px] text-zinc-400">
                        Today
                      </span>
                    </div>
                  ) : null}

                  <div className={`flex ${isPatient ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                        isPatient
                          ? "bg-blue-600 text-white"
                          : "border border-zinc-800 bg-zinc-900 text-zinc-100"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{message.content}</p>

                      <div className="mt-2 flex items-center justify-between gap-3 text-[11px] opacity-80">
                        <span className="capitalize">{message.sender}</span>
                        <span>
                          {message.pending
                            ? "Sending..."
                            : message.failed
                            ? "Failed"
                            : formatTime(message.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="border-t border-zinc-800 bg-zinc-950 p-4">
        {error ? (
          <div className="mb-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        ) : null}

        <div className="flex items-end gap-3">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Message your clinic..."
            rows={3}
            className="min-h-[88px] flex-1 resize-none rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-blue-500"
          />

          <button
            onClick={handleSend}
            disabled={!canSend}
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}