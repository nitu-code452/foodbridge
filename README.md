# FoodBridge – Smart Food Rescue & Redistribution Platform

A full-stack MERN application that connects **restaurants, hostels and caterers** with surplus food to **NGOs** who can collect and distribute it, reducing food waste through a single donation-and-collection system.

**Tech stack:** React.js (Vite) · Node.js · Express.js · MongoDB (Mongoose) · JWT

## Features

- **Role-based authentication** – JWT login for three roles: `donor`, `ngo`, `admin`, with route-level access control (`allow(['ngo'])` middleware).
- **Food listings & donation management** – donors post surplus food with type, meals, weight, pickup address and best-before time; they can cancel unclaimed listings.
- **Collection workflow** – NGOs claim a listing (atomic update, so two NGOs can't claim the same food) → donor sees a 6-digit **pickup OTP** → NGO enters the OTP at pickup to mark it collected.
- **Expiry tracking & alerts** – a background job marks expired food every minute; donors get alerts for listings that will expire within 3 hours and are still unclaimed.
- **Search & filtering** – NGOs search by keyword, food type, minimum meals and radius.
- **Location-based NGO matching** – Haversine distance ranks the nearest NGOs to a donation and the nearest food to an NGO.
- **Impact dashboard** – meals served, food rescued (kg), estimated CO₂ avoided, and a monthly trend, built with MongoDB aggregation pipelines.
- **Admin panel** – view all users and donations, enable/disable accounts.

## Project structure

```
foodbridge/
├── server/                 # Express REST API
│   └── src/
│       ├── models/         # User, Donation (Mongoose)
│       ├── routes/         # auth, donations, ngos, impact, admin
│       ├── middleware/     # JWT protect + role check
│       ├── jobs/expiry.js  # marks expired donations
│       └── utils/geo.js    # Haversine distance
└── client/                 # React (Vite) frontend
    └── src/components/     # Donor / NGO / Admin dashboards, Impact panel
```

## API overview

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/auth/register` | public | Register as donor or NGO |
| POST | `/api/auth/login` | public | Log in, returns JWT |
| GET | `/api/donations` | any | Search available food (`q`, `foodType`, `minMeals`, `radiusKm`) |
| POST | `/api/donations` | donor | List surplus food |
| GET | `/api/donations/mine` | donor / ngo | My listings / my pickups |
| GET | `/api/donations/alerts` | donor | Listings close to expiry |
| POST | `/api/donations/:id/claim` | ngo | Claim food, generates pickup OTP |
| POST | `/api/donations/:id/verify-pickup` | ngo | Verify OTP, mark collected |
| GET | `/api/ngos/match/:donationId` | donor / admin | Nearest NGOs to a donation |
| GET | `/api/impact` · `/api/impact/me` | public / any | Impact statistics |
| GET | `/api/admin/users` · `/api/admin/donations` | admin | Admin views |

## Running locally

Requirements: Node.js 18+, MongoDB (local or MongoDB Atlas).

```bash
# 1. API
cd server
cp .env.example .env        # set MONGO_URI and JWT_SECRET
npm install
npm run seed:admin -- admin@foodbridge.org admin123   # optional admin account
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

## Possible improvements

- Email / SMS notifications for expiry alerts and claims
- Map view of nearby donations
- Image upload for food listings
