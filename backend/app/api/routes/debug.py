import os
import logging
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, status
from ...config import get_settings
from ...core.security import get_current_user
from ...services.file_processing_service import FileProcessingService

logger = logging.getLogger(__name__)
settings = get_settings()

router = APIRouter(prefix="/debug", tags=["debug"])


@router.post("/test-ocr")
async def test_ocr(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """
    Debug endpoint to verify text extraction on PDF or image uploads.
    Restricted to administrator accounts. Completely disabled in production.
    """
    # 1. Enforcement Check: Disallowed in Production
    if settings.ENVIRONMENT == "production":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Debug endpoints are disabled in production environment."
        )

    # 2. Authorization Check: Admin-only access
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access restricted to administrator accounts."
        )

    # 3. Read and Extract Text
    try:
        content = await file.read()
        filename = file.filename

        # Validate file parameters
        FileProcessingService.validate_file(filename, len(content))

        # Save to temporary debugging folder
        temp_dir = Path(settings.UPLOAD_DIR) / "temp_debug"
        temp_dir.mkdir(parents=True, exist_ok=True)
        temp_file_path = temp_dir / filename

        with open(temp_file_path, "wb") as f:
            f.write(content)

        ext = Path(filename).suffix.lower()
        extracted_text = ""

        logger.info(f"Admin debug OCR triggered for file: {filename} ({ext})")

        if ext == ".pdf":
            # Extract PDF text
            extracted_text = FileProcessingService.extract_text_from_pdf(str(temp_file_path))
        else:
            # Preprocess and extract Image text
            extracted_text = await FileProcessingService.extract_text_from_image(str(temp_file_path))

        # Cleanup temp file
        if temp_file_path.exists():
            os.remove(temp_file_path)

        return {
            "filename": filename,
            "file_type": ext,
            "character_count": len(extracted_text),
            "extracted_text": extracted_text
        }
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as e:
        logger.error(f"Debug OCR extraction error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"OCR extraction failed: {str(e)}"
        )
