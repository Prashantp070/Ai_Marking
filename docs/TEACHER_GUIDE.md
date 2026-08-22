# Teacher Operation Manual

This guide describes how to manage exam papers, evaluate student answers, run integrity audits, and export grades.

---

## Step 1: Create an Exam Blueprint
Before evaluating any student answers, you must define the exam structure and correct answers.
1. Navigate to **Question Papers** from the sidebar.
2. Click **Create New Blueprint**.
3. Fill in the exam metadata:
   - **Exam Name**: (e.g. "Data Structures Midterm 2026")
   - **Subject**: (e.g. "Computer Science")
   - **Total Marks**: Automatically tallied from question inputs.
4. Add your questions. For each question, specify:
   - The question text.
   - The reference answer (ideal solution key).
   - Maximum marks allotted.
5. Click **Save Blueprint**.

---

## Step 2: Batch Upload Student Answer Sheets
Once the exam is over, compile all handwritten or digital student answers to run the AI grading.
1. Select **AI Evaluation Engine** in the sidebar.
2. Choose the target **Exam Blueprint** you created in Step 1.
3. Choose the **Grading Strictness Mode**:
   - **Strict**: High threshold (90%+). No partial credit. Explanations are critical.
   - **Medium**: Balance threshold (75%+). Allows partial credit up to 70%.
   - **Lenient**: Low threshold (60%+). Allows partial credit up to 50%.
4. Drag and drop student answer sheets (accepts PDF, ZIP, PNG, or JPG) into the upload zone.
5. Click **Upload and Evaluate**.
6. The system will display a live progress interface:
   - **OCR Phase**: Extracting student handwritten texts from scans.
   - **Evaluation Phase**: Running sentence embedding cosine similarity and keyword checks.
   - **Plagiarism Phase**: Conducting peer-to-peer copycat audits.

---

## Step 3: Plagiarism & Integrity Audits
Assess academic integrity using the Plagiarism dashboard.
1. Select **Plagiarism Audit** in the sidebar.
2. The page lists all student submissions flagged with copying thresholds (> 85% similarity).
3. Click a flagged student name to view:
   - A side-by-side text comparison showing exactly which sentences are copied.
   - Match severity (High/Medium/Low).
   - Peer comparison metrics.
4. Export the plagiarism matrix by clicking **Export CSV**.

---

## Step 4: Review Grades & Adjust Marks
Review AI-generated marks and feedback for individual students, and adjust grades if necessary.
1. Click **Results** in the sidebar.
2. Select the target Exam Blueprint to view the student score list.
3. Click a student's row to view their detailed report card:
   - Question-by-question breakdown.
   - Student answer text displayed next to the reference answer.
   - AI Assessor feedback notes.
4. To override AI grades:
   - Click **Adjust Marks** at the top right.
   - Input adjusted numbers directly.
   - Click **Save Adjustments**. The overall percentage and final letter grade recalculate instantly.
5. Click **Download PDF Report Card** to export the student's individual marked script.

---

## Step 5: Exporting the Marksheet
Compile class performance and export it for institutional archives:
1. Click **Analytics Dashboard** in the sidebar.
2. Click **Export Excel** at the top right to download a spreadsheet containing:
   - **Sheet 1**: Student summary list (Marks, Percentage, Grade, Plagiarism flag).
   - **Sheet 2**: Question-by-question marks breakdown for all students.
   - **Sheet 3**: Class statistics summaries.
