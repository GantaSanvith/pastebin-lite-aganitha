import { NextResponse } from 'next/server';
export { isPositiveInteger } from './validation.js';

export function jsonError(message, status) {
  return NextResponse.json({ error: message }, { status });
}


export function getBaseUrl(request) {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, '');
  return new URL(request.url).origin;
}
