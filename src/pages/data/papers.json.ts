import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const GET: APIRoute = async () => {
  const papers = (await getCollection('papers', (p) => !p.data.draft)).map((p) => ({ id: p.id, ...p.data }));
  return Response.json({ count: papers.length, papers });
};
