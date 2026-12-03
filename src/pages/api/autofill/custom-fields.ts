import type { APIRoute } from "astro";
import { corsPreflightResponse, errorResponse, jsonResponse, resolveAutofillAuth } from "../../../lib/autofill/auth";
import {
  fetchUserProfile,
  mergeCustomFields,
  sanitizeCustomFields,
  sanitizeProfileUpsert
} from "../../../lib/autofill/server-data";

export const OPTIONS: APIRoute = async ({ request }) => {
  return corsPreflightResponse(request);
};

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  try {
    const auth = await resolveAutofillAuth({ request, cookies, locals });
    if (!auth) {
      return errorResponse("Unauthorized", 401, request);
    }

    const body = (await request.json()) as { fields?: unknown } | Record<string, unknown>;
    const rawList = Array.isArray((body as { fields?: unknown }).fields)
      ? (body as { fields: unknown[] }).fields
      : [body];

    const incoming = sanitizeCustomFields(rawList);
    if (incoming.length === 0) {
      return errorResponse("At least one valid custom field with a label is required", 400, request);
    }

    const { profile } = await fetchUserProfile(auth.supabase, auth.userId);
    const mergedCustomFields = mergeCustomFields(profile.custom_fields ?? [], incoming);

    const upsertPayload = sanitizeProfileUpsert(
      {
        ...profile,
        custom_fields: mergedCustomFields
      },
      auth.userId
    );

    const { data, error } = await auth.supabase
      .from("autofill_profiles")
      .upsert(upsertPayload, { onConflict: "user_id" })
      .select("custom_fields, updated_at")
      .single();

    if (error) {
      return errorResponse(error.message, 500, request);
    }

    return jsonResponse(
      {
        custom_fields: data.custom_fields,
        updated_at: data.updated_at
      },
      200,
      request
    );
  } catch (err: any) {
    return errorResponse(err?.message ?? "Failed to save custom fields", 500, request);
  }
};
