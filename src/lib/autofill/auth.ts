import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "../supabase-server";
import { SUPABASE_SERVICE_ROLE_KEY as serviceRoleKey } from 'astro:env/server';
import { PUBLIC_SUPABASE_URL as supabaseUrl } from 'astro:env/client';

export interface AuthContextResult {
  userId: string;
  authMethod: "token" | "session";
  supabase: SupabaseClient;
}


export function createSupabaseAdminClient(): SupabaseClient {
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Missing PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY for server token verification");
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

export async function hashToken(rawToken: string): Promise<string> {
  const bytes = new TextEncoder().encode(rawToken);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export async function generateExtensionToken(): Promise<{
  rawToken: string;
  tokenPrefix: string;
  tokenHash: string;
}> {
  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);
  const rawToken = `raf_${toBase64Url(randomBytes)}`;
  const tokenPrefix = rawToken.slice(0, 12);
  const tokenHash = await hashToken(rawToken);
  return { rawToken, tokenPrefix, tokenHash };
}

export async function resolveAutofillAuth(context: {
  request: Request;
  cookies: any;
  locals?: App.Locals;
}): Promise<AuthContextResult | null> {
  const authHeader = context.request.headers.get("Authorization");
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    const rawToken = authHeader.slice(7).trim();
    if (!rawToken.startsWith("raf_") || rawToken.length < 16) {
      return null;
    }

    const admin = createSupabaseAdminClient();
    const tokenHash = await hashToken(rawToken);
    const { data: tokenRow, error } = await admin
      .from("autofill_api_tokens")
      .select("id, user_id, revoked_at")
      .eq("token_hash", tokenHash)
      .is("revoked_at", null)
      .maybeSingle();

    if (error || !tokenRow) {
      return null;
    }

    await admin
      .from("autofill_api_tokens")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", tokenRow.id);

    return {
      userId: tokenRow.user_id,
      authMethod: "token",
      supabase: admin
    };
  }

  const supabase = createSupabaseServerClient({ request: context.request, cookies: context.cookies });
  const {
    data: { user },
    error
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return {
    userId: user.id,
    authMethod: "session",
    supabase
  };
}

function resolveAllowedOrigin(request: Request): string | null {
  const origin = request.headers.get("Origin");
  if (!origin) return null;

  if (
    origin.startsWith("chrome-extension://") ||
    origin.startsWith("moz-extension://") ||
    origin.startsWith("safari-web-extension://")
  ) {
    return origin;
  }

  try {
    const requestOrigin = new URL(request.url).origin;
    if (origin === requestOrigin) return origin;

    const parsedOrigin = new URL(origin);
    if (parsedOrigin.hostname === "localhost" || parsedOrigin.hostname === "127.0.0.1") {
      return origin;
    }
  } catch {
    return null;
  }

  return null;
}

export function buildCorsHeaders(request: Request): Record<string, string> {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    Vary: "Origin"
  };

  const allowedOrigin = resolveAllowedOrigin(request);
  if (allowedOrigin) {
    headers["Access-Control-Allow-Origin"] = allowedOrigin;
  }

  return headers;
}

export function corsPreflightResponse(request: Request): Response {
  return new Response(null, {
    status: 204,
    headers: buildCorsHeaders(request)
  });
}

export function jsonResponse(data: unknown, status: number, request: Request): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...buildCorsHeaders(request)
    }
  });
}

export function errorResponse(message: string, status: number, request: Request): Response {
  return jsonResponse({ error: message }, status, request);
}
