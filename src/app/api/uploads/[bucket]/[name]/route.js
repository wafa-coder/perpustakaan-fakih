import fs from 'node:fs/promises';
import path from 'node:path';

export const runtime = 'nodejs';

const TYPES = {
  '.pdf': 'application/pdf',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

export async function GET(_request, { params }) {
  const bucket = params.bucket;
  if (bucket !== 'koleksi' && bucket !== 'profil') return new Response('Not found', { status: 404 });
  const name = path.basename(params.name || '');
  if (!name || name === '.' || name === '..') return new Response('Not found', { status: 404 });
  const file = path.join(process.cwd(), 'public', 'uploads', bucket, name);
  try {
    const data = await fs.readFile(file);
    return new Response(data, {
      headers: {
        'Content-Type': TYPES[path.extname(name).toLowerCase()] || 'application/octet-stream',
        'Content-Length': String(data.length),
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
