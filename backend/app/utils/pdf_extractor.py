"""PDF and image text extraction using pdfplumber, Tesseract OCR, and Gemini API."""
import os
import shutil
import logging
from pathlib import Path
from app.config import get_settings

logger = logging.getLogger(__name__)

# Configure Tesseract path if available
try:
    import pytesseract
    tess_candidates = [
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
    ]
    for c in tess_candidates:
        if os.path.exists(c):
            pytesseract.pytesseract.tesseract_cmd = c
            break
    HAS_PYTESSERACT = True
except ImportError:
    HAS_PYTESSERACT = False

try:
    import pdfplumber
    from PIL import Image
    HAS_LIBS = True
    print("pdfplumber and PIL successfully imported.")
except ImportError as e:
    print(f"ImportError in pdf_extractor: {e}")
    HAS_LIBS = False


def run_tesseract_ocr(image: 'Image.Image') -> str:
    """Run Tesseract OCR on a PIL image."""
    if not HAS_PYTESSERACT:
        return ""
    try:
        return pytesseract.image_to_string(image).strip()
    except Exception as e:
        logger.warning(f"PyTesseract OCR error: {e}")
        return ""


async def extract_text_with_ai(image: 'Image.Image') -> str:
    """Uses Gemini Vision API to accurately extract text from an image, including handwritten."""
    settings = get_settings()
    if settings.GEMINI_API_KEY:
        try:
            import google.generativeai as genai
            genai.configure(api_key=settings.GEMINI_API_KEY)
            model = genai.GenerativeModel('gemini-1.5-flash')
            
            prompt = "Accurately transcribe all the text in this image. Do not summarize or format, just extract the verbatim text. Pay special attention to handwritten text and numbers."
            try:
                response = await model.generate_content_async([prompt, image])
                return response.text.strip()
            except Exception:
                response = model.generate_content([prompt, image])
                return response.text.strip()
        except Exception as e:
            logger.warning(f"Gemini Vision extraction failed: {e}")
            return ""
    return ""


async def extract_pdf_text_async(file_path: str) -> str:
    """
    Extract text from PDF file using pdfplumber.
    If text is too short or empty, falls back to Tesseract OCR and then AI Vision.
    """
    if not HAS_LIBS:
        return ""
        
    extracted_text = ""
    try:
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                text = page.extract_text() or ""
                
                # If text is suspiciously short, it might be a scanned image
                if len(text.strip()) < 50:
                    try:
                        im = page.to_image(resolution=300).original
                        # 1. Try local Tesseract OCR first
                        ocr_text = run_tesseract_ocr(im)
                        if ocr_text and len(ocr_text.strip()) >= 20:
                            extracted_text += ocr_text + "\n"
                        else:
                            # 2. Fall back to AI Vision
                            ai_text = await extract_text_with_ai(im)
                            extracted_text += (ai_text or ocr_text) + "\n"
                    except Exception as e:
                        logger.error(f"OCR failed for page: {e}")
                else:
                    extracted_text += text + "\n"
    except Exception as e:
        logger.error(f"Failed to read PDF {file_path}: {e}")
        
    return extracted_text.strip()


def extract_docx_text(file_path: str) -> str:
    """Extract text from a DOCX file using python standard zipfile and xml parsing."""
    import zipfile
    import xml.etree.ElementTree as ET
    try:
        with zipfile.ZipFile(file_path) as docx:
            xml_content = docx.read('word/document.xml')
            tree = ET.fromstring(xml_content)
            texts = []
            for elem in tree.iter():
                if elem.tag.endswith('}t') or elem.tag == 't':
                    if elem.text:
                        texts.append(elem.text)
            return " ".join(texts).strip()
    except Exception as e:
        logger.error(f"Failed to read DOCX {file_path}: {e}")
        return ""


async def extract_text_from_file_async(file_path: str) -> str:
    """Extract text from PDF, DOCX, or image file."""
    path = Path(file_path)
    ext = path.suffix.lower()
    
    if ext == ".pdf":
        return await extract_pdf_text_async(file_path)
    elif ext == ".docx":
        return extract_docx_text(file_path)
    elif ext in {".jpg", ".jpeg", ".png"}:
        if HAS_LIBS:
            try:
                with Image.open(file_path) as img:
                    rgb_im = img.convert('RGB')
                ocr_text = run_tesseract_ocr(rgb_im)
                if ocr_text and len(ocr_text.strip()) >= 20:
                    return ocr_text
                return await extract_text_with_ai(rgb_im)
            except Exception as e:
                logger.error(f"Image processing failed: {e}")
    return ""
