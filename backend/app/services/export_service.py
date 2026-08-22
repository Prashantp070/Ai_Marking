"""Export Service for generating CSV, Excel, and PDF reports of evaluations."""
import csv
import io
import logging
from typing import Dict, Any, List
from bson import ObjectId
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

from ..models.evaluation import EvaluationResult
from ..models.question_paper import Question, QuestionPaper
from ..services.analytics_service import AnalyticsService

logger = logging.getLogger(__name__)


class ExportService:
    """Service to generate exportable files (CSV, Excel, PDF) for exams and student performance."""

    @staticmethod
    async def generate_csv_marksheet(exam_id: str) -> str:
        """Generate a CSV marksheet including student details and question-wise scores."""
        evaluations = await EvaluationResult.find(EvaluationResult.paper_id == ObjectId(exam_id)).to_list()
        questions = await Question.find(Question.paper_id == ObjectId(exam_id)).to_list()

        output = io.StringIO()
        writer = csv.writer(output)

        # 1. Generate Headers
        headers = ["Student Name", "Roll Number", "Obtained Marks", "Total Marks", "Percentage", "Grade", "Plagiarism Score"]
        for idx in range(len(questions)):
            headers.append(f"Q{idx+1} Marks")
        writer.writerow(headers)

        # 2. Write student rows
        for ev in evaluations:
            row = [
                ev.student_name,
                ev.student_roll or "N/A",
                round(ev.obtained_marks, 2),
                ev.total_marks,
                f"{round(ev.percentage, 2)}%",
                ev.grade,
                f"{round(ev.plagiarism_score * 100, 2)}%"
            ]
            for q in questions:
                row.append(round(ev.marks.get(str(q.id), 0.0), 2))
            writer.writerow(row)

        return output.getvalue()

    @staticmethod
    async def generate_excel_marksheet(exam_id: str) -> bytes:
        """
        Generate a multi-sheet Excel file:
        Sheet 1: Summary Stats & Student List
        Sheet 2: Question-by-Question breakdown
        Sheet 3: Grade Distribution Analysis
        """
        evaluations = await EvaluationResult.find(EvaluationResult.paper_id == ObjectId(exam_id)).to_list()
        questions = await Question.find(Question.paper_id == ObjectId(exam_id)).to_list()
        stats = await AnalyticsService.get_class_analytics(exam_id)

        wb = Workbook()

        # Styles
        title_font = Font(name="Calibri", size=16, bold=True, color="1F497D")
        header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
        bold_font = Font(name="Calibri", size=11, bold=True)
        center_align = Alignment(horizontal="center", vertical="center")
        header_fill = PatternFill(start_color="1F497D", end_color="1F497D", fill_type="solid")
        zebra_fill = PatternFill(start_color="F2F5F8", end_color="F2F5F8", fill_type="solid")
        
        border_side = Side(border_style="thin", color="D9D9D9")
        thin_border = Border(left=border_side, right=border_side, top=border_side, bottom=border_side)

        # SHEET 1: Summary & Results
        ws1 = wb.active
        ws1.title = "Summary & Results"
        ws1.views.sheetView[0].showGridLines = True

        ws1["A1"] = f"Marksheet Summary: Exam {exam_id}"
        ws1["A1"].font = title_font

        # Stats Card
        ws1["A3"] = "Class Average:"
        ws1["A3"].font = bold_font
        ws1["B3"] = f"{stats['average_score']} / {stats['total_possible_marks']}"

        ws1["A4"] = "Highest Score:"
        ws1["A4"].font = bold_font
        ws1["B4"] = stats["highest_score"]

        ws1["A5"] = "Lowest Score:"
        ws1["A5"].font = bold_font
        ws1["B5"] = stats["lowest_score"]

        ws1["A6"] = "Total Evaluated:"
        ws1["A6"].font = bold_font
        ws1["B6"] = stats["total_students"]

        # Student Table Headers
        headers = ["Student Name", "Roll Number", "Obtained Marks", "Total Marks", "Percentage", "Grade", "Plagiarism"]
        for col_idx, h in enumerate(headers, start=1):
            cell = ws1.cell(row=8, column=col_idx, value=h)
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = center_align

        # Write Student Rows
        for row_idx, ev in enumerate(evaluations, start=9):
            ws1.cell(row=row_idx, column=1, value=ev.student_name).border = thin_border
            ws1.cell(row=row_idx, column=2, value=ev.student_roll or "N/A").border = thin_border
            ws1.cell(row=row_idx, column=3, value=round(ev.obtained_marks, 2)).border = thin_border
            ws1.cell(row=row_idx, column=4, value=ev.total_marks).border = thin_border
            ws1.cell(row=row_idx, column=5, value=f"{round(ev.percentage, 2)}%").border = thin_border
            ws1.cell(row=row_idx, column=6, value=ev.grade).border = thin_border
            ws1.cell(row=row_idx, column=7, value=f"{round(ev.plagiarism_score * 100, 2)}%").border = thin_border

            # Zebra lines
            if row_idx % 2 == 0:
                for col in range(1, 8):
                    ws1.cell(row=row_idx, column=col).fill = zebra_fill

        # SHEET 2: Question details
        ws2 = wb.create_sheet(title="Question Details")
        ws2.views.sheetView[0].showGridLines = True
        
        ws2["A1"] = "Question-wise Score Breakdown"
        ws2["A1"].font = title_font

        # Question headers
        ws2.cell(row=3, column=1, value="Student Name").font = header_font
        ws2.cell(row=3, column=1).fill = header_fill
        ws2.cell(row=3, column=2, value="Roll Number").font = header_font
        ws2.cell(row=3, column=2).fill = header_fill

        for idx, q in enumerate(questions, start=3):
            cell = ws2.cell(row=3, column=idx, value=f"Q{idx-2} ({q.marks}M)")
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = center_align

        for row_idx, ev in enumerate(evaluations, start=4):
            ws2.cell(row=row_idx, column=1, value=ev.student_name).border = thin_border
            ws2.cell(row=row_idx, column=2, value=ev.student_roll or "N/A").border = thin_border
            for col_idx, q in enumerate(questions, start=3):
                score = round(ev.marks.get(str(q.id), 0.0), 2)
                ws2.cell(row=row_idx, column=col_idx, value=score).border = thin_border

            if row_idx % 2 == 0:
                for col in range(1, len(questions) + 3):
                    ws2.cell(row=row_idx, column=col).fill = zebra_fill

        # SHEET 3: Analysis
        ws3 = wb.create_sheet(title="Analysis")
        ws3.views.sheetView[0].showGridLines = True
        
        ws3["A1"] = "Grade Distribution & Question Analysis"
        ws3["A1"].font = title_font

        ws3["A3"] = "Grade"
        ws3["A3"].font = header_font
        ws3["A3"].fill = header_fill
        ws3["B3"] = "Count"
        ws3["B3"].font = header_font
        ws3["B3"].fill = header_fill

        for r_idx, (grade, val) in enumerate(stats["grade_distribution"].items(), start=4):
            ws3.cell(row=r_idx, column=1, value=grade).border = thin_border
            ws3.cell(row=r_idx, column=2, value=val).border = thin_border

        # Auto-adjust column widths
        for ws in [ws1, ws2, ws3]:
            for col in ws.columns:
                max_len = max(len(str(cell.value or "")) for cell in col)
                col_letter = col[0].column_letter
                ws.column_dimensions[col_letter].width = max(max_len + 3, 12)

        # Output to buffer
        out_buf = io.BytesIO()
        wb.save(out_buf)
        return out_buf.getvalue()

    @staticmethod
    async def generate_student_pdf_report(evaluation_id: str) -> bytes:
        """Generate a clean and professional PDF report card for a student's evaluation."""
        evaluation = await EvaluationResult.get(evaluation_id)
        if not evaluation:
            raise ValueError(f"EvaluationResult {evaluation_id} not found.")

        qp = await QuestionPaper.get(evaluation.paper_id)
        exam_name = qp.exam_name if qp else "Semester Examination"
        subject = qp.subject if qp else "Coursework"
        questions = await Question.find(Question.paper_id == evaluation.paper_id).to_list()
        q_map = {str(q.id): q for q in questions}

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            rightMargin=40,
            leftMargin=40,
            topMargin=40,
            bottomMargin=40
        )

        styles = getSampleStyleSheet()
        
        # Custom styles
        title_style = ParagraphStyle(
            "DocTitle",
            parent=styles["Heading1"],
            fontSize=22,
            leading=26,
            textColor=colors.HexColor("#1F497D"),
            spaceAfter=15
        )
        subtitle_style = ParagraphStyle(
            "DocSubTitle",
            parent=styles["Heading2"],
            fontSize=14,
            leading=18,
            textColor=colors.HexColor("#4F5D73"),
            spaceAfter=15
        )
        body_style = ParagraphStyle(
            "DocBody",
            parent=styles["BodyText"],
            fontSize=10,
            leading=14,
            textColor=colors.HexColor("#333333")
        )
        bold_body = ParagraphStyle(
            "DocBoldBody",
            parent=body_style,
            fontName="Helvetica-Bold"
        )
        question_header_style = ParagraphStyle(
            "QHeader",
            parent=styles["Heading3"],
            fontSize=11,
            leading=14,
            textColor=colors.HexColor("#1F497D"),
            spaceBefore=10,
            spaceAfter=5
        )

        elements = []

        # Title Block
        elements.append(Paragraph("AI-Powered Answer Evaluation Report", title_style))
        elements.append(Paragraph(f"Subject: {subject} | Exam: {exam_name}", subtitle_style))
        elements.append(Spacer(1, 10))

        # Student summary metrics block
        summary_data = [
            [Paragraph("Student Name:", bold_body), Paragraph(evaluation.student_name, body_style),
             Paragraph("Roll Number:", bold_body), Paragraph(evaluation.student_roll or "N/A", body_style)],
            [Paragraph("Obtained Marks:", bold_body), Paragraph(f"{round(evaluation.obtained_marks, 2)} / {evaluation.total_marks}", body_style),
             Paragraph("Percentage:", bold_body), Paragraph(f"{round(evaluation.percentage, 2)}%", body_style)],
            [Paragraph("Overall Grade:", bold_body), Paragraph(evaluation.grade, body_style),
             Paragraph("Plagiarism Flag:", bold_body), Paragraph("FLAGGED FOR REVIEW" if evaluation.flagged_for_review else "Clean / Clear", body_style)],
        ]
        
        summary_table = Table(summary_data, colWidths=[120, 150, 100, 150])
        summary_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F2F5F8")),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
            ("BOX", (0, 0), (-1, -1), 1, colors.HexColor("#CBD5E1")),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ]))
        elements.append(summary_table)
        elements.append(Spacer(1, 20))

        # Question wise breakdown
        elements.append(Paragraph("Detailed Question Breakdown", subtitle_style))
        elements.append(Spacer(1, 10))

        for idx, (q_id, s_ans) in enumerate(evaluation.answers.items()):
            q_obj = q_map.get(q_id)
            if not q_obj:
                continue

            q_mark = evaluation.marks.get(q_id, 0.0)
            q_sim = evaluation.similarity_scores.get(q_id, 0.0)
            q_fb = evaluation.question_feedbacks.get(q_id, "No feedback available.")
            
            q_annotations = getattr(evaluation, "annotations", {}).get(q_id) or getattr(evaluation, "annotations", {}).get(str(q_obj.id)) or []
            annotation_text = "None"
            if q_annotations:
                lines = []
                for a in q_annotations:
                    x = round(a.get("x", 0), 1)
                    y = round(a.get("y", 0), 1)
                    txt = a.get("text", "")
                    lines.append(f"• Comment: \"{txt}\" (pinned at position: {x}%, {y}%)")
                annotation_text = "<br/>".join(lines)

            elements.append(Paragraph(f"Question {idx+1}: {q_obj.question_text}", question_header_style))
            
            detail_data = [
                [Paragraph("Reference Answer:", bold_body), Paragraph(q_obj.reference_answer or "N/A", body_style)],
                [Paragraph("Student Answer:", bold_body), Paragraph(s_ans or "(No Answer Provided)", body_style)],
                [Paragraph("Semantic Match:", bold_body), Paragraph(f"{round(q_sim * 100, 2)}%", body_style)],
                [Paragraph("Marks Awarded:", bold_body), Paragraph(f"{round(q_mark, 2)} / {q_obj.marks}", body_style)],
                [Paragraph("AI Feedback:", bold_body), Paragraph(q_fb, body_style)],
                [Paragraph("Teacher Annotations:", bold_body), Paragraph(annotation_text, body_style)]
            ]
            
            detail_table = Table(detail_data, colWidths=[120, 400])
            detail_table.setStyle(TableStyle([
                ("ALIGN", (0, 0), (-1, -1), "LEFT"),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LINEBELOW", (0, 0), (-1, -1), 0.5, colors.HexColor("#F1F5F9")),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]))
            elements.append(detail_table)
            elements.append(Spacer(1, 15))

        doc.build(elements)
        return buffer.getvalue()

    @staticmethod
    async def generate_roster_pdf(class_name: str) -> bytes:
        """Generate a clean, printable PDF class roster listing student credentials."""
        from ..models.student import Student
        
        # Load all students in the class
        students = await Student.find({"class_id": class_name}).to_list()
        
        # Sort students by roll number
        try:
            students.sort(key=lambda x: int(x.roll_number) if x.roll_number.isdigit() else x.roll_number)
        except Exception:
            students.sort(key=lambda x: x.roll_number)
            
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            rightMargin=40,
            leftMargin=40,
            topMargin=40,
            bottomMargin=40
        )
        
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            "RosterTitle",
            parent=styles["Heading1"],
            fontSize=20,
            leading=24,
            textColor=colors.HexColor("#1F497D"),
            spaceAfter=10
        )
        subtitle_style = ParagraphStyle(
            "RosterSubTitle",
            parent=styles["Heading2"],
            fontSize=12,
            leading=16,
            textColor=colors.HexColor("#4F5D73"),
            spaceAfter=20
        )
        header_style = ParagraphStyle(
            "RosterHeader",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=10,
            textColor=colors.white
        )
        cell_style = ParagraphStyle(
            "RosterCell",
            parent=styles["Normal"],
            fontSize=9,
            textColor=colors.HexColor("#333333")
        )
        mono_cell = ParagraphStyle(
            "RosterMono",
            parent=cell_style,
            fontName="Courier",
            fontSize=9
        )
        
        elements = []
        elements.append(Paragraph(f"Class Roster: {class_name}", title_style))
        elements.append(Paragraph(f"Total Enrolled: {len(students)} Students", subtitle_style))
        
        # Table headers
        table_data = [[
            Paragraph("Roll Number", header_style),
            Paragraph("Student Name", header_style),
            Paragraph("Login Username/ID", header_style),
            Paragraph("Default Temporary Password", header_style)
        ]]
        
        for s in students:
            pw_text = "******** (Changed)"
            if s.forced_password_change and s.temp_password:
                pw_text = s.temp_password
                
            table_data.append([
                Paragraph(s.roll_number, cell_style),
                Paragraph(s.name, cell_style),
                Paragraph(s.student_id, mono_cell),
                Paragraph(pw_text, mono_cell)
            ])
            
        roster_table = Table(table_data, colWidths=[100, 160, 140, 140])
        roster_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1F497D")),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F9FAFB")]),
            ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E5E7EB")),
            ("BOX", (0, 0), (-1, -1), 1, colors.HexColor("#D1D5DB")),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ]))
        elements.append(roster_table)
        
        doc.build(elements)
        return buffer.getvalue()
