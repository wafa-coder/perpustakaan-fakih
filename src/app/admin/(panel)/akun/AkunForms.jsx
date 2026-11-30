'use client'
import { useEffect, useRef } from 'react'
import { useFormState } from 'react-dom'
import { updateAkun, gantiSandi } from './actions'
import SubmitButton from '@/components/SubmitButton'

function Pesan({ state }) {
  if (state?.error) return <p role="alert" className="rounded bg-anggur/10 px-3 py-2 text-sm text-anggur">{state.error}</p>
  if (state?.ok) return <p role="status" className="rounded bg-hijau-light px-3 py-2 text-sm text-hijau">{state.ok}</p>
  return null
}

export default function AkunForms({ awal }) {
  const [sAkun, aksiAkun] = useFormState(updateAkun, null)
  const [sSandi, aksiSandi] = useFormState(gantiSandi, null)
  const formSandi = useRef(null)
  const inputSandiAkun = useRef(null)

  useEffect(() => { if (sSandi?.ok) formSandi.current?.reset() }, [sSandi])
  useEffect(() => { if (sAkun?.ok && inputSandiAkun.current) inputSandiAkun.current.value = '' }, [sAkun])

  return (
    <>
      <form action={aksiAkun} className="panel space-y-4">
        <h2 className="text-xl font-semibold">Edit data akun</h2>
        <div>
          <label htmlFor="nama" className="label">Nama tampilan</label>
          <input id="nama" name="nama" className="input" defaultValue={awal.nama} />
        </div>
        <div>
          <label htmlFor="username" className="label">Username (untuk login)</label>
          <input id="username" name="username" className="input" defaultValue={awal.username} autoComplete="username" required />
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" className="input" defaultValue={awal.email} autoComplete="email" required />
        </div>
        <div>
          <label htmlFor="sandi-akun" className="label">Sandi saat ini (untuk konfirmasi)</label>
          <input id="sandi-akun" ref={inputSandiAkun} name="sandi" type="password" className="input" autoComplete="current-password" required />
        </div>
        <Pesan state={sAkun} />
        <SubmitButton pendingText="Menyimpan…">Simpan data akun</SubmitButton>
      </form>

      <form ref={formSandi} action={aksiSandi} className="panel space-y-4">
        <h2 className="text-xl font-semibold">Keamanan akun: ganti sandi</h2>
        <div>
          <label htmlFor="lama" className="label">Sandi saat ini</label>
          <input id="lama" name="lama" type="password" className="input" autoComplete="current-password" required />
        </div>
        <div>
          <label htmlFor="baru" className="label">Sandi baru (minimal 8 karakter)</label>
          <input id="baru" name="baru" type="password" className="input" autoComplete="new-password" minLength={8} required />
        </div>
        <div>
          <label htmlFor="ulang" className="label">Ulangi sandi baru</label>
          <input id="ulang" name="ulang" type="password" className="input" autoComplete="new-password" minLength={8} required />
        </div>
        <Pesan state={sSandi} />
        <SubmitButton pendingText="Mengganti…">Ganti sandi</SubmitButton>
      </form>
    </>
  )
}
