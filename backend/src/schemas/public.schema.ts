import { z } from 'zod';

export const contactSubmissionSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    email: z.string().trim().email('Invalid email address'),
    message: z.string().trim().min(5, 'Message must be at least 5 characters')
  })
});

export const bookingSubmissionSchema = z.object({
  headers: z.object({
    'x-idempotency-key': z.string().uuid('Invalid or missing X-Idempotency-Key UUID header')
  }).passthrough(),
  body: z.object({
    client_name: z.string().trim().min(2, 'Client name is required'),
    phone: z.string().trim().regex(/^(\+?8801|01)[3-9]\d{8}$/, 'Valid 11-digit Bangladeshi mobile number required'),
    email: z.string().trim().email('Valid email address required'),
    package_id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Valid package ID required'),
    event_date: z.string().datetime('Valid event ISO date string required'),
    event_type: z.enum(['Wedding', 'Reception', 'Engagement', 'Haldi', 'Other']),
    venue: z.string().trim().optional(),
    special_requests: z.string().trim().optional(),
    payment: z.object({
      method: z.string().trim().min(2, 'Payment method required'),
      transaction_id: z.string().trim().min(4, 'Transaction ID required'),
      sender_number: z.string().trim().min(4, 'Sender number required'),
      amount: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Amount must be a valid monetary figure')
    }).optional()
  })
});
