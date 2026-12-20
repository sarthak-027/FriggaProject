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