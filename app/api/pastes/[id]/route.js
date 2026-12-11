import { NextResponse } from 'next/server';
import { ensureSchema, getDb, getRequestNow } from '@/lib/db';
import { jsonError } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, context) {
  const { id } = await context.params;
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return jsonError('Paste not found.', 404);
  }

  try {
    await ensureSchema();
    const db = getDb();
    const now = getRequestNow(request);

    // One conditional UPDATE is atomic in PostgreSQL. Concurrent reads cannot
    // both consume the same final view because the predicate is rechecked on update.
    const rows = await db`
      UPDATE pastes
      SET views = views + 1
      WHERE id = ${id}
        AND (expires_at IS NULL OR expires_at > ${now})
        AND (max_views IS NULL OR views < max_views)
      RETURNING content, expires_at, max_views, views
    `;

    if (rows.length === 0) return jsonError('Paste not found or has expired.', 404);
    const paste = rows[0];
    return NextResponse.json({
      content: paste.content,
      remaining_views: paste.max_views === null ? null : Math.max(0, paste.max_views - paste.views),
      expires_at: paste.expires_at ? new Date(paste.expires_at).toISOString() : null
    });
  } catch (error) {
    console.error('Paste retrieval failed:', error);
    return jsonError('Unable to retrieve paste. Check database configuration.', 500);
  }
}
