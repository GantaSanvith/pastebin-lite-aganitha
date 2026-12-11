import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureSchema, getDb, getRequestNow } from '@/lib/db';
import { getBaseUrl, jsonError, isPositiveInteger } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError('Request body must be valid JSON.', 400);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonError('Request body must be a JSON object.', 400);
  }
  if (typeof body.content !== 'string' || body.content.trim().length === 0) {
    return jsonError('content must be a non-empty string.', 400);
  }
  if (body.content.length > 1_000_000) {
    return jsonError('content must be 1,000,000 characters or fewer.', 413);
  }

  const ttlSeconds = body.ttl_seconds ?? null;
  const maxViews = body.max_views ?? null;
  if (ttlSeconds !== null && !isPositiveInteger(ttlSeconds)) {
    return jsonError('ttl_seconds must be a positive integer.', 400);
  }
  if (maxViews !== null && !isPositiveInteger(maxViews)) {
    return jsonError('max_views must be a positive integer.', 400);
  }

  try {
    await ensureSchema();
    const id = randomUUID().replaceAll('-', '').slice(0, 12);
    const expiresAt = ttlSeconds === null ? null : new Date(getRequestNow(request).getTime() + ttlSeconds * 1000);
    const db = getDb();
    await db`
      INSERT INTO pastes (id, content, expires_at, max_views, views)
      VALUES (${id}, ${body.content}, ${expiresAt}, ${maxViews}, 0)
    `;
    const url = `${getBaseUrl(request)}/${id}`;
    return NextResponse.json({ id, url }, { status: 201 });
  } catch (error) {
    console.error('Paste creation failed:', error);
    return jsonError('Unable to create paste. Check database configuration.', 500);
  }
}
