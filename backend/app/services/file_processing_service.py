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
    def extract_text_from_pdf(file_path: str) -> str:
        """Extract text from a PDF file using PyPDF2."""
        text = ""
        try:
            import PyPDF2
            with open(file_path, "rb") as f:
                reader = PyPDF2.PdfReader(f)
                for page_num in range(len(reader.pages)):
                    page_text = reader.pages[page_num].extract_text()
                    if page_text:
                        text += page_text + "\n"
        except Exception as e:
            logger.warning(f"PyPDF2 extraction failed, trying pypdf: {e}")
            try:
                import pypdf
                with open(file_path, "rb") as f:
                    reader = pypdf.PdfReader(f)
                    for page in reader.pages:
                        page_text = page.extract_text()
                        if page_text:
                            text += page_text + "\n"
            except Exception as ex:
                logger.error(f"PDF extraction failed completely: {ex}")
        return text.strip()

    @staticmethod
    async def extract_text_from_image(image_path: str) -> str:
        """Extract text from an image using pytesseract with a Gemini Vision fallback."""
        text = ""
        # 1. Try PyTesseract OCR
        try:
            import pytesseract
            # Run on processed image
            processed_path = FileProcessingService.preprocess_image(image_path)
            with Image.open(processed_path) as img:
                text = pytesseract.image_to_string(img)
            
            # Clean up processed image
            if processed_path != image_path and os.path.exists(processed_path):
                os.remove(processed_path)
        except Exception as e:
            logger.warning(f"PyTesseract OCR failed: {e}. Falling back to Gemini Vision OCR...")

        # 2. Fallback to Gemini Vision if PyTesseract is empty or failed
        if not text.strip() and settings.GEMINI_API_KEY:
            try:
                from app.utils.pdf_extractor import extract_text_with_ai
                with Image.open(image_path) as img:
                    rgb_im = img.convert("RGB")
                    text = await extract_text_with_ai(rgb_im)
            except Exception as e:
                logger.error(f"Gemini Vision fallback OCR failed: {e}")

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
