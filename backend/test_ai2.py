import asyncio
import os
import sys
from app.utils.pdf_extractor import extract_text_from_file_async
from app.services.question_extraction_service import extract_questions_from_text

async def main():
    file_path = "uploads/question_papers/6a8e8415b760f3769880fcc7/Class 6 English Question Paper_3d9d8681.pdf"
    if not os.path.exists(file_path):
        print("File not found")
        sys.exit(1)
        
    print("Testing extraction...")
    text = await extract_text_from_file_async(file_path)
    print(f"Extracted {len(text)} characters of text.")
        
    print("Testing AI parsing...")
    try:
        json_data = await extract_questions_from_text(text)
        print("--- AI PARSED JSON ---")
        print(json_data)
    except Exception as e:
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(main())
