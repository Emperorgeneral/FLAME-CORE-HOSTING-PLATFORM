import { useEffect, useState, type ReactNode } from 'react'
import { apiClient, type EmailSettings } from '@/api/client'

const defaultSettings: EmailSettings = {
  host: '',
  port: '587',
  user: '',
  pass: '',
  from_email: 'hello@flamecoretechltd.com',
  from_name: 'Flame Core Technologies LTD',
  tls: 'true',
}

export function AdminEmailSettings({ onToast }: { onToast: (message: string) => void }) {
  const [settings, setSettings] = useState<EmailSettings>(defaultSettings)
  const [testRecipient, setTestRecipient] = useState('')
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    apiClient.adminEmailSettings()
      .then((result) => setSettings((prev) => ({ ...prev, ...result } as EmailSettings)))
      .catch((error) => {
        console.error(error)
      })
  }, [])

  async function saveSettings() {
    try {
      setSaving(true)
      await apiClient.adminUpdateEmailSettings(settings)
      onToast('EMAIL · company mailbox settings saved')
    } catch (error: any) {
      console.error(error)
      onToast(`EMAIL · ${error.message || 'failed to save settings'}`)
    } finally {
      setSaving(false)
    }
  }

  async function testSettings() {
    try {
      setTesting(true)
      await apiClient.adminTestEmailSettings(testRecipient || undefined)
      onToast('EMAIL · smtp verified and test message queued')
    } catch (error: any) {
      console.error(error)
      onToast(`EMAIL · ${error.message || 'smtp test failed'}`)
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="rounded-[24px] border border-white/[0.06] bg-[#0a0709]/40 p-6">
      <div className="mb-4 flex items-center gap-2">
        <span className="text-[16px]">📧</span>
        <div>
          <div className="text-[14px] font-[650] text-[#E8E6E3]">Company mailbox configuration</div>
          <div className="mt-1 text-[12px] text-[#6B6560]">Use your official company email for admin login notices and outbound campaigns.</div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="SMTP Host">
          <input value={settings.host} onChange={(e) => setSettings({ ...settings, host: e.target.value })} placeholder="smtp.flamecoretechltd.com" className={inputClass} />
        </Field>
        <Field label="Port">
          <input value={settings.port} onChange={(e) => setSettings({ ...settings, port: e.target.value })} placeholder="587" className={inputClass} />
        </Field>
        <Field label="Company email username">
          <input value={settings.user} onChange={(e) => setSettings({ ...settings, user: e.target.value })} placeholder="hello@flamecoretechltd.com" className={inputClass} />
        </Field>
        <Field label="Password / app password">
          <input type="password" value={settings.pass} onChange={(e) => setSettings({ ...settings, pass: e.target.value })} placeholder="••••••••" className={inputClass} />
        </Field>
        <Field label="From email">
          <input value={settings.from_email} onChange={(e) => setSettings({ ...settings, from_email: e.target.value })} placeholder="hello@flamecoretechltd.com" className={inputClass} />
        </Field>
        <Field label="From name">
          <input value={settings.from_name} onChange={(e) => setSettings({ ...settings, from_name: e.target.value })} placeholder="Flame Core Technologies LTD" className={inputClass} />
        </Field>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[0.5fr_1fr]">
        <Field label="TLS">
          <select value={settings.tls} onChange={(e) => setSettings({ ...settings, tls: e.target.value })} className={inputClass}>
            <option value="true">Enabled</option>
            <option value="false">Disabled</option>
          </select>
        </Field>
        <Field label="Test recipient">
          <input value={testRecipient} onChange={(e) => setTestRecipient(e.target.value)} placeholder="ops@flamecoretechltd.com" className={inputClass} />
        </Field>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button onClick={saveSettings} disabled={saving} className="rounded-full bg-[#FF4D1F] px-5 py-2.5 text-sm font-semibold text-[#050407] transition hover:bg-[#ff6438] disabled:opacity-60">
          {saving ? 'Saving…' : 'Save company email'}
        </button>
        <button onClick={testSettings} disabled={testing} className="rounded-full border border-white/[0.08] px-5 py-2.5 text-sm text-[#A8A29C] transition hover:text-[#E8E6E3] disabled:opacity-60">
          {testing ? 'Testing…' : 'Send test email'}
        </button>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-[10px] font-[600] uppercase tracking-[0.12em] text-[#6B6560]">{label}</label>
      {children}
    </div>
  )
}

const inputClass =
  'w-full h-11 rounded-2xl border border-white/[0.08] bg-[#050407] px-4 text-[13px] text-[#E8E6E3] placeholder-[#4a4540] focus:outline-none focus:border-[#FF4D1F]/50'
