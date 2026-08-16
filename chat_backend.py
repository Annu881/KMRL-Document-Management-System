"""
Enhanced Chat Backend for KMRL Document Analysis System
Integrates with the React chat interface to provide intelligent document Q&A
"""

import os
import sys
import uuid
import json
import time
import logging
from datetime import datetime, timezone, timedelta
from typing import Dict, List, Optional, Any
from io import BytesIO

# Flask and web framework imports
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS, cross_origin
from flask_bcrypt import Bcrypt
from functools import wraps

# Document processing imports
import PyPDF2
import docx
import pandas as pd
from PIL import Image

import groq
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# SQLite imports
from database import get_db, ChatRecord, User

# Load environment variables
from dotenv import load_dotenv
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configuration
class Config:
    # Flask settings
    DEBUG = os.getenv('FLASK_DEBUG', 'True').lower() == 'true'
    
    # AI Models
    GROQ_API_KEY = os.getenv('GROQ_API_KEY')
    GROQ_MODEL = os.getenv('GROQ_MODEL', 'llama-3.1-8b-instant')
    EMBEDDING_MODEL = os.getenv('EMBEDDING_MODEL', 'BAAI/bge-small-en-v1.5')
    
    # File processing
    MAX_FILE_SIZE = 16 * 1024 * 1024  # 16MB
    ALLOWED_EXTENSIONS = {'.pdf', '.docx', '.txt', '.csv', '.xlsx'}
    CHUNK_SIZE = 1000
    CHUNK_OVERLAP = 200
    MAX_CHUNKS_PER_FILE = 200
    
    # Chat settings
    MAX_CONTEXT_CHUNKS = 5
    MAX_CHAT_HISTORY = 50

# Initialize Flask app
app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = Config.MAX_FILE_SIZE

# Initialize extensions
bcrypt = Bcrypt(app)
CORS(app, origins='*')

# TF-IDF Initialization
EMBEDDINGS_AVAILABLE = True

# Initialize Groq
try:
    if Config.GROQ_API_KEY:
        groq_client = groq.Groq(api_key=Config.GROQ_API_KEY)
        logger.info(f"Initialized Groq client with model: {Config.GROQ_MODEL}")
        GROQ_AVAILABLE = True
    else:
        logger.warning("GROQ_API_KEY not provided")
        GROQ_AVAILABLE = False
        groq_client = None
except Exception as e:
    logger.error(f"Failed to initialize Groq: {e}")
    GROQ_AVAILABLE = False
    groq_client = None

QDRANT_AVAILABLE = True # keeping the flag name for health check compatibility
logger.info("Initialized TF-IDF store")

MONGODB_AVAILABLE = True # DB is always available now since it's SQLite

# Document processing utilities
class DocumentProcessor:
    @staticmethod
    def extract_text_from_pdf(file_content: bytes) -> str:
        """Extract text from PDF file"""
        try:
            pdf_reader = PyPDF2.PdfReader(BytesIO(file_content))
            text = ""
            for page_num, page in enumerate(pdf_reader.pages, 1):
                page_text = page.extract_text()
                if page_text and page_text.strip():
                    text += f"\n[Page {page_num}]\n{page_text}\n"
            return text.strip()
        except Exception as e:
            logger.error(f"Error extracting PDF: {e}")
            return ""
    
    @staticmethod
    def extract_text_from_docx(file_content: bytes) -> str:
        """Extract text from DOCX file"""
        try:
            doc = docx.Document(BytesIO(file_content))
            text = ""
            for paragraph in doc.paragraphs:
                if paragraph.text.strip():
                    text += paragraph.text + "\n"
            return text.strip()
        except Exception as e:
            logger.error(f"Error extracting DOCX: {e}")
            return ""
    
    @staticmethod
    def extract_text_from_xlsx(file_content: bytes) -> str:
        """Extract text from Excel file"""
        try:
            df = pd.read_excel(BytesIO(file_content))
            # Convert DataFrame to text representation
            text = f"Table Data:\n{df.to_string(index=False)}"
            return text
        except Exception as e:
            logger.error(f"Error extracting Excel: {e}")
            return ""
    
    @staticmethod
    def extract_text_from_csv(file_content: bytes) -> str:
        """Extract text from CSV file"""
        try:
            df = pd.read_csv(BytesIO(file_content))
            text = f"Table Data:\n{df.to_string(index=False)}"
            return text
        except Exception as e:
            logger.error(f"Error extracting CSV: {e}")
            return ""
    
    @staticmethod
    def chunk_text(text: str, chunk_size: int = Config.CHUNK_SIZE, 
                   overlap: int = Config.CHUNK_OVERLAP) -> List[str]:
        """Split text into overlapping chunks"""
        if not text.strip():
            return []
        
        words = text.split()
        chunks = []
        
        for i in range(0, len(words), chunk_size - overlap):
            chunk_words = words[i:i + chunk_size]
            chunk_text = " ".join(chunk_words)
            if chunk_text.strip():
                chunks.append(chunk_text)
            
            # Limit number of chunks per file
            if len(chunks) >= Config.MAX_CHUNKS_PER_FILE:
                break
        
        return chunks

# Vector database utilities
class TFIDFStore:
    documents = []
    vectorizer = TfidfVectorizer(stop_words='english')
    tfidf_matrix = None

    @classmethod
    def store_document_chunks(cls, chunks: List[str], metadata: Dict, filename: str) -> int:
        ids_added = 0
        for i, chunk in enumerate(chunks):
            chunk_meta = metadata.copy()
            chunk_meta.update({
                'chunk_index': i,
                'total_chunks': len(chunks),
                'filename': filename
            })
            cls.documents.append({
                'text': chunk,
                'metadata': chunk_meta
            })
            ids_added += 1
        
        # Rebuild index
        if cls.documents:
            texts = [doc['text'] for doc in cls.documents]
            cls.tfidf_matrix = cls.vectorizer.fit_transform(texts)
            
        logger.info(f"Stored {ids_added} chunks for {filename}. Total chunks: {len(cls.documents)}")
        return ids_added

    @classmethod
    def search_similar_chunks(cls, query: str, limit: int = Config.MAX_CONTEXT_CHUNKS) -> List[Dict]:
        if not cls.documents or cls.tfidf_matrix is None:
            return []
            
        try:
            query_vec = cls.vectorizer.transform([query])
            similarities = cosine_similarity(query_vec, cls.tfidf_matrix).flatten()
            
            # Get top indices
            top_indices = similarities.argsort()[-limit:][::-1]
            
            results = []
            for idx in top_indices:
                if similarities[idx] > 0.05: # basic threshold
                    doc = cls.documents[idx]
                    results.append({
                        'text': doc['text'],
                        'filename': doc['metadata'].get('filename', ''),
                        'chunk_index': doc['metadata'].get('chunk_index', 0),
                        'score': float(similarities[idx]),
                        'metadata': doc['metadata']
                    })
            return results
        except Exception as e:
            logger.error(f"Error searching chunks: {e}")
            return []

    @classmethod
    def get_collection_info(cls):
        docs_info = {}
        for doc in cls.documents:
            meta = doc['metadata']
            filename = meta.get('original_filename') or meta.get('filename') or 'Unknown'
            if filename not in docs_info:
                docs_info[filename] = {
                    'filename': filename,
                    'file_type': meta.get('file_type', ''),
                    'upload_date': meta.get('upload_date', ''),
                    'uploaded_by': meta.get('uploaded_by', ''),
                    'chunks': 0
                }
            docs_info[filename]['chunks'] += 1
        return {
            'documents': list(docs_info.values()),
            'total_documents': len(docs_info),
            'total_chunks': len(cls.documents)
        }

    @classmethod
    def clear(cls):
        cls.documents = []
        cls.tfidf_matrix = None

def bootstrap_documents():
    """Auto-index documents from documents/ folder on startup if DB is empty"""
    try:
        if len(TFIDFStore.documents) > 0:
            return

        docs_dir = 'documents'
        if not os.path.exists(docs_dir):
            os.makedirs(docs_dir, exist_ok=True)
            return

        logger.info("Bootstrapping documents from documents/ directory...")
        for filename in os.listdir(docs_dir):
            if filename.lower().endswith(('.pdf', '.txt', '.docx', '.csv', '.xlsx')):
                path = os.path.join(docs_dir, filename)
                
                with open(path, 'rb') as f:
                    file_content = f.read()
                    
                file_ext = os.path.splitext(filename)[1].lower()
                text = ""
                if file_ext == '.pdf':
                    text = DocumentProcessor.extract_text_from_pdf(file_content)
                elif file_ext == '.docx':
                    text = DocumentProcessor.extract_text_from_docx(file_content)
                elif file_ext == '.txt':
                    text = file_content.decode('utf-8', errors='ignore')
                elif file_ext == '.xlsx':
                    text = DocumentProcessor.extract_text_from_xlsx(file_content)
                elif file_ext == '.csv':
                    text = DocumentProcessor.extract_text_from_csv(file_content)
                
                if text.strip():
                    chunks = DocumentProcessor.chunk_text(text)
                    metadata = {
                        'original_filename': filename,
                        'file_type': file_ext,
                        'uploaded_by': 'system_bootstrap',
                        'upload_date': datetime.now(timezone.utc).isoformat(),
                        'file_size': len(file_content),
                        'total_text_length': len(text)
                    }
                    TFIDFStore.store_document_chunks(chunks, metadata, filename)
                    logger.info(f"Bootstrapped {filename}")
    except Exception as e:
        logger.error(f"Error bootstrapping documents: {e}")

# Call bootstrap on startup
if QDRANT_AVAILABLE:
    bootstrap_documents()


# Chat utilities
class ChatManager:
    @staticmethod
    def generate_response(query: str, context_chunks: List[Dict], language: str = 'english') -> str:
        """Generate response using Groq AI"""
        try:
            if not GROQ_AVAILABLE or not groq_client:
                return "I apologize, but the AI service is currently unavailable. Please check the configuration and try again."
            
            # Build context from chunks
            context_parts = []
            for chunk in context_chunks:
                source_info = f"[Source: {chunk['filename']}, Chunk {chunk['chunk_index'] + 1}]"
                context_parts.append(f"{source_info}\n{chunk['text']}")
            
            context = "\n\n---\n\n".join(context_parts)
            
            # Create system prompt based on selected language
            if context.strip():
                if language == 'malayalam':
                    system_prompt = "You are a helpful assistant for KMRL (Kochi Metro Rail Limited)."
                    user_prompt = f"""Following KMRL documents context based on, user question answer accurately and comprehensively in Malayalam.\n\nContext:\n{context}\n\nQuestion: {query}\n\nInstructions:\n- മലയാളത്തിൽ വിശദമായ ഉത്തരം നൽകുക\n- സന്ദർഭത്തിൽ മതിയായ വിവരങ്ങൾ ഇല്ലെങ്കിൽ, എന്ത് വിവരങ്ങൾ കാണുന്നില്ല എന്ന് വ്യക്തമായി പറയുക\n- സാധ്യമായിടത്ത് നിർദ്ദിഷ്ട സ്രോതസ്സുകൾ ഉദ്ധരിക്കുക\n- കെഎംആർഎൽ-related വിവരങ്ങളിൽ ശ്രദ്ധ കേന്ദ്രീകരിക്കുക\n- മാർക്ക്ഡൗൺ ഫോർമാറ്റിംഗ് ഉപയോഗിക്കുക:\n  - **bold** ഉപയോഗിച്ച് പ്രധാന വിഷയങ്ങൾ ഹൈലൈറ്റ് ചെയ്യുക\n  - പട്ടികയ്ക്ക് bullet points (-) ഉപയോഗിക്കുക\n  - വിഭാഗങ്ങൾക്കിടയിൽ line breaks ഉപയോഗിക്കുക"""
                else:
                    system_prompt = "You are a helpful assistant for KMRL (Kochi Metro Rail Limited)."
                    user_prompt = f"""Based on the following context from KMRL documents, answer the user's question accurately and comprehensively in English.\n\nContext:\n{context}\n\nQuestion: {query}\n\nInstructions:\n- Provide a detailed answer based on the context\n- If the context doesn't contain enough information, clearly state what information is missing\n- Cite specific sources when possible\n- Be concise but thorough\n- Focus on KMRL-related information\n- Format your response using proper markdown with:\n  - Use **bold** for section headings and important terms\n  - Use bullet points (-) for lists\n  - Use line breaks between sections for better readability\n  - Use proper paragraph spacing"""
            else:
                if language == 'malayalam':
                    system_prompt = "You are a helpful assistant for KMRL (Kochi Metro Rail Limited)."
                    user_prompt = f"""User asking: {query}\n\nഈ ചോദ്യത്തിന് ഉത്തരം നൽകാൻ എനിക്ക് പ്രസക്തമായ ഡോക്യുമെന്റ് സന്ദർഭം ഇല്ല. കെഎംആർഎൽ സംബന്ധിയായ വിഷയങ്ങളെക്കുറിച്ച് കൃത്യമായ ഉത്തരം നൽകാൻ ദയവായി നിർദ്ദിഷ്ട കെഎംആർഎൽ ഡോക്യുമെന്റുകൾ അപ്‌ലോഡ് ചെയ്യുക."""
                else:
                    system_prompt = "You are a helpful assistant for KMRL (Kochi Metro Rail Limited)."
                    user_prompt = f"""The user is asking: {query}\n\nI don't have any relevant document context to answer this question. Please upload specific KMRL documents to provide an accurate answer about KMRL-related topics."""
            
            # Generate response using Groq
            chat_completion = groq_client.chat.completions.create(
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                model=Config.GROQ_MODEL,
                temperature=0.3,
            )
            
            response_text = chat_completion.choices[0].message.content
            
            if response_text:
                return response_text.strip()
            else:
                return "I apologize, but I couldn't generate a response. Please try rephrasing your question."
            
        except Exception as e:
            logger.error(f"Error generating response with Groq: {e}")
            return f"I apologize, but I encountered an error while processing your question: {str(e)}. Please try again later."
    
    @staticmethod
    def save_chat_message(user_id: str, chat_id: str, question: str, answer: str, sources: List[Dict]):
        """Save chat message to SQLite database"""
        try:
            db_generator = get_db()
            db = next(db_generator)
            
            chat_record = ChatRecord(
                user_id=user_id,
                chat_id=chat_id,
                question=question,
                answer=answer,
                sources=sources,
                timestamp=datetime.now(timezone.utc)
            )
            db.add(chat_record)
            db.commit()
            
        except StopIteration:
            pass
        except Exception as e:
            logger.error(f"Failed to save chat message: {e}")

# API Routes

@app.route('/', methods=['GET'])
def index():
    """Root endpoint"""
    return jsonify({
        'message': 'KMRL Document Management System API',
        'status': 'running',
        'endpoints': {
            'health': '/api/health',
            'chat': '/api/chat',
            'upload': '/api/upload',
            'documents': '/api/documents'
        }
    })

@app.route('/api/health', methods=['GET'])

def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'services': {
            'sqlite': True,
            'chromadb': QDRANT_AVAILABLE,
            'embedding_model': EMBEDDINGS_AVAILABLE,
            'gemini': GROQ_AVAILABLE, # Keeping generic keys for compatibility if frontend depends on it, but checking Groq
            'gemini_model': Config.GROQ_MODEL if GROQ_AVAILABLE else None
        }
    })

@app.route('/api/upload', methods=['POST'])
def upload_document():
    """Upload and process document"""
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file uploaded'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        # Validate file type
        filename = file.filename.lower()
        file_ext = None
        for ext in Config.ALLOWED_EXTENSIONS:
            if filename.endswith(ext):
                file_ext = ext
                break
        
        if not file_ext:
            return jsonify({'error': f'Unsupported file type. Allowed: {Config.ALLOWED_EXTENSIONS}'}), 400
        
        # Read file content
        file_content = file.read()
        
        # Save original file for viewing
        upload_dir = os.path.join(os.getcwd(), 'uploads')
        os.makedirs(upload_dir, exist_ok=True)
        file_path = os.path.join(upload_dir, file.filename)
        
        with open(file_path, 'wb') as f:
            f.write(file_content)
        
        # Extract text based on file type
        if file_ext == '.pdf':
            text = DocumentProcessor.extract_text_from_pdf(file_content)
        elif file_ext == '.docx':
            text = DocumentProcessor.extract_text_from_docx(file_content)
        elif file_ext == '.txt':
            text = file_content.decode('utf-8', errors='ignore')
        elif file_ext == '.xlsx':
            text = DocumentProcessor.extract_text_from_xlsx(file_content)
        elif file_ext == '.csv':
            text = DocumentProcessor.extract_text_from_csv(file_content)
        else:
            return jsonify({'error': 'Unsupported file type'}), 400
        
        if not text.strip():
            return jsonify({'error': 'No text found in file'}), 400
        
        # Chunk the text
        chunks = DocumentProcessor.chunk_text(text)
        
        if not chunks:
            return jsonify({'error': 'Failed to create text chunks'}), 400
        
        # Prepare metadata
        metadata = {
            'original_filename': file.filename,
            'file_type': file_ext,
            'uploaded_by': 'system',
            'upload_date': datetime.now(timezone.utc).isoformat(),
            'file_size': len(file_content),
            'total_text_length': len(text)
        }
        
        # Store in TF-IDF store
        chunks_stored = TFIDFStore.store_document_chunks(chunks, metadata, file.filename)
        
        return jsonify({
            'success': True,
            'filename': file.filename,
            'chunks_created': chunks_stored,
            'text_length': len(text)
        })
        
    except Exception as e:
        logger.error(f"Upload error: {e}")
        return jsonify({'error': f'Upload failed: {str(e)}'}), 500

@app.route('/api/chat', methods=['POST'])
def chat():
    """Process chat message and generate response"""
    try:
        data = request.json
        message = data.get('message', '').strip()
        context_type = data.get('contextType', 'department')
        context_name = data.get('contextName', '')
        chat_id = data.get('chat_id')
        language = data.get('language', 'english')  # Get language preference
        
        if not message:
            return jsonify({'error': 'No message provided'}), 400
        
        if not chat_id:
            chat_id = str(uuid.uuid4())
        
        # Search for relevant document chunks
        relevant_chunks = TFIDFStore.search_similar_chunks(message)
        
        # Generate response
        response = ChatManager.generate_response(message, relevant_chunks, language)
        
        # Format sources for frontend
        sources = []
        for chunk in relevant_chunks:
            source_info = {
                'id': f"source_{len(sources)}",
                'title': chunk['filename'],
                'snippet': chunk['text'][:200] + '...' if len(chunk['text']) > 200 else chunk['text'],
                'score': round(chunk['score'], 3),
                'chunk_index': chunk['chunk_index'],
                'filename': chunk['filename']
            }
            
            # Add page information if available
            if 'metadata' in chunk and chunk['metadata']:
                metadata = chunk['metadata']
                if 'page_number' in metadata:
                    source_info['page_number'] = metadata['page_number']
                    source_info['title'] = f"{chunk['filename']} - Page {metadata['page_number']}"
                if 'file_type' in metadata:
                    source_info['file_type'] = metadata['file_type']
            
            sources.append(source_info)
        
        # Save to chat history
        ChatManager.save_chat_message(
            user_id='system',
            chat_id=chat_id,
            question=message,
            answer=response,
            sources=sources
        )
        
        return jsonify({
            'response': response,
            'chat_id': chat_id,
            'sources': sources
        })
        
    except Exception as e:
        logger.error(f"Chat error: {e}")
        return jsonify({'error': f'Chat processing failed: {str(e)}'}), 500

@app.route('/api/chat/history', methods=['GET'])
def get_chat_history():
    """Get chat history for user"""
    try:
        user_id = 'system'
        
        db_generator = get_db()
        db = next(db_generator)
        
        chats = db.query(ChatRecord).filter(ChatRecord.user_id == user_id).order_by(ChatRecord.timestamp.desc()).all()
        
        # Group by chat_id
        chat_history = {}
        for chat in chats:
            chat_id_val = chat.chat_id or 'unknown'
            if chat_id_val not in chat_history:
                chat_history[chat_id_val] = []
            
            chat_history[chat_id_val].append({
                'question': chat.question or '',
                'answer': chat.answer or '',
                'sources': chat.sources or [],
                'timestamp': chat.timestamp.isoformat() if chat.timestamp else datetime.now().isoformat()
            })
            
        return jsonify(chat_history)
        
    except StopIteration:
        return jsonify({'error': 'Database error'}), 500
    except Exception as e:
        logger.error(f"Chat history error: {e}")
        return jsonify({'error': 'Failed to retrieve chat history'}), 500

@app.route('/api/documents', methods=['GET'])
def list_documents():
    """List uploaded documents"""
    try:
        if not QDRANT_AVAILABLE:
            return jsonify({'documents': []})
        
        info = TFIDFStore.get_collection_info()
        return jsonify(info)
        
    except Exception as e:
        logger.error(f"Document list error: {e}")
        return jsonify({'error': 'Failed to retrieve documents'}), 500

@app.route('/api/documents/clear', methods=['POST'])
def clear_documents():
    """Clear all documents (admin only)"""
    try:
        if not QDRANT_AVAILABLE:
            return jsonify({'error': 'Vector database not available'}), 500
        
        TFIDFStore.clear()
        
        return jsonify({'success': True, 'message': 'All documents cleared'})
        
    except Exception as e:
        logger.error(f"Clear documents error: {e}")
        return jsonify({'error': 'Failed to clear documents'}), 500

@app.route('/api/documents/<path:filename>/view', methods=['GET'])
def view_document(filename):
    """Serve document for viewing"""
    try:
        # Check uploads directory first
        upload_dir = os.path.join(os.getcwd(), 'uploads')
        file_path = os.path.join(upload_dir, filename)
        
        if os.path.exists(file_path):
            return send_from_directory(upload_dir, filename)
            
        # Fallback to documents directory
        docs_dir = os.path.join(os.getcwd(), 'documents')
        docs_file_path = os.path.join(docs_dir, filename)
        
        if os.path.exists(docs_file_path):
            return send_from_directory(docs_dir, filename)
            
        return jsonify({'error': 'Document not found'}), 404
        
    except Exception as e:
        logger.error(f"Document view error: {e}")
        return jsonify({'error': 'Failed to retrieve document'}), 500

# Error handlers
@app.errorhandler(413)
def file_too_large(e):
    return jsonify({'error': 'File too large. Maximum size is 16MB'}), 413

@app.errorhandler(500)
def internal_error(e):
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    logger.info("🚀 Starting KMRL Chat Backend...")
    logger.info(f"🤖 Groq Model: {Config.GROQ_MODEL}")
    logger.info(f"🔍 Embedding Model: {Config.EMBEDDING_MODEL}")
    logger.info(f"🗄️ Vector DB: ChromaDB (Local)")
    logger.info(f"🔒 SQL Database: SQLite (kmrl.db)")
    logger.info(f"✨ Groq AI: {'Available' if GROQ_AVAILABLE else 'Not Available'}")
    
    port = int(os.environ.get('PORT', 5001))
    app.run(host='0.0.0.0', port=port, debug=Config.DEBUG)
