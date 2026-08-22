"""Notification Service for dispatching in-app alerts and email notifications."""
import logging
from typing import Optional
from ..config import get_settings
from ..models.notification import Notification

logger = logging.getLogger(__name__)
settings = get_settings()


class NotificationService:
    """Dispatches in-app notifications and sends transactional emails."""

    @staticmethod
    async def create_notification(
        user_id: str,
        title: str,
        message: str,
        notify_type: str = "info"
    ) -> Notification:
        """Create and persist an in-app notification."""
        notif = Notification(
            user_id=user_id,
            title=title,
            message=message,
            type=notify_type,
            is_read=False
        )
        await notif.insert()
        logger.info(f"In-app notification created for user {user_id}: {title}")
        
        # Dispatch live WebSocket notification
        try:
            from app.main import manager
            import asyncio
            asyncio.create_task(manager.send_personal_message({
                "type": "notification",
                "title": title,
                "message": message,
                "notify_type": notify_type
            }, user_id))
        except Exception:
            pass

        return notif

    @staticmethod
    async def send_email(to_email: str, subject: str, body: str) -> bool:
        """Send an email using configured SMTP settings. Falls back to logs in dev."""
        if settings.SMTP_USER and settings.SMTP_PASSWORD:
            try:
                import aiosmtplib
                from email.mime.text import MIMEText
                from email.mime.multipart import MIMEMultipart

                msg = MIMEMultipart()
                msg["From"] = settings.EMAIL_FROM
                msg["To"] = to_email
                msg["Subject"] = subject
                msg.attach(MIMEText(body, "plain"))

                await aiosmtplib.send(
                    msg,
                    hostname=settings.SMTP_HOST,
                    port=settings.SMTP_PORT,
                    username=settings.SMTP_USER,
                    password=settings.SMTP_PASSWORD,
                    start_tls=True
                )
                logger.info(f"Notification email sent to {to_email}: {subject}")
                return True
            except Exception as e:
                logger.error(f"Failed to send email to {to_email}: {e}")
                return False
        else:
            logger.info(f"[DEV EMAIL LOG] To: {to_email} | Subject: {subject}\nBody:\n{body}")
            return True

    @staticmethod
    async def notify_batch_completion(
        teacher_id: str,
        teacher_email: str,
        exam_name: str,
        total_sheets: int,
        failed_sheets: int
    ) -> None:
        """Notify the teacher when an evaluation batch finishes processing."""
        title = "AI Evaluation Batch Complete"
        message = f"Evaluation batch for '{exam_name}' has completed. Processed: {total_sheets - failed_sheets}, Failed: {failed_sheets}."
        
        # 1. In-app notification
        await NotificationService.create_notification(
            user_id=teacher_id,
            title=title,
            message=message,
            notify_type="success" if failed_sheets == 0 else "warning"
        )
        
        # 2. Email alert
        email_body = f"""
Hello,

Your AI Answer Sheet Evaluation batch job for exam '{exam_name}' has completed processing.

Summary:
- Total answer sheets submitted: {total_sheets}
- Successfully evaluated: {total_sheets - failed_sheets}
- Failed sheets (e.g. poor OCR): {failed_sheets}

Please log in to your dashboard to review individual student marks and plagiarism reports.

Regards,
AI Evaluation System Admin
"""
        await NotificationService.send_email(
            to_email=teacher_email,
            subject=f"Evaluation Batch Job Complete - {exam_name}",
            body=email_body
        )

    @staticmethod
    async def notify_plagiarism_alert(
        teacher_id: str,
        teacher_email: str,
        student_name: str,
        exam_name: str,
        similarity_score: float
    ) -> None:
        """Alert teacher to suspicious similarity scores in student evaluations."""
        title = "Suspicious Similarity Detected"
        message = f"Student {student_name} has scored {round(similarity_score * 100, 1)}% similarity on '{exam_name}' and has been flagged."

        # 1. In-app notification
        await NotificationService.create_notification(
            user_id=teacher_id,
            title=title,
            message=message,
            notify_type="error"
        )

        # 2. Email alert
        email_body = f"""
Hello,

A student submission has been flagged for plagiarism.

Detail:
- Student: {student_name}
- Exam: {exam_name}
- Peer Similarity Score: {round(similarity_score * 100, 2)}%

This student's paper has been highlighted in your Plagiarism Review dashboard and has been flagged for manual review.

Regards,
AI Evaluation System Admin
"""
        await NotificationService.send_email(
            to_email=teacher_email,
            subject=f"Plagiarism Alert - {student_name} - {exam_name}",
            body=email_body
        )
