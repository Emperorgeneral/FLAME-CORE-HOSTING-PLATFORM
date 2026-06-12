import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { query } from '../db/pool.js';
import { logger } from '../utils/logger.js';
import { emailService } from '../services/emailService.js';

type SendEmailBody = {
  recipient?: string;
  recipients?: string[];
  segment?: 'all' | 'active' | 'verified';
  subject?: string;
  body?: string;
};

function uniqueEmails(items: string[]) {
  return [...new Set(items.map((value) => value.trim().toLowerCase()).filter(Boolean))];
}

async function resolveRecipients(body: SendEmailBody) {
  if (Array.isArray(body.recipients) && body.recipients.length > 0) {
    return uniqueEmails(body.recipients);
  }

  if (body.recipient?.trim()) {
    return uniqueEmails([body.recipient]);
  }

  if (!body.segment) return [];

  const clauses: string[] = [];
  if (body.segment === 'active') clauses.push(`status = 'active'`);
  if (body.segment === 'verified') clauses.push(`email_verified = true`);

  const result = await query(
    `SELECT email
       FROM users
      ${clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''}
      ORDER BY created_at DESC`
  );

  return uniqueEmails(result.rows.map((row: any) => row.email));
}

function getAdminUserId(request: FastifyRequest) {
  return ((request.user as any)?.sub || null) as string | null;
}

export async function registerAdminEmailRoutes(fastify: FastifyInstance) {
  fastify.get<{ Querystring: { page?: string; status?: string; recipient?: string } }>(
    '/api/admin/emails',
    async (request, reply) => {
      const page = Math.max(parseInt(request.query.page || '1', 10), 1);
      const limit = 50;
      const offset = (page - 1) * limit;
      const params: any[] = [];
      const where: string[] = [];

      if (request.query.status) {
        where.push(`status = $${params.length + 1}`);
        params.push(request.query.status);
      }
      if (request.query.recipient) {
        where.push(`to_email ILIKE $${params.length + 1}`);
        params.push(`%${request.query.recipient}%`);
      }

      const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

      const emailsResult = await query(
        `SELECT id,
                to_email AS recipient,
                to_name,
                subject,
                template,
                status,
                created_at,
                sent_at,
                error_message AS error
           FROM email_outbox
           ${whereClause}
          ORDER BY created_at DESC
          LIMIT $${params.length + 1}
         OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      );

      const countResult = await query(
        `SELECT COUNT(*)::int AS total
           FROM email_outbox
           ${whereClause}`,
        params
      );

      return reply.send({
        emails: emailsResult.rows,
        total: countResult.rows[0]?.total || 0,
        page,
        pages: Math.max(Math.ceil((countResult.rows[0]?.total || 0) / limit), 1),
      });
    }
  );

  fastify.get<{ Params: { id: string } }>(
    '/api/admin/emails/:id',
    async (request, reply) => {
      const result = await query(
        `SELECT id,
                to_email AS recipient,
                to_name,
                subject,
                template,
                template_data,
                html_body,
                text_body,
                status,
                attempts,
                max_attempts,
                error_message AS error,
                created_at,
                sent_at
           FROM email_outbox
          WHERE id = $1
          LIMIT 1`,
        [request.params.id]
      );

      if (!result.rows[0]) {
        return reply.status(404).send({ error: 'email not found' });
      }

      return reply.send(result.rows[0]);
    }
  );

  fastify.post<{ Body: SendEmailBody }>(
    '/api/admin/emails/send',
    async (request, reply) => {
      const { subject, body } = request.body;
      if (!subject?.trim() || !body?.trim()) {
        return reply.status(400).send({ error: 'subject and body are required' });
      }

      const recipients = await resolveRecipients(request.body);
      if (recipients.length === 0) {
        return reply.status(400).send({ error: 'at least one recipient is required' });
      }

      const ids = await Promise.all(recipients.map((recipient) => emailService.queueCustom(recipient, subject.trim(), body.trim())));
      logger.info({ count: ids.length, admin: getAdminUserId(request) }, 'admin queued outbound emails');

      return reply.status(201).send({
        queued: ids.length,
        ids,
        message: `${ids.length} email${ids.length === 1 ? '' : 's'} queued`,
      });
    }
  );

  fastify.get('/api/admin/emails/templates', async (_request, reply) => {
    return reply.send({
      custom: { name: 'Custom Email', subject: 'Custom message from Flame Core', description: 'Manual outreach from the admin dashboard' },
      welcome: { name: 'Welcome', subject: 'Welcome to Flame Core', description: 'Account onboarding email' },
      verify_email: { name: 'Verify Email', subject: 'Verify your email address', description: 'Email verification workflow' },
      password_reset: { name: 'Password Reset', subject: 'Reset your password', description: 'Password recovery workflow' },
      deploy_success: { name: 'Deploy Success', subject: 'Deployment successful', description: 'Deployment notification' },
      deploy_failed: { name: 'Deploy Failed', subject: 'Deployment failed', description: 'Deployment failure notification' },
      billing_receipt: { name: 'Billing Receipt', subject: 'Payment received', description: 'Billing confirmation' },
    });
  });

  fastify.delete<{ Params: { id: string } }>(
    '/api/admin/emails/:id',
    async (request, reply) => {
      const existing = await query(`SELECT status FROM email_outbox WHERE id = $1 LIMIT 1`, [request.params.id]);

      if (!existing.rows[0]) {
        return reply.status(404).send({ error: 'email not found' });
      }
      if (existing.rows[0].status !== 'pending') {
        return reply.status(400).send({ error: 'can only delete pending emails' });
      }

      await query(`DELETE FROM email_outbox WHERE id = $1`, [request.params.id]);
      return reply.send({ message: 'email deleted' });
    }
  );

  fastify.get('/api/admin/emails/stats', async (_request, reply) => {
    const stats = await query(`
      SELECT
        COUNT(*)::int AS total,
        COALESCE(SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END), 0)::int AS sent,
        COALESCE(SUM(CASE WHEN status IN ('pending','sending') THEN 1 ELSE 0 END), 0)::int AS pending,
        COALESCE(SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END), 0)::int AS failed,
        COALESCE(ROUND(
          SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END)::numeric /
          NULLIF(COUNT(*), 0) * 100, 2
        ), 0) AS delivery_rate
      FROM email_outbox
    `);

    return reply.send(stats.rows[0]);
  });

  fastify.get('/api/admin/email-settings', async (_request, reply) => {
    const settings = await emailService.getSmtpSettings();
    return reply.send(settings);
  });

  fastify.put<{ Body: Record<string, string> }>(
    '/api/admin/email-settings',
    async (request, reply) => {
      const payload = request.body || {};
      const allowedKeys = ['host', 'port', 'user', 'pass', 'from_email', 'from_name', 'tls'];
      const filtered = Object.fromEntries(
        Object.entries(payload).filter(([key, value]) => allowedKeys.includes(key) && typeof value === 'string')
      );

      if (!filtered.host || !filtered.user || !filtered.from_email) {
        return reply.status(400).send({ error: 'host, user, and from_email are required' });
      }

      await emailService.updateSmtpSettings(filtered, getAdminUserId(request) || 'system');
      return reply.send({ ok: true });
    }
  );

  fastify.post<{ Body: { recipient?: string } }>(
    '/api/admin/email-settings/test',
    async (request, reply) => {
      const connection = await emailService.testConnection();
      if (!connection.ok) {
        return reply.status(400).send({ error: connection.error || 'smtp test failed' });
      }

      const recipient = request.body?.recipient?.trim() || (request.user as any)?.email;
      if (!recipient) {
        return reply.send({ ok: true, message: 'smtp verified' });
      }

      await emailService.queueCustom(
        recipient,
        'Flame Core email configuration test',
        '<p>Your Flame Core company mailbox is configured correctly and ready to send campaigns from the admin dashboard.</p>'
      );

      return reply.send({ ok: true, message: 'smtp verified and test email queued' });
    }
  );
}
