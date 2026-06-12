import { FastifyInstance } from 'fastify';
import { query } from '../db/pool.js';
import { logger } from '../utils/logger.js';

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180) || `post-${Date.now()}`;
}

function normalizeTags(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim())
      .filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

async function uniqueSlug(title: string, requestedSlug?: string, currentId?: string) {
  const base = slugify(requestedSlug || title);
  let attempt = base;
  let index = 1;

  for (;;) {
    const result = await query(
      `SELECT id FROM blog_posts WHERE slug = $1 ${currentId ? 'AND id <> $2' : ''} LIMIT 1`,
      currentId ? [attempt, currentId] : [attempt]
    );
    if (result.rows.length === 0) return attempt;
    index += 1;
    attempt = `${base}-${index}`;
  }
}

function mapPost(row: any) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    content: row.content,
    cover_image_url: row.cover_image_url,
    media_type: row.media_type,
    media_url: row.media_url,
    tags: row.tags || [],
    status: row.status,
    author_name: row.author_name,
    published_at: row.published_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function registerBlogRoutes(fastify: FastifyInstance) {
  fastify.get<{ Querystring: { limit?: string } }>(
    '/api/blog/posts',
    async (request, reply) => {
      const limit = Math.min(parseInt(request.query.limit || '6', 10), 24);
      const result = await query(
        `SELECT id, title, slug, excerpt, content, cover_image_url, media_type, media_url,
                tags, status, author_name, published_at, created_at, updated_at
           FROM blog_posts
          WHERE status = 'published'
          ORDER BY published_at DESC NULLS LAST, created_at DESC
          LIMIT $1`,
        [limit]
      );
      return reply.send({ posts: result.rows.map(mapPost) });
    }
  );

  fastify.get<{ Params: { slug: string } }>(
    '/api/blog/posts/:slug',
    async (request, reply) => {
      const result = await query(
        `SELECT id, title, slug, excerpt, content, cover_image_url, media_type, media_url,
                tags, status, author_name, published_at, created_at, updated_at
           FROM blog_posts
          WHERE slug = $1 AND status = 'published'
          LIMIT 1`,
        [request.params.slug]
      );

      if (!result.rows[0]) {
        return reply.status(404).send({ error: 'post not found' });
      }

      return reply.send(mapPost(result.rows[0]));
    }
  );

  fastify.get('/api/admin/blog/posts', async (_request, reply) => {
    const result = await query(
      `SELECT id, title, slug, excerpt, content, cover_image_url, media_type, media_url,
              tags, status, author_name, published_at, created_at, updated_at
         FROM blog_posts
        ORDER BY COALESCE(published_at, created_at) DESC, updated_at DESC`
    );
    return reply.send({ posts: result.rows.map(mapPost) });
  });

  fastify.post('/api/admin/blog/posts', async (request: any, reply) => {
    const body = request.body as any;
    const title = String(body?.title || '').trim();
    const content = String(body?.content || '').trim();

    if (!title || !content) {
      return reply.status(400).send({ error: 'title and content are required' });
    }

    const status = ['draft', 'published', 'archived'].includes(body?.status) ? body.status : 'draft';
    const slug = await uniqueSlug(title, body?.slug);
    const tags = normalizeTags(body?.tags);
    const adminUserId = (request.user as any)?.sub || null;

    const result = await query(
      `INSERT INTO blog_posts (
          title, slug, excerpt, content, cover_image_url, media_type, media_url,
          tags, status, author_name, created_by, updated_by, published_at
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11,$12)
        RETURNING *`,
      [
        title,
        slug,
        body?.excerpt?.trim() || null,
        content,
        body?.cover_image_url?.trim() || null,
        body?.media_type === 'video' ? 'video' : 'image',
        body?.media_url?.trim() || null,
        tags,
        status,
        body?.author_name?.trim() || 'Flame Core Team',
        adminUserId,
        status === 'published' ? new Date() : null,
      ]
    );

    logger.info({ blog_post_id: result.rows[0].id, action: 'create' }, 'blog post saved');
    return reply.status(201).send(mapPost(result.rows[0]));
  });

  fastify.patch<{ Params: { id: string } }>('/api/admin/blog/posts/:id', async (request: any, reply) => {
    const existing = await query(`SELECT * FROM blog_posts WHERE id = $1 LIMIT 1`, [request.params.id]);
    if (!existing.rows[0]) {
      return reply.status(404).send({ error: 'post not found' });
    }

    const current = existing.rows[0];
    const body = request.body as any;
    const nextTitle = String(body?.title ?? current.title).trim();
    const nextContent = String(body?.content ?? current.content).trim();

    if (!nextTitle || !nextContent) {
      return reply.status(400).send({ error: 'title and content are required' });
    }

    const nextStatus = ['draft', 'published', 'archived'].includes(body?.status) ? body.status : current.status;
    const nextSlug = await uniqueSlug(nextTitle, body?.slug ?? current.slug, request.params.id);
    const publishedAt =
      nextStatus === 'published'
        ? current.published_at || new Date()
        : nextStatus === 'draft'
          ? null
          : current.published_at;

    const result = await query(
      `UPDATE blog_posts
          SET title = $1,
              slug = $2,
              excerpt = $3,
              content = $4,
              cover_image_url = $5,
              media_type = $6,
              media_url = $7,
              tags = $8,
              status = $9,
              author_name = $10,
              updated_by = $11,
              published_at = $12,
              updated_at = now()
        WHERE id = $13
        RETURNING *`,
      [
        nextTitle,
        nextSlug,
        body?.excerpt?.trim() ?? current.excerpt,
        nextContent,
        body?.cover_image_url?.trim() ?? current.cover_image_url,
        body?.media_type === 'video' ? 'video' : (body?.media_type === 'image' ? 'image' : current.media_type),
        body?.media_url?.trim() ?? current.media_url,
        body?.tags !== undefined ? normalizeTags(body.tags) : (current.tags || []),
        nextStatus,
        body?.author_name?.trim() || current.author_name || 'Flame Core Team',
        (request.user as any)?.sub || null,
        publishedAt,
        request.params.id,
      ]
    );

    logger.info({ blog_post_id: request.params.id, action: 'update' }, 'blog post updated');
    return reply.send(mapPost(result.rows[0]));
  });

  fastify.delete<{ Params: { id: string } }>('/api/admin/blog/posts/:id', async (request, reply) => {
    await query(`DELETE FROM blog_posts WHERE id = $1`, [request.params.id]);
    return reply.status(204).send();
  });
}
