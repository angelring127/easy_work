import { existsSync, readFileSync } from "node:fs";
import { parse } from "dotenv";

const REQUIRED_KEYS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
] as const;

export function validateTestEnvironment(
  testEnv: Record<string, string>,
  localEnv: Record<string, string>
) {
  for (const key of REQUIRED_KEYS) {
    if (!testEnv[key] || /your[_-]/i.test(testEnv[key])) {
      throw new Error(`Configure ${key} in .env.test for an isolated test project.`);
    }
  }

  const testOrigin = new URL(testEnv.NEXT_PUBLIC_SUPABASE_URL).origin;
  if (
    localEnv.NEXT_PUBLIC_SUPABASE_URL &&
    testOrigin === new URL(localEnv.NEXT_PUBLIC_SUPABASE_URL).origin
  ) {
    throw new Error(".env.test must not target the Supabase project configured in .env.local.");
  }
}

export function loadTestEnvironment() {
  if (!existsSync(".env.test")) {
    throw new Error("Missing .env.test. Copy .env.test.example and configure a separate Supabase test project.");
  }

  const testEnv = parse(readFileSync(".env.test"));
  const localEnv = existsSync(".env.local") ? parse(readFileSync(".env.local")) : {};
  validateTestEnvironment(testEnv, localEnv);

  // Explicit test settings take priority over inherited development settings.
  for (const [key, value] of Object.entries(testEnv)) {
    process.env[key] = value;
  }
  return testEnv;
}
