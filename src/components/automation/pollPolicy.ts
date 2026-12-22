/** A 403 from /api/automation (AUTOMATION_NEEDS_KEY or AUTOMATION_DISABLED) will not clear by itself: stop polling. */
export function isTerminalFailure(failure: { status?: number } | null): boolean {
  return failure?.status === 403;
}

/** What the server answers in wallet mode, reported locally so the UI shows the same notice without a request. */
export const WALLET_MODE_FAILURE = {
  code: "AUTOMATION_NEEDS_KEY",
  message: "Automation needs a private key held by the server; it does not run with a browser wallet",
  status: 403,
} as const;
