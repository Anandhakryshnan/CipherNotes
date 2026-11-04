import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import https from 'https';
import vm from 'vm';

function driveSyncMiddleware() {
  return {
    name: 'drive-sync-dev-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url && req.url.startsWith('/api/sync-drive')) {
          const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost:3000'}`);
          const folderId = parsedUrl.searchParams.get('folderId') || '1m4x1vg2Tp_tqgHZJYvFwAwYsLVfMw8Hp';

          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Access-Control-Allow-Origin', '*');

          try {
            const data = await fetchFolderData(folderId);
            res.statusCode = 200;
            res.end(JSON.stringify(data));
          } catch (err) {
            console.error('Drive sync middleware error:', err);
            res.statusCode = 500;
            res.end(JSON.stringify({ error: err.message }));
          }
        } else {
          next();
        }
      });
    }
  };
}

function fetchFolderData(folderId) {
  return new Promise((resolve, reject) => {
    const url = `https://drive.google.com/drive/folders/${folderId}`;
    https.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      }
    }, (response) => {
      let data = '';
      response.on('data', chunk => data += chunk);
      response.on('end', () => {
        try {
          const titleMatch = data.match(/<title>([\s\S]*?)<\/title>/);
          const rawTitle = titleMatch ? titleMatch[1].replace(/ – Google Drive/g, '').trim() : 'Folder';

          const cb3 = data.match(/AF_initDataCallback\(\{[^}]*key:\s*'ds:3'[\s\S]*?\}\);/);
          if (!cb3) {
            return resolve({ id: folderId, title: rawTitle, items: [], itemsCount: 0 });
          }

          let captured = null;
          const sandbox = { AF_initDataCallback: function(obj) { captured = obj; } };
          vm.createContext(sandbox);
          vm.runInContext(cb3[0], sandbox);

          let foundList = null;
          function search(node) {
            if (foundList) return;
            if (Array.isArray(node)) {
              if (node.length > 0 && Array.isArray(node[0]) && node[0].length >= 20) {
                foundList = node;
                return;
              }
              for (const child of node) search(child);
            }
          }
          search(captured.data);

          if (!foundList) {
            try { foundList = captured.data[27][7][0][0]; } catch(e) {}
          }

          if (!foundList) {
            return resolve({ id: folderId, title: rawTitle, items: [], itemsCount: 0 });
          }

          function getAllStrings(x) {
            const res = [];
            if (typeof x === 'string') res.push(x);
            else if (Array.isArray(x)) x.forEach(c => res.push(...getAllStrings(c)));
            return res;
          }

          const items = [];
          const seen = new Set();
          foundList.forEach(rawItem => {
            const mimeType = rawItem[4] || (rawItem[11] === 0 ? 'application/vnd.google-apps.folder' : 'unknown');
            const strings = getAllStrings(rawItem);
            const id = strings.find(s => /^[a-zA-Z0-9_-]{28,45}$/.test(s) && !s.startsWith('AIzaSy'));

            const ignored = new Set([
              id, mimeType, 'Shared folder', 'Shared', 'Modified', '—', 'Size not available', 'Download', 'More actions',
              'PDF', 'Microsoft Word', 'Microsoft PowerPoint', 'Microsoft Excel', 'Text', 'Image', 'A to Z', 'Z to A', 'Name',
              'Date modified', 'New to old', '1', '0', ''
            ]);

            let name = '';
            for (const s of strings) {
              if (!ignored.has(s) && !s.startsWith('http') && !s.includes('@') && !/^\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)/.test(s) && !/^\d+$/.test(s)) {
                name = s;
                break;
              }
            }

            const date = strings.find(s => /^\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)/i.test(s)) || 'Recent';
            const isFolder = mimeType === 'application/vnd.google-apps.folder';

            if (id && name && !seen.has(id)) {
              seen.add(id);
              items.push({ id, name, mimeType, isFolder, date });
            }
          });

          resolve({
            id: folderId,
            title: rawTitle,
            itemsCount: items.length,
            items,
            syncedAt: new Date().toISOString()
          });
        } catch (err) {
          reject(err);
        }
      });
    }).on('error', reject);
  });
}

export default defineConfig({
  plugins: [react(), driveSyncMiddleware()],
  server: {
    port: 3000,
    host: true
  }
});
