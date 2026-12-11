# TopNotch StyleBook

An online appointment booking system for barbershops and salons. Customers book a service with a stylist of their choice, pay with M-Pesa, and staff manage all bookings from one page.

**Live app:** https://topnotch-stylebook.netlify.app/

## The problem

Many barbershops and salons still depend on phone calls and walk-ins. This causes long waiting times, missed calls and double bookings. TopNotch StyleBook lets customers book online from a phone or a computer.

## Features

**Customers**
- Sign up and log in
- Choose a service (barber or salon) and see only the stylists who offer that type of service
- Pick a date and see free time slots, with booked times marked and disabled
- Double booking is also blocked on the server, so two customers can never get the same stylist and time
- View and cancel their bookings
- Pay with M-Pesa (Safaricom Daraja STK push), and the booking is confirmed automatically after a successful payment

**Staff**
- A management page showing all bookings with their booking and payment status
- Confirm, complete or cancel bookings
- Services and stylists are added and edited through the Django admin panel

## Technologies

- **Frontend:** React (Vite), React Router
- **Backend:** Python, Django, Django REST Framework, token authentication
- **Database:** MySQL while developing locally, SQLite on the live server
- **Payments:** Safaricom Daraja API (M-Pesa Express / STK push), sandbox
- **Hosting:** Netlify (frontend) and PythonAnywhere (backend)

## Project structure

```
backend/     Django project (barberbook) and the bookings app (API, models, M-Pesa code)
frontend/    React app (pages, login handling, API calls)
```

## Run it locally

You need Python, Node.js and XAMPP (MySQL).

**Backend**

1. Start MySQL in XAMPP and create an empty database called `barberbook` in phpMyAdmin.
2. In a terminal:

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

3. Optional, for M-Pesa: create `backend/barberbook/local_settings.py` and add your own Daraja sandbox values:

```python
MPESA_CONSUMER_KEY = "your-key"
MPESA_CONSUMER_SECRET = "your-secret"
MPESA_PASSKEY = "your-passkey"
MPESA_CALLBACK_URL = "https://your-public-address/api/mpesa/callback/"
```

This file is in `.gitignore`, so keys are never uploaded.

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. To point the frontend at a different backend, set `VITE_API_URL` (for example `https://your-backend/api`).

**Adding data:** log in to http://127.0.0.1:8000/admin/ and add some services and stylists. A barber can only be booked for barber services, and a salon stylist only for salon services.

## Main API endpoints

| Endpoint | Purpose |
|---|---|
| `POST /api/auth/register/` | Create an account |
| `POST /api/auth/login/` | Log in and get a token |
| `GET /api/services/`, `GET /api/stylists/` | List services and stylists |
| `GET /api/slots/?stylist=1&date=YYYY-MM-DD` | Free time slots |
| `GET, POST /api/bookings/` | List your bookings (all, for staff) and create a booking |
| `POST /api/bookings/<id>/cancel/` | Cancel a booking |
| `POST /api/bookings/<id>/set-status/` | Staff: change a booking's status |
| `POST /api/bookings/<id>/pay/` | Start an M-Pesa payment |
| `GET /api/bookings/<id>/payment-status/` | Check a payment's status |

## Future improvements

- Move M-Pesa from the sandbox to a live shortcode
- SMS or email reminders for bookings
- Stylist working hours and days off
- Customer reviews and ratings

## Author

Designed and built by **Juliah Njeri Wangari** as a final course project.