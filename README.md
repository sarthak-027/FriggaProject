# DeployLog

DeployLog is a release deployment logbook built with MongoDB, Express, React, and Node.js.

## Project structure

- `server/` - Express API
- `client/` - React application built with Vite

## Getting started

1. Copy `.env.example` to `.env` in the project root.
2. Set `JWT_SECRET` to a random value of at least 32 bytes and make sure `MONGODB_URI` points to a running MongoDB instance.
3. Install and start the API:

   ```sh
   npm install --prefix server
   npm start --prefix server
   ```

4. In another terminal, install and start the client:

   ```sh
   npm install --prefix client
   npm run dev --prefix client
   ```

## Authentication API

- `POST /api/auth/register` with `{ "email": "name@example.com", "password": "at-least-8-characters" }` creates an account and returns a JWT. Passwords must be at least 8 characters and no more than 72 UTF-8 bytes.
- `POST /api/auth/login` with the same fields returns a JWT for an existing account.
- `GET /api/auth/me` returns the signed-in user's ID and email when given a valid token.
- Send the token in an `Authorization: Bearer <token>` header when calling protected routes.

The password is stored as a bcrypt hash and is not included in API responses. The auth middleware is ready for routes added in later steps.

## Services API

All service endpoints require `Authorization: Bearer <token>`.

- `POST /api/services` with `{ "name": "API", "description": "Production API" }` creates a service owned by the signed-in user.
- `GET /api/services` lists only the signed-in user's services.
- `DELETE /api/services/:id` deletes one of the signed-in user's services. Other users' services are not exposed or deletable.

## Deployments API

All deployment endpoints require `Authorization: Bearer <token>` and only include deployments for services owned by the signed-in user.

- `POST /api/deployments` with `{ "service": "<service-id>", "version": "1.2.0", "environment": "prod", "status": "success", "commitUrl": "https://example.com/commit/abc", "notes": "Release notes" }` creates a deployment. `commitUrl` and `notes` are optional; `deployedBy` is taken from the signed-in user.
- `GET /api/deployments` lists deployments for your services. Optional query parameters: `service=<service-id>`, `environment=dev|staging|prod`, and `status=success|failed|rolled_back` (combine them as needed).
- `GET /api/deployments/:id` views one of your deployments.
- `DELETE /api/deployments/:id` deletes one of your deployments.
- `GET /api/deployments/stats` returns `totalDeployments`, `successCount`, `failedCount`, `failureRate` (percentage from 0 to 100), and `lastDeploymentByEnvironment` for your services.

Versions must be stable `major.minor.patch` values such as `1.2.0`. Environments are `dev`, `staging`, or `prod`; statuses are `success`, `failed`, or `rolled_back`. A version can be deployed only once per service and environment.
