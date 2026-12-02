// Which login name a connection sends. Pure: no DOM and no Tauri calls.
// The back end decides again from the saved server and from ~/.ssh/config.
// Nothing here reads the account that is running the app.

import type { HostEntry } from "./hosts.js";
import { keyedServerId } from "./key-import.js";

export interface SshInvokeTarget {
  host: string;
  user: string | null;
  port: number | null;
  /** Manual server whose imported key the back end should use. */
  manualId: string | null;
}

/**
 * Tailscale rows send no login name, so Tailscale SSH can choose.
 * A saved server sends the login name stored on that server, or null when
 * none is stored. The back end then uses `User` from ssh config, or stops
 * with an error. The page never fills in a name of its own.
 */
export function sshTargetOf(host: HostEntry): SshInvokeTarget {
  return {
    host: host.connectTarget,
    user: host.source === "tailscale" ? null : host.user,
    port: host.port,
    manualId: keyedServerId(host),
  };
}

/** A saved server whose row has no login name yet. Tailscale peers are not saved servers. */
export function savedServerNeedsLoginName(host: HostEntry): boolean {
  return host.source !== "tailscale" && (host.user === null || host.user.trim() === "");
}
