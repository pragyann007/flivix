from pathlib import Path
import uuid
from django.core.files.uploadedfile import UploadedFile
from langchain_core.documents import Document
from langchain_community.document_loaders import PyMuPDFLoader, Docx2txtLoader, TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_google_genai.embeddings import GoogleGenerativeAIEmbeddings
from dotenv import load_dotenv
load_dotenv()  # Load environment variables from .env file
import os

BASE_DIR = Path(__file__).resolve().parents[2]
TEMP_DIR = BASE_DIR / "temp"

embeding_model = GoogleGenerativeAIEmbeddings(
    model="models/gemini-embedding-001",
    api_key=os.getenv("GOOGLE_API_KEY")
)

def process_file(uploaded_file: UploadedFile) -> Path:
    """Streams an uploaded file into backend/temp and returns its Path."""
    TEMP_DIR.mkdir(parents=True, exist_ok=True)

    safe_name = Path(uploaded_file.name).name
    unique_name = f"{uuid.uuid4().hex[:8]}_{safe_name}"
    file_path = TEMP_DIR / unique_name

    with open(file_path, "wb") as f:
        for chunk in uploaded_file.chunks():
            f.write(chunk)

    return file_path


def pdf_parser(path: Path) -> list[Document]:
    loader = PyMuPDFLoader(file_path=str(path))
    return loader.load()


def docx_parser(path: Path) -> list[Document]:
    loader = Docx2txtLoader(file_path=str(path))
    return loader.load()


def text_parser(path: Path) -> list[Document]:
    loader = TextLoader(file_path=str(path), encoding="utf-8")
    return loader.load()


PARSERS = {
    ".pdf": pdf_parser,
    ".docx": docx_parser,
    ".txt": text_parser,
    ".md": text_parser,
}


def extract_text_from_file(file_path: str | Path) -> list[Document]:
    path = Path(file_path)
    ext = path.suffix.lower()

    handler = PARSERS.get(ext)
    if not handler:
        raise ValueError(f"Unsupported file type: {ext}")

    return handler(path)


def split_into_chunks(documents: list[Document]) -> list[Document]:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        add_start_index=True,
    )
    return splitter.split_documents(documents=documents)


def embed_chunks(chunks: list[Document]) -> list[list[float]]:
    texts = [chunk.page_content for chunk in chunks]
    return embeding_model.embed_documents(texts=texts)

def embed_query(query:str)->list[float]:
    
    if hasattr(embeding_model,"embed_query"):
        vector =  embeding_model.embed_query(text=query)
    
    else:
        
    
        vetcor =  embeding_model.embed_documents([query])[0]
    
    return [float(x) for x in vector]



