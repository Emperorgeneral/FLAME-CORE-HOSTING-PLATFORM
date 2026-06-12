import { useEffect, useState } from 'react'
import { apiClient, type BlogPost } from '@/api/client'

const fallbackPosts: BlogPost[] = [
  {
    id: 'fallback-1',
    title: 'Inside the systems behind premium digital delivery',
    slug: 'inside-the-systems-behind-premium-digital-delivery',
    excerpt: 'A behind-the-scenes look at how strategy, engineering, and automation turn into dependable client outcomes.',
    content: '',
    cover_image_url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
    media_type: 'image',
    media_url: null,
    tags: ['Engineering', 'Delivery'],
    status: 'published',
    author_name: 'Flame Core Team',
    published_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'fallback-2',
    title: 'Why premium brands need software that feels cinematic',
    slug: 'why-premium-brands-need-software-that-feels-cinematic',
    excerpt: 'Product experience is now a growth channel. Here is how we design interfaces that feel trusted from the first interaction.',
    content: '',
    cover_image_url: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80',
    media_type: 'video',
    media_url: 'https://player.vimeo.com/video/76979871',
    tags: ['UX', 'Video'],
    status: 'published',
    author_name: 'Flame Core Team',
    published_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
]

export function BlogShowcase() {
  const [posts, setPosts] = useState<BlogPost[]>(fallbackPosts)

  useEffect(() => {
    apiClient.blogPosts(6)
      .then((result) => {
        if (result.posts?.length) setPosts(result.posts)
      })
      .catch((error) => {
        console.error(error)
      })
  }, [])

  return (
    <section id="blog" className="border-b border-white/[0.04]">
      <div className="mx-auto max-w-[1440px] px-5 py-28">
        <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-[720px]">
            <div className="mono mb-4 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#FF4D1F]">// Journal</div>
            <h2 className="text-[42px] md:text-[56px] font-[700] leading-[0.98] tracking-[-0.03em] text-[#E8E6E3]">
              Product stories, strategy notes, and premium visual updates.
            </h2>
            <p className="mt-4 text-[16px] leading-[1.6] text-[#A8A29C]">
              Our blog is built to showcase both image-led and video-led stories, so launches, case studies, and behind-the-scenes updates all feel polished.
            </p>
          </div>
          <div className="rounded-full border border-white/[0.08] bg-white/[0.02] px-4 py-2 text-[12px] text-[#A8A29C]">
            Built for articles, media recaps, product updates, and executive notes
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {posts.slice(0, 1).map((post) => (
            <article key={post.id} className="group overflow-hidden rounded-[32px] border border-white/[0.08] bg-[#09080b]">
              <div className="relative h-[420px] overflow-hidden">
                <img src={post.cover_image_url || fallbackPosts[0].cover_image_url || ''} alt={post.title} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050407] via-[#050407]/35 to-transparent" />
                <div className="absolute left-6 top-6 flex items-center gap-2">
                  <span className="rounded-full border border-white/15 bg-black/30 px-3 py-1 text-[10px] uppercase tracking-[0.22em] text-white">
                    Featured
                  </span>
                  {post.media_type === 'video' && (
                    <span className="rounded-full border border-[#FF4D1F]/30 bg-[#FF4D1F]/15 px-3 py-1 text-[10px] uppercase tracking-[0.22em] text-[#FFB39E]">
                      Video
                    </span>
                  )}
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
                  <div className="mb-3 flex flex-wrap gap-2">
                    {(post.tags || []).slice(0, 3).map((tag) => (
                      <span key={tag} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-[#E8E6E3]">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <h3 className="max-w-[700px] text-[30px] md:text-[42px] font-[650] leading-[1.02] tracking-[-0.03em] text-white">
                    {post.title}
                  </h3>
                  <p className="mt-4 max-w-[620px] text-[15px] leading-[1.65] text-[#D1CCC7]">
                    {post.excerpt || post.content}
                  </p>
                </div>
              </div>
            </article>
          ))}

          <div className="grid gap-6">
            {posts.slice(1, 3).map((post) => (
              <article key={post.id} className="overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#09080b]">
                <div className="relative h-56">
                  <img src={post.cover_image_url || fallbackPosts[0].cover_image_url || ''} alt={post.title} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050407] via-[#050407]/20 to-transparent" />
                  {post.media_type === 'video' && (
                    <div className="absolute right-5 top-5 rounded-full bg-white text-[#050407] px-3 py-1 text-[11px] font-semibold">
                      Video story
                    </div>
                  )}
                </div>
                <div className="p-5">
                  <div className="text-[11px] uppercase tracking-[0.2em] text-[#FF4D1F]">{post.author_name}</div>
                  <h3 className="mt-3 text-[22px] font-[650] leading-[1.08] tracking-[-0.02em] text-[#E8E6E3]">{post.title}</h3>
                  <p className="mt-3 text-[14px] leading-[1.6] text-[#A8A29C]">{post.excerpt || post.content}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
