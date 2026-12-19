import assert from "node:assert/strict";
import test from "node:test";

import { t } from "@/lib/i18n";
import { createSignInSchema } from "@/lib/validations/auth";

test("login validation preserves localized field messages after upgrading Zod", () => {
  for (const locale of ["ko", "en", "ja"] as const) {
    const schema = createSignInSchema(locale);
    assert.equal(schema.safeParse({ email: "test@example.com", password: "test" }).success, true);

    const result = schema.safeParse({ email: "invalid", password: "" });
    assert.equal(result.success, false);
    if (result.success) throw new Error("Expected validation to fail");
    const messages = result.error.issues.map((issue) => issue.message);
    assert.ok(messages.includes(t("auth.login.validation.invalidEmail", locale)));
    assert.ok(messages.includes(t("auth.login.validation.passwordRequired", locale)));
  }
});
