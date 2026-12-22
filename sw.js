/* Uygulamayı telefonda saklar: bir kez açıldıktan sonra internetsiz de çalışır.
   İnternet varsa her açılışta yeni sürüm denenir. */
const DEPO = 'gonul-bahcem-1';
const DOSYALAR = ['./', 'index.html', 'sozler.js', 'manifest.json', 'ikon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(DEPO)
    .then(c => c.addAll(DOSYALAR.map(u => new Request(u, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(a => a.startsWith('gonul-bahcem') && a !== DEPO).map(a => caches.delete(a))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const sayfa = r.mode === 'navigate';
  e.respondWith((async () => {
    const depo = await caches.open(DEPO);
    const eski = await depo.match(r, {ignoreSearch: true}) || (sayfa ? await depo.match('index.html') : undefined);
    const yeni = fetch(r).then(y => {
      if (y.ok && y.type === 'basic') depo.put(sayfa && u.search ? u.origin + u.pathname : r, y.clone());
      return y;
    });
    if (!eski) return yeni;
    // Ağ 3 saniyede cevap vermezse saklanan sürümü aç
    const bekle = new Promise(c => setTimeout(() => c(null), 3000));
    try { return (await Promise.race([yeni, bekle])) || eski; } catch (h) { return eski; }
  })());
});
