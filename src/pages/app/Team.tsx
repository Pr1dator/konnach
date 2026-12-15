import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { ROLES, type Role, type TeamUser, type UserCreate, type UserPatch } from '@shared/types'
import { PageHeader } from '@/components/app/Filters'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input, Select } from '@/components/ui/Field'
import { ErrorPanel, FormError, SkeletonRows } from '@/components/ui/States'
import { api, toApiError, type ApiError } from '@/lib/api'
import { fill, useLang } from '@/lib/i18n'
import { useSession } from '@/lib/session'
import { useRemote } from '@/lib/useRemote'
import { cn } from '@/lib/utils'

export default function Team() {
  const { dict } = useLang()
  const text = dict.team
  const { user: me } = useSession()
  const team = useRemote<{ items: TeamUser[] }>('/api/users')
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState<ApiError | null>(null)

  async function patch(id: string, change: UserPatch) {
    setBusy(id)
    setError(null)
    try {
      await api(`/api/users/${id}`, 'PATCH', change)
      team.reload()
    } catch (reason) {
      setError(toApiError(reason))
    } finally {
      setBusy('')
    }
  }

  return (
    <>
      <PageHeader title={text.title} note={text.body}>
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden="true" className="size-4" />
          {text.add}
        </Button>
      </PageHeader>
      <FormError error={error} className="mb-4" />

      {team.error ? (
        <ErrorPanel error={team.error} onRetry={team.reload} />
      ) : !team.data ? (
        <SkeletonRows rows={3} />
      ) : (
        <ul className="card divide-y divide-line">
          {team.data.items.map((user) => {
            const locked = user.id === me?.id || user.demo
            return (
              <li key={user.id} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-4 text-sm sm:grid-cols-[1fr_auto_auto] sm:px-5">
                <div className={cn('min-w-0 max-sm:col-span-2', !user.active && 'text-muted')}>
                  <p className="truncate font-medium">
                    {user.name}
                    {user.id === me?.id ? <span className="font-normal text-muted"> ({text.you})</span> : null}
                  </p>
                  <p className="truncate text-muted"><bdi>{user.email}</bdi></p>
                </div>
                {locked ? (
                  <span className="text-muted">{dict.role[user.role]}</span>
                ) : (
                  <select
                    aria-label={fill(text.changeRole, { name: user.name })}
                    value={user.role}
                    disabled={busy === user.id}
                    onChange={(event) => patch(user.id, { role: event.target.value as Role })}
                    className="control w-36"
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>{dict.role[role]}</option>
                    ))}
                  </select>
                )}
                {locked ? (
                  <span className="text-ok sm:w-28 sm:text-end">{text.active}</span>
                ) : (
                  <Button variant={user.active ? 'danger' : 'line'} className="sm:w-28" disabled={busy === user.id} onClick={() => patch(user.id, { active: !user.active })}>
                    {user.active ? text.disable : text.enable}
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {creating ? (
        <UserForm
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false)
            team.reload()
          }}
        />
      ) : null}
    </>
  )
}

function UserForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { dict } = useLang()
  const text = dict.team
  const [form, setForm] = useState<UserCreate>({ name: '', email: '', password: '', role: 'employee' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)
  const set = (patch: Partial<UserCreate>) => setForm((current) => ({ ...current, ...patch }))

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api('/api/users', 'POST', form)
      onSaved()
    } catch (reason) {
      setError(toApiError(reason))
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={onClose} title={text.add}>
      <form onSubmit={submit} className="grid gap-4">
        <Input label={text.name} required minLength={2} maxLength={60} value={form.name} onChange={(event) => set({ name: event.target.value })} error={Boolean(error?.fields.name)} />
        <Input label={dict.login.email} required type="email" dir="ltr" autoComplete="off" value={form.email} onChange={(event) => set({ email: event.target.value })} error={Boolean(error?.fields.email)} />
        <Input label={text.password} required type="password" dir="ltr" autoComplete="new-password" minLength={8} maxLength={72} value={form.password} onChange={(event) => set({ password: event.target.value })} error={Boolean(error?.fields.password)} />
        <Select label={text.role} value={form.role} onChange={(event) => set({ role: event.target.value as Role })} options={ROLES.map((role) => [role, dict.role[role]])} />
        <FormError error={error} />
        <div className="flex justify-end gap-2 border-t border-rule pt-5">
          <Button variant="ghost" onClick={onClose}>{dict.ui.cancel}</Button>
          <Button type="submit" disabled={busy}>{busy ? dict.ui.saving : dict.ui.save}</Button>
        </div>
      </form>
    </Dialog>
  )
}
