import crypto from "node:crypto";

export interface TelegramSendResult {
  ok: boolean;
  error?: string;
}

/**
 * Verifies the incoming Cron secret header using constant-time comparison.
 */
export function verifyCronSecret(
  providedHeader: string | null,
  expectedSecret: string | undefined
): boolean {
  if (!expectedSecret || expectedSecret.trim().length < 12 || !providedHeader) {
    return false;
  }

  const normalized = providedHeader.startsWith("Bearer ")
    ? providedHeader.slice(7).trim()
    : providedHeader.trim();

  const a = Buffer.from(normalized, "utf8");
  const b = Buffer.from(expectedSecret.trim(), "utf8");

  if (a.length !== b.length) {
    return false;
  }

  return crypto.timingSafeEqual(a, b);
}

/**
 * Sends a notification message via the Telegram Bot API using the server-only
 * TELEGRAM_BOT_TOKEN environment variable. Never called from client code.
 */
export async function sendTelegramMessage(
  chatId: string,
  text: string
): Promise<TelegramSendResult> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    return {
      ok: false,
      error: "TELEGRAM_BOT_TOKEN is not configured on the server.",
    };
  }

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: true,
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        error: `Telegram API returned HTTP ${response.status}.`,
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Unable to reach Telegram Bot API.",
    };
  }
}
