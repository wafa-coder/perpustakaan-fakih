import { ArrowLeft, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import AmbientBackdrop from '../../components/AmbientBackdrop';
import { fetchAuthStatus, loginAdmin, setupFirstAdmin } from '../../lib/api';
import { Link, useRouter } from '../../lib/router';
import type { AdminUser } from '../../types';

interface AdminLoginPageProps {
  onAuthSuccess: (admin: AdminUser) => void;
}

interface FieldErrorItem {
  fieldId: string;
  label: string;
  message: string;
}

export default function AdminLoginPage({ onAuthSuccess }: AdminLoginPageProps) {
  const { navigate } = useRouter();
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  // Login fields
  const [identitas, setIdentitas] = useState('');
  const [password, setPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // First-run setup fields
  const [nama, setNama] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [showSetupPassword, setShowSetupPassword] = useState(false);
  const [showSetupConfirm, setShowSetupConfirm] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrorItem[]>([]);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAuthStatus()
      .then((status) => {
        if (!active) return;
        if (status.authenticated && status.admin) {
          onAuthSuccess(status.admin);
          navigate('/admin', { replace: true });
          return;
        }
        setNeedsSetup(status.needsSetup);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [navigate, onAuthSuccess]);

  const focusErrorSummary = () => {
    window.requestAnimationFrame(() => {
      errorSummaryRef.current?.focus();
    });
  };

  const getFieldError = (fieldId: string) =>
    fieldErrors.find((err) => err.fieldId === fieldId)?.message || null;

  const focusField = (e: React.MouseEvent<HTMLAnchorElement>, fieldId: string) => {
    e.preventDefault();
    document.getElementById(fieldId)?.focus();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const errors: FieldErrorItem[] = [];
    if (!identitas.trim()) {
      errors.push({
        fieldId: 'login-identitas',
        label: 'Username atau Email',
        message: 'Isi username atau alamat email pengelola.',
      });
    }
    if (!password) {
      errors.push({
        fieldId: 'login-password',
        label: 'Kata Sandi',
        message: 'Masukkan kata sandi akun pengelola.',
      });
    }

    if (errors.length > 0) {
      setFieldErrors(errors);
      focusErrorSummary();
      return;
    }

    setFieldErrors([]);
    setSubmitting(true);
    try {
      const res = await loginAdmin({ identitas: identitas.trim(), password });
      onAuthSuccess(res.admin);
      navigate('/admin', { replace: true });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Gagal masuk.');
      focusErrorSummary();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const errors: FieldErrorItem[] = [];
    if (!nama.trim()) {
      errors.push({
        fieldId: 'setup-nama',
        label: 'Nama Tampilan',
        message: 'Nama tampilan pengelola wajib diisi.',
      });
    }
    if (!username.trim()) {
      errors.push({
        fieldId: 'setup-username',
        label: 'Username',
        message: 'Username wajib diisi.',
      });
    }
    if (!email.trim() || !email.includes('@')) {
      errors.push({
        fieldId: 'setup-email',
        label: 'Email',
        message: 'Masukkan alamat email yang valid.',
      });
    }
    if (setupPassword.length < 8) {
      errors.push({
        fieldId: 'setup-password',
        label: 'Kata Sandi',
        message: 'Kata sandi minimal 8 karakter.',
      });
    }
    if (setupConfirm !== setupPassword || !setupConfirm) {
      errors.push({
        fieldId: 'setup-confirm',
        label: 'Ulangi Kata Sandi',
        message: 'Konfirmasi kata sandi harus cocok dengan kata sandi.',
      });
    }

    if (errors.length > 0) {
      setFieldErrors(errors);
      focusErrorSummary();
      return;
    }

    setFieldErrors([]);
    setSubmitting(true);
    try {
      const res = await setupFirstAdmin({
        nama: nama.trim(),
        username: username.trim(),
        email: email.trim(),
        password: setupPassword,
      });
      onAuthSuccess(res.admin);
      navigate('/admin', { replace: true });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Gagal mengaktifkan akun.');
      focusErrorSummary();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="relative flex min-h-screen items-center justify-center px-4">
        <AmbientBackdrop />
        <div className="glass-surface h-72 w-full max-w-md animate-pulse rounded-2xl" />
      </div>
    );
  }

  const hasErrorSummary = fieldErrors.length > 0 || Boolean(serverError);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-5 py-10">
      <AmbientBackdrop />
      <div className="glass-surface-strong w-full max-w-md rounded-2xl p-7 sm:p-9">
        <div className="flex items-center justify-between border-b border-ink/10 pb-3 text-xs text-ink-subtle">
          <span className="font-mono tracking-wider uppercase">Ruang Pengelola</span>
          {needsSetup ? (
            <ShieldCheck className="h-4 w-4 text-emerald" aria-hidden="true" />
          ) : (
            <KeyRound className="h-4 w-4 text-emerald" aria-hidden="true" />
          )}
        </div>

        {needsSetup ? (
          <>
            <h1 className="mt-5 font-serif text-2xl font-medium text-ink">
              Aktivasi Akun Pengelola Pertama
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Belum ada akun pengelola terdaftar. Buat akun administrator pertama untuk mengelola koleksi, kategori, dan profil penulis.
            </p>

            <form onSubmit={handleSetup} noValidate className="mt-6 space-y-4">
              {hasErrorSummary && (
                <div
                  ref={errorSummaryRef}
                  tabIndex={-1}
                  role="alert"
                  aria-labelledby="setup-error-summary-title"
                  className="rounded-xl border border-burgundy/35 bg-burgundy/10 p-3.5 text-xs text-burgundy focus-visible:ring-2 focus-visible:ring-burgundy/50 focus-visible:outline-none"
                >
                  <p id="setup-error-summary-title" className="font-semibold">
                    Periksa kembali isian berikut:
                  </p>
                  {serverError && <p className="mt-1">{serverError}</p>}
                  {fieldErrors.length > 0 && (
                    <ul className="mt-1.5 list-disc space-y-1 pl-4">
                      {fieldErrors.map((err) => (
                        <li key={err.fieldId}>
                          <a
                            href={`#${err.fieldId}`}
                            onClick={(e) => focusField(e, err.fieldId)}
                            className="font-medium underline hover:text-ink"
                          >
                            {err.label}: {err.message}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="setup-nama" className="block text-xs font-semibold text-ink">
                  Nama Tampilan
                </label>
                <input
                  id="setup-nama"
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Dr. H. Muhammad Fakih Khusni"
                  aria-invalid={Boolean(getFieldError('setup-nama'))}
                  className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
                />
                {getFieldError('setup-nama') && (
                  <p className="mt-1 text-xs text-burgundy">{getFieldError('setup-nama')}</p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="setup-username" className="block text-xs font-semibold text-ink">
                    Username
                  </label>
                  <input
                    id="setup-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="fakih"
                    autoComplete="username"
                    aria-invalid={Boolean(getFieldError('setup-username'))}
                    className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
                  />
                  {getFieldError('setup-username') && (
                    <p className="mt-1 text-xs text-burgundy">{getFieldError('setup-username')}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="setup-email" className="block text-xs font-semibold text-ink">
                    Email
                  </label>
                  <input
                    id="setup-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="pengelola@pustaka.id"
                    autoComplete="email"
                    aria-invalid={Boolean(getFieldError('setup-email'))}
                    className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
                  />
                  {getFieldError('setup-email') && (
                    <p className="mt-1 text-xs text-burgundy">{getFieldError('setup-email')}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="setup-password" className="block text-xs font-semibold text-ink">
                  Kata Sandi (minimal 8 karakter)
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="setup-password"
                    type={showSetupPassword ? 'text' : 'password'}
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    autoComplete="new-password"
                    aria-invalid={Boolean(getFieldError('setup-password'))}
                    className="glass-input h-10 w-full rounded-xl pr-11 pl-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSetupPassword((prev) => !prev)}
                    aria-label={showSetupPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    aria-pressed={showSetupPassword}
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-ink-subtle hover:text-ink"
                  >
                    {showSetupPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {getFieldError('setup-password') && (
                  <p className="mt-1 text-xs text-burgundy">{getFieldError('setup-password')}</p>
                )}
              </div>

              <div>
                <label htmlFor="setup-confirm" className="block text-xs font-semibold text-ink">
                  Ulangi Kata Sandi
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="setup-confirm"
                    type={showSetupConfirm ? 'text' : 'password'}
                    value={setupConfirm}
                    onChange={(e) => setSetupConfirm(e.target.value)}
                    autoComplete="new-password"
                    aria-invalid={Boolean(getFieldError('setup-confirm'))}
                    className="glass-input h-10 w-full rounded-xl pr-11 pl-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSetupConfirm((prev) => !prev)}
                    aria-label={showSetupConfirm ? 'Sembunyikan ulangi kata sandi' : 'Tampilkan ulangi kata sandi'}
                    aria-pressed={showSetupConfirm}
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-ink-subtle hover:text-ink"
                  >
                    {showSetupConfirm ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {getFieldError('setup-confirm') && (
                  <p className="mt-1 text-xs text-burgundy">{getFieldError('setup-confirm')}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="glass-btn-primary min-h-[44px] w-full rounded-xl py-2.5 text-sm font-semibold transition-all disabled:opacity-60 sm:min-h-0"
              >
                {submitting ? 'Mengaktifkan…' : 'Aktifkan & Masuk Pengelola'}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="mt-5 font-serif text-2xl font-medium text-ink">
              Masuk Ruang Pengelola
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Halaman ini khusus pengelola perpustakaan untuk memperbarui katalog dan profil penulis.
            </p>

            <form onSubmit={handleLogin} noValidate className="mt-6 space-y-4">
              {hasErrorSummary && (
                <div
                  ref={errorSummaryRef}
                  tabIndex={-1}
                  role="alert"
                  aria-labelledby="login-error-summary-title"
                  className="rounded-xl border border-burgundy/35 bg-burgundy/10 p-3.5 text-xs text-burgundy focus-visible:ring-2 focus-visible:ring-burgundy/50 focus-visible:outline-none"
                >
                  <p id="login-error-summary-title" className="font-semibold">
                    Gagal masuk ke ruang pengelola:
                  </p>
                  {serverError && <p className="mt-1">{serverError}</p>}
                  {fieldErrors.length > 0 && (
                    <ul className="mt-1.5 list-disc space-y-1 pl-4">
                      {fieldErrors.map((err) => (
                        <li key={err.fieldId}>
                          <a
                            href={`#${err.fieldId}`}
                            onClick={(e) => focusField(e, err.fieldId)}
                            className="font-medium underline hover:text-ink"
                          >
                            {err.label}: {err.message}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="login-identitas" className="block text-xs font-semibold text-ink">
                  Username atau Email
                </label>
                <input
                  id="login-identitas"
                  type="text"
                  value={identitas}
                  onChange={(e) => setIdentitas(e.target.value)}
                  autoComplete="username"
                  aria-invalid={Boolean(getFieldError('login-identitas'))}
                  className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
                />
                {getFieldError('login-identitas') && (
                  <p className="mt-1 text-xs text-burgundy">{getFieldError('login-identitas')}</p>
                )}
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-ink">
                  Kata Sandi
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="login-password"
                    type={showLoginPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    aria-invalid={Boolean(getFieldError('login-password'))}
                    className="glass-input h-10 w-full rounded-xl pr-11 pl-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    aria-pressed={showLoginPassword}
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-ink-subtle hover:text-ink"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {getFieldError('login-password') && (
                  <p className="mt-1 text-xs text-burgundy">{getFieldError('login-password')}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="glass-btn-primary min-h-[44px] w-full rounded-xl py-2.5 text-sm font-semibold transition-all disabled:opacity-60 sm:min-h-0"
              >
                {submitting ? 'Memeriksa…' : 'Masuk'}
              </button>
            </form>
          </>
        )}

        <div className="mt-6 border-t border-ink/10 pt-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Kembali ke Perpustakaan
          </Link>
        </div>
      </div>
    </div>
  );
}
