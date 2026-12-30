import { lookup } from "node:dns/promises";
import net from "node:net";

export interface DnsLookupRecord {
  address: string;
  family: number;
}

export type DnsLookupFn = (hostname: string) => Promise<DnsLookupRecord[]>;

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
  "metadata.goog",
]);

const BLOCKED_HOSTNAME_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".localdomain",
  ".home.arpa",
];

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const num = Number(part);
    if (num < 0 || num > 255) return null;
    value = (value << 8) | num;
  }
  return value >>> 0;
}

function isBlockedIpv4(ip: string): boolean {
  const num = ipv4ToInt(ip);
  if (num === null) return true;

  const first = (num >>> 24) & 0xff;
  const second = (num >>> 16) & 0xff;
  const third = (num >>> 8) & 0xff;

  // 0.0.0.0/8 (current network)
  if (first === 0) return true;
  // 10.0.0.0/8 (private)
  if (first === 10) return true;
  // 100.64.0.0/10 (CGNAT)
  if (first === 100 && second >= 64 && second <= 127) return true;
  // 127.0.0.0/8 (loopback)
  if (first === 127) return true;
  // 169.254.0.0/16 (link-local / cloud metadata)
  if (first === 169 && second === 254) return true;
  // 172.16.0.0/12 (private)
  if (first === 172 && second >= 16 && second <= 31) return true;
  // 192.0.0.0/24 (IETF protocol assignments)
  if (first === 192 && second === 0 && third === 0) return true;
  // 192.0.2.0/24 (TEST-NET-1)
  if (first === 192 && second === 0 && third === 2) return true;
  // 192.168.0.0/16 (private)
  if (first === 192 && second === 168) return true;
  // 198.18.0.0/15 (benchmarking)
  if (first === 198 && (second === 18 || second === 19)) return true;
  // 198.51.100.0/24 (TEST-NET-2) & 203.0.113.0/24 (TEST-NET-3)
  if (first === 198 && second === 51 && third === 100) return true;
  if (first === 203 && second === 0 && third === 113) return true;
  // 224.0.0.0/4 (multicast) and 240.0.0.0/4 (reserved/broadcast)
  if (first >= 224) return true;

  return false;
}

function isBlockedIpv6(rawIp: string): boolean {
  const withoutZone = rawIp.split("%")[0]?.toLowerCase() ?? "";
  if (!withoutZone) return true;

  // Unspecified :: or Loopback ::1
  if (withoutZone === "::" || withoutZone === "::1" || withoutZone === "0:0:0:0:0:0:0:1") {
    return true;
  }

  // IPv4-mapped IPv6 in dotted form ::ffff:127.0.0.1
  const dottedMapped = withoutZone.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (dottedMapped?.[1]) {
    return isBlockedIpv4(dottedMapped[1]);
  }

  // IPv4-mapped IPv6 in hex form ::ffff:7f00:1 or ::ffff:7f00:0001
  const hexMapped = withoutZone.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hexMapped?.[1] && hexMapped[2]) {
    const high = Number.parseInt(hexMapped[1], 16);
    const low = Number.parseInt(hexMapped[2], 16);
    const ipv4 = `${(high >> 8) & 0xff}.${high & 0xff}.${(low >> 8) & 0xff}.${low & 0xff}`;
    return isBlockedIpv4(ipv4);
  }

  // Expand first hextet to check ULA (fc00::/7), link-local (fe80::/10), multicast (ff00::/8)
  const firstSegment = withoutZone.split(":")[0] ?? "";
  if (firstSegment) {
    const firstHextet = Number.parseInt(firstSegment, 16);
    if (Number.isNaN(firstHextet)) return true;
    // fc00::/7 -> 0xfc00..0xfdff
    if ((firstHextet & 0xfe00) === 0xfc00) return true;
    // fe80::/10 -> 0xfe80..0xfebf
    if ((firstHextet & 0xffc0) === 0xfe80) return true;
    // ff00::/8 -> multicast
    if ((firstHextet & 0xff00) === 0xff00) return true;
  }

  return false;
}

/**
 * Returns true if an IPv4 or IPv6 address belongs to a private, loopback,
 * link-local, multicast, or reserved range that must never be fetched by SSRF.
 */
export function isPrivateOrLocalIp(rawIp: string): boolean {
  const cleaned = rawIp.trim().replace(/^\[|\]$/g, "");
  const version = net.isIP(cleaned);
  if (version === 4) {
    return isBlockedIpv4(cleaned);
  }
  if (version === 6) {
    return isBlockedIpv6(cleaned);
  }
  return true;
}

export type UrlValidationResult = { ok: true; url: URL } | { ok: false; error: string };

/**
 * Synchronously validates URL syntax, http/https scheme, standard port,
 * and rejects local hostnames or private literal IPs.
 */
export function validateExternalHttpUrl(rawUrl: string): UrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) {
    return { ok: false, error: "URL must be between 1 and 2048 characters." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "Invalid URL format." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "Only http:// and https:// URLs are allowed." };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: "URLs containing embedded credentials are not allowed." };
  }

  if (parsed.port !== "" && parsed.port !== "80" && parsed.port !== "443") {
    return { ok: false, error: "Only standard HTTP (80) and HTTPS (443) ports are allowed." };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, "");
  if (!hostname) {
    return { ok: false, error: "URL is missing a valid hostname." };
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    BLOCKED_HOSTNAME_SUFFIXES.some((suffix) => hostname.endsWith(suffix))
  ) {
    return { ok: false, error: "Local and internal hostnames are blocked." };
  }

  const unbracketed = hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(unbracketed) !== 0) {
    if (isPrivateOrLocalIp(unbracketed)) {
      return { ok: false, error: "Private, loopback, and local IP addresses are blocked." };
    }
    return { ok: true, url: parsed };
  }

  // Require a public-looking FQDN with at least one dot (blocks single-label intranet hosts).
  if (!hostname.includes(".")) {
    return { ok: false, error: "Single-label internal hostnames are blocked." };
  }

  return { ok: true, url: parsed };
}

const defaultLookup: DnsLookupFn = async (hostname: string) => {
  return lookup(hostname, { all: true });
};

/**
 * Validates a URL and resolves its DNS records to ensure none point to private/local IPs.
 */
export async function assertSafeExternalUrl(
  rawUrl: string,
  lookupFn: DnsLookupFn = defaultLookup
): Promise<UrlValidationResult> {
  const syncCheck = validateExternalHttpUrl(rawUrl);
  if (!syncCheck.ok) {
    return syncCheck;
  }

  const unbracketed = syncCheck.url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(unbracketed) !== 0) {
    return syncCheck;
  }

  try {
    const records = await lookupFn(unbracketed);
    if (!records || records.length === 0) {
      return { ok: false, error: "Hostname did not resolve to any IP address." };
    }

    for (const record of records) {
      if (isPrivateOrLocalIp(record.address)) {
        return {
          ok: false,
          error: "Resolved IP address is in a blocked private or local range.",
        };
      }
    }

    return syncCheck;
  } catch {
    return { ok: false, error: "Unable to resolve target hostname." };
  }
}
