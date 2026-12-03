import type { APIRoute } from "astro";
import { errorResponse, jsonResponse, resolveAutofillAuth } from "../../../../lib/autofill/auth";

export const DELETE: APIRoute = async ({ params, request, cookies, locals }) => {
  try {
    const auth = await resolveAutofillAuth({ request, cookies, locals });
    if (!auth || auth.authMethod !== "session") {
      return errorResponse("Unauthorized", 401, request);
    }

    const { id } = params;
    if (!id) {
      return errorResponse("Token id is required", 400, request);
    }

    const { data, error } = await auth.supabase
      .from("autofill_api_tokens")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", auth.userId)
      .select("id, revoked_at")
      .maybeSingle();

    if (error) {
      return errorResponse(error.message, 500, request);
    }

    if (!data) {
      return errorResponse("Token not found", 404, request);
    }

    return jsonResponse({ token: data }, 200, request);
  } catch (err: any) {
    return errorResponse(err?.message ?? "Failed to revoke token", 500, request);
  }
};
