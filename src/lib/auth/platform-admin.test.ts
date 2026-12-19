import assert from "node:assert/strict";
import test from "node:test";

import { PlatformAdminRole } from "@/types/auth";
import {
  canReadAdminConsole,
  canWriteAdminConsole,
  extractPlatformAdminRole,
} from "./platform-admin";

test("editable user metadata cannot grant platform admin privileges", () => {
  const forgedUser = {
    app_metadata: {},
    user_metadata: { platform_admin_role: PlatformAdminRole.SYSTEM_ADMIN },
  };
  const role = extractPlatformAdminRole(forgedUser);
  assert.equal(role, null);
  assert.equal(canReadAdminConsole(role), false);
  assert.equal(canWriteAdminConsole(role), false);
});

test("trusted platform roles retain their read and write permissions", () => {
  for (const role of Object.values(PlatformAdminRole)) {
    const user = {
      app_metadata: { platform_admin_role: role },
      user_metadata: { platform_admin_role: PlatformAdminRole.SYSTEM_ADMIN },
    };
    const resolved = extractPlatformAdminRole(user);
    assert.equal(resolved, role);
    assert.equal(canReadAdminConsole(resolved), true);
    assert.equal(
      canWriteAdminConsole(resolved),
      role === PlatformAdminRole.SYSTEM_ADMIN || role === PlatformAdminRole.OPS_ANALYST
    );
  }
});

test("unknown and absent trusted roles are denied", () => {
  for (const value of [undefined, null, "UNKNOWN", { role: "SYSTEM_ADMIN" }]) {
    assert.equal(extractPlatformAdminRole({ app_metadata: { platform_admin_role: value } }), null);
  }
  assert.equal(extractPlatformAdminRole(null), null);
});
