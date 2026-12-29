self.addEventListener('fetch', e => e.respondWith(fetch(e.request).catch(() => new Response('İnternet bağlantısı yok.', {headers: {'Content-Type': 'text/plain; charset=utf-8'}}))));
