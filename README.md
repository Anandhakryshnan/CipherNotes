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
* **Distraction-Free In-App Reader**: Opens PDFs, PPTs, Word documents, and images directly inside the website with Prev/Next navigation, Fullscreen, Download, and a slow-load fallback link.
* **Grid & Compact List Views**: Filter files inside any subject and toggle between visual cards or a compact file list.
* **Command Palette Search (`Ctrl + K` / `/`)**: Instant search across all semesters, subjects, and files.
* **Bookmarks & Quick Resume**: Pin important files and jump back into recently opened notes from the dashboard.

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
