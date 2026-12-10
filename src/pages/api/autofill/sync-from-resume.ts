import type { APIRoute } from "astro";
import { errorResponse, jsonResponse, resolveAutofillAuth } from "../../../lib/autofill/auth";
import { fetchResumeFull } from "../../../lib/autofill/server-data";
import { extractAutofillEntriesFromResume } from "../../../lib/autofill/types";

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  try {
    const auth = await resolveAutofillAuth({ request, cookies, locals });
    if (!auth || auth.authMethod !== "session") {
      return errorResponse("Unauthorized", 401, request);
    }

    const body = (await request.json()) as { resumeId?: string; slug?: string };
    const resume = await fetchResumeFull(auth.supabase, {
      id: body.resumeId ?? null,
      slug: body.slug ?? null
    });

    if (!resume) {
      return errorResponse("Resume not found", 404, request);
    }

    const extracted = extractAutofillEntriesFromResume(resume);
    return jsonResponse({ extracted, resumeId: resume.id, resumeName: resume.name }, 200, request);
  } catch (err: any) {
    return errorResponse(err?.message ?? "Failed to extract entries from resume", 500, request);
  }
};
