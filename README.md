# 🔐 CipherNotes — Academic Study Vault & In-App Notes Viewer

A high-contrast, minimalist web application with **Live Google Drive Synchronization** and **In-App Document Viewing**, styled after [anandhakrishnan-portfolio.vercel.app](https://anandhakrishnan-portfolio.vercel.app/).

---

## ⚡ Live Google Drive Integration & Dynamic Sync

Connected directly to the public Google Drive folder:
**[Google Drive: STUDY MATERIALS](https://drive.google.com/drive/folders/1m4x1vg2Tp_tqgHZJYvFwAwYsLVfMw8Hp?usp=sharing)** (`1m4x1vg2Tp_tqgHZJYvFwAwYsLVfMw8Hp`)

### 🔄 Automatic Reflection of Folders & Files
* **Multi-Semester Discovery**: Automatically detects semester folders at root (e.g., `SEM 1 NOTES`, `SEM 2 NOTES`) and all subject folders inside them.
* **Background Polling**: Queries Google Drive on load and polls every 45 seconds to detect newly added folders, uploaded files, and removed files.
* **Manual Sync**: Click the sync status pill in the navbar or semester bar at any time to refresh on demand.
* **Dual-Environment Sync**:
  * **Local Development (`npm run dev`)**: Vite middleware (`/api/sync-drive`) in `vite.config.js`.
  * **Production on Vercel**: Serverless function in `api/sync-drive.js`.

---

## 🖥️ Features

* **Clean Semester → Subject Dashboard**: Opens showing the active semester and all subjects; clicking a subject focuses exclusively on that subject's subfolders and files.
* **Distraction-Free In-App Reader**: Opens PDFs, PPTs, Word documents, and images directly inside the website with Prev/Next navigation (`1/N` counter), Mark Done toggle, direct note link sharing, Fullscreen, Download, and a slow-load fallback link.
* **Study Progress Tracking**: Mark individual notes as studied from any card, list row, or inside the reader; see per-subject completion bars and overall semester progress.
* **Study Focus Timer**: Built-in Pomodoro & deep-work timer (`25m`, `50m`, `5m`, `15m`) on desktop & mobile with completion chime and toast alert.
* **File-Type Filters, Sort & Views**: Filter inside any subject by `All` / `PDF` / `Slides` / `Docs` / `Images` plus an **Unstudied** filter, sort `A–Z`, search locally, and switch between Grid cards and Compact List view.
* **Deep Subfolder & URL Navigation**: Drill through nested Google Drive subfolders with clickable breadcrumbs, and share or refresh links directly via `?sem=...&subject=...&note=...`.
* **Command Palette Search (`Ctrl + K` / `/`)**: Instant search across subjects (quick-jump) and files, with studied and pinned indicators.
* **Pinned Notes, Progress & Backup Drawer**: Pin important files, view overall completion and recent history, and **Export / Import** a JSON backup of bookmarks and study progress across devices.

---

## 🚀 Running Locally

```powershell
cd d:\Notes_App
npm install
npm run dev
```
Open **`http://localhost:3000`** in your browser.

## 🌐 Deploying to Vercel

```powershell
npx vercel --prod
```
