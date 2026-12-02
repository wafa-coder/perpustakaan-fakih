import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import ConfirmModal from '../../components/ConfirmModal';
import { fetchAuthorProfile, updateAdminProfile } from '../../lib/api';

interface EditableSection {
  judul: string;
  bernomor: boolean;
  teks: string;
}

export default function AdminProfilePage() {
  const [loading, setLoading] = useState(true);
  const [siteTitle, setSiteTitle] = useState('');
  const [nama, setNama] = useState('');
  const [tagline, setTagline] = useState('');
  const [ringkasan, setRingkasan] = useState('');
  const [fotoUrl, setFotoUrl] = useState('');
  const [newFoto, setNewFoto] = useState<File | null>(null);
  const [sections, setSections] = useState<EditableSection[]>([]);

  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchAuthorProfile()
      .then((res) => {
        const p = res.profile;
        setSiteTitle(p.site_title || '');
        setNama(p.nama || '');
        setTagline(p.tagline || '');
        setRingkasan(p.ringkasan || '');
        setFotoUrl(p.foto_url || '');
        setSections(
          (p.sections || []).map((s) => ({
            judul: s.judul,
            bernomor: Boolean(s.bernomor),
            teks: (s.items || []).join('\n'),
          })),
        );
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const updateSection = (idx: number, patch: Partial<EditableSection>) => {
    setSections((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    [next[idx], next[target]] = [next[target], next[idx]];
    setSections(next);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (!siteTitle.trim() || !nama.trim()) {
      setMessage({ type: 'error', text: 'Nama situs dan nama penulis wajib diisi.' });
      return;
    }
    if (newFoto && newFoto.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'Ukuran foto maksimal 5 MB.' });
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.set('site_title', siteTitle.trim());
      formData.set('nama', nama.trim());
      formData.set('tagline', tagline.trim());
      formData.set('ringkasan', ringkasan.trim());
      formData.set('foto_url', fotoUrl);
      formData.set(
        'sections',
        JSON.stringify(
          sections
            .filter((s) => s.judul.trim())
            .map((s) => ({
              judul: s.judul.trim(),
              bernomor: s.bernomor,
              items: s.teks
                .split('\n')
                .map((line) => line.trim())
                .filter(Boolean),
            })),
        ),
      );
      if (newFoto) formData.set('foto', newFoto);

      const res = await updateAdminProfile(formData);
      setFotoUrl(res.foto_url || fotoUrl);
      setNewFoto(null);
      setMessage({ type: 'ok', text: 'Halaman penulis berhasil diperbarui.' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan profil.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="glass-surface h-96 max-w-3xl animate-pulse rounded-2xl" />;
  }

  const previewPhoto = newFoto ? URL.createObjectURL(newFoto) : fotoUrl;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="border-b border-ink/10 pb-5">
        <h1 className="font-serif text-3xl font-medium text-ink">Halaman Penulis</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Perbarui identitas situs, ringkasan biografi, foto potret, serta bagian riwayat penulis.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        <section className="glass-surface space-y-4 rounded-2xl p-6">
          <h2 className="border-b border-ink/10 pb-3 font-serif text-xl font-medium text-ink">
            Identitas Utama
          </h2>

          <div>
            <label htmlFor="site-title" className="block text-xs font-semibold text-ink">
              Nama Situs (tampil pada bilah navigasi)
            </label>
            <input
              id="site-title"
              type="text"
              value={siteTitle}
              onChange={(e) => setSiteTitle(e.target.value)}
              className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
            />
          </div>

          <div>
            <label htmlFor="nama-penulis" className="block text-xs font-semibold text-ink">
              Nama Lengkap Beserta Gelar
            </label>
            <input
              id="nama-penulis"
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
            />
          </div>

          <div>
            <label htmlFor="tagline-penulis" className="block text-xs font-semibold text-ink">
              Kalimat Pengantar Singkat
            </label>
            <input
              id="tagline-penulis"
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
            />
          </div>

          <div>
            <label htmlFor="ringkasan-penulis" className="block text-xs font-semibold text-ink">
              Ringkasan Profil
            </label>
            <textarea
              id="ringkasan-penulis"
              rows={4}
              value={ringkasan}
              onChange={(e) => setRingkasan(e.target.value)}
              className="glass-input mt-1.5 w-full rounded-xl p-3 text-sm leading-relaxed text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
            />
          </div>

          <div>
            <label htmlFor="foto-penulis" className="block text-xs font-semibold text-ink">
              Foto Potret Penulis
            </label>
            {previewPhoto && (
              <img
                src={previewPhoto}
                alt="Pratinjau foto penulis"
                referrerPolicy="no-referrer"
                className="mt-2 mb-3 h-40 w-32 rounded-xl border border-white/80 object-cover object-top shadow-sm"
              />
            )}
            <input
              id="foto-penulis"
              type="file"
              accept="image/*"
              onChange={(e) => setNewFoto(e.target.files?.[0] || null)}
              className="block w-full text-xs text-ink-muted file:mr-3 file:rounded-xl file:border-0 file:bg-emerald file:px-4 file:py-2 file:text-xs file:font-semibold file:text-ivory"
            />
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-medium text-ink">Bagian Biografi</h2>
              <p className="text-xs text-ink-muted">Tulis satu butir riwayat pada setiap baris.</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setSections((prev) => [...prev, { judul: '', bernomor: false, teks: '' }])
              }
              className="glass-chip inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-ink transition-all hover:bg-white/85"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Tambah Bagian
            </button>
          </div>

          {sections.map((section, idx) => (
            <div key={idx} className="glass-surface space-y-3 rounded-2xl p-5">
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={section.judul}
                  onChange={(e) => updateSection(idx, { judul: e.target.value })}
                  placeholder="Judul bagian"
                  aria-label={`Judul bagian ${idx + 1}`}
                  className="glass-input h-9 flex-1 rounded-xl px-3 text-sm font-semibold text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
                />
                <button
                  type="button"
                  onClick={() => moveSection(idx, -1)}
                  disabled={idx === 0}
                  className="glass-chip inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink transition-all hover:bg-white/85 disabled:opacity-40"
                  aria-label="Naikkan bagian"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(idx, 1)}
                  disabled={idx === sections.length - 1}
                  className="glass-chip inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink transition-all hover:bg-white/85 disabled:opacity-40"
                  aria-label="Turunkan bagian"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <textarea
                rows={Math.min(12, Math.max(4, section.teks.split('\n').length + 1))}
                value={section.teks}
                onChange={(e) => updateSection(idx, { teks: e.target.value })}
                aria-label={`Daftar butir bagian ${idx + 1}`}
                className="glass-input w-full rounded-xl p-3 text-sm leading-relaxed text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
              />

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-xs text-ink-muted">
                  <input
                    type="checkbox"
                    checked={section.bernomor}
                    onChange={(e) => updateSection(idx, { bernomor: e.target.checked })}
                    className="h-4 w-4 accent-emerald"
                  />
                  Tampilkan dengan nomor urut
                </label>
                <button
                  type="button"
                  onClick={() => setDeleteIndex(idx)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-burgundy hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Hapus bagian
                </button>
              </div>
            </div>
          ))}
        </section>

        {message && (
          <p
            role={message.type === 'error' ? 'alert' : 'status'}
            className={`rounded-xl px-4 py-3 text-sm font-medium ${
              message.type === 'error'
                ? 'border border-burgundy/30 bg-burgundy/10 text-burgundy'
                : 'border border-emerald/25 bg-emerald-tint text-emerald'
            }`}
          >
            {message.text}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="glass-btn-primary rounded-xl px-6 py-2.5 text-sm font-semibold transition-all disabled:opacity-60"
        >
          {saving ? 'Menyimpan…' : 'Simpan Halaman Penulis'}
        </button>
      </form>

      <ConfirmModal
        open={deleteIndex !== null}
        title="Hapus Bagian Biografi"
        message={`Hapus bagian "${deleteIndex !== null ? sections[deleteIndex]?.judul || 'tanpa judul' : ''}" dari halaman penulis?`}
        confirmLabel="Hapus Bagian"
        destructive
        onConfirm={() => {
          if (deleteIndex !== null) {
            setSections((prev) => prev.filter((_, i) => i !== deleteIndex));
            setDeleteIndex(null);
          }
        }}
        onCancel={() => setDeleteIndex(null)}
      />
    </div>
  );
}
