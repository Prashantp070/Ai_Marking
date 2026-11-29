import asyncio
import os
import sys

from app.utils.pdf_extractor import extract_text_from_file_async

async def main():
    file_path = "uploads/question_papers/6a8e8415b760f3769880fcc7/Class 6 English Question Paper_3d9d8681.pdf"
    if not os.path.exists(file_path):
        print("File not found")
        sys.exit(1)
        
    print(f"Testing extraction on {file_path}")
    try:
        text = await extract_text_from_file_async(file_path)
        print("--- EXTRACTED TEXT ---")
        print(text)
        print("----------------------")
        if not text:
            print("FAILED TO EXTRACT ANY TEXT!")
    except Exception as e:
        print(f"EXCEPTION: {e}")

if __name__ == "__main__":
    asyncio.run(main())
