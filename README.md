# 🔐 CipherNotes — Academic Study Vault & In-App Notes Viewer

A high-contrast, developer-grade web application with **Dynamic Real-Time Google Drive Synchronization** and **In-App Document Viewing**, crafted for **Government Engineering College Wayanad (GECW)** scholars.

> Curated by [Anandhakrishnan](https://anandhakrishnan-portfolio.vercel.app/) — Designed with the exact contrast theme, obsidian palette, and noise textures of [anandhakrishnan-portfolio.vercel.app](https://anandhakrishnan-portfolio.vercel.app/).

---

## ⚡ Live Google Drive Integration & Dynamic Sync

The web app is connected directly to your public Google Drive folder:
**[Google Drive: STUDY MATERIALS](https://drive.google.com/drive/folders/1m4x1vg2Tp_tqgHZJYvFwAwYsLVfMw8Hp?usp=sharing)** (`1m4x1vg2Tp_tqgHZJYvFwAwYsLVfMw8Hp`)

### 🔄 Automatic Reflection of New Folders & File Changes:
* **Automatic Background Polling**: The app queries Google Drive on mount and polls in the background (every 45s), automatically detecting:
  * Newly created folders (e.g. `SEM 2 NOTES`, `ASSIGNMENTS`, `PROJECTS`)
  * Newly uploaded files (e.g. new PDFs, slides, question papers)
  * Deleted or renamed files and folders
* **Instant Manual Sync**: Click the `[↻ Sync Now]` button in the top navigation bar at any time to re-index Google Drive on demand.
* **Dual-Environment Sync Engine**:
  * **Local Development (`npm run dev`)**: Powered by an internal Vite server middleware (`/api/sync-drive`) that directly parses live Google Drive public folder responses without needing external keys.
  * **Production on Vercel**: Powered by `api/sync-drive.js` serverless function.
  * **Instant 0ms Cache**: Changes are saved in browser `localStorage` using a Stale-While-Revalidate pattern for instantaneous loading.

---

## 📂 Active Repository Structure

* **Root: `STUDY MATERIALS`** (`1m4x1vg2Tp_tqgHZJYvFwAwYsLVfMw8Hp`)
  * 📄 `Mtech Syllabus.pdf` (Direct in-app reading & download)
  * 📁 `SEM 1 NOTES` (`1MzbKZomNYuPrn1iU2rYViebxyGRDFgCx`)
    * 📁 **ACN** (Advanced Computer Networks) — Textbooks, lecture notes & Seminars
    * 📁 **AN LAB** (Advanced Networking Laboratory) — Lab manuals & Linux command guides
    * 📁 **ETHICAL HACKING** (Ethical Hacking & Defense) — Modules & attack planning
    * 📁 **MFNS** (Mathematical Foundations of Network Security) — Modules 1–5, Discrete Mathematics, Probability & Question Papers
    * 📁 **RESEARCH METHODOLOGY & IPR** — Ethics, plagiarism & research summary
    * 📁 **STORAGE MANAGEMENT & SECURITY** — Enterprise storage & security
    * 📁 **TIS** (Theory of Information Security / Trust in Information Systems) — Cryptography, AES, RSA, Kerberos & Exams

---

## 🖥️ In-App Document Reading Capabilities

* **Full In-App Viewer**: Reads PDFs, Word docs, PowerPoint presentations, and images directly on the website without downloading.
* **Split Reader Mode**: Side-by-side study workspace (IDE / Obsidian style).
* **Command Palette Search (`Ctrl + K` / `/`)**: Rapid search across all notes, topics, and extensions.
* **Personal Study Notepad**: Write personal takeaways and exam notes while reading; persists in `localStorage`.
* **Pinned Notes Drawer**: Bookmark key revision files.

---

## 🚀 Running Locally

```powershell
cd d:\Notes_App
npm run dev
```
Open **`http://localhost:3000`** in your browser.

## 🌐 Deploying to Vercel

```powershell
npx vercel
```
