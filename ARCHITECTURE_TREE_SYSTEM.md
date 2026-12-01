# 🏗️ ARCHITECTURE TREE SYSTEM - PENGURUSAN MAJLIS KAFA

> **Dokumen rasmi arquitectura sistem lengkap** — mengandungi 2 lukisan sistem + tree architecture penuh untuk sistem local dan GitHub Pages.

---

## 📐 LUKISAN SISTEM 1: ARCHITECTURE OVERVIEW (High-Level)

```mermaid
graph TB
    subgraph LOCAL["💻 SISTEM LOKAL (Development)"]
        DEV[Developer Machine]
        EDIT[Code Editor / IDE]
        SERVE[Local Server<br/>serve.py :8000]
        SCRIPTS[Build Scripts<br/>Python + Node.js]
        DATA_LOCAL[(Data JSON<br/>Source of Truth)]
    end

    subgraph BUILD["⚙️ BUILD PIPELINE"]
        B1[bina-pengacara.py<br/>→ pengacara.html]
        B2[bina-dokumen.py<br/>→ dokumen.html]
        B3[halaman_bina.py<br/>→ index.html]
        B4[checklist_bina.py<br/>→ checklist.html]
        B5[dokumen_html.py<br/>→ dokumen render]
    end

    subgraph GIT["📦 GIT / VERSION CONTROL"]
        GIT_INIT[git init]
        GIT_ADD[git add -A]
        GIT_COMMIT[git commit]
        GIT_PUSH[push.js + push.bat<br/>Token-based Auth]
    end

    subgraph REMOTE["☁️ GITHUB (Remote)"]
        REPO[(GitHub Repo<br/>Source Code)]
        PAGES[GitHub Pages<br/>Static Hosting]
        ACTIONS[GitHub Actions<br/>(Optional CI/CD)]
    end

    subgraph PROD["🌐 PRODUCTION (Live)"]
        URL_PAGES[https://user.github.io/repo/]
        URL_CUSTOM[Custom Domain<br/>(Optional)]
        HTTPS[HTTPS + CDN<br/>Global Edge]
    end

    DEV --> EDIT
    EDIT --> SERVE
    SERVE --> SCRIPTS
    SCRIPTS --> DATA_LOCAL
    SCRIPTS --> B1
    SCRIPTS --> B2
    SCRIPTS --> B3
    SCRIPTS --> B4
    SCRIPTS --> B5
    B1 --> GIT_ADD
    B2 --> GIT_ADD
    B3 --> GIT_ADD
    B4 --> GIT_ADD
    B5 --> GIT_ADD
    GIT_ADD --> GIT_COMMIT
    GIT_COMMIT --> GIT_PUSH
    GIT_PUSH --> REPO
    REPO --> PAGES
    PAGES --> URL_PAGES
    URL_PAGES --> HTTPS
    HTTPS --> URL_CUSTOM
```

---

## 📐 LUKISAN SISTEM 2: DATA FLOW & COMPONENT ARCHITECTURE (Detail)

```mermaid
flowchart TD
    subgraph ENTRY["🚪 ENTRY POINTS"]
        IDX[index.html<br/>Laman Utama]
        PGC[pengacara.html<br/>Skrip Pengacara]
        DOC[dokumen.html<br/>Dokumen Majlis]
        CHK[checklist.html<br/>Senarai Semak]
        AI[Pembantu_AI_Majlis.html<br/>AI Assistant]
        TANYA[tanya.html<br/>Soalan Lazim]
        MAJLIS[majlis-anugerah-2026.html<br/>Laman Khusus]
    end

    subgraph CORE["🧠 CORE JAVASCRIPT (js/)"]
        MAIN[main.js<br/>App Bootstrap]
        NAV[nav.js<br/>Navigation/Router]
        SIDE[sidebar.js<br/>Sidebar Toggle]
        TEMA[tema.js<br/>Theme Manager]
        WARNA[tema-warna.css<br/>CSS Variables]
        RENDER[render.js<br/>Universal Renderer]
        HALAMAN[halaman.js<br/>Page Controller]
        MASA[masa.js<br/>Time/Countdown]
        PSM[psm-store.js<br/>Persistent Store]
        TETAPAN[tetapan.js<br/>Settings Manager]
    end

    subgraph FEATURES["✨ FEATURE MODULES"]
        PENGACARA[pengacara.js<br/>Pengacara Engine]
        DOKUMEN[dokumen.js<br/>Document Viewer]
        PEMBANTU[pembantu.js<br/>Assistant Core]
        PEMBANTU_AI[pembantu-ai.js<br/>AI Integration]
        PENGESAHAN[pengesahan.js<br/>Verification]
        LAMPIRAN[lampiran.js<br/>Attachments]
        TANYA_JS[tanya.js<br/>FAQ Handler]
        FX[fx.js<br/>Animations/Effects]
        BERSIH[bersih.js<br/>Cleanup/Utils]
    end

    subgraph STYLES["🎨 STYLES (css/)"]
        STYLE[style.css<br/>Global Base]
        PGC_CSS[pengacara.css]
        DOC_CSS[dokumen.css]
        PEMBANTU_CSS[pembantu.css]
        PEMBANTU_AI_CSS[pembantu-ai.css]
        TANYA_CSS[tanya.css]
        WARNA_CSS[tema-warna.css]
    end

    subgraph DATA["💾 DATA LAYER (data/)"]
        PGC_JSON[pengacara.json<br/>Script Data]
        DOC_JSON[dokumen.json<br/>Document Meta]
        PENGESAHAN_JSON[pengesahan.json<br/>Verification Data]
        SLIDES_JSON[slides.json<br/>Slide Deck]
        FX_JSON[fx.json<br/>Effects Config]
    end

    subgraph BUILD_SCRIPTS["🔨 BUILD SCRIPTS (scripts/)"]
        BP[bina-pengacara.py]
        BD[bina-dokumen.py]
        HB[halaman_bina.py]
        CB[checklist_bina.py]
        DH[dokumen_html.py]
        REH[rehearsal.mjs]
        SEM[semak-data.mjs]
    end

    subgraph ASSETS["📁 ASSETS"]
        LOGOS[Logos PNG/SVG]
        FAVICONS[Favicons]
        DOCS[PDF/DOCX/PPTX]
        SCRIPTS_MD[Skrip Markdown]
    end

    %% Data Flow
    DATA -->|JSON Import| FEATURES
    FEATURES -->|Module Import| CORE
    CORE -->|DOM Manipulation| ENTRY
    STYLES -->|CSS Import| ENTRY
    BUILD_SCRIPTS -->|Generate| ENTRY
    BUILD_SCRIPTS -->|Read| DATA
    BUILD_SCRIPTS -->|Read| ASSETS
    ASSETS -->|Static Reference| ENTRY

    %% Build Process
    BP --> PGC
    BD --> DOC
    HB --> IDX
    CB --> CHK
    DH --> DOC
    REH -->|Test| PGC
    SEM -->|Validate| DATA

    %% Runtime
    MAIN --> NAV
    MAIN --> SIDE
    MAIN --> TEMA
    MAIN --> HALAMAN
    NAV --> PGC
    NAV --> DOC
    NAV --> CHK
    NAV --> AI
    NAV --> TANYA
    NAV --> MAJLIS
```

---

## 🌳 TREE ARCHITECTURE 1: SISTEM LOKAL (LENGKAP)

```
📂 PENGURUSAN MAJLIS (ROOT)
├── 📄 .env                          # Environment variables (PRIVATE - never pushed)
├── 📄 .env.example                  # Template untuk .env
├── 📄 .gitignore                    # Git ignore rules
├── 📄 .nojekyll                     # Disable Jekyll processing on GitHub Pages
├── 📄 APRESIASI EDISI 20266.pdf     # Dokumen rujukan
├── 📄 ARAHAN EJEN OPENCODE AUDIT MAJLIS status.md
├── 📄 ARAHAN EJEN OPENCODE AUDIT MAJLIS.md
├── 📄 arahan-claude-sistem-skrip-pengacara-majlis-lengkap.md
├── 📄 checklist.html                # Generated: Senarai semak majlis
├── 📄 favicon-kafa.png              # Favicon 32x32
├── 📄 favicon-kafai.png             # Favicon alternatif
├── 📄 index.html                    # Generated: Laman utama
├── 📄 kafai_as_syariff_studio_vektor_kesan_css_profesional.html
├── 📄 logo-kafa-128.png             # Logo KAFA 128px
├── 📄 logo-kafa-180.png             # Logo KAFA 180px
├── 📄 logo-kafa-512.png             # Logo KAFA 512px
├── 📄 logo-kafa-64.png              # Logo KAFA 64px
├── 📄 logo-kafa.png                 # Logo KAFA default
├── 📄 logo-kafai-128.png            # Logo KAFAI 128px
├── 📄 logo-kafai-180.png            # Logo KAFAI 180px
├── 📄 logo-kafai-512.png            # Logo KAFAI 512px
├── 📄 logo-kafai-64.png             # Logo KAFAI 64px
├── 📄 logo-kafai-as-syariff.svg     # Logo KAFAI vektor
├── 📄 MAJLIS ANUGERAH KECEMERLANGAN & GRADUASI 2026.pptx
├── 📄 majlis-anugerah-2026.html     # Laman khas anugerah
├── 📄 New Text Document.txt         # Temp file
├── 📄 opencode.json                 # OpenCode config
├── 📄 package.json                  # NPM package config
├── 📄 Pembantu_AI_Majlis.html       # AI Assistant page
├── 📄 pengacara.html                # Generated: Skrip pengacara
├── 📄 push.bat                      # Windows push script
├── 📄 push.js                       # Node.js push automation
├── 📄 README.md                     # Documentation
├── 📄 Rujukan_Majlis_Anugerah_Graduasi_2026.md
├── 📄 serve.py                      # Local HTTP server (port 8000)
├── 📄 Skrip-Pengacara-Majlis-1.md   # Source script 1
├── 📄 Skrip-Pengacara-Majlis-2.md   # Source script 2
├── 📄 Skrip-Pengacara-Majlis-3.md   # Source script 3
├── 📄 Skrip-Pengacara-Majlis-4.md   # Source script 4
├── 📄 Skrip-Pengacara-Majlis-5.md   # Source script 5
├── 📄 start.bat                     # Windows start script
├── 📄 tanya.html                    # FAQ page
│
├── 📁 css/                          # STYLESHEETS (8 files)
│   ├── 📄 dokumen.css               # Document viewer styles
│   ├── 📄 pembantu-ai.css           # AI assistant styles
│   ├── 📄 pembantu.css              # Assistant styles
│   ├── 📄 pengacara.css             # Pengacara styles
│   ├── 📄 style.css                 # Global base styles
│   ├── 📄 tanya.css                 # FAQ styles
│   ├── 📄 tema-warna.css            # CSS custom properties (themes)
│
├── 📁 data/                         # DATA LAYER (5 JSON files)
│   ├── 📄 dokumen.json              # Document metadata
│   ├── 📄 fx.json                   # Animation/effects config
│   ├── 📄 pengacara.json            # Pengacara script data
│   ├── 📄 pengesahan.json           # Verification data
│   ├── 📄 slides.json               # Slide deck data
│
├── 📁 dokumen/                      # DOCUMENT ASSETS
│   ├── 📄 Majlis-Anugerah-2026-Dokumentasi.docx
│   ├── 📄 Majlis-Anugerah-2026-Dokumentasi.pdf
│
├── 📁 js/                           # JAVASCRIPT MODULES (16 files)
│   ├── 📄 bersih.js                 # Cleanup utilities
│   ├── 📄 dokumen.js                # Document viewer module
│   ├── 📄 fx.js                     # Animations/effects
│   ├── 📄 halaman.js                # Page controller
│   ├── 📄 lampiran.js               # Attachment handler
│   ├── 📄 main.js                   # Application bootstrap
│   ├── 📄 masa.js                   # Time/countdown manager
│   ├── 📄 nav.js                    # Navigation/router
│   ├── 📄 pembantu-ai.js            # AI integration module
│   ├── 📄 pembantu.js               # Assistant core
│   ├── 📄 pengacara.js              # Pengacara engine
│   ├── 📄 pengesahan.js             # Verification module
│   ├── 📄 psm-store.js              # Persistent storage
│   ├── 📄 render.js                 # Universal renderer
│   ├── 📄 sidebar.js                # Sidebar component
│   ├── 📄 tanya.js                  # FAQ handler
│   ├── 📄 tema.js                   # Theme manager
│   ├── 📄 tetapan.js                # Settings manager
│
├── 📁 node_modules/                 # NPM DEPENDENCIES (EXCLUDED FROM GIT)
│   └── 📦 playwright/               # Playwright testing
│       └── 📦 playwright-core/
│
├── 📁 scripts/                      # BUILD SCRIPTS (Python + JS)
│   ├── 📄 bina-dokumen.py           # Build dokumen.html
│   ├── 📄 bina-pengacara.py         # Build pengacara.html
│   ├── 📄 checklist_bina.py         # Build checklist.html
│   ├── 📄 dokumen_html.py           # Document HTML generator
│   ├── 📄 halaman_bina.py           # Build index.html
│   ├── 📄 rehearsal.mjs             # Rehearsal/testing script
│   ├── 📄 semak-data.mjs            # Data validation script
│   └── 📁 __pycache__/              # Python bytecode (excluded)
│       ├── 📄 bina-dokumen.cpython-312.pyc
│       ├── 📄 checklist_bina.cpython-312.pyc
│       ├── 📄 dokumen_html.cpython-312.pyc
│       ├── 📄 halaman_bina.cpython-312.pyc
│
└── 📁 __pycache__/                  # Root Python cache (excluded)
    └── 📄 serve.cpython-312.pyc
```

---

## 🌳 TREE ARCHITECTURE 2: SISTEM GITHUB PAGES / PUSH (LENGKAP)

### 📋 Fail yang DI-PUSH ke GitHub (Public Repository)

```
📂 GITHUB REPO (github.com/user/repo)
├── 📄 .env.example                  # ✅ Template (safe)
├── 📄 .gitignore                    # ✅ Git ignore rules
├── 📄 .nojekyll                     # ✅ Disable Jekyll
├── 📄 checklist.html                # ✅ Generated output
├── 📄 favicon-kafa.png              # ✅ Assets
├── 📄 favicon-kafai.png             # ✅ Assets
├── 📄 index.html                    # ✅ Generated output (ENTRY POINT)
├── 📄 kafai_as_syariff_studio_vektor_kesan_css_profesional.html
├── 📄 logo-kafa-128.png             # ✅ Assets
├── 📄 logo-kafa-180.png             # ✅ Assets
├── 📄 logo-kafa-512.png             # ✅ Assets
├── 📄 logo-kafa-64.png              # ✅ Assets
├── 📄 logo-kafa.png                 # ✅ Assets
├── 📄 logo-kafai-128.png            # ✅ Assets
├── 📄 logo-kafai-180.png            # ✅ Assets
├── 📄 logo-kafai-512.png            # ✅ Assets
├── 📄 logo-kafai-64.png             # ✅ Assets
├── 📄 logo-kafai-as-syariff.svg     # ✅ Assets
├── 📄 majlis-anugerah-2026.html     # ✅ Special page
├── 📄 opencode.json                 # ✅ Config
├── 📄 package.json                  # ✅ NPM config
├── 📄 Pembantu_AI_Majlis.html       # ✅ AI page
├── 📄 pengacara.html                # ✅ Generated output
├── 📄 push.js                       # ✅ Push automation
├── 📄 README.md                     # ✅ Documentation
├── 📄 Rujukan_Majlis_Anugerah_Graduasi_2026.md
├── 📄 serve.py                      # ✅ Local server
├── 📄 Skrip-Pengacara-Majlis-1.md   # ✅ Source content
├── 📄 Skrip-Pengacara-Majlis-2.md   # ✅ Source content
├── 📄 Skrip-Pengacara-Majlis-3.md   # ✅ Source content
├── 📄 Skrip-Pengacara-Majlis-4.md   # ✅ Source content
├── 📄 Skrip-Pengacara-Majlis-5.md   # ✅ Source content
├── 📄 tanya.html                    # ✅ FAQ page
│
├── 📁 css/                          # ✅ ALL stylesheets
│   ├── 📄 dokumen.css
│   ├── 📄 pembantu-ai.css
│   ├── 📄 pembantu.css
│   ├── 📄 pengacara.css
│   ├── 📄 style.css
│   ├── 📄 tanya.css
│   ├── 📄 tema-warna.css
│
├── 📁 data/                         # ✅ ALL JSON data
│   ├── 📄 dokumen.json
│   ├── 📄 fx.json
│   ├── 📄 pengacara.json
│   ├── 📄 pengesahan.json
│   ├── 📄 slides.json
│
├── 📁 dokumen/                      # ✅ Document assets
│   ├── 📄 Majlis-Anugerah-2026-Dokumentasi.docx
│   ├── 📄 Majlis-Anugerah-2026-Dokumentasi.pdf
│
├── 📁 js/                           # ✅ ALL JavaScript modules
│   ├── 📄 bersih.js
│   ├── 📄 dokumen.js
│   ├── 📄 fx.js
│   ├── 📄 halaman.js
│   ├── 📄 lampiran.js
│   ├── 📄 main.js
│   ├── 📄 masa.js
│   ├── 📄 nav.js
│   ├── 📄 pembantu-ai.js
│   ├── 📄 pembantu.js
│   ├── 📄 pengacara.js
│   ├── 📄 pengesahan.js
│   ├── 📄 psm-store.js
│   ├── 📄 render.js
│   ├── 📄 sidebar.js
│   ├── 📄 tanya.js
│   ├── 📄 tema.js
│   ├── 📄 tetapan.js
│
├── 📁 scripts/                      # ✅ Build scripts
│   ├── 📄 bina-dokumen.py
│   ├── 📄 bina-pengacara.py
│   ├── 📄 checklist_bina.py
│   ├── 📄 dokumen_html.py
│   ├── 📄 halaman_bina.py
│   ├── 📄 rehearsal.mjs
│   ├── 📄 semak-data.mjs
│
└── 📁 .github/                      # ✅ GitHub specific (if exists)
    └── 📁 workflows/                # GitHub Actions CI/CD
        └── 📄 deploy-pages.yml      # Auto-deploy to Pages
```

### 📋 Fail yang TIDAK DI-PUSH (Protected by .gitignore + push.js)

```
🚫 EXCLUDED FROM GITHUB PUSH
├── 📄 .env                          # 🔐 SECRETS - GitHub Token, credentials
├── 📄 push.bat                      # Windows wrapper (optional, has token logic)
├── 📄 start.bat                     # Local start script
├── 📄 New Text Document.txt         # Temp file
├── 📄 APRESIASI EDISI 20266.pdf     # Large binary
├── 📄 MAJLIS ANUGERAH KECEMERLANGAN & GRADUASI 2026.pptx  # Large binary
├── 📄 ARAHAN EJEN OPENCODE AUDIT MAJLIS status.md         # Internal docs
├── 📄 ARAHAN EJEN OPENCODE AUDIT MAJLIS.md                # Internal docs
├── 📄 arahan-claude-sistem-skrip-pengacara-majlis-lengkap.md  # Internal
├── 📁 node_modules/                 # 📦 NPM dependencies (huge)
├── 📁 __pycache__/                  # 🐍 Python bytecode
├── 📁 scripts/__pycache__/          # 🐍 Python bytecode
├── 📄 *.zip                         # Archives
├── 📄 *.pptx                        # PowerPoint files
├── 📄 .DS_Store                     # macOS metadata
├── 📄 *.pyc                         # Python compiled
├── 📄 ~$*                           # Word temp files
```

---

## 🔄 GITHUB PAGES DEPLOYMENT FLOW

```mermaid
sequenceDiagram
    participant DEV as Developer
    participant LOCAL as Local Machine
    participant PUSH as push.js/push.bat
    participant GIT as Git
    participant GH as GitHub Repo
    participant PAGES as GitHub Pages
    participant CDN as Global CDN
    participant USER as End User

    DEV->>LOCAL: Edit code / Run build scripts
    LOCAL->>LOCAL: python scripts/bina-pengacara.py
    LOCAL->>LOCAL: python scripts/halaman_bina.py
    LOCAL->>LOCAL: python scripts/checklist_bina.py
    LOCAL->>LOCAL: python scripts/bina-dokumen.py
    
    DEV->>PUSH: ./push.bat "commit message"
    PUSH->>PUSH: Load .env (GITHUB_TOKEN, USER, REPO)
    PUSH->>GIT: git add -A (respects .gitignore)
    PUSH->>GIT: git commit -m "message"
    PUSH->>GIT: git push -u origin main (with token auth)
    
    GIT->>GH: Receive push
    GH->>GH: Detect push to main branch
    GH->>PAGES: Trigger Pages build
    PAGES->>PAGES: Build static site (no Jekyll)
    PAGES->>CDN: Deploy to edge network
    CDN->>USER: Serve https://user.github.io/repo/
    
    Note over DEV,USER: Total time: ~1-2 minutes
```

---

## 📦 MODULE DEPENDENCY GRAPH

```mermaid
graph LR
    subgraph ENTRY["Entry Points"]
        INDEX[index.html]
        PGC[pengacara.html]
        DOC[dokumen.html]
        CHK[checklist.html]
        AI[Pembantu_AI_Majlis.html]
        TANYA[tanya.html]
        MAJ[majlis-anugerah-2026.html]
    end

    subgraph CORE["Core JS (Load Order)"]
        MAIN[main.js] --> NAV[nav.js]
        MAIN --> SIDE[sidebar.js]
        MAIN --> TEMA[tema.js]
        MAIN --> HAL[halaman.js]
        MAIN --> PSM[psm-store.js]
        MAIN --> TET[tetapan.js]
    end

    subgraph FEATURES["Feature Modules"]
        NAV --> PGC_JS[pengacara.js]
        NAV --> DOC_JS[dokumen.js]
        NAV --> PEM[pembantu.js]
        NAV --> PEM_AI[pembantu-ai.js]
        NAV --> PGS[pengesahan.js]
        NAV --> LAM[lampiran.js]
        NAV --> TANYA_JS[tanya.js]
        NAV --> FX[fx.js]
        NAV --> MAS[masa.js]
        NAV --> REND[render.js]
        NAV --> BER[bersih.js]
    end

    subgraph DATA["Data Files"]
        PGC_JS -.-> PGC_JSON[pengacara.json]
        DOC_JS -.-> DOC_JSON[dokumen.json]
        PGS -.-> PGS_JSON[pengesahan.json]
        FX -.-> FX_JSON[fx.json]
        HAL -.-> SLIDES[slides.json]
    end

    subgraph STYLES["CSS (Load Order)"]
        BASE[style.css] --> WARNA[tema-warna.css]
        WARNA --> PGC_CSS[pengacara.css]
        WARNA --> DOC_CSS[dokumen.css]
        WARNA --> PEM_CSS[pembantu.css]
        WARNA --> PEM_AI_CSS[pembantu-ai.css]
        WARNA --> TANYA_CSS[tanya.css]
    end

    INDEX --> MAIN
    PGC --> MAIN
    DOC --> MAIN
    CHK --> MAIN
    AI --> MAIN
    TANYA --> MAIN
    MAJ --> MAIN
```

---

## 🛠️ BUILD SCRIPT RESPONSIBILITIES

| Script | Input | Output | Description |
|--------|-------|--------|-------------|
| `halaman_bina.py` | `data/*.json`, `js/*.js`, `css/*.css` | `index.html` | Main entry point generator |
| `bina-pengacara.py` | `Skrip-Pengacara-Majlis-*.md`, `data/pengacara.json` | `pengacara.html` | Emcee script compiler |
| `bina-dokumen.py` | `data/dokumen.json`, `dokumen/*.pdf` | `dokumen.html` | Document viewer builder |
| `checklist_bina.py` | `data/*.json` | `checklist.html` | Checklist generator |
| `dokumen_html.py` | `data/dokumen.json` | HTML fragments | Document HTML utilities |
| `rehearsal.mjs` | `pengacara.html` | Console output | Rehearsal mode tester |
| `semak-data.mjs` | `data/*.json` | Validation report | Data integrity checker |

---

## 🔐 SECURITY ARCHITECTURE

```mermaid
graph TB
    subgraph SECRETS["🔐 SECRET MANAGEMENT"]
        ENV[.env file<br/>Local only]
        TOKEN[GITHUB_TOKEN<br/>Classic PAT<br/>repo + workflow scope]
        USER[GITHUB_USER]
        REPO[GITHUB_REPO]
        BRANCH[GITHUB_BRANCH=main]
        PAGES[GITHUB_PAGES=true]
    end

    subgraph PROTECTION["🛡️ PROTECTION LAYERS"]
        GITIGNORE[.gitignore<br/>Blocks .env]
        PUSH_JS[push.js<br/>Auto-adds secrets to .gitignore]
        PUSH_JS2[push.js<br/>Removes tracked secrets<br/>git rm --cached]
        TOKEN_MASK[Token masking<br/>in console output]
        NO_HISTORY[Never in<br/>git history]
    end

    subgraph GITHUB["☁️ GITHUB SETTINGS"]
        PAT[Personal Access Token<br/>Settings → Developer settings]
        SCOPES[Scopes: repo, workflow<br/>Contents: Read & Write]
        PAGES_CFG[Pages: Deploy from<br/>main branch /root]
        BRANCH_PROT[Branch protection<br/>(optional)]
    end

    ENV --> TOKEN
    ENV --> USER
    ENV --> REPO
    ENV --> BRANCH
    ENV --> PAGES
    
    TOKEN --> PAT
    PAT --> SCOPES
    
    GITIGNORE --> PROTECTION
    PUSH_JS --> PROTECTION
    PUSH_JS2 --> PROTECTION
    TOKEN_MASK --> PROTECTION
    NO_HISTORY --> PROTECTION
    
    REPO --> PAGES_CFG
    BRANCH --> BRANCH_PROT
```

---

## 📊 SYSTEM METRICS SUMMARY

| Category | Local Count | GitHub Push Count | Excluded |
|----------|-------------|-------------------|----------|
| **Root Files** | 32 | 24 | 8 (.env, .bat, .pptx, .pdf, internal md) |
| **CSS** | 7 | 7 | 0 |
| **JavaScript** | 16 | 16 | 0 |
| **Data (JSON)** | 5 | 5 | 0 |
| **Documents** | 2 | 2 | 0 |
| **Build Scripts** | 7 | 7 | 0 |
| **Assets (Images)** | 14 | 14 | 0 |
| **Node Modules** | ~5000+ | 0 | All (excluded) |
| **Python Cache** | ~8 | 0 | All (excluded) |
| **TOTAL TRACKED** | **~100** | **~100** | **~5000+ excluded** |

---

## 🚀 QUICK COMMANDS

```bash
# Local development
python serve.py                    # Start server at http://localhost:8000
python scripts/halaman_bina.py     # Rebuild index.html
python scripts/bina-pengacara.py   # Rebuild pengacara.html
python scripts/checklist_bina.py   # Rebuild checklist.html
python scripts/bina-dokumen.py     # Rebuild dokumen.html
node scripts/semak-data.mjs        # Validate data integrity
node scripts/rehearsal.mjs         # Test pengacara flow

# Deploy to GitHub Pages
./push.bat "Your commit message"   # Windows
# OR
node push.js "Your commit message" # Cross-platform

# First time setup
cp .env.example .env               # Copy template
# Edit .env with your GitHub credentials
./push.bat "Initial commit"        # First push
```

---

## 📝 CHANGELOG / VERSION

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-01 | Initial architecture documentation |

---

*Dokumen ini dihasilkan automatik berdasarkan struktur fail semasa. Kemas kini bila ada perubahan struktur sistem.*