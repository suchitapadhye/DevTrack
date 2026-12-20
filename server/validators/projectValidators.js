import { z } from 'zod';

export const projectCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(2000).optional().default('')
});

export const projectUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(2000).optional()
}).refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update');

export const memberSchema = z.object({ email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()) });
