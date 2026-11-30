/** Common result shape for every provider adapter. Unconfigured providers never fake success. */
export type AdapterFailure = {
  ok: false;
  reason: "not_configured" | "invalid_input" | "provider_error";
  message?: string;
};
export type AdapterResult<T> = { ok: true; data: T } | AdapterFailure;

export const notConfigured = (message?: string): AdapterFailure => ({ ok: false, reason: "not_configured", message });
export const providerError = (message?: string): AdapterFailure => ({ ok: false, reason: "provider_error", message });
export const invalidInput = (message?: string): AdapterFailure => ({ ok: false, reason: "invalid_input", message });
