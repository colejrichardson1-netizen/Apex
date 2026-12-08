// Works out which new-hire record a request may use. When APEX_EMPLOYEE_DIRECTORY is set (a JSON object
// mapping signed-in emails to hire IDs, e.g. {"maya@example.com":"H1"}), the hosting platform's
// authenticated email decides and a browser-supplied hire ID can only confirm it. Without a directory the
// site runs in demo-persona mode, where the viewer picks a fictional hire.
export type EmployeeIdentity = { hireId: string; source: "directory" | "demo-persona" };
export type IdentityResult =
  | { identity: EmployeeIdentity; error?: undefined; status?: undefined }
  | { identity?: undefined; error: string; status: number };

const HIRE_ID = /^H\d{1,3}$/;

export function parseDirectory(raw: string | null | undefined): Record<string, string> | null | "invalid" {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return "invalid";
    const directory: Record<string, string> = {};
    for (const [email, hireId] of Object.entries(parsed)) {
      if (typeof hireId !== "string" || !HIRE_ID.test(hireId)) return "invalid";
      directory[email.trim().toLowerCase()] = hireId;
    }
    return directory;
  } catch {
    return "invalid";
  }
}

export function resolveEmployee(
  email: string | null | undefined,
  requestedHireId: unknown,
  directoryRaw: string | null | undefined,
): IdentityResult {
  const directory = parseDirectory(directoryRaw);
  if (directory === "invalid") return { error: "The employee directory is misconfigured. Ask the site owner to fix it.", status: 500 };
  if (directory) {
    if (!email) return { error: "Sign in to use the new-hire workspace.", status: 401 };
    const hireId = directory[email.trim().toLowerCase()];
    if (!hireId) return { error: "Your account is not linked to a new-hire record.", status: 403 };
    if (requestedHireId != null && requestedHireId !== hireId) return { error: "You can only access your own onboarding record.", status: 403 };
    return { identity: { hireId, source: "directory" } };
  }
  if (typeof requestedHireId !== "string" || !HIRE_ID.test(requestedHireId)) return { error: "Choose a demo persona.", status: 400 };
  return { identity: { hireId: requestedHireId, source: "demo-persona" } };
}
