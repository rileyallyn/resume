import type { APIRoute } from "astro";
import { corsPreflightResponse, errorResponse, jsonResponse, resolveAutofillAuth } from "../../../lib/autofill/auth";
import {
  fetchResumeFull,
  fetchResumesList,
  fetchUserProfile,
  sanitizeProfileUpsert
} from "../../../lib/autofill/server-data";

export const OPTIONS: APIRoute = async ({ request }) => {
  return corsPreflightResponse(request);
};

export const GET: APIRoute = async ({ request, cookies, locals, url }) => {
  try {
    const auth = await resolveAutofillAuth({ request, cookies, locals });
    if (!auth) {
      return errorResponse("Unauthorized", 401, request);
    }

    const [{ profile, persisted }, resumes] = await Promise.all([
      fetchUserProfile(auth.supabase, auth.userId),
      fetchResumesList(auth.supabase)
    ]);

    const requestedBranch = url.searchParams.get("branch");
    const requestedResumeId = url.searchParams.get("resumeId");

    const resume = await fetchResumeFull(auth.supabase, {
      id: requestedResumeId || (!requestedBranch ? profile.default_resume_id : null),
      slug: requestedBranch
    });

    return jsonResponse(
      {
        profile,
        persisted,
        resume,
        resumes
      },
      200,
      request
    );
  } catch (err: any) {
    return errorResponse(err?.message ?? "Failed to load autofill profile", 500, request);
  }
};

export const PUT: APIRoute = async ({ request, cookies, locals }) => {
  try {
    const auth = await resolveAutofillAuth({ request, cookies, locals });
    if (!auth || auth.authMethod !== "session") {
      return errorResponse("Unauthorized", 401, request);
    }

    const body = (await request.json()) as Record<string, unknown>;
    const payload = sanitizeProfileUpsert(body, auth.userId);

    const { data, error } = await auth.supabase
      .from("autofill_profiles")
      .upsert(payload, { onConflict: "user_id" })
      .select("*")
      .single();

    if (error) {
      return errorResponse(error.message, 500, request);
    }

    return jsonResponse({ profile: data }, 200, request);
  } catch (err: any) {
    return errorResponse(err?.message ?? "Failed to save autofill profile", 500, request);
  }
};
