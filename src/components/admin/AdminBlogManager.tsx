import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { apiClient, type BlogPost } from '@/api/client'

const emptyForm = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  cover_image_url: '',
  media_type: 'image' as 'image' | 'video',
  media_url: '',
  author_name: 'Flame Core Team',
  tags: '',
  status: 'draft' as 'draft' | 'published' | 'archived',
}

export function AdminBlogManager() {
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)

  const isEditing = useMemo(() => Boolean(editingId), [editingId])

  async function loadPosts() {
    try {
      setLoading(true)
      const result = await apiClient.adminBlogPosts()
      setPosts(result.posts)
    } catch (error) {
      console.error(error)
      setMessage('Failed to load blog posts')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPosts()
  }, [])

  function startCreate() {
    setEditingId(null)
    setForm(emptyForm)
    setMessage('')
  }

  function startEdit(post: BlogPost) {
    setEditingId(post.id)
    setForm({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt || '',
      content: post.content,
      cover_image_url: post.cover_image_url || '',
      media_type: post.media_type,
      media_url: post.media_url || '',
      author_name: post.author_name,
      tags: (post.tags || []).join(', '),
      status: post.status,
    })
    setMessage('')
  }

  async function savePost(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim() || !form.content.trim()) {
      setMessage('Title and content are required')
      return
    }

    const payload = {
      ...form,
      title: form.title.trim(),
      slug: form.slug.trim(),
      excerpt: form.excerpt.trim(),
      content: form.content.trim(),
      cover_image_url: form.cover_image_url.trim(),
      media_url: form.media_url.trim(),
      author_name: form.author_name.trim(),
      tags: form.tags,
    }

    try {
      setSaving(true)
      if (editingId) {
        await apiClient.adminUpdateBlogPost(editingId, payload)
        setMessage('Post updated')
      } else {
        await apiClient.adminCreateBlogPost(payload)
        setMessage('Post created')
      }
      startCreate()
      await loadPosts()
    } catch (error) {
      console.error(error)
      setMessage('Failed to save post')
    } finally {
      setSaving(false)
    }
  }

  async function deletePost(id: string) {
    if (!confirm('Delete this blog post?')) return
    try {
      await apiClient.adminDeleteBlogPost(id)
      setMessage('Post deleted')
      if (editingId === id) startCreate()
      await loadPosts()
    } catch (error) {
      console.error(error)
      setMessage('Failed to delete post')
    }
  }

  return (
    <div className="rounded-[28px] border border-white/[0.08] bg-[#0b0a0e] p-6 text-white shadow-[0_32px_120px_rgba(0,0,0,0.35)]">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Blog publishing studio</h2>
          <p className="mt-1 text-sm text-[#A8A29C]">Create, edit, and publish premium articles with image or video hero media.</p>
        </div>
        <button
          onClick={startCreate}
          className="rounded-full bg-[#FF4D1F] px-4 py-2 text-sm font-semibold text-[#050407] transition hover:bg-[#ff6438]"
        >
          New post
        </button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <form onSubmit={savePost} className="rounded-[24px] border border-white/[0.06] bg-[#111014] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-sm font-semibold text-[#E8E6E3]">{isEditing ? 'Edit post' : 'Create post'}</div>
            <span className="rounded-full border border-white/[0.08] px-2.5 py-1 text-[11px] uppercase tracking-[0.18em] text-[#6B6560]">
              {form.status}
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Title">
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} placeholder="Why modern hosting needs automation" />
            </Field>
            <Field label="Slug">
              <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={inputClass} placeholder="auto-generated-if-empty" />
            </Field>
            <Field label="Author">
              <input value={form.author_name} onChange={(e) => setForm({ ...form, author_name: e.target.value })} className={inputClass} placeholder="Flame Core Team" />
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as any })} className={inputClass}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </Field>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field label="Cover image URL">
              <input value={form.cover_image_url} onChange={(e) => setForm({ ...form, cover_image_url: e.target.value })} className={inputClass} placeholder="https://..." />
            </Field>
            <Field label="Media type">
              <select value={form.media_type} onChange={(e) => setForm({ ...form, media_type: e.target.value as any })} className={inputClass}>
                <option value="image">Image</option>
                <option value="video">Video</option>
              </select>
            </Field>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field label="Video / media URL">
              <input value={form.media_url} onChange={(e) => setForm({ ...form, media_url: e.target.value })} className={inputClass} placeholder="https://youtube.com/... or mp4 URL" />
            </Field>
            <Field label="Tags">
              <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className={inputClass} placeholder="cloud, devops, automation" />
            </Field>
          </div>

          <Field label="Excerpt" className="mt-4">
            <textarea value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} rows={3} className={textareaClass} placeholder="Short premium summary shown on the homepage." />
          </Field>

          <Field label="Content" className="mt-4">
            <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={12} className={textareaClass} placeholder="Write the full article here…" />
          </Field>

          <div className="mt-5 flex flex-wrap gap-3">
            <button disabled={saving} className="rounded-full bg-[#FF4D1F] px-5 py-2.5 text-sm font-semibold text-[#050407] transition hover:bg-[#ff6438] disabled:opacity-60">
              {saving ? 'Saving…' : isEditing ? 'Update post' : 'Create post'}
            </button>
            {isEditing && (
              <button type="button" onClick={startCreate} className="rounded-full border border-white/[0.08] px-5 py-2.5 text-sm text-[#A8A29C] transition hover:text-white">
                Cancel edit
              </button>
            )}
          </div>
          {message && <p className="mt-3 text-sm text-[#FFBD2E]">{message}</p>}
        </form>

        <div className="rounded-[24px] border border-white/[0.06] bg-[#111014] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-sm font-semibold text-[#E8E6E3]">Published pipeline</div>
            <span className="text-xs text-[#6B6560]">{posts.length} posts</span>
          </div>

          {loading ? (
            <div className="text-sm text-[#A8A29C]">Loading posts…</div>
          ) : posts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.08] p-6 text-center text-sm text-[#6B6560]">
              No posts yet. Create your first blog entry to populate the homepage section.
            </div>
          ) : (
            <div className="space-y-3">
              {posts.map((post) => (
                <div key={post.id} className="rounded-2xl border border-white/[0.06] bg-[#0b0a0d] p-4">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-white">{post.title}</div>
                      <div className="mt-1 text-xs text-[#6B6560]">
                        {post.slug} · {post.author_name} · {post.published_at ? new Date(post.published_at).toLocaleDateString() : 'Unpublished'}
                      </div>
                    </div>
                    <span className="rounded-full border border-white/[0.08] px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-[#A8A29C]">
                      {post.status}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-sm text-[#A8A29C]">{post.excerpt || post.content}</p>
                  <div className="mt-4 flex gap-2">
                    <button onClick={() => startEdit(post)} className="rounded-full border border-white/[0.08] px-3 py-1.5 text-xs text-[#E8E6E3] transition hover:border-[#FF4D1F]/40 hover:text-[#FF4D1F]">
                      Edit
                    </button>
                    <button onClick={() => deletePost(post.id)} className="rounded-full border border-[#FF5F56]/20 px-3 py-1.5 text-xs text-[#FF8A80] transition hover:border-[#FF5F56]/40">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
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
