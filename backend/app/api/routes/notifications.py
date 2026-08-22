"""Notification API routes."""
from fastapi import APIRouter, Depends, HTTPException
from typing import List, Dict, Any
from pydantic import BaseModel
from bson import ObjectId

from app.core.security import require_role
from app.models.notification import Notification
from app.services.notification_service import NotificationService

router = APIRouter(prefix="/notifications", tags=["Notifications"])


class SendNotificationRequest(BaseModel):
    user_id: str
    title: str
    message: str
    type: str = "info"  # info, success, warning, error


@router.post("/send", dependencies=[Depends(require_role(["admin", "teacher"]))])
async def send_notification(payload: SendNotificationRequest):
    """Admin or system-level endpoint to send an in-app notification to a user."""
    try:
        notif = await NotificationService.create_notification(
            user_id=payload.user_id,
            title=payload.title,
            message=payload.message,
            notify_type=payload.type
        )
        return {
            "id": str(notif.id),
            "user_id": notif.user_id,
            "title": notif.title,
            "message": notif.message,
            "type": notif.type,
            "created_at": notif.created_at
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create notification: {str(e)}")


@router.get("")
async def get_my_notifications(user: dict = Depends(require_role(["admin", "teacher"]))):
    """Retrieve all notifications for the currently logged-in user."""
    user_id = str(user["sub"])
    try:
        notifications = await Notification.find(
            Notification.user_id == user_id
        ).sort("-created_at").to_list()
        
        return [
            {
                "id": str(n.id),
                "title": n.title,
                "message": n.message,
                "type": n.type,
                "is_read": n.is_read,
                "created_at": n.created_at
            } for n in notifications
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch notifications: {str(e)}")


@router.put("/{id}/read")
async def mark_as_read(
    id: str,
    user: dict = Depends(require_role(["admin", "teacher"]))
):
    """Mark a specific notification as read."""
    user_id = str(user["sub"])
    notif = await Notification.find_one(
        Notification.id == ObjectId(id),
        Notification.user_id == user_id
    )
    
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
        
    notif.is_read = True
    await notif.save()
    
    return {"message": "Notification marked as read"}

class WhatsAppAlert(BaseModel):
    parent_phone: str
    student_name: str
    alert_type: str
    message: str

@router.post("/whatsapp/send")
async def send_whatsapp_alert(alert: WhatsAppAlert):
    """Simulate Twilio/WhatsApp Business API alert to parents."""
    if not alert.parent_phone:
        raise HTTPException(status_code=400, detail="Phone number required")
        
    return {
        "status": "delivered",
        "provider": "Twilio WhatsApp API",
        "recipient": alert.parent_phone,
        "message_id": f"SM{hash(alert.message) % 1000000000}",
        "cost": "$0.015"
    }
