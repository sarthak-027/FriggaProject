# Code0 Development Log

## Entry 1: Project setup and folder structure
**Date/time:** 20 Dec 2026, 20:15
**Stage:** Setup

**What I asked Code0:**
Set up the MERN project structure (client with Vite + React, server with Express), plus .env.example and a README skeleton.

**What it produced:**
client/ with src/api, components, context, pages; server/ with config, controllers, middleware, models, plus server.js.

**What I verified myself:**
- Ran the client (port 5173) and the server (port 5000), both start without errors
- Reviewed the folder layout and .gitignore


**Outcome:**
Both sides run. Ready for the User model and auth.

---
## Entry 2: User model and authentication
**Stage:** Database integration + API creation

**What I asked Code0:**
Build the User model and auth: register, login, bcrypt password hashing, JWT, and middleware for protected routes.

**What it produced:**
- MongoDB connection helper and a User model (unique normalized email, hashed password hidden by default)
- Register and login routes with JWT, a protected `GET /api/auth/me`, and an auth middleware
- A central error handler returning `{ success: false, message }`
- Code0 also ran a security-review agent, which flagged bcrypt's 72-byte password limit and short JWT secrets. Code0 then added checks for both.

**What I verified myself:**
- Server connects to MongoDB Atlas and starts
- Register returns 201 and a token, and a duplicate email returns 409
- Login with a wrong password is rejected, and the right one returns a token
- `/api/auth/me` works with a token and returns 401 without one
- Checked in Atlas that the stored password is a bcrypt hash, not plain text
- Confirmed `.env` is not tracked by git

**What I changed:**
Added `dns.setServers(['8.8.8.8', '1.1.1.1'])` at the top of `server.js`. My network's DNS failed the Atlas `mongodb+srv` lookup (`querySrv ECONNREFUSED`), and this made Node use public DNS.

**Known gaps (noted by Code0's reviewer):**
No rate limiting on auth routes, and the duplicate-email response reveals that an email is registered.

**Outcome:**
Auth works end to end and protected routes are ready for services and deployments.

---

## Entry 3: Service CRUD

**Stage:** API creation

**What I asked Code0:**
Build create, list, and delete endpoints for services, protected by the JWT middleware.

**What it produced:**
Service model, controller, and routes. The owner is taken from `req.user.id`, and delete filters by both id and owner.

**What I verified myself:**
- Ran a 7-request Postman collection: create 201, list 200, missing name 400, no token 401, delete own 200, fake id 404
- Read the controller to confirm the owner comes from the token, not the request body
- Confirmed deleting another user's service returns 404 and not 403

**What I changed:**
(fill in, or write "nothing")

**Outcome:**
Service endpoints work and are scoped to the logged-in user.

---
## Entry 4: Deployment model and CRUD

**Stage:** Database integration + API creation

**What I asked Code0:**
Build the Deployment model and create, list, view, and delete endpoints with semver validation, enum checks, and a duplicate rule.

**What it produced:**
- Deployment model with required fields, enums for environment and status, and a semver check on `version`
- A compound unique index on service + environment + version, with a duplicate converted into a 409 response
- Controller and routes protected by the auth middleware, with `deployedBy` set from `req.user.id`

**What I verified myself:**
- Created a valid deployment and got 201
- Posted the same deployment again and got 409
- Sent versions like `abc` and `1.2` and got 400
- Sent an environment outside the enum and got 400
- Confirmed a request with no token returns 401
- Read the model to find the compound unique index, and the controller to confirm `deployedBy` is not taken from the request body
- Checked the saved documents in Atlas

**What I changed:**
(fill in, or write "nothing")

**Outcome:**
Deployment endpoints work with validation and duplicate protection. Ready for filters and stats.

---

## Entry 5: Deployment filters and stats endpoint

**Stage:** API creation + database queries

**What I asked Code0:**
Add list filters (service, environment, status only) and a stats endpoint with totals, success vs failed counts, failure rate, and the last deployment per environment.

**What it produced:**
- Query-param filters that are added to the Mongo query only when present, always combined with the owner filter
- A stats endpoint scoped to the logged-in user
- A failure rate calculation with a guard for zero deployments

**What I verified myself:**
- Created 5 deployments across dev, staging, and prod with mixed statuses
- `?environment=prod` returned only prod items
- `?environment=prod&status=failed` returned only items matching both (AND behaviour)
- `?environment=qa` returned 400 or an empty list and did not crash
- Stats totals matched my manual count, and the failure rate matched failed ÷ total × 100
- A new user with no deployments got a failure rate of 0, and could not see my data

**What I changed:**
(fill in, or write "nothing")

**Outcome:**
Filters and stats work and are scoped per user. The backend is complete.

---