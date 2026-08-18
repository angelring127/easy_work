import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const schedulePage = readFileSync(
  new URL("../../app/[locale]/schedule/page.tsx", import.meta.url),
  "utf8"
);
const analyticsPage = readFileSync(
  new URL("../../app/[locale]/dashboard/analytics/page.tsx", import.meta.url),
  "utf8"
);
const authContext = readFileSync(
  new URL("../../contexts/auth-context.tsx", import.meta.url),
  "utf8"
);

test("protected pages use the shared auth logout flow", () => {
  for (const [pageName, source] of [
    ["schedule", schedulePage],
    ["analytics", analyticsPage],
  ] as const) {
    assert.match(
      source,
      /const \{ user, signOut \} = useAuth\(\);/,
      `${pageName} must receive signOut from AuthContext`
    );
    assert.match(
      source,
      /const handleLogout = async \(\) => \{\s+await signOut\(\);\s+\};/,
      `${pageName} must delegate logout to AuthContext`
    );
    assert.doesNotMatch(
      source,
      /fetch\("\/api\/auth\/logout"/,
      `${pageName} must not bypass AuthContext with a direct logout request`
    );
    assert.doesNotMatch(
      source,
      /router\.(?:push|replace)\([^\n]*\/login/,
      `${pageName} must not start a competing login navigation`
    );
  }
});

test("shared logout resets in-memory auth before the hard redirect", () => {
  const signOutStart = authContext.indexOf("const signOut = async () =>");
  const authReset = authContext.indexOf("resetAuthState();", signOutStart);
  const hardRedirect = authContext.indexOf("window.location.href", signOutStart);

  assert.notEqual(signOutStart, -1);
  assert.notEqual(authReset, -1);
  assert.notEqual(hardRedirect, -1);
  assert.ok(authReset < hardRedirect);
});
