#!/usr/bin/env python3
"""Regenera sw.js con la lista de archivos y una versión nueva (ejecútalo tras cambiar cosas)."""
import os, time, json
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
files = ['./']
for d, _, fs in os.walk(root):
    rel = os.path.relpath(d, root)
    if rel.startswith(('tools', '.git', 'node_modules', 'fotos', 'plantillas')): continue
    for f in fs:
        if f in ('sw.js', 'README.md', 'CLAUDE.md', 'qr.png') or f.startswith('.') or f.endswith(('.py', '.bak', '.md')): continue
        files.append('./' + os.path.normpath(os.path.join(rel, f)).replace(os.sep, '/'))
ver = time.strftime('%Y%m%d%H%M%S')
sw = f"""// Generado por tools/build_sw.py
const CACHE = 'amigo-fighter-{ver}';
const FILES = {json.dumps(sorted(files), indent=2)};
self.addEventListener('install', e => {{ e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); }});
self.addEventListener('activate', e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); }});
self.addEventListener('fetch', e => {{ if (e.request.method !== 'GET') return; e.respondWith(caches.match(e.request, {{ ignoreSearch: true }}).then(r => r || fetch(e.request))); }});
"""
open(os.path.join(root, 'sw.js'), 'w', encoding='utf-8', newline='\n').write(sw)
print('sw.js:', len(files), 'archivos, versión', ver)
