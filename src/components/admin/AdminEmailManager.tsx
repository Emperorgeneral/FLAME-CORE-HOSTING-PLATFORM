import { useEffect, useState, type ReactNode } from 'react'
import { apiClient } from '@/api/client'

interface Email {
  id: string
  recipient: string
  template: string
  subject: string
  status: 'pending' | 'sending' | 'sent' | 'failed'
  created_at: string
  sent_at?: string
  error?: string
}

interface EmailStats {
  total: number
  sent: number
  pending: number
  failed: number
  delivery_rate: number
}

export function AdminEmailManager() {
  const [emails, setEmails] = useState<Email[]>([])
  const [stats, setStats] = useState<EmailStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [filterStatus, setFilterStatus] = useState('')
  const [filterRecipient, setFilterRecipient] = useState('')
  const [showComposer, setShowComposer] = useState(false)
  const [segment, setSegment] = useState<'single' | 'all' | 'active' | 'verified'>('single')
  const [recipient, setRecipient] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')

  async function fetchEmails() {
    try {
      setLoading(true)
      const response = await apiClient.adminEmails(page, filterStatus, filterRecipient)
      setEmails(response.emails)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchStats() {
    try {
      const result = await apiClient.adminEmailStats()
      setStats(result as EmailStats)
    } catch (error) {
      console.error(error)
    }
  }

  async function handleSendEmail(e: React.FormEvent) {
    e.preventDefault()
    if (!subject.trim() || !body.trim() || (segment === 'single' && !recipient.trim())) {
      setMessage('Fill the required fields before sending.')
      return
    }

    try {
      setSending(true)
      await apiClient.adminSendEmail({
        recipient: segment === 'single' ? recipient.trim() : undefined,
        segment: segment === 'single' ? undefined : segment,
        subject: subject.trim(),
        body: body.trim(),
      })
      setMessage('Email queued successfully.')
      setRecipient('')
      setSubject('')
      setBody('')
      setSegment('single')
      setTimeout(() => setShowComposer(false), 1000)
      await Promise.all([fetchEmails(), fetchStats()])
    } catch (error) {
      console.error(error)
      setMessage('Failed to queue email.')
    } finally {
      setSending(false)
    }
  }

  async function handleDeleteEmail(id: string) {
    if (!confirm('Delete this pending email?')) return
    try {
      await apiClient.adminDeleteEmail(id)
      setMessage('Pending email deleted.')
      await fetchEmails()
    } catch (error) {
      console.error(error)
      setMessage('Failed to delete email.')
    }
  }

  useEffect(() => {
    fetchEmails()
    fetchStats()
  }, [page, filterStatus, filterRecipient])

  return (
    <div className="rounded-[28px] border border-white/[0.08] bg-[#0b0a0e] p-6 text-white shadow-[0_32px_120px_rgba(0,0,0,0.35)]">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Email operations</h2>
          <p className="mt-1 text-sm text-[#A8A29C]">Send campaigns from your company mailbox and monitor delivery from one place.</p>
        </div>
        <button onClick={() => setShowComposer((value) => !value)} className="rounded-full bg-[#FF4D1F] px-4 py-2 text-sm font-semibold text-[#050407] transition hover:bg-[#ff6438]">
          Compose email
        </button>
      </div>

      {stats && (
        <div className="mb-6 grid gap-4 md:grid-cols-4">
          <StatCard label="Sent" value={stats.sent} tone="text-[#27D17F]" />
          <StatCard label="Pending" value={stats.pending} tone="text-[#FFBD2E]" />
          <StatCard label="Failed" value={stats.failed} tone="text-[#FF8A80]" />
          <StatCard label="Delivery rate" value={`${stats.delivery_rate}%`} tone="text-white" />
        </div>
      )}

      {showComposer && (
        <div className="mb-6 rounded-[24px] border border-white/[0.08] bg-[#121116] p-5">
          <form onSubmit={handleSendEmail}>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Audience">
                <select value={segment} onChange={(e) => setSegment(e.target.value as any)} className={inputClass}>
                  <option value="single">Single recipient</option>
                  <option value="all">All users</option>
                  <option value="active">Active users</option>
                  <option value="verified">Verified users</option>
                </select>
              </Field>
              <Field label="Recipient">
                <input value={recipient} onChange={(e) => setRecipient(e.target.value)} disabled={segment !== 'single'} className={`${inputClass} disabled:opacity-50`} placeholder="client@company.com" />
              </Field>
            </div>

            <Field label="Subject" className="mt-4">
              <input value={subject} onChange={(e) => setSubject(e.target.value)} className={inputClass} placeholder="Important update from Flame Core" />
            </Field>

            <Field label="Message body" className="mt-4">
              <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={7} className={textareaClass} placeholder="Write your message here. HTML is supported." />
            </Field>

            <div className="mt-5 flex flex-wrap gap-3">
              <button disabled={sending} className="rounded-full bg-[#FF4D1F] px-5 py-2.5 text-sm font-semibold text-[#050407] transition hover:bg-[#ff6438] disabled:opacity-60">
                {sending ? 'Queueing…' : 'Queue email'}
              </button>
              <button type="button" onClick={() => setShowComposer(false)} className="rounded-full border border-white/[0.08] px-5 py-2.5 text-sm text-[#A8A29C] transition hover:text-white">
                Cancel
              </button>
            </div>
            {message && <p className="mt-3 text-sm text-[#FFBD2E]">{message}</p>}
          </form>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-4">
        <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1) }} className={inputClass}>
          <option value="">All statuses</option>
          <option value="sent">Sent</option>
          <option value="pending">Pending</option>
          <option value="sending">Sending</option>
          <option value="failed">Failed</option>
        </select>
        <input value={filterRecipient} onChange={(e) => { setFilterRecipient(e.target.value); setPage(1) }} className={`${inputClass} flex-1`} placeholder="Search recipient…" />
      </div>

      {loading ? (
        <div className="text-sm text-[#A8A29C]">Loading email activity…</div>
      ) : emails.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.08] p-6 text-center text-sm text-[#6B6560]">
          No emails found yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[24px] border border-white/[0.06]">
          <table className="w-full min-w-[720px] text-left">
            <thead className="bg-white/[0.03] text-xs uppercase tracking-[0.18em] text-[#6B6560]">
              <tr>
                <th className="px-4 py-3">Recipient</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Template</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] bg-[#09080c]">
              {emails.map((email) => (
                <tr key={email.id}>
                  <td className="px-4 py-3 text-sm text-white">{email.recipient}</td>
                  <td className="px-4 py-3 text-sm text-[#E8E6E3]">{email.subject}</td>
                  <td className="px-4 py-3 text-sm text-[#A8A29C]">{email.template}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      email.status === 'sent'
                        ? 'bg-[#27D17F]/10 text-[#27D17F]'
                        : email.status === 'failed'
                          ? 'bg-[#FF5F56]/10 text-[#FF8A80]'
                          : 'bg-[#FFBD2E]/10 text-[#FFBD2E]'
                    }`}>
                      {email.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-[#6B6560]">{new Date(email.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    {email.status === 'pending' ? (
                      <button onClick={() => handleDeleteEmail(email.id)} className="rounded-full border border-[#FF5F56]/25 px-3 py-1 text-xs text-[#FF8A80] transition hover:border-[#FF5F56]/45">
                        Delete
                      </button>
                    ) : (
                      <span className="text-xs text-[#6B6560]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && emails.length > 0 && (
        <div className="mt-4 flex items-center justify-between text-sm text-[#6B6560]">
          <span>Page {page}</span>
          <div className="flex gap-2">
            <button onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page === 1} className="rounded-full border border-white/[0.08] px-3 py-1.5 disabled:opacity-40">
              Prev
            </button>
            <button onClick={() => setPage((value) => value + 1)} className="rounded-full border border-white/[0.08] px-3 py-1.5">
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value, tone }: { label: string; value: string | number; tone: string }) {
  return (
    <div className="rounded-[22px] border border-white/[0.06] bg-[#121116] p-4">
      <div className="text-xs uppercase tracking-[0.18em] text-[#6B6560]">{label}</div>
      <div className={`mt-2 text-2xl font-semibold ${tone}`}>{value}</div>
    </div>
  )
}

function Field({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label className="mb-2 block text-[11px] uppercase tracking-[0.18em] text-[#6B6560]">{label}</label>
      {children}
    </div>
  )
}

const inputClass =
  'w-full rounded-2xl border border-white/[0.08] bg-[#060508] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#4d4642] focus:border-[#FF4D1F]/50'

const textareaClass =
  'w-full rounded-2xl border border-white/[0.08] bg-[#060508] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#4d4642] focus:border-[#FF4D1F]/50'
