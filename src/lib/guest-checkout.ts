import crypto from "crypto";
import { cookies } from "next/headers";

const GUEST_ORDERS_COOKIE = "jmc_guest_orders";
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function getSecret(): string {
  return (
    process.env.GUEST_CHECKOUT_SECRET ||
    process.env.PAYFAST_PASSPHRASE ||
    process.env.CLERK_SECRET_KEY ||
    process.env.SIGNING_SECRET ||
    "joumasecars-guest-order-hmac-fallback"
  );
}

function signOrderId(orderId: string, exp: number): string {
  const payload = `${orderId}.${exp}`;
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [orderId, expStr, sig] = parts;
    const exp = Number(expStr);
    if (!orderId || !Number.isFinite(exp) || Date.now() > exp) return null;

    const expectedSig = crypto
      .createHmac("sha256", getSecret())
      .update(`${orderId}.${expStr}`)
      .digest("hex");

    const sigBuf = Buffer.from(sig, "hex");
    const expectedBuf = Buffer.from(expectedSig, "hex");
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

    return orderId;
  } catch {
    return null;
  }
}

export function createGuestOrderCookieValue(
  existingCookieValue: string | undefined,
  newOrderId: string
): string {
  let tokens: string[] = [];
  if (existingCookieValue) {
    try {
      const parsed = JSON.parse(existingCookieValue);
      if (Array.isArray(parsed)) {
        tokens = parsed.filter(
          (t) => typeof t === "string" && verifyToken(t) !== null
        );
      }
    } catch {
      tokens = [];
    }
  }

  const newToken = signOrderId(newOrderId, Date.now() + TOKEN_TTL_MS);
  tokens.unshift(newToken);
  // Keep at most 10 recent guest orders in cookie
  return JSON.stringify(tokens.slice(0, 10));
}

export async function isGuestAuthorizedForOrder(
  orderId: string
): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(GUEST_ORDERS_COOKIE)?.value;
    if (!raw) return false;

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return false;

    return parsed.some((token) => verifyToken(token) === orderId);
  } catch {
    return false;
  }
}

export { GUEST_ORDERS_COOKIE };

// Simple in-memory IP rate limiter for guest checkout creation
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export function checkGuestCheckoutRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSeconds?: number;
} {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000; // 10 minutes
  const maxRequests = 12;

  const entry = rateLimitStore.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  if (entry.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
    };
  }

  entry.count += 1;
  return { allowed: true };
}
