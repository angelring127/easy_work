import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

test("localized invite entry pages can handle a link before authentication", async () => {
  for (const locale of ["ko", "en", "ja"]) {
    for (const path of ["verify-email?token=test", "accept/test", "setup-password/test", "setup-password?token=test"]) {
      const response = await proxy(new NextRequest(`http://localhost:3000/${locale}/invites/${path}`));
      assert.equal(response.headers.get("x-middleware-next"), "1", path);
    }
  }
});

test("locale redirect preserves invitation token and query parameters", async () => {
  const request = new NextRequest("http://localhost:3000/invites/verify-email?token=abc&type=invite", {
    headers: { "accept-language": "ja" },
  });
  const response = await proxy(request);
  assert.equal(response.status, 307);
  assert.equal(response.headers.get("location"), "http://localhost:3000/ja/invites/verify-email?token=abc&type=invite");
});
