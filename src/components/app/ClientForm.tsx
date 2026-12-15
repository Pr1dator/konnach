import { useState, type FormEvent } from 'react'
import { CITIES, CLIENT_TYPES, type City, type Client, type ClientInput, type ClientType } from '@shared/types'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input, Select, Textarea } from '@/components/ui/Field'
import { FormError } from '@/components/ui/States'
import { api, toApiError, type ApiError } from '@/lib/api'
import { useLang } from '@/lib/i18n'

const EMPTY: ClientInput = { name: '', type: 'grocery', contact: '', phone: '', city: 'sfax', notes: '' }

/** Creates a client, or edits `client` when given. Mounted only while open. */
export function ClientForm({ client, onClose, onSaved }: { client?: Client; onClose: () => void; onSaved: (client: Client) => void }) {
  const { dict } = useLang()
  const text = dict.clients
  const [form, setForm] = useState<ClientInput>(() =>
    client
      ? { name: client.name, type: client.type, contact: client.contact, phone: client.phone, city: client.city, notes: client.notes }
      : EMPTY,
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)
  const set = (patch: Partial<ClientInput>) => setForm((current) => ({ ...current, ...patch }))

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const saved = await api<{ client: Client }>(client ? `/api/clients/${client.id}` : '/api/clients', client ? 'PUT' : 'POST', form)
      onSaved(saved.client)
    } catch (reason) {
      setError(toApiError(reason))
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={onClose} title={client ? text.edit : text.add}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Input className="sm:col-span-2" label={text.name} required minLength={2} maxLength={80} value={form.name} onChange={(event) => set({ name: event.target.value })} error={Boolean(error?.fields.name)} />
        <Select label={text.type} value={form.type} onChange={(event) => set({ type: event.target.value as ClientType })} options={CLIENT_TYPES.map((key) => [key, dict.type[key]])} />
        <Select label={dict.ui.city} value={form.city} onChange={(event) => set({ city: event.target.value as City })} options={CITIES.map((key) => [key, dict.city[key]])} />
        <Input label={text.contact} required minLength={2} maxLength={80} value={form.contact} onChange={(event) => set({ contact: event.target.value })} error={Boolean(error?.fields.contact)} />
        <Input label={text.phone} required type="tel" dir="ltr" placeholder="+216 00 000 000" pattern="\+?[\d ]{8,20}" value={form.phone} onChange={(event) => set({ phone: event.target.value })} error={Boolean(error?.fields.phone)} />
        <div className="sm:col-span-2">
          <Textarea label={dict.orders.notes} optional value={form.notes} onChange={(notes) => set({ notes })} />
        </div>
        <FormError error={error} className="sm:col-span-2" />
        <div className="flex justify-end gap-2 border-t border-rule pt-5 sm:col-span-2">
          <Button variant="ghost" onClick={onClose}>{dict.ui.cancel}</Button>
          <Button type="submit" disabled={busy}>{busy ? dict.ui.saving : dict.ui.save}</Button>
        </div>
      </form>
    </Dialog>
  )
}
