import { Eye, EyeOff } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { changeAdminPassword, updateAdminAccount } from '../../lib/api';
import { tanggal } from '../../lib/catalog';
import type { AdminUser } from '../../types';

interface AdminAccountPageProps {
  admin: AdminUser;
  onAdminUpdated: (nextAdmin: AdminUser) => void;
}

interface FieldErrorItem {
  fieldId: string;
  label: string;
  message: string;
}

export default function AdminAccountPage({ admin, onAdminUpdated }: AdminAccountPageProps) {
  const accountErrorRef = useRef<HTMLDivElement>(null);
  const pwdErrorRef = useRef<HTMLDivElement>(null);

  const [nama, setNama] = useState(admin.nama || '');
  const [username, setUsername] = useState(admin.username);
  const [email, setEmail] = useState(admin.email);
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [accountErrors, setAccountErrors] = useState<FieldErrorItem[]>([]);
  const [accountMsg, setAccountMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [savingAccount, setSavingAccount] = useState(false);

  const [lama, setLama] = useState('');
  const [baru, setBaru] = useState('');
  const [ulang, setUlang] = useState('');
  const [showLama, setShowLama] = useState(false);
  const [showBaru, setShowBaru] = useState(false);
  const [showUlang, setShowUlang] = useState(false);
  const [pwdErrors, setPwdErrors] = useState<FieldErrorItem[]>([]);
  const [pwdMsg, setPwdMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [savingPwd, setSavingPwd] = useState(false);

  const focusField = (e: React.MouseEvent<HTMLAnchorElement>, fieldId: string) => {
    e.preventDefault();
    document.getElementById(fieldId)?.focus();
  };

  const handleAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountMsg(null);

    const errors: FieldErrorItem[] = [];
    if (!username.trim()) {
      errors.push({
        fieldId: 'akun-username',
        label: 'Username',
        message: 'Username wajib diisi.',
      });
    }
    if (!email.trim() || !email.includes('@')) {
      errors.push({
        fieldId: 'akun-email',
        label: 'Email',
        message: 'Masukkan alamat email yang valid.',
      });
    }
    if (!confirmPwd) {
      errors.push({
        fieldId: 'akun-sandi',
        label: 'Sandi Saat Ini',
        message: 'Masukkan kata sandi saat ini untuk konfirmasi.',
      });
    }

    if (errors.length > 0) {
      setAccountErrors(errors);
      window.requestAnimationFrame(() => accountErrorRef.current?.focus());
      return;
    }

    setAccountErrors([]);
    setSavingAccount(true);
    try {
      const res = await updateAdminAccount({
        nama: nama.trim(),
        username: username.trim(),
        email: email.trim(),
        sandi: confirmPwd,
      });
      onAdminUpdated(res.admin);
      setConfirmPwd('');
      setAccountMsg({ type: 'ok', text: 'Data akun berhasil diperbarui.' });
    } catch (err) {
      setAccountMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memperbarui akun.',
      });
      window.requestAnimationFrame(() => accountErrorRef.current?.focus());
    } finally {
      setSavingAccount(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);

    const errors: FieldErrorItem[] = [];
    if (!lama) {
      errors.push({
        fieldId: 'pwd-lama',
        label: 'Sandi Saat Ini',
        message: 'Masukkan kata sandi Anda saat ini.',
      });
    }
    if (baru.length < 8) {
      errors.push({
        fieldId: 'pwd-baru',
        label: 'Sandi Baru',
        message: 'Kata sandi baru minimal 8 karakter.',
      });
    }
    if (ulang !== baru || !ulang) {
      errors.push({
        fieldId: 'pwd-ulang',
        label: 'Ulangi Sandi Baru',
        message: 'Konfirmasi kata sandi baru tidak cocok.',
      });
    }

    if (errors.length > 0) {
      setPwdErrors(errors);
      window.requestAnimationFrame(() => pwdErrorRef.current?.focus());
      return;
    }

    setPwdErrors([]);
    setSavingPwd(true);
    try {
      const res = await changeAdminPassword({ lama, baru, ulang });
      setLama('');
      setBaru('');
      setUlang('');
      setPwdMsg({ type: 'ok', text: res.message || 'Sandi berhasil diperbarui.' });
    } catch (err) {
      setPwdMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengganti sandi.',
      });
      window.requestAnimationFrame(() => pwdErrorRef.current?.focus());
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-8">
      <div className="border-b border-ink/10 pb-5">
        <h1 className="font-serif text-3xl font-medium text-ink">Akun Pengelola</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Kelola identitas masuk serta keamanan kata sandi akun Anda.
        </p>
      </div>

      <section className="glass-surface rounded-2xl p-6">
        <h2 className="border-b border-ink/10 pb-3 font-serif text-lg font-medium text-ink">
          Ringkasan Akun
        </h2>
        <dl className="mt-4 grid grid-cols-[8rem_1fr] gap-y-2.5 text-sm">
          <dt className="text-ink-subtle">Nama</dt>
          <dd className="font-medium text-ink">{admin.nama || '-'}</dd>
          <dt className="text-ink-subtle">Username</dt>
          <dd className="font-mono text-xs text-ink">{admin.username}</dd>
          <dt className="text-ink-subtle">Email</dt>
          <dd className="text-ink">{admin.email}</dd>
          <dt className="text-ink-subtle">Terdaftar</dt>
          <dd className="text-ink-muted">{tanggal(admin.created_at)}</dd>
        </dl>
      </section>

      <form onSubmit={handleAccountSubmit} noValidate className="glass-surface space-y-4 rounded-2xl p-6">
        <h2 className="border-b border-ink/10 pb-3 font-serif text-lg font-medium text-ink">
          Perbarui Data Akun
        </h2>

        {(accountErrors.length > 0 || accountMsg?.type === 'error') && (
          <div
            ref={accountErrorRef}
            tabIndex={-1}
            role="alert"
            className="rounded-xl border border-burgundy/35 bg-burgundy/10 p-3.5 text-xs text-burgundy focus-visible:ring-2 focus-visible:ring-burgundy/50 focus-visible:outline-none"
          >
            <p className="font-semibold">Periksa kembali data akun:</p>
            {accountMsg?.type === 'error' && <p className="mt-1">{accountMsg.text}</p>}
            {accountErrors.length > 0 && (
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                {accountErrors.map((err) => (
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
          <label htmlFor="akun-nama" className="block text-xs font-semibold text-ink">
            Nama Tampilan
          </label>
          <input
            id="akun-nama"
            type="text"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
          />
        </div>

        <div>
          <label htmlFor="akun-username" className="block text-xs font-semibold text-ink">
            Username
          </label>
          <input
            id="akun-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
          />
        </div>

        <div>
          <label htmlFor="akun-email" className="block text-xs font-semibold text-ink">
            Email
          </label>
          <input
            id="akun-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
          />
        </div>

        <div>
          <label htmlFor="akun-sandi" className="block text-xs font-semibold text-ink">
            Sandi Saat Ini (konfirmasi)
          </label>
          <div className="relative mt-1.5">
            <input
              id="akun-sandi"
              type={showConfirmPwd ? 'text' : 'password'}
              value={confirmPwd}
              onChange={(e) => setConfirmPwd(e.target.value)}
              autoComplete="current-password"
              className="glass-input h-10 w-full rounded-xl pr-11 pl-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPwd((prev) => !prev)}
              aria-label={showConfirmPwd ? 'Sembunyikan sandi saat ini' : 'Tampilkan sandi saat ini'}
              aria-pressed={showConfirmPwd}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-ink-subtle hover:text-ink"
            >
              {showConfirmPwd ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {accountMsg?.type === 'ok' && (
          <p role="status" className="rounded-xl border border-emerald/25 bg-emerald-tint px-3 py-2 text-xs font-medium text-emerald">
            {accountMsg.text}
          </p>
        )}

        <button
          type="submit"
          disabled={savingAccount}
          className="glass-btn-primary rounded-xl px-5 py-2.5 text-sm font-semibold transition-all disabled:opacity-60"
        >
          {savingAccount ? 'Menyimpan…' : 'Simpan Data Akun'}
        </button>
      </form>

      <form onSubmit={handlePasswordSubmit} noValidate className="glass-surface space-y-4 rounded-2xl p-6">
        <h2 className="border-b border-ink/10 pb-3 font-serif text-lg font-medium text-ink">
          Keamanan: Ganti Kata Sandi
        </h2>

        {(pwdErrors.length > 0 || pwdMsg?.type === 'error') && (
          <div
            ref={pwdErrorRef}
            tabIndex={-1}
            role="alert"
            className="rounded-xl border border-burgundy/35 bg-burgundy/10 p-3.5 text-xs text-burgundy focus-visible:ring-2 focus-visible:ring-burgundy/50 focus-visible:outline-none"
          >
            <p className="font-semibold">Periksa kembali kata sandi:</p>
            {pwdMsg?.type === 'error' && <p className="mt-1">{pwdMsg.text}</p>}
            {pwdErrors.length > 0 && (
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                {pwdErrors.map((err) => (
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
          <label htmlFor="pwd-lama" className="block text-xs font-semibold text-ink">
            Sandi Saat Ini
          </label>
          <div className="relative mt-1.5">
            <input
              id="pwd-lama"
              type={showLama ? 'text' : 'password'}
              value={lama}
              onChange={(e) => setLama(e.target.value)}
              autoComplete="current-password"
              className="glass-input h-10 w-full rounded-xl pr-11 pl-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowLama((prev) => !prev)}
              aria-label={showLama ? 'Sembunyikan sandi saat ini' : 'Tampilkan sandi saat ini'}
              aria-pressed={showLama}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-ink-subtle hover:text-ink"
            >
              {showLama ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="pwd-baru" className="block text-xs font-semibold text-ink">
            Sandi Baru (minimal 8 karakter)
          </label>
          <div className="relative mt-1.5">
            <input
              id="pwd-baru"
              type={showBaru ? 'text' : 'password'}
              value={baru}
              onChange={(e) => setBaru(e.target.value)}
              autoComplete="new-password"
              className="glass-input h-10 w-full rounded-xl pr-11 pl-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowBaru((prev) => !prev)}
              aria-label={showBaru ? 'Sembunyikan sandi baru' : 'Tampilkan sandi baru'}
              aria-pressed={showBaru}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-ink-subtle hover:text-ink"
            >
              {showBaru ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="pwd-ulang" className="block text-xs font-semibold text-ink">
            Ulangi Sandi Baru
          </label>
          <div className="relative mt-1.5">
            <input
              id="pwd-ulang"
              type={showUlang ? 'text' : 'password'}
              value={ulang}
              onChange={(e) => setUlang(e.target.value)}
              autoComplete="new-password"
              className="glass-input h-10 w-full rounded-xl pr-11 pl-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowUlang((prev) => !prev)}
              aria-label={showUlang ? 'Sembunyikan ulangi sandi baru' : 'Tampilkan ulangi sandi baru'}
              aria-pressed={showUlang}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-ink-subtle hover:text-ink"
            >
              {showUlang ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {pwdMsg?.type === 'ok' && (
          <p role="status" className="rounded-xl border border-emerald/25 bg-emerald-tint px-3 py-2 text-xs font-medium text-emerald">
            {pwdMsg.text}
          </p>
        )}

        <button
          type="submit"
          disabled={savingPwd}
          className="glass-btn-primary rounded-xl px-5 py-2.5 text-sm font-semibold transition-all disabled:opacity-60"
        >
          {savingPwd ? 'Memperbarui…' : 'Ganti Kata Sandi'}
        </button>
      </form>
    </div>
  );
}
