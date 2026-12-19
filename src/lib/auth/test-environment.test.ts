import assert from "node:assert/strict";
import test from "node:test";
import { validateTestEnvironment } from "../../../e2e/utils/test-environment";

const testEnv = {
  NEXT_PUBLIC_SUPABASE_URL: "https://staging.example.test",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "staging-anon",
  SUPABASE_SERVICE_ROLE_KEY: "staging-service-role",
};

test("E2E environment requires explicit, non-placeholder credentials", () => {
  assert.throws(() => validateTestEnvironment({}, {}), /NEXT_PUBLIC_SUPABASE_URL/);
  assert.throws(
    () => validateTestEnvironment({ ...testEnv, SUPABASE_SERVICE_ROLE_KEY: "your_staging_key" }, {}),
    /SUPABASE_SERVICE_ROLE_KEY/
  );
});

test("E2E environment rejects the configured application database", () => {
  assert.throws(
    () => validateTestEnvironment(testEnv, { NEXT_PUBLIC_SUPABASE_URL: `${testEnv.NEXT_PUBLIC_SUPABASE_URL}/` }),
    /must not target/
  );
  assert.doesNotThrow(() => validateTestEnvironment(testEnv, {
    NEXT_PUBLIC_SUPABASE_URL: "https://production.example.test",
  }));
});
