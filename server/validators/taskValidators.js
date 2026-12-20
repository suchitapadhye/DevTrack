import { z } from 'zod';

const status = z.enum(['todo', 'in_progress', 'completed']);
const priority = z.enum(['low', 'medium', 'high']);
const assignee = z.union([z.string().regex(/^[\da-f]{24}$/i, 'Invalid assignee ID'), z.null()]);
const dueDate = z.union([z.coerce.date(), z.null()]);
const objectId = z.string().regex(/^[\da-f]{24}$/i, 'Invalid ID');

export const taskProjectParamsSchema = z.object({ projectId: objectId });
export const taskIdParamsSchema = z.object({ id: objectId });
export const commentIdParamsSchema = z.object({ id: objectId });

export const taskCreateSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(5000).optional().default(''),
  assignedTo: assignee.optional().default(null),
  status: status.optional().default('todo'),
  priority: priority.optional().default('medium'),
  dueDate: dueDate.optional().default(null)
});

export const taskUpdateSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(5000).optional(),
  assignedTo: assignee.optional(),
  status: status.optional(),
  priority: priority.optional(),
  dueDate: dueDate.optional()
}).refine((input) => Object.keys(input).length > 0, 'Provide at least one field to update');

export const taskStatusSchema = z.object({ status });

export const taskQuerySchema = z.object({
  status: status.optional(),
  priority: priority.optional(),
  assignedTo: z.string().regex(/^[\da-f]{24}$/i, 'Invalid assignee ID').optional(),
  search: z.string().trim().max(160).optional(),
  sortBy: z.enum(['dueDate', 'createdAt', 'updatedAt', 'title', 'priority']).optional().default('dueDate'),
  order: z.enum(['asc', 'desc']).optional().default('asc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20)
});

export const commentCreateSchema = z.object({ content: z.string().trim().min(1).max(5000) });
