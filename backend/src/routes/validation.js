import { z } from 'zod';

export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return res.status(400).json({ error: 'Validation failed.', details });
    }
    req.validatedBody = parsed.data;
    return next();
  };
}

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email is required').max(180),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const createTicketSchema = z.object({
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(200),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(2000),
  category: z.string().trim().min(2).max(80),
  order_id: z.string().trim().max(40).optional().nullable(),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
});

export const updateTicketSchema = z.object({
  status: z.enum(['open', 'in_progress', 'escalated', 'resolved', 'closed']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
});

export const createMessageSchema = z.object({
  content: z.string().trim().min(1, 'Message cannot be empty').max(2000),
});

export const createRefundSchema = z.object({
  order_id: z.string().trim().min(1, 'Order ID is required').max(40),
  ticket_id: z.number().int().positive().optional().nullable(),
  amount: z.number().positive('Refund amount must be positive'),
  reason: z.string().trim().min(3, 'Reason is required').max(500),
  idempotency_key: z.string().trim().max(120).optional(),
});

export const reviewEscalationSchema = z.object({
  decision: z.enum(['approved', 'rejected', 'more_info_requested']),
  internal_note: z.string().trim().max(1000).optional().default(''),
  customer_message: z.string().trim().max(1000).optional().default(''),
});
