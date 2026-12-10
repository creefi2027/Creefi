import type { PublicCreator, PublicCreatorList } from "./apiTypes";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function get<T>(path: string, revalidate = 30): Promise<T> {
  const res = await fetch(`${BASE}/api${path}`, {
    // The directory changes as creators join and re-sync, but not per-request.
    // A short revalidate keeps it fast without serving a stale tier for long.
    next: { revalidate },
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, body?.error?.message ?? `Request failed (${res.status})`);
  }

  return (await res.json()) as T;
}

export interface CreatorQuery {
  q?: string;
  tier?: string;
  category?: string;
  city?: string;
  barterOpen?: boolean;
  verifiedOnly?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}

function toSearchParams(query: CreatorQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === "" || value === false) continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export const fetchCreators = (query: CreatorQuery = {}) =>
  get<PublicCreatorList>(`/creators${toSearchParams(query)}`);

export async function fetchCreator(id: string): Promise<PublicCreator | null> {
  try {
    const { creator } = await get<{ creator: PublicCreator }>(`/creators/${id}`);
    return creator;
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) return null;
    throw err;
  }
}
