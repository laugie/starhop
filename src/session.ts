import { Channel, invoke } from "@tauri-apps/api/core";
import type { SshInvokeTarget } from "./login-name.js";

export type { SshInvokeTarget } from "./login-name.js";
export { savedServerNeedsLoginName, sshTargetOf } from "./login-name.js";

export type SessionEvent =
  | { kind: "data"; bytes: number[] }
  | { kind: "exit"; code: number | null };

export function openSession(
  target: SshInvokeTarget,
  onEvent: (event: SessionEvent) => void,
): Promise<{ id: string }> {
  const onEventChannel = new Channel<SessionEvent>();
  onEventChannel.onmessage = onEvent;
  return invoke<{ id: string }>("open_session", {
    host: target.host,
    user: target.user,
    port: target.port,
    manualId: target.manualId,
    onEvent: onEventChannel,
  });
}

export function writeSession(id: string, data: string): Promise<void> {
  return invoke("write_session", { id, data });
}

export function resizeSession(id: string, cols: number, rows: number): Promise<void> {
  return invoke("resize_session", { id, cols, rows });
}

export function closeSession(id: string): Promise<void> {
  return invoke("close_session", { id });
}
