import 'server-only';
import { createHmac } from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';
import { signVisitor, verifyVisitor } from '../../../../packages/community/src/identity';
import { secureCookie } from '../community-server';

export const ownerCookie = 'lc-owner';
const visitorCookie = 'lc-reader';
export const ownerAge = 8 * 3600;
const visitorAge = 365 * 86400;
export const blogToken = () => {
  const token = process.env.LIFE_CODE_ADMIN_TOKEN;
  return token && token.length >= 48 ? token : '';
};
const derive = (token: string, scope: string) => createHmac('sha256', token).update(`life-code:${scope}`).digest('base64url');
export const authenticated = (request: NextRequest, token: string) => !!token &&
  !!verifyVisitor(request.cookies.get(ownerCookie)?.value ?? '', derive(token, 'owner'), ownerAge);

export function permitOwner(response: NextResponse, request: NextRequest, token: string) {
  response.cookies.set(ownerCookie, signVisitor(crypto.randomUUID(), derive(token, 'owner')), {
    httpOnly: true, secure: secureCookie(request), sameSite: 'strict', path: '/api/life-code', maxAge: ownerAge,
  });
}

function visitorToken(token: string) {
  const configured = process.env.LIFE_CODE_VISITOR_SECRET || token;
  return configured.length >= 48 ? derive(configured, 'reader') : '';
}
export function readerId(request: NextRequest, token: string) {
  const secret = visitorToken(token);
  return secret ? verifyVisitor(request.cookies.get(visitorCookie)?.value ?? '', secret, visitorAge) : null;
}

export function identifyReader(response: NextResponse, request: NextRequest, token: string, id: string) {
  const secret = visitorToken(token);
  if (secret) response.cookies.set(visitorCookie, signVisitor(id, secret), {
    httpOnly: true, secure: secureCookie(request), sameSite: 'lax', path: '/api/life-code', maxAge: visitorAge,
  });
  return response;
}
export const canIdentify = (token: string) => !!visitorToken(token);

export function rateSubject(request: NextRequest, secret: string) {
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  return derive(secret, `ip:${ip.slice(0, 64)}`);
}
