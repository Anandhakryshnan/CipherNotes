/**
 * Google Drive Live Synchronization Engine
 * Automatically reflects new semester folders, new subject folders,
 * added files, and removed files directly from Google Drive.
 */

import { DRIVE_CONFIG, SUBJECTS_DATA, getFileMeta } from '../data/notesCatalog';

export const ROOT_FOLDER_ID = '1m4x1vg2Tp_tqgHZJYvFwAwYsLVfMw8Hp';
export const ROOT_FOLDER_URL = `https://drive.google.com/drive/folders/${ROOT_FOLDER_ID}?usp=sharing`;

const CACHE_KEY = 'gdrive_live_vault_v3';
const LAST_SYNC_KEY = 'gdrive_last_sync_timestamp';

const SUBJECT_METADATA_MAP = new Map(
  SUBJECTS_DATA.map((s) => [
    s.code.toUpperCase(),
    { title: s.title, desc: s.desc, tag: s.tag },
  ])
);

function enrichSubjectMeta(name, existing) {
  const known = SUBJECT_METADATA_MAP.get(String(name || '').toUpperCase());
  return {
    title: existing?.title || known?.title || name,
    desc: existing?.desc || known?.desc || `Course notes, modules, and study resources for ${name}`,
    tag: existing?.tag || known?.tag || 'Core',
  };
}

/**
 * Clean strings extracted from Google Drive HTML
 */
function extractStrings(x) {
  const res = [];
  if (typeof x === 'string') res.push(x);
  else if (Array.isArray(x)) x.forEach((c) => res.push(...extractStrings(c)));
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

    const dataMatch = cb3[0].match(/data:\s*(\[[^]*?\])(?:,\s*sideChannel:|\}\);)/);
    let itemsArray = null;

    if (dataMatch) {
      try {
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
        // fallback handled below
      }
    }

    const items = [];
    const seenIds = new Set();

    if (itemsArray && Array.isArray(itemsArray)) {
      itemsArray.forEach((rawItem) => {
        const mimeType = rawItem[4] || (rawItem[11] === 0 ? 'application/vnd.google-apps.folder' : 'unknown');
        const itemStrings = extractStrings(rawItem);
        const id = itemStrings.find((s) => /^[a-zA-Z0-9_-]{28,45}$/.test(s) && !s.startsWith('AIzaSy'));

        const ignored = new Set([
          id, mimeType, 'Shared folder', 'Shared', 'Modified', '—', 'Size not available', 'Download', 'More actions',
          'PDF', 'Microsoft Word', 'Microsoft PowerPoint', 'Microsoft Excel', 'Text', 'Image', 'A to Z', 'Z to A', 'Name',
          'Date modified', 'New to old', '1', '0', ''
        ]);

        let name = '';
        for (const s of itemStrings) {
          if (
            !ignored.has(s) &&
            !s.startsWith('http') &&
            !s.includes('@') &&
            !/^\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)/.test(s) &&
            !/^\d+$/.test(s)
          ) {
            name = s;
            break;
          }
        }

        const date = itemStrings.find((s) => /^\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)/i.test(s)) || 'Recent';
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
    const res = await fetch(`/api/sync-drive?folderId=${encodeURIComponent(folderId)}`);
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    // Fallback to proxy below
  }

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
 * Helper to run async tasks with bounded concurrency
 */
async function mapConcurrent(items, limit, fn) {
  const results = new Array(items.length);
  let idx = 0;

  async function worker() {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await fn(items[current], current);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

/**
 * Count files inside a subject or semester
 */
export function countSubjectFiles(subject) {
  if (!subject || !Array.isArray(subject.items)) return 0;
  let count = 0;
  subject.items.forEach((it) => {
    if (it.isFolder && Array.isArray(it.children)) {
      count += it.children.filter((c) => !c.isFolder).length;
    } else if (!it.isFolder) {
      count += 1;
    }
  });
  return count;
}

/**
 * Load cached catalog or default seed data
 */
export function getInitialCatalog() {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && Array.isArray(parsed.semesters) && parsed.semesters.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Error reading cached catalog:', e);
  }

  return {
    rootFolderId: ROOT_FOLDER_ID,
    rootFolderUrl: ROOT_FOLDER_URL,
    rootTitle: 'STUDY MATERIALS',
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
        subjectTitle: 'Curriculum & Syllabus',
        parentFolder: null,
        breadcrumb: 'STUDY MATERIALS / Mtech Syllabus.pdf',
        meta: getFileMeta('Mtech Syllabus.pdf', 'application/pdf')
      }
    ],
    semesters: [
      {
        id: '1MzbKZomNYuPrn1iU2rYViebxyGRDFgCx',
        name: 'SEM 1 NOTES',
        date: 'Recent',
        directFiles: [],
        subjects: SUBJECTS_DATA
      }
    ]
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
 * Sync a single subject folder and its immediate subfolders
 */
async function syncSubjectFolder(subFolder, existingSubject) {
  const subData = await fetchLiveFolder(subFolder.id);
  const rawItems = (subData && Array.isArray(subData.items))
    ? subData.items
    : (existingSubject?.items || []);

  const processedItems = await mapConcurrent(rawItems, 4, async (it) => {
    if (!it.isFolder) return it;
    const existingSub = existingSubject?.items?.find((e) => e.id === it.id);
    const subfolderData = await fetchLiveFolder(it.id);
    return {
      ...it,
      children: (subfolderData && Array.isArray(subfolderData.items))
        ? subfolderData.items
        : (existingSub?.children || [])
    };
  });

  const meta = enrichSubjectMeta(subFolder.name, existingSubject);
  return {
    id: subFolder.id,
    code: subFolder.name,
    title: meta.title,
    desc: meta.desc,
    tag: meta.tag,
    date: subFolder.date || 'Recent',
    items: processedItems
  };
}

/**
 * Perform a full live sync of root folder, all semester folders, subjects, and files
 */
export async function performFullLiveSync(currentCatalog, onProgress) {
  const rootId = currentCatalog?.rootFolderId || ROOT_FOLDER_ID;
  if (onProgress) onProgress('Fetching root folder...');

  const rootData = await fetchLiveFolder(rootId);
  if (!rootData || !Array.isArray(rootData.items)) {
    console.warn('Could not fetch root folder live data');
    return currentCatalog;
  }

  const rootTitle = rootData.title || 'STUDY MATERIALS';
  const rootFiles = [];
  const rootFolders = [];

  rootData.items.forEach((it) => {
    if (it.isFolder) {
      rootFolders.push(it);
    } else {
      rootFiles.push({
        ...it,
        subjectCode: 'SYLLABUS',
        subjectTitle: rootTitle,
        parentFolder: null,
        breadcrumb: `${rootTitle} / ${it.name}`,
        meta: getFileMeta(it.name, it.mimeType)
      });
    }
  });

  // Sync every folder inside STUDY MATERIALS (each is treated as a Semester / Collection)
  const existingSemesters = currentCatalog?.semesters || [];
  const semesters = [];

  for (const semFolder of rootFolders) {
    if (onProgress) onProgress(`Syncing ${semFolder.name}...`);
    const existingSem = existingSemesters.find((s) => s.id === semFolder.id || s.name === semFolder.name);
    const semData = await fetchLiveFolder(semFolder.id);

    if (!semData || !Array.isArray(semData.items)) {
      if (existingSem) semesters.push(existingSem);
      continue;
    }

    const semDirectFiles = semData.items
      .filter((it) => !it.isFolder)
      .map((it) => ({
        ...it,
        semesterName: semFolder.name,
        subjectCode: semFolder.name,
        subjectTitle: semFolder.name,
        parentFolder: null,
        breadcrumb: `${semFolder.name} / ${it.name}`,
        meta: getFileMeta(it.name, it.mimeType)
      }));

    const subjectFolders = semData.items.filter((it) => it.isFolder);

    const syncedSubjects = await mapConcurrent(subjectFolders, 4, async (subFolder) => {
      if (onProgress) onProgress(`Syncing ${semFolder.name} / ${subFolder.name}...`);
      const existingSubject = existingSem?.subjects?.find((s) => s.id === subFolder.id || s.code === subFolder.name);
      return syncSubjectFolder(subFolder, existingSubject);
    });

    semesters.push({
      id: semFolder.id,
      name: semFolder.name,
      date: semFolder.date || 'Recent',
      directFiles: semDirectFiles,
      subjects: syncedSubjects
    });
  }

  const updatedCatalog = {
    ...currentCatalog,
    rootFolderId: rootId,
    rootFolderUrl: ROOT_FOLDER_URL,
    rootTitle,
    lastSync: new Date().toISOString(),
    rootFiles,
    semesters: semesters.length > 0 ? semesters : existingSemesters
  };

  saveCatalogToCache(updatedCatalog);
  return updatedCatalog;
}
