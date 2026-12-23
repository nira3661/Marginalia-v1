import type { StorageBucket } from "./pieces";

export const TOKEN_STORAGE_KEY = "marginalia:token";

function readApiUrl(): string {
  const fromVite =
    typeof import.meta !== "undefined" && import.meta.env
      ? (import.meta.env["VITE_API_URL"] as string | undefined)
      : undefined;
  const fromProcess =
    typeof process !== "undefined" && process.env ? process.env["VITE_API_URL"] : undefined;
  const raw = (fromVite || fromProcess || "http://localhost:3000/api").trim();
  return raw.replace(/\/+$/, "");
}

/** Base URL for the Express API (defaults to http://localhost:3000/api). */
export const API_BASE_URL = readApiUrl();

/** Origin serving static uploaded assets (/uploads/...). */
export const API_ORIGIN = API_BASE_URL.replace(/\/api$/i, "");

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // ignore storage errors
  }
}

export function clearStoredToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export type ApiRequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  /** Override bearer token (e.g., SSR requests); defaults to localStorage token on client. */
  token?: string | null;
};

function buildUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}

function buildHeaders(
  input: HeadersInit | undefined,
  body: unknown,
  explicitToken: string | null | undefined,
): Headers {
  const headers = new Headers(input);
  const token = explicitToken === undefined ? getStoredToken() : explicitToken;
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return headers;
}

/**
 * Fetches JSON from the Express/MongoDB backend with automatic JWT Bearer auth.
 * Supports plain JS objects (JSON-serialized) and FormData (multipart uploads).
 */
export async function apiFetch<T = unknown>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { body, headers: rawHeaders, token, ...rest } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const headers = buildHeaders(rawHeaders, body, token);

  const init: RequestInit = {
    ...rest,
    headers,
    ...(body !== undefined
      ? { body: isFormData ? (body as FormData) : JSON.stringify(body) }
      : {}),
  };

  const response = await fetch(buildUrl(path), init);

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : await response.text();

  if (!response.ok) {
    const message =
      (isJson && payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error: unknown }).error)
        : null) || `Request failed (${response.status})`;
    const details =
      isJson && payload && typeof payload === "object" && "details" in payload
        ? (payload as { details: unknown }).details
        : undefined;
    throw new ApiError(message, response.status, details);
  }

  return payload as T;
}

export type UploadResponse = {
  status: string;
  bucket: StorageBucket;
  storage_path: string;
  url: string;
  original_name: string;
  mime_type: string;
  size: number;
};

/**
 * Uploads a file to Express multer storage (`server/uploads/<bucket>/<userId>/<uuid>.<ext>`).
 */
export async function apiUpload(bucket: StorageBucket, file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch<UploadResponse>(`/uploads/${bucket}`, {
    method: "POST",
    body: formData,
  });
}

/**
 * Deletes an uploaded file belonging to the signed-in writer.
 */
export async function apiDeleteUpload(
  bucket: StorageBucket,
  storagePath: string,
): Promise<{ status: string; deleted: boolean }> {
  return apiFetch(`/uploads/${bucket}/${storagePath}`, {
    method: "DELETE",
  });
}

/**
 * Returns the static Express URL for an uploaded file inside a storage bucket.
 */
export function resolveUploadUrl(bucket: StorageBucket, storagePath: string): string {
  const cleaned = storagePath.replace(/^\/+/, "");
  return `${API_ORIGIN}/uploads/${bucket}/${cleaned}`;
}

/**
 * Performs a streaming POST request (used by the AI reading companion chat).
 */
export async function apiStream(
  path: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<Response> {
  const headers = buildHeaders(undefined, body, undefined);
  const response = await fetch(buildUrl(path), {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    ...(signal ? { signal } : {}),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => null);
    const message =
      errData && typeof errData === "object" && "error" in errData
        ? String((errData as { error: unknown }).error)
        : "Could not get a response";
    throw new ApiError(message, response.status);
  }
  return response;
}
