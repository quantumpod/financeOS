import { useAuth } from "@clerk/expo";

const apiUrl = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/$/, "");

type RequestOptions = Omit<RequestInit, "body"> & { body?: Record<string, unknown> | FormData };

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export function useMobileApi() {
  const { getToken } = useAuth();

  async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const token = await getToken();
    const formData = options.body instanceof FormData;
    const body: BodyInit | undefined = options.body instanceof FormData
      ? options.body
      : options.body
        ? JSON.stringify(options.body)
        : undefined;
    const response = await fetch(`${apiUrl}${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(formData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
      },
      body
    });
    const payload = await response.json().catch(() => ({})) as T & { error?: string };
    if (!response.ok) throw new ApiError(payload.error ?? `Request failed (${response.status}).`, response.status);
    return payload;
  }

  return { request };
}
