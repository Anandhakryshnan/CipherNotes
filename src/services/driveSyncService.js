/**
 * Google Drive Live Synchronization Engine
 * Automatically reflects new folders, added files, and removed files.
 */

import { DRIVE_CONFIG, SUBJECTS_DATA, getFileMeta } from '../data/notesCatalog';

export const ROOT_FOLDER_ID = '1m4x1vg2Tp_tqgHZJYvFwAwYsLVfMw8Hp';
export const ROOT_FOLDER_URL = `https://drive.google.com/drive/folders/${ROOT_FOLDER_ID}?usp=sharing`;

const CACHE_KEY = 'gdrive_live_vault_v2';
const LAST_SYNC_KEY = 'gdrive_last_sync_timestamp';

/**
 * Clean strings extracted from Google Drive HTML
 */
function extractStrings(x) {
  const res = [];
  if (typeof x === 'string') res.push(x);
  else if (Array.isArray(x)) x.forEach(c => res.push(...extractStrings(c)));
  return res;
}

/**
 * Client-side parser for Google Drive public folder HTML
 */
export function parseDriveHtml(html, folderId) {
  try {
    const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/);
    const rawTitle = titleMatch ? titleMatch[1].replace(/ – Google Drive/g, '').trim() : 'Folder';

    const cb3 = html.match(/AF_initDataCallback\(\{[^}]*key:\s*'ds:3'[\s\S]*?\}\);/);
    if (!cb3) {
      return { id: folderId, title: rawTitle, items: [] };
    }

    // Extract the data array
    const dataMatch = cb3[0].match(/data:\s*(\[[^]*?\])(?:,\s*sideChannel:|\}\);)/);
    let itemsArray = null;

    if (dataMatch) {
      try {
        // Safe evaluation of JSON or JS array
        const parsed = JSON.parse(dataMatch[1]);
        if (Array.isArray(parsed)) {
          function search(node) {
            if (itemsArray) return;
            if (Array.isArray(node)) {
              if (node.length > 0 && Array.isArray(node[0]) && node[0].length >= 20) {
                itemsArray = node;
                return;
              }
              for (const child of node) search(child);
            }
          }
          search(parsed);
          if (!itemsArray && parsed[27] && parsed[27][7] && parsed[27][7][0]) {
            itemsArray = parsed[27][7][0][0];
          }
        }
      } catch (e) {
        // fallback regex parsing
      }
    }

    // Fallback: scan strings in callback
    const strings = (cb3[0].match(/"([^"\\]|\\.)*"/g) || []).map(s => {
      try { return JSON.parse(s); } catch (e) { return s; }
    });

    const items = [];
    const seenIds = new Set();

    // If itemsArray found from structure
    if (itemsArray && Array.isArray(itemsArray)) {
      itemsArray.forEach(rawItem => {
        const mimeType = rawItem[4] || (rawItem[11] === 0 ? 'application/vnd.google-apps.folder' : 'unknown');
        const itemStrings = extractStrings(rawItem);
        const id = itemStrings.find(s => /^[a-zA-Z0-9_-]{28,45}$/.test(s) && !s.startsWith('AIzaSy'));

        const ignored = new Set([
          id, mimeType, 'Shared folder', 'Shared', 'Modified', '—', 'Size not available', 'Download', 'More actions',
          'PDF', 'Microsoft Word', 'Microsoft PowerPoint', 'Microsoft Excel', 'Text', 'Image', 'A to Z', 'Z to A', 'Name',
          'Date modified', 'New to old', '1', '0', ''
        ]);

        let name = '';
        for (const s of itemStrings) {
          if (!ignored.has(s) && !s.startsWith('http') && !s.includes('@') && !/^\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)/.test(s) && !/^\d+$/.test(s)) {
            name = s;
            break;
          }
        }

        const date = itemStrings.find(s => /^\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)/i.test(s)) || 'Recent';
        const isFolder = mimeType === 'application/vnd.google-apps.folder';

        if (id && name && !seenIds.has(id)) {
          seenIds.add(id);
          items.push({ id, name, mimeType, isFolder, date });
        }
      });
    }

    return {
      id: folderId,
      title: rawTitle,
      itemsCount: items.length,
      items,
      syncedAt: new Date().toISOString()
    };
  } catch (err) {
    console.error('Error parsing drive HTML:', err);
    return { id: folderId, title: 'Folder', items: [] };
  }
}

/**
 * Fetch a single folder live via API or proxy
 */
export async function fetchLiveFolder(folderId) {
  try {
    // 1. Try our internal server endpoint (works in dev & Vercel)
    const res = await fetch(`/api/sync-drive?folderId=${encodeURIComponent(folderId)}`);
    if (res.ok) {
      const data = await res.json();
      return data;
    }
  } catch (e) {
    // API not reachable, try CORS proxy or direct
  }

  // 2. Try CORS proxy if available or return null
  try {
    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(`https://drive.google.com/drive/folders/${folderId}`)}`;
    const res = await fetch(proxyUrl);
    if (res.ok) {
      const html = await res.text();
      return parseDriveHtml(html, folderId);
    }
  } catch (e) {
    console.warn('Fallback proxy fetch failed:', e);
  }

  return null;
}

/**
 * Load cached catalog or default data
 */
export function getInitialCatalog() {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && parsed.subjects && parsed.subjects.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Error reading cached catalog:', e);
  }

  // Default initial seed
  return {
    rootFolderId: ROOT_FOLDER_ID,
    rootFolderUrl: ROOT_FOLDER_URL,
    rootTitle: 'STUDY MATERIALS',
    institution: 'Government Engineering College Wayanad (GECW)',
    program: 'M.Tech CSE (Network & Security)',
    author: 'Anandhakrishnan',
    lastSync: null,
    rootFiles: [
      {
        id: '1KgqXpJ34zIJlGDXuXO3Thl_U81-6pHKU',
        name: 'Mtech Syllabus.pdf',
        mimeType: 'application/pdf',
        isFolder: false,
        date: '3 Sept',
        subjectCode: 'SYLLABUS',
        subjectTitle: 'M.Tech CSE Curriculum & Syllabus',
        parentFolder: null,
        breadcrumb: 'STUDY MATERIALS / Mtech Syllabus.pdf',
        meta: getFileMeta('Mtech Syllabus.pdf', 'application/pdf')
      }
    ],
    rootFolders: [
      {
        id: '1MzbKZomNYuPrn1iU2rYViebxyGRDFgCx',
        name: 'SEM 1 NOTES',
        mimeType: 'application/vnd.google-apps.folder',
        isFolder: true,
        date: 'Recent'
      }
    ],
    subjects: SUBJECTS_DATA
  };
}

/**
 * Save updated catalog to local storage
 */
export function saveCatalogToCache(catalog) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(catalog));
    localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
  } catch (e) {
    console.warn('Error saving catalog to cache:', e);
  }
}

/**
 * Perform a full live sync of root folder and its contents
 */
export async function performFullLiveSync(currentCatalog, onProgress) {
  const rootId = currentCatalog?.rootFolderId || ROOT_FOLDER_ID;
  if (onProgress) onProgress('Fetching root folder...');

  const rootData = await fetchLiveFolder(rootId);
  if (!rootData || !rootData.items) {
    console.warn('Could not fetch root folder live data');
    return currentCatalog;
  }

  const updatedCatalog = { ...currentCatalog };
  updatedCatalog.rootTitle = rootData.title || 'STUDY MATERIALS';
  updatedCatalog.lastSync = new Date().toISOString();

  // Separate root folders and root files
  const rootFiles = [];
  const rootFolders = [];

  rootData.items.forEach(it => {
    if (it.isFolder) {
      rootFolders.push(it);
    } else {
      rootFiles.push({
        ...it,
        subjectCode: 'ROOT',
        subjectTitle: rootData.title || 'STUDY MATERIALS',
        parentFolder: null,
        breadcrumb: `${rootData.title || 'STUDY MATERIALS'} / ${it.name}`,
        meta: getFileMeta(it.name, it.mimeType)
      });
    }
  });

  updatedCatalog.rootFiles = rootFiles;
  updatedCatalog.rootFolders = rootFolders;

  // Now, check for folders inside root, especially SEM 1 NOTES (1MzbKZomNYuPrn1iU2rYViebxyGRDFgCx)
  // or any new folder that was created!
  const sem1Folder = rootFolders.find(f => f.name.includes('SEM 1') || f.id === '1MzbKZomNYuPrn1iU2rYViebxyGRDFgCx');
  const sem1Id = sem1Folder ? sem1Folder.id : '1MzbKZomNYuPrn1iU2rYViebxyGRDFgCx';

  if (onProgress) onProgress('Syncing subjects in SEM 1 NOTES...');
  const sem1Data = await fetchLiveFolder(sem1Id);

  if (sem1Data && sem1Data.items) {
    // These are the subjects (ACN, AN LAB, etc.)
    const liveSubjectFolders = sem1Data.items.filter(it => it.isFolder);
    const liveSubjectFiles = sem1Data.items.filter(it => !it.isFolder);

    const updatedSubjects = [];

    // Map each subject folder
    for (const sub of liveSubjectFolders) {
      if (onProgress) onProgress(`Syncing ${sub.name}...`);
      const subData = await fetchLiveFolder(sub.id);
      
      const existing = currentCatalog.subjects.find(s => s.id === sub.id || s.code === sub.name);
      const items = (subData && subData.items) ? subData.items : (existing ? existing.items : []);

      // For any subfolders inside subject (modules, seminars), fetch them too if possible
      const processedItems = [];
      for (const it of items) {
        if (it.isFolder) {
          // fetch subfolder items
          const subfolderData = await fetchLiveFolder(it.id);
          processedItems.push({
            ...it,
            children: (subfolderData && subfolderData.items) ? subfolderData.items : (it.children || [])
          });
        } else {
          processedItems.push(it);
        }
      }

      updatedSubjects.push({
        id: sub.id,
        code: sub.name,
        title: existing?.title || sub.name,
        desc: existing?.desc || `Curated study resources for ${sub.name}`,
        tag: existing?.tag || 'Core',
        items: processedItems
      });
    }

    if (updatedSubjects.length > 0) {
      updatedCatalog.subjects = updatedSubjects;
    }
  }

  saveCatalogToCache(updatedCatalog);
  return updatedCatalog;
}

