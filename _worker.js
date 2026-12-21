/*
 * Nur für die Vorschau bei Cloudflare Pages (Projekt "fitnessdonner-test"), siehe docs/TESTUMGEBUNG.md.
 * Auf fitnessdonner.de (GitHub Pages) wird diese Datei nie ausgeführt.
 *
 * Was sie tut: Jede Seite der Vorschau spricht mit dem TEST-Worker statt mit dem echten.
 * Dafür wird in HTML- und JS-Dateien die Adresse des Live-Workers durch die des Test-Workers ersetzt.
 * Außerdem: "noindex", damit Google die Vorschau nie aufnimmt.
 */
const ERSETZEN = [
  ['https://fitnessdonner-gutscheine.coaching-by-niklas99.workers.dev', 'https://fitnessdonner-gutscheine-test.coaching-by-niklas99.workers.dev'],
  ['https://fitnessdonner-chat.coaching-by-niklas99.workers.dev', 'https://fitnessdonner-chat-test.coaching-by-niklas99.workers.dev'],
];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Interne Dateien nicht ausliefern
    if (url.pathname.startsWith('/worker/') || url.pathname.startsWith('/.github/') || url.pathname === '/_worker.js') {
      return new Response('Nicht gefunden', { status: 404 });
    }
    const res = await env.ASSETS.fetch(request);
    const typ = res.headers.get('content-type') || '';
    const h = new Headers(res.headers);
    h.set('X-Robots-Tag', 'noindex, nofollow');
    h.set('Cache-Control', 'no-store');
    if (!/text\/html|javascript/.test(typ)) return new Response(res.body, { status: res.status, headers: h });
    let text = await res.text();
    for (const [alt, neu] of ERSETZEN) text = text.split(alt).join(neu);
    h.delete('content-length');
    h.delete('etag');
    return new Response(text, { status: res.status, headers: h });
  },
};
