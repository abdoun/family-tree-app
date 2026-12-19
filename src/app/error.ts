export function extractApiError(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (err && typeof err === 'object') {
    const e = err as { status?: number; error?: unknown };
    const body = e.error;
    if (body && typeof body === 'object') {
      const b = body as {
        message?: string;
        errors?: Record<string, string[]>;
      };
      if (b.errors && typeof b.errors === 'object') {
        const parts: string[] = [];
        for (const key of Object.keys(b.errors)) {
          for (const msg of b.errors[key] ?? []) {
            parts.push(`${key}: ${msg}`);
          }
        }
        if (parts.length > 0) {
          return parts.join(' ');
        }
      }
      if (b.message) {
        return b.message;
      }
    }
  }
  return fallback;
}
