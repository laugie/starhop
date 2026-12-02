// A saved server sends its own login name. The page never substitutes another one.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { HostEntry } from "./hosts.js";
import { savedServerNeedsLoginName, sshTargetOf } from "./login-name.js";

function host(over: Partial<HostEntry>): HostEntry {
  return {
    id: "manual-1",
    name: "lab",
    host: "192.0.2.10",
    ip: null,
    online: null,
    os: null,
    user: null,
    port: 22,
    source: "manual",
    connectTarget: "192.0.2.10",
    hasKey: false,
    ...over,
  };
}

test("a saved server sends its own login name and never invents one", () => {
  const saved = sshTargetOf(host({ user: "example-user" }));
  assert.equal(saved.user, "example-user");
  assert.equal(saved.host, "192.0.2.10");
  assert.equal(savedServerNeedsLoginName(host({ user: "example-user" })), false);

  const blank = sshTargetOf(host({ user: null }));
  assert.equal(blank.user, null);
  assert.equal(savedServerNeedsLoginName(host({ user: null })), true);
  assert.equal(savedServerNeedsLoginName(host({ user: "  " })), true);

  const imported = sshTargetOf(host({ name: "work", host: "work", connectTarget: "work", user: "example-user" }));
  assert.equal(imported.user, "example-user");
  assert.equal(imported.host, "work");
});

test("a tailscale peer still sends no login name", () => {
  const peer = host({
    id: "ts:1",
    source: "tailscale",
    user: null,
    connectTarget: "lab.example.ts.net",
  });
  assert.equal(sshTargetOf(peer).user, null);
  assert.equal(savedServerNeedsLoginName(peer), false);

  const merged = host({ source: "tailscale+manual", user: "example-user" });
  assert.equal(sshTargetOf(merged).user, "example-user");
  assert.equal(savedServerNeedsLoginName(merged), false);
});
