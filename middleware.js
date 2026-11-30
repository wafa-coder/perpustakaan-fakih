import { NextResponse } from 'next/server';

// Page-level requireAdmin() verifies the session against the database.
// This middleware only avoids rendering the admin shell for anonymous visitors.
export function middleware(request) {
  const path = request.nextUrl.pathname;
  if (path === '/admin/login') return NextResponse.next();
  if (!request.cookies.has('fa_session')) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin/login';
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/admin/:path*'] };
