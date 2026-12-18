import 'server-only';

import { apiFile } from '@/lib/api/client';
import { requireSession } from '@/lib/session';

/**
 * A photo or a signature, read from the API with the visitor's session and
 * handed to the browser — which has no token of its own to ask with. The API
 * decides who may see it; whatever it refuses is simply not there.
 */
export async function serveStoredFile(path: string): Promise<Response> {
  const { token } = await requireSession();
  const file = await apiFile(path, token);

  if (!file) {
    return new Response(null, { status: 404 });
  }

  return new Response(file.body, {
    headers: {
      'Content-Type': file.headers.get('content-type') ?? 'application/octet-stream',
      'Cache-Control': file.headers.get('cache-control') ?? 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
