// Server-only. No SDK, paid provider, key rotation or client-selected models.
export const CHAT_MODELS = Object.freeze(['gemini-3.5-flash-lite', 'gemma-4-31b-it', 'gemini-4-hydrogen', 'gemini-3.8-flash']);
export class AiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const unavailable = () => new AiError(503, 'AI Coach belum tersedia. Minta admin memeriksa konfigurasi model dan akses Free Tier.');
const busy = () => new AiError(503, 'AI Coach sedang penuh atau koneksi ke Google terganggu. Coba lagi beberapa saat lagi.');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
export async function generateWithFallback(modelsList, payload, {key = process.env.GEMINI_API_KEY, request = fetch, wait = sleep} = {}) {
  if (!key) throw unavailable();
  let transient = false;
  for (const [i, model] of modelsList.entries()) {
    if (!CHAT_MODELS.includes(model)) throw unavailable();
    try {
      const response = await request(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST', headers: {'Content-Type':'application/json','x-goog-api-key':key},
        body: JSON.stringify(payload), signal: AbortSignal.timeout(11000), redirect:'error'
      });
      if (response.ok) {
        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.filter(p => !p.thought && typeof p.text === 'string').map(p => p.text).join('').trim();
        if (!text || data.candidates?.[0]?.finishReason === 'SAFETY') throw new AiError(422, 'Tidak ada jawaban yang bisa ditampilkan. Coba ubah pertanyaan.');
        console.info('ai.chat.success', {model, attempt:i+1});
        return text;
      }
      console.warn('ai.chat.upstream', {model, status:response.status});
      await response.body?.cancel();
      if (response.status === 404) continue; // Not offered to this key/API version.
      if (![429,500,503].includes(response.status)) throw unavailable();
    } catch (err) {
      if (err instanceof AiError) throw err;
      if (!['TimeoutError','AbortError','TypeError'].includes(err.name)) throw unavailable();
    }
    transient = true;
    if (i+1 < modelsList.length) await wait(Math.min(1000 * 2**i, 2000));
  }
  throw transient ? busy() : unavailable();
}
