import { NextResponse } from 'next/server';
import { getSession } from './auth';

export async function requireApiAdmin(request) {
  const session = await getSession();
  if (!session) return { error: NextResponse.json({ error: 'Belum login.' }, { status: 401 }) };

  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        return { error: NextResponse.json({ error: 'Asal permintaan tidak cocok.' }, { status: 403 }) };
      }
    } catch {
      return { error: NextResponse.json({ error: 'Asal permintaan tidak valid.' }, { status: 403 }) };
    }
  }
  return { session };
}
