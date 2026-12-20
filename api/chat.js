import {AiError, CHAT_MODELS, generateWithFallback} from '../server/aiService.js';
const limit = 24576;
async function readMessage(req) {
  let body = req.body;
  if (body === undefined) {
    const chunks = []; let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > limit) throw new AiError(413,'Pesan terlalu panjang.');
      chunks.push(chunk);
    }
    body = Buffer.concat(chunks).toString('utf8');
  }
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { throw new AiError(400,'Format pesan tidak valid.'); } }
  const msg = body?.message;
  if (typeof msg !== 'string' || !msg.trim() || msg.length > 4000) throw new AiError(400,'Tulis pertanyaan sepanjang 1–4000 karakter.');
  const mode = body.mode ?? 'chat';
  if (!['chat','polish'].includes(mode)) throw new AiError(400,'Mode tidak dikenal.');
  const segment = body.segment === 'b2b' ? 'korporasi B2B' : 'pelanggan retail B2C';
  const instruction = mode === 'polish'
    ? `Rapikan draf pesan WhatsApp berikut untuk ${segment} dalam bahasa Indonesia profesional, ramah dan ringkas. Kembalikan hanya isi pesan siap pakai tanpa judul, markdown, atau HTML. Pertahankan semua variabel {nama}, {produk}, {perusahaan}, {sales}, {toko}, {catatan} yang sudah ada secara persis. Jangan menambahkan variabel, harga, promosi, janji atau fakta baru.\n\nDraf: `
    : 'Anda Qodirs Marketing Coach untuk tim sales AGRES.ID. Jawab praktis dalam bahasa Indonesia seperti percakapan WhatsApp. Gunakan paragraf pendek dan daftar bila perlu, tanpa HTML, tabel, atau heading markdown.\n\nPertanyaan: ';
  return instruction + msg.trim();
}
export default async function handler(req, res) {
  const reply = (status, data) => res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(JSON.stringify(data));
  try {
    if (req.method !== 'POST') {res.setHeader('Allow','POST'); throw new AiError(405,'Gunakan POST.');}
    if (req.headers['sec-fetch-site'] === 'cross-site') throw new AiError(403,'Permintaan lintas situs tidak diizinkan.');
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw new AiError(415,'Gunakan JSON.');
    if (Number(req.headers['content-length']) > limit) throw new AiError(413,'Pesan terlalu panjang.');
    const message = await readMessage(req);
    const text = await generateWithFallback(CHAT_MODELS, {contents:[{role:'user',parts:[{text:message}]}], generationConfig:{maxOutputTokens:1024}});
    return reply(200,{text});
  } catch (error) {
    return reply(error instanceof AiError ? error.status : 500,{error:error instanceof AiError ? error.message : 'AI Coach tidak dapat menjawab sekarang. Coba lagi nanti.'});
  }
}
