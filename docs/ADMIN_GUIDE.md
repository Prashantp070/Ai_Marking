# Administrator Operations Guide

This guide details onboarding, user management, and system health operations for administrative users.

---

## 1. Initial Setup & Seed Data
During setup, initialize the database collections and default root accounts:
```bash
cd backend
python scripts/init_db.py
```
This sets up default roles and seeds the root admin account:
- **Admin Email**: `admin@institution.edu`
- **Password**: `Password@123`

---

## 2. Platform Management Controls

### Onboarding Teachers
1. Log in to the administrator portal.
2. Select **Teacher Management** in the sidebar.
3. Click **Add New Faculty Member**.
4. Fill in details:
   - Full Name
   - Email Address
   - Password (sent via email / provided during creation)
   - Assign primary subjects.
5. Click **Create User**.

### Subject Catalog Configuration
1. Select **Subject Catalog** in the sidebar.
2. Click **Create Subject**.
3. Input the subject code (e.g. `CS-302`), full name (e.g. `Operating Systems`), and department.
4. Click **Save**.

---

## 3. Auditing & Security Monitoring

### System Health
Navigate to **System Health** to monitor:
- MongoDB server response.
- Redis server broker status.
- File storage path capacity.

### Immutable Audit Logs
Every administrative action (adding users, altering settings, overriding database locks) creates an entry in the system audit logs:
1. Select **Security Audit Logs** in the sidebar.
2. Filter logs by date range, target user, or action category.
3. Review audit log details to prevent unauthorized permissions elevation.

---

## 4. API Configuration Tuning
Change configuration variables directly inside the `.env` file of the deployed server or container cluster:
- **Rate Limits**: Adjust rate limit configuration variables if users encounter HTTP `429 Too Many Requests` status codes.
- **AI Strictness Defaults**: Modify `EVALUATION_MODE` to set the default grading mode for new exams.
