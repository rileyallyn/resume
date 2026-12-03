import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildCorsHeaders, generateExtensionToken, hashToken } from "../src/lib/autofill/auth.ts";
import { mergeCustomFields } from "../src/lib/autofill/server-data.ts";
import { extractAutofillEntriesFromResume, parseDateRange, type ResumeFullData } from "../src/lib/autofill/types.ts";

describe("autofill date and resume parsing", () => {
  it("parses month-year ranges and current roles", () => {
    assert.deepEqual(parseDateRange("June 2025 - September 2025"), {
      start_month: "06",
      start_year: "2025",
      end_month: "09",
      end_year: "2025",
      is_current: false
    });

    assert.deepEqual(parseDateRange("May 2024 - Current"), {
      start_month: "05",
      start_year: "2024",
      end_month: "",
      end_year: "",
      is_current: true
    });

    assert.deepEqual(parseDateRange("Expected Graduation: June 2026"), {
      start_month: "",
      start_year: "",
      end_month: "06",
      end_year: "2026",
      is_current: false
    });
  });

  it("extracts visible education and experience entries from resume tree", () => {
    const resume: ResumeFullData = {
      id: "res-1",
      name: "Main",
      slug: "main",
      is_base: true,
      full_name: "Riley Smith",
      location: "Yucaipa, CA | College Place, WA",
      website_url: "https://allyn.dev",
      email: "riley@rileysmith.me",
      summary: "Software engineer",
      theme: "classic",
      sections: [
        {
          id: "sec-edu",
          resume_id: "res-1",
          title: "Education",
          display_order: 1,
          is_hidden: false,
          items: [
            {
              id: "edu-1",
              section_id: "sec-edu",
              title: "Bachelor of Science, Computer Science",
              subtitle: "Walla Walla University",
              date_range: "Expected Graduation: June 2026",
              content: ["Algorithms", "OS"],
              display_order: 1,
              is_hidden: false
            }
          ]
        },
        {
          id: "sec-exp",
          resume_id: "res-1",
          title: "Experience",
          display_order: 2,
          is_hidden: false,
          items: [
            {
              id: "exp-1",
              section_id: "sec-exp",
              title: "Software Intern",
              subtitle: "Acme Corp",
              date_range: "June 2025 - September 2025",
              content: ["Built APIs", "Wrote tests"],
              display_order: 1,
              is_hidden: false
            },
            {
              id: "exp-hidden",
              section_id: "sec-exp",
              title: "Hidden Role",
              subtitle: "Old Co",
              date_range: "2020 - 2021",
              content: ["Secret"],
              display_order: 2,
              is_hidden: true
            }
          ]
        }
      ]
    };

    const extracted = extractAutofillEntriesFromResume(resume);
    assert.equal(extracted.header.first_name, "Riley");
    assert.equal(extracted.header.last_name, "Smith");
    assert.equal(extracted.header.city, "Yucaipa");
    assert.equal(extracted.header.state, "CA");
    assert.equal(extracted.education_entries.length, 1);
    assert.equal(extracted.education_entries[0]?.degree, "Bachelor of Science");
    assert.equal(extracted.education_entries[0]?.field_of_study, "Computer Science");
    assert.equal(extracted.experience_entries.length, 1);
    assert.equal(extracted.experience_entries[0]?.company, "Acme Corp");
  });
});

describe("autofill token auth and CORS", () => {
  it("generates unique prefixed tokens with deterministic SHA-256 hashes", async () => {
    const a = await generateExtensionToken();
    const b = await generateExtensionToken();

    assert.ok(a.rawToken.startsWith("raf_"));
    assert.equal(a.tokenPrefix, a.rawToken.slice(0, 12));
    assert.notEqual(a.rawToken, b.rawToken);
    assert.equal(await hashToken(a.rawToken), a.tokenHash);
    assert.equal(a.tokenHash.length, 64);
  });

  it("allows extension origins and blocks untrusted third-party origins", () => {
    const extReq = new Request("https://resume.rileyy.dev/api/autofill/profile", {
      headers: { Origin: "chrome-extension://abcdefghijklmnop" }
    });
    assert.equal(buildCorsHeaders(extReq)["Access-Control-Allow-Origin"], "chrome-extension://abcdefghijklmnop");

    const evilReq = new Request("https://resume.rileyy.dev/api/autofill/profile", {
      headers: { Origin: "https://evil.example.com" }
    });
    assert.equal(buildCorsHeaders(evilReq)["Access-Control-Allow-Origin"], undefined);
  });

  it("merges custom fields by normalized label without losing existing aliases", () => {
    const merged = mergeCustomFields(
      [
        {
          id: "cf-1",
          label: "Are you over 18?",
          aliases: ["over 18"],
          answer: "Yes",
          field_type: "boolean"
        }
      ],
      [
        {
          id: "cf-new",
          label: "  are you over 18? ",
          aliases: ["legal age"],
          answer: "Yes",
          field_type: "boolean"
        },
        {
          id: "cf-2",
          label: "Notice period",
          aliases: ["notice"],
          answer: "2 weeks",
          field_type: "text"
        }
      ]
    );

    assert.equal(merged.length, 2);
    assert.deepEqual(merged[0]?.aliases, ["over 18", "legal age"]);
    assert.equal(merged[1]?.answer, "2 weeks");
  });
});
