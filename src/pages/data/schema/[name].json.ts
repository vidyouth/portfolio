import type { APIRoute, GetStaticPaths } from 'astro';
import { z } from 'astro/zod';
import { architectureSchema, projectSchema } from '../../../lib/schemas';

/** JSON Schemas for the data API, so any frontend (or code generator) knows the exact shapes. */
const contact = z.object({
  name: z.string().min(2).max(100),
  email: z.email().max(254),
  subject: z.string().max(150).optional(),
  message: z.string().min(10).max(5000),
  lens: z.enum(['ml-research', 'ai-engineering', 'fullstack']).optional(),
  turnstileToken: z.string().min(1).describe('Cloudflare Turnstile token from the widget'),
  website: z.string().max(0).optional().describe('Honeypot: leave empty and hide from people'),
});
const schemas = { project: projectSchema.omit({ resumeBullets: true }), architecture: architectureSchema, contact };

export const getStaticPaths = (() => Object.keys(schemas).map((name) => ({ params: { name } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => {
  const schema = schemas[params['name'] as keyof typeof schemas];
  return Response.json(z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' }));
};
