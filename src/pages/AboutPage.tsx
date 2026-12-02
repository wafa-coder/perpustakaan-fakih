import { useEffect, useState } from 'react';
import { fetchAuthorProfile } from '../lib/api';
import { Link } from '../lib/router';
import type { AuthorProfile } from '../types';

export default function AboutPage() {
  const [profile, setProfile] = useState<AuthorProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAuthorProfile()
      .then((res) => {
        setProfile(res.profile);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
        <div className="glass-surface h-96 animate-pulse rounded-2xl" />
        <div className="space-y-4">
          <div className="glass-surface h-24 animate-pulse rounded-2xl" />
          <div className="glass-surface h-64 animate-pulse rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="glass-surface rounded-2xl p-8">
        <p className="text-ink-muted">Profil penulis belum tersedia.</p>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[19rem_1fr]">
      <aside className="lg:sticky lg:top-24">
        <div className="glass-surface rounded-2xl p-5">
          <div className="overflow-hidden rounded-xl border border-white/80 bg-white/50 shadow-sm">
            <img
              src={profile.foto_url || '/assets/aistudio/WhatsApp_Image_2026-12-01_at_09.34.03_e9a7eba0.jpeg'}
              alt={profile.nama}
              referrerPolicy="no-referrer"
              className="aspect-[3/4] w-full object-cover object-top"
            />
          </div>
          <p className="mt-4 text-xs font-medium tracking-[0.1em] text-ink-subtle uppercase">
            Biografi Akademik & Pengabdian
          </p>
          <h1 className="mt-1.5 font-serif text-xl font-medium leading-snug text-ink">
            {profile.nama}
          </h1>
          {profile.tagline && (
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{profile.tagline}</p>
          )}
          <div className="mt-5 border-t border-ink/10 pt-4">
            <Link
              href="/koleksi"
              className="glass-btn-primary inline-flex w-full items-center justify-center rounded-xl px-4 py-2.5 text-xs font-semibold transition-all"
            >
              Telusuri Karya di Katalog
            </Link>
          </div>
        </div>
      </aside>

      <div className="space-y-8">
        {profile.ringkasan && (
          <section className="glass-surface rounded-2xl p-6 sm:p-7">
            <p className="text-xs font-medium tracking-[0.12em] text-ink-subtle uppercase">
              Ikhtisar
            </p>
            <p className="mt-3 max-w-prose font-serif text-xl leading-relaxed text-ink">
              {profile.ringkasan}
            </p>
          </section>
        )}

        <div className="space-y-6">
          {(profile.sections || []).map((section, idx) => {
            const ListTag = section.bernomor ? 'ol' : 'ul';
            return (
              <section key={idx} className="glass-card rounded-2xl p-6 sm:p-7">
                <div className="flex items-baseline justify-between gap-4 border-b border-ink/10 pb-3">
                  <h2 className="font-serif text-xl font-medium text-ink">
                    {section.judul}
                  </h2>
                  <span className="font-mono text-xs text-ink-subtle tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <ListTag
                  className={`mt-4 space-y-2.5 pl-5 text-[15px] leading-relaxed text-ink-muted ${
                    section.bernomor ? 'list-decimal' : 'list-disc'
                  }`}
                >
                  {(section.items || []).map((item, j) => (
                    <li key={j} className="pl-1">
                      {item}
                    </li>
                  ))}
                </ListTag>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
