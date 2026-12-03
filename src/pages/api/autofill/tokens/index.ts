import type { APIRoute } from "astro";
import {
  errorResponse,
  generateExtensionToken,
  jsonResponse,
  resolveAutofillAuth
} from "../../../../lib/autofill/auth";

export const GET: APIRoute = async ({ request, cookies, locals }) => {
  try {
    const auth = await resolveAutofillAuth({ request, cookies, locals });
    if (!auth || auth.authMethod !== "session") {
      return errorResponse("Unauthorized", 401, request);
    }

    const { data, error } = await auth.supabase
      .from("autofill_api_tokens")
      .select("id, name, token_prefix, last_used_at, revoked_at, created_at")
      .eq("user_id", auth.userId)
      .order("created_at", { ascending: false });

    if (error) {
      return errorResponse(error.message, 500, request);
    }

    return jsonResponse({ tokens: data ?? [] }, 200, request);
  } catch (err: any) {
    return errorResponse(err?.message ?? "Failed to list tokens", 500, request);
  }
};

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  try {
    const auth = await resolveAutofillAuth({ request, cookies, locals });
    if (!auth || auth.authMethod !== "session") {
      return errorResponse("Unauthorized", 401, request);
    }

    const body = (await request.json()) as { name?: string };
    const name = (body.name ?? "").trim() || "Browser Extension";

    const { rawToken, tokenPrefix, tokenHash } = await generateExtensionToken();

    const { data, error } = await auth.supabase
      .from("autofill_api_tokens")
      .insert({
        user_id: auth.userId,
        name,
        token_prefix: tokenPrefix,
        token_hash: tokenHash
      })
      .select("id, name, token_prefix, last_used_at, revoked_at, created_at")
      .single();

    if (error) {
      return errorResponse(error.message, 500, request);
    }

    return jsonResponse({ token: data, rawToken }, 201, request);
  } catch (err: any) {
    return errorResponse(err?.message ?? "Failed to create token", 500, request);
  }
};
