<div align="center">
  <img src="https://img.shields.io/badge/KMRL-Project-003366?style=for-the-badge&logo=rocket" alt="KMRL Banner" />
  <h1>🚇 KMRL AI Document Management System</h1>
  <p><strong>Intelligent Retrieval-Augmented Generation (RAG) platform built for Kochi Metro Rail Limited.</strong></p>
  
  <p>
    <a href="https://kmrl-document-management-system-mznsceld0.vercel.app/"><img src="https://img.shields.io/badge/Production_Frontend-Vercel-000000?style=flat-square&logo=vercel" alt="Frontend" /></a>
    <a href="https://kmrl-document-management-system.onrender.com/"><img src="https://img.shields.io/badge/Production_Backend-Render-46E3B7?style=flat-square&logo=render" alt="Backend" /></a>
    <img src="https://img.shields.io/badge/LLM-Groq_Llama_3.1-F55036?style=flat-square&logo=meta" alt="Groq" />
  </p>
</div>

---

## 📖 Executive Summary

The **KMRL Document Management System** is a high-performance, intelligent Q&A engine designed to ingest, chunk, and retrieve enterprise documentation. Built as a comprehensive AI solution, the platform leverages cutting-edge NLP via **Llama 3.1 8b on Groq** for sub-second inference alongside a robust React frontend and Flask backend.

It features agentic AI capabilities including automated follow-ups, image analysis, and real-time context streaming.

---

## ✨ Core Features & Capabilities

### 🌍 Proposed Solution: Multilingual RAG
Context-aware Q&A with native **Malayalam** support for accurate document-based responses. The Llama 3.1 engine understands regional nuances and complex technical manuals simultaneously.

```mermaid
graph LR
    A([KMRL Documents]) --> B([Intelligent Processing])
    B --> C([Knowledge Layer])
    C --> D([Multilingual RAG])
    
    style A fill:#003c71,color:#fff
    style B fill:#005096,color:#fff
    style C fill:#0066cc,color:#fff
    style D fill:#3385ff,color:#fff
```

### 📊 System Architecture & Dashboards
Role-based dashboards purpose-built for different facets of KMRL operations: **Engineering, Maintenance, Finance, HR, and Procurement teams.**

```mermaid
graph TD
    subgraph Users [1. Users]
        U1[Engineering] --- U2[Maintenance] --- U3[Finance] --- U4[HR] --- U5[Procurement]
    end
    
    subgraph Application [2. Application Layer]
        App1[Department Dashboards] --- App2[Document Upload] --- App3[AI Chat Interface] --- App4[Chat History]
    end
    
    subgraph IP [3. Intelligent Processing]
        IP1[PDF Parser] --- IP2[DOCX Parser] --- IP3[Excel/CSV] --- IP4[Table Extraction] --- IP5[Chunking]
    end
    
    subgraph KR [4. Knowledge and Retrieval]
        K1[(Knowledge Base)] --- K2[Semantic Retrieval] --- K3[Context Retrieval]
    end
    
    U3 --> App2
    App2 --> IP1
    IP5 --> K1
```

### 📄 From Document Upload to AI Answer
Effortlessly upload and chunk complex data formats. Deep support for **PDF, DOCX, Excel/CSV, and text files** with smart tabular data extraction capabilities.

```mermaid
graph LR
    1((User & Dept)) -->|Upload Documents| 2((Process Docs))
    2 -->|Extract & Chunk| 3((Prepare Knowledge))
    3 -->|Index| 4((Semantic Store))
    4 -->|User Query Context| 5((AI Answer))
    
    style 1 fill:#003c71,stroke:#000,stroke-width:2px,color:#fff
    style 2 fill:#005096,stroke:#000,stroke-width:2px,color:#fff
    style 3 fill:#0066cc,stroke:#000,stroke-width:2px,color:#fff
    style 4 fill:#3385ff,stroke:#000,stroke-width:2px,color:#fff
    style 5 fill:#003c71,stroke:#002244,stroke-width:4px,color:#fff
```

### 🗄️ Persistent Chat History
Robust **SQLite-backed** conversation storage ensures your previous sessions, context history, and sources are always available upon reload for seamless session continuity.

### 🤖 Smart AI Agents & Suggestions
The interface works with you via **automated follow-up question suggestions** and clarifying prompts if your queries are too vague, drastically reducing time-to-insight.

---

## 🏗️ System Architecture

Our implementation uses a modern decoupling of a React SPA and a stateless Python API. 

### 1. High-Level Flow

```mermaid
graph LR
    subgraph Frontend [React/Vite App]
        UI[User Interface]
        CM[Chat Manager]
    end
    
    subgraph Backend [Flask API]
        RAG[RAG Pipeline]
        DB[(SQLite / TF-IDF Vector Store)]
    end
    
    subgraph External
        GROQ[Groq Cloud API]
        LLM[Llama 3.1 8b]
    end

    UI <-->|JSON over HTTPS| RAG
    RAG <-->|Cosine Similarity| DB
    RAG <-->|API Request| GROQ
    GROQ --- LLM
    
    style UI fill:#003366,color:#fff
    style RAG fill:#46E3B7,color:#000
    style GROQ fill:#F55036,color:#fff
```

### 2. Document Ingestion & RAG Pipeline

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant PyPDF as PyPDF/Pandas Parser
    participant TFIDF as TF-IDF Vectorizer
    participant Groq as Groq Engine
    
    User->>Frontend: Upload Document (PDF/CSV/XLSX)
    Frontend->>PyPDF: Extract & Chunk Text (Config: 1000 chunk_size)
    PyPDF->>TFIDF: Index Chunks & Compute Embeddings
    TFIDF-->>Frontend: 200 OK (Chunks Stored)
    
    User->>Frontend: "What are the safety guidelines?"
    Frontend->>TFIDF: Cosine Similarity Search
    TFIDF-->>Groq: Inject Top-K Context + System Prompt
    Groq-->>User: Context-Aware Streamed Answer (Malayalam/English)
```

---

## 🚀 Live Deployments

| Component | Status | Live URL | Tech Stack |
| :--- | :---: | :--- | :--- |
| **Frontend Platform** | 🟢 LIVE | [**Visit Vercel App**](https://kmrl-document-management-system-mznsceld0.vercel.app/) | React 18, Vite, Tailwind CSS |
| **Backend API** | 🟢 LIVE | [**Visit Render API**](https://kmrl-document-management-system.onrender.com/api/health) | Python 3.11, Flask, Gunicorn |
| **Inference Engine** | 🟢 ACTIVE | Groq Cloud | `llama-3.1-8b-instant` |

---

## 💻 Tech Stack Deep Dive

- **AI/Inference Core:** Groq API (`llama-3.1-8b-instant`), built-in multi-lingual prompt engineering (Malayalam & English).
- **Backend Infrastructure:** Flask, Gunicorn, REST architecture, SQLAlchemy.
- **RAG & NLP:** TF-IDF Vectorization, Cosine Similarity (Scikit-Learn).
- **Document Parsers:** `PyPDF2`, `python-docx`, `pandas`, `openpyxl`.
- **Frontend App:** Vite building React DOM, Tailwind utility classes for UI.

---

## 🛠️ Local Development Guide

### 1. Backend Setup

```bash
# Clone and enter directory
git clone https://github.com/Annu881/KMRL-Document-Management-System.git
cd KMRL-Document-Management-System

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env and pass your Groq Key
cp config.py.template config.py
echo "GROQ_API_KEY=gsk_your_key_here" > .env

# Run server
python chat_backend.py
```

### 2. Frontend Setup

```bash
cd frontend

# Install Node modules
npm install

# Connect to local API
echo "VITE_API_URL=http://localhost:5001" > .env.development

# Start Vite HMR server
npm run dev
```

---

## 📡 Core API Routes

The backend adheres strictly to REST principles, managed under the `/api/` prefix.

### Application Lifecycle
- `GET /` - Root status output
- `GET /api/health` - Infrastructure telemetry (DB, Groq status)

### Document Pipeline
- `POST /api/upload` - Multipart form processing & chunk generation
- `GET /api/documents` - Fetch active TF-IDF collection statistics
- `POST /api/documents/clear` - Admin purge routine

### Neural Engine
- `POST /api/chat` - Synchronous generation taking `message` and `language`
- `GET /api/chat/history` - Fetch SQLite chat thread history

---

## 🔐 Security Principles

As senior engineers, security is an upfront consideration, not an afterthought:
1. **Zero Secret Committing:** `.env` and `.env.chat` files are strictly isolated from the Git tree.
2. **CORS Hardening:** API responses control origin access in production.
3. **Stateless Scale:** Gunicorn threads operate completely statelessly. Vector states are booted to memory or fallback persistence on cold-starts.

---

<div align="center">
  <p><i>Developed with ☕ and passion.</i></p>
</div>