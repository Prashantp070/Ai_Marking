"""Public demo request routes."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.models.demo_request import DemoRequest

router = APIRouter(prefix="/demo-request", tags=["Demo Request Leads"])


class DemoRequestCreate(BaseModel):
    institution_name: str
    contact_name: str
    contact_email: str
    institution_size: str


@router.post("")
async def create_demo_request(data: DemoRequestCreate):
    """Store lead from Landing Page CTA."""
    request = DemoRequest(
        institution_name=data.institution_name,
        contact_name=data.contact_name,
        contact_email=data.contact_email,
        institution_size=data.institution_size
    )
    await request.insert()
    
    # Notify sales contact via email
    from app.services.notification_service import NotificationService
    sales_subject = "New Demo Lead Captured"
    sales_body = f"""Hello Team,

A new demo request has been submitted:

Institution: {data.institution_name}
Name: {data.contact_name}
Email: {data.contact_email}
Size: {data.institution_size}

Please contact them immediately.
"""
    await NotificationService.send_email("sales@demo.edu", sales_subject, sales_body)
    
    return {"message": "Demo request recorded successfully"}
