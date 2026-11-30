'use client'
import { useFormState } from 'react-dom'
import { login } from './actions'
import SubmitButton from '@/components/SubmitButton'

export default function LoginForm() {
  const [state, aksi] = useFormState(login, null)
  return (
    <form action={aksi} className="space-y-4">
      <div>
        <label htmlFor="identitas" className="label">Username atau email</label>
        <input id="identitas" name="identitas" className="input" autoComplete="username" required />
      </div>
      <div>
        <label htmlFor="sandi" className="label">Sandi</label>
        <input id="sandi" name="sandi" type="password" className="input" autoComplete="current-password" required />
      </div>
      {state?.error && <p role="alert" className="rounded bg-anggur/10 px-3 py-2 text-sm text-anggur">{state.error}</p>}
      <SubmitButton pendingText="Memeriksa…" className="btn-primary w-full">Masuk</SubmitButton>
    </form>
  )
}
