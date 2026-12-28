// The live door: /api/save. Files are private, so nobody can read them from outside.
import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { makeHandler } from './_family.js';
const box = {
  async read(name) { const r = await get(name, { access: 'private', useCache: false }); if (!r || r.statusCode !== 200) return null; return { text: await new Response(r.stream).text(), tag: r.blob.etag.replace(/^W\//, '') }; }, // a file sent zipped gets a W/ in front of its tag, and writing wants the plain one
  async write(name, text, tag) {
    try { await put(name, text, { access: 'private', contentType: 'application/json', cacheControlMaxAge: 60, addRandomSuffix: false, ...(tag ? { allowOverwrite: true, ifMatch: tag } : { allowOverwrite: false }) }); return true; }
    catch (e) { if (e instanceof BlobPreconditionFailedError || (!tag && /already exists/i.test(e?.message || ''))) return false; throw e; }
  },
};
export const POST = makeHandler(box);
