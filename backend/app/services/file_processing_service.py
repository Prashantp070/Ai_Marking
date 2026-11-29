"""File upload and processing service for answer sheets (PDFs and Images)."""
import os
import logging
from pathlib import Path
from typing import Optional, Tuple
from fastapi import UploadFile
from PIL import Image, ImageEnhance
from ..config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# Max file size: 50MB
MAX_FILE_SIZE = 50 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png", ".webp"}


class FileProcessingService:
    """Handles file validation, text extraction, image preprocessing, and file storage."""

    @staticmethod
    def validate_file(filename: str, file_size: int) -> bool:
        """Validate file extension and size (max 50MB)."""
        ext = Path(filename).suffix.lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise ValueError(f"File type {ext} not allowed. Supported types: {', '.join(ALLOWED_EXTENSIONS)}")
        if file_size > MAX_FILE_SIZE:
            raise ValueError(f"File size exceeds the 50MB limit.")
        return True

    @staticmethod
    def preprocess_image(image_path: str) -> str:
        """
        Applies image preprocessing (enhances contrast, grayscales, and compresses) to improve OCR quality.
        Saves the processed image and returns its path.
        """
        try:
            with Image.open(image_path) as img:
                # 1. Convert to grayscale
                processed = img.convert("L")
                # 2. Enhance contrast
                enhancer = ImageEnhance.Contrast(processed)
                processed = enhancer.enhance(2.0)
                # 3. Compress and save
                out_path = str(Path(image_path).with_name(f"proc_{Path(image_path).name}"))
                processed.save(out_path, "JPEG", quality=85)
                return out_path
        except Exception as e:
            logger.error(f"Image preprocessing failed: {e}. Using raw image.")
            return image_path

    @staticmethod
    def _gemini_vision_ocr(image: Image.Image) -> str:
        """Use Gemini Vision REST API to transcribe printed/handwritten text from an image."""
        api_key = getattr(settings, "GEMINI_API_KEY", None)
        if not api_key:
            return ""

        import base64
        import io
        import json
        import urllib.request

        buf = io.BytesIO()
        image.convert("RGB").save(buf, format="JPEG", quality=90)
        b64_img = base64.b64encode(buf.getvalue()).decode("ascii")

        payload = json.dumps({
            "contents": [{
                "parts": [
                    {
                        "text": (
                            "Accurately transcribe all text in this student answer sheet image verbatim. "
                            "Preserve question numbers like Q1., Q2., ..., Q10. and subparts like (a), (b), (c), (d) "
                            "each on their own line. Do not summarize or add commentary."
                        )
                    },
                    {"inline_data": {"mime_type": "image/jpeg", "data": b64_img}},
                ]
            }]
        }).encode("utf-8")

        for model in ("gemini-3.1-flash-lite-preview", "gemini-flash-latest"):
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
            req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"})
            try:
                with urllib.request.urlopen(req, timeout=30) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
                text = "\n".join(p.get("text", "") for p in parts if p.get("text")).strip()
                if text:
                    return text
            except Exception as e:
                logger.warning(f"Gemini Vision OCR ({model}) failed: {e}")
        return ""

    @staticmethod
    def extract_text_from_pdf(file_path: str) -> str:
        """Extract text from a PDF file. Tries pdfplumber, PyPDF2, then Gemini Vision / Tesseract OCR."""
        text = ""

        # 1. Try pdfplumber (best for digital + semi-scanned PDFs)
        try:
            import pdfplumber
            with pdfplumber.open(file_path) as pdf:
                for page in pdf.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text += page_text + "\n"
            if text.strip():
                return text.strip()
        except Exception as e:
            logger.warning(f"pdfplumber extraction failed: {e}")

        # 2. Fallback: PyPDF2
        try:
            import PyPDF2
            with open(file_path, "rb") as f:
                reader = PyPDF2.PdfReader(f)
                for page_num in range(len(reader.pages)):
                    page_text = reader.pages[page_num].extract_text()
                    if page_text:
                        text += page_text + "\n"
            if text.strip():
                return text.strip()
        except Exception as e:
            logger.warning(f"PyPDF2 extraction failed: {e}")

        # 3. Fallback: OCR each page via Gemini Vision first, then pytesseract
        try:
            import pytesseract
            from pdf2image import convert_from_path
            pages = convert_from_path(file_path, dpi=250)
            for page_img in pages:
                page_text = FileProcessingService._gemini_vision_ocr(page_img)
                if not page_text:
                    gray = page_img.convert("L")
                    gray = ImageEnhance.Contrast(gray).enhance(2.0)
                    page_text = pytesseract.image_to_string(gray)
                if page_text:
                    text += page_text + "\n"
        except Exception as e:
            logger.error(f"OCR PDF extraction failed: {e}")

        return text.strip()

    @staticmethod
    async def extract_text_from_image(image_path: str) -> str:
        """Extract text from an image using Gemini Vision with a pytesseract fallback."""
        text = ""
        try:
            with Image.open(image_path) as img:
                text = FileProcessingService._gemini_vision_ocr(img)
        except Exception as e:
            logger.warning(f"Gemini Vision OCR failed: {e}")

        if not text.strip():
            try:
                import pytesseract
                processed_path = FileProcessingService.preprocess_image(image_path)
                with Image.open(processed_path) as img:
                    text = pytesseract.image_to_string(img)
                if processed_path != image_path and os.path.exists(processed_path):
                    os.remove(processed_path)
            except Exception as e:
                logger.warning(f"PyTesseract OCR failed: {e}")

        return text.strip()

    @staticmethod
    async def store_file(file_content: bytes, filename: str, destination_dir: str) -> str:
        """
        Stores the file contents.
        If AWS S3 is configured, upload to S3; otherwise, save to local uploads storage.
        Returns the final storage file path or URL.
        """
        aws_key = getattr(settings, "AWS_ACCESS_KEY_ID", None)
        aws_secret = getattr(settings, "AWS_SECRET_ACCESS_KEY", None)
        bucket_name = getattr(settings, "AWS_STORAGE_BUCKET_NAME", None)

        if aws_key and aws_secret and bucket_name:
            # AWS S3 Storage
            try:
                import boto3
                s3_client = boto3.client(
                    "s3",
                    aws_access_key_id=aws_key,
                    aws_secret_access_key=aws_secret
                )
                s3_key = f"{destination_dir}/{filename}"
                s3_client.put_object(
                    Bucket=bucket_name,
                    Key=s3_key,
                    Body=file_content
                )
                s3_url = f"https://{bucket_name}.s3.amazonaws.com/{s3_key}"
                logger.info(f"File uploaded to AWS S3: {s3_url}")
                return s3_url
            except Exception as e:
                logger.error(f"S3 Upload failed: {e}. Falling back to local storage.")

        # Local storage fallback
        upload_path = Path(settings.UPLOAD_DIR) / destination_dir
        upload_path.mkdir(parents=True, exist_ok=True)
        
        file_path = upload_path / filename
        with open(file_path, "wb") as f:
            f.write(file_content)
        
        return str(file_path)
