import io
from locust import HttpUser, task, between


class EvaluationSystemLoadTester(HttpUser):
    """
    Simulates concurrent teachers interacting with the API under production load.
    Tests login endpoints, dashboard metrics retrieval, analytics, and batch uploading.
    """
    # Wait between 1 and 3 seconds between actions for each virtual user
    wait_time = between(1.0, 3.0)
    token = None
    auth_headers = {}

    def on_start(self):
        """Runs once when a virtual user is instantiated. Handles authentication setup."""
        self.login()

    def login(self):
        """Logs in as a seeded teacher account and retrieves the JWT access token."""
        login_data = {
            "username": "teacher@institution.edu",
            "password": "Password@123"
        }
        # Form URL encoded POST for security verification
        headers = {"Content-Type": "application/x-www-form-urlencoded"}
        
        response = self.client.post("/api/auth/login", data=login_data, headers=headers)
        if response.status_code == 200:
            data = response.json()
            self.token = data.get("access_token")
            self.auth_headers = {"Authorization": f"Bearer {self.token}"}
        else:
            # Fallback if authorization seed is not setup during testing
            self.auth_headers = {}

    @task(5)
    def view_dashboard(self):
        """Simulates loading the main teacher metrics overview page."""
        if self.token:
            self.client.get("/api/teacher/dashboard", headers=self.auth_headers)

    @task(3)
    def view_analytics_metrics(self):
        """Simulates retrieving student analytics and grade charts."""
        if self.token:
            # Query analytics for the default seeded subject/exam
            self.client.get(
                "/api/analytics/class/65c589a19d2a0158a1e263ab?exam_id=65c589a19d2a0158a1e263ac",
                headers=self.auth_headers,
                name="/api/analytics/class/{class_id}"
            )

    @task(1)
    def simulate_pdf_upload(self):
        """Simulates batch PDF answer sheet uploads."""
        if self.token:
            # Generate a 1MB dummy PDF stream in memory
            pdf_stream = io.BytesIO(b"%PDF-1.5 ... dummy PDF mock content for locust load testing ..." * 20000)
            upload_files = {
                "file": ("student_submission_loadtest.pdf", pdf_stream, "application/pdf")
            }
            
            # Post to upload-batch endpoint
            self.client.post(
                "/api/evaluations/upload-batch?paper_id=65c589a19d2a0158a1e263ac&grading_mode=medium",
                files=upload_files,
                headers=self.auth_headers,
                name="/api/evaluations/upload-batch"
            )
