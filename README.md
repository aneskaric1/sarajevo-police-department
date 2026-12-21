# Sarajevo Police Department Portal

Web application for a police department (course project, IT 2001 Web Programming).
A public website with login and registration, and after login a section for officers to manage incidents, tickets, citizens and vehicles. Administrators also manage officers and violation types.

**Status: Milestone 4** (JWT authentication, role and ownership authorization, request logging and error handling middleware, info and error logs, and a frontend that is fully connected to the API through AJAX - no static data left). Milestone 1 delivered the project structure, the static frontend and the ERD; Milestone 2 the database and the DAO layer; Milestone 3 the services, the REST API and the OpenAPI documentation. Frontend MVC, validations and the deployment follow in Milestone 5.

## Technology
- Frontend: HTML, CSS, JavaScript, jQuery (AJAX), Bootstrap 5, Chart.js, SPA with a hash router
- Backend: PHP 8.2+, FlightPHP (REST API), PDO, MySQL (MariaDB in XAMPP)
- Authentication: JSON Web Tokens (firebase/php-jwt), bcrypt password hashes
- API documentation: OpenAPI 3 generated with swagger-php, shown in Swagger UI
- Architecture: pages → frontend services → RestClient → routes → middleware → services → DAOs → MySQL

## Entities and relationships
ERD: [docs/erd.png](docs/erd.png) (source [docs/erd.svg](docs/erd.svg)). Database schema and sample data: [database/sarajevo_police.sql](database/sarajevo_police.sql).

| Entity | Purpose |
|---|---|
| users | Officers and administrators who log in (role: admin or user) |
| citizens | People known to the department |
| vehicles | Registered vehicles, each owned by one citizen |
| violation_types | Catalogue of violations with a standard fine |
| tickets | A fine issued by an officer to a citizen for a violation, optionally for a vehicle |
| incidents | Cases reported and handled by an officer |
| incident_citizens | Links citizens to incidents as victim, witness or suspect (many-to-many) |

Relationships: a user (officer) issues many tickets and handles many incidents; a citizen owns many vehicles and receives many tickets; a violation type classifies many tickets; a vehicle can appear on many tickets (a ticket may have no vehicle); incidents and citizens are linked many-to-many through incident_citizens.

![ERD](docs/erd.png)

## Roles and test accounts
The accounts exist in the database with bcrypt-hashed passwords; the login is real. All other officers in the sample data use the password `user123`.

| Role | Email | Password | Can do |
|---|---|---|---|
| admin | admin@spd.test | admin123 | Everything: full CRUD on all entities, Officers and Violation types, approve new accounts |
| user (officer) | officer@spd.test | user123 | Read everything, add citizens, vehicles, tickets and cases, change their OWN tickets and cases |

A new account created with **Register** gets the role `user` and the status `pending`: it can log in only after an administrator approves it on the Officers page (`haris.zukic@spd.test` is such an account in the sample data).

## Authentication and authorization
- **Login** (`POST /auth/login`) checks the password with `password_verify()` against the bcrypt hash and answers with the officer and a **JWT**. The token holds the id, the badge number, the name and the role; it is signed with `JWT_SECRET` and expires after `JWT_EXPIRATION` seconds (8 hours by default).
- The browser keeps the token in `localStorage` and `frontend/utils/rest-client.js` sends it with every request as `Authorization: Bearer <token>`.
- **AuthMiddleware** verifies the token on every protected route (401 when it is missing, changed or expired). Only `GET /`, `POST /auth/register` and `POST /auth/login` are public.
- **RoleMiddleware** answers 403 when the role may not call an endpoint, and `BaseService::check_owner()` answers 403 when a record belongs to another officer.
- The frontend hides what a role may not use (`admin-only`), but that is only comfort: every rule is enforced again in the backend.

Permission matrix:

| Resource | admin | user (officer) |
|---|---|---|
| Officers (`/users`) | full CRUD + approve | no access (own account through `/auth/me`) |
| Violation types | full CRUD | read only |
| Citizens, vehicles | full CRUD | read, create, update (no delete) |
| Tickets | all tickets | read all, issue new ones, change/pay/cancel/delete only their OWN |
| Incidents | all cases + delete | read all, report new ones, change only the cases assigned to them |
| People in an incident | all | only in the cases assigned to them |
| Dashboard, weather | yes (plus accounts waiting for approval) | yes (own numbers) |

Fields that only the server may set (`officer_id`, `role`, `status`, `ticket_number`, `case_number`) are always taken from the token or generated, never from the request body.

## Logging
Both files are written by `backend/utils/Logger.php` into `backend/logs/` (not committed) and are never allowed to contain a password, a hash or a token.

| File | What goes in | Example |
|---|---|---|
| `logs/info.log` | every request (time, method, route, status, user, role, duration), logins, registrations, approvals, every call of the external API | `[2026-12-13 10:15:04] INFO GET /tickets 200 user=2 role=user 14ms` |
| `logs/error.log` | unhandled exceptions and database errors (500), rejected requests (401/403), unknown URLs (404), failed logins, failures of the external API | `[2026-12-13 10:17:02] ERROR GET /tickets 401 user=- role=- Missing authentication token.` |

The client never sees a stack trace, an SQL query or a file path: `ErrorMiddleware` answers `{"error": "..."}` and keeps the details in the log.

## External API: patrol weather (Open-Meteo)
The backend calls [Open-Meteo](https://open-meteo.com) (free, no API key) and offers the result as its own endpoint `GET /weather?days=3`: the current weather and a short forecast for Sarajevo, so officers see the road conditions before a patrol. It fills the "Patrol weather" card on the dashboard.
- The frontend never calls Open-Meteo directly; the URL, the coordinates and the timeout are in `config.php`.
- Timeout of 5 s, checks of the HTTP status and of the JSON. On any failure the endpoint answers **503** with a friendly message, the reason goes to `logs/error.log`, and the rest of the application keeps working: only the weather card shows a warning.
- Open-Meteo's parallel arrays and weather codes are turned into one object per day with a description ("Light rain") and a Bootstrap icon name.

## REST API
Base URL: `http://localhost/<project-folder>/backend/` (XAMPP) or `http://localhost:8000/backend/` (`php -S`). Every answer is JSON; errors always look like `{"error": "..."}` with the right status (400 broken rule, 401 no valid token, 403 not allowed, 404 not found, 503 external API down, 500 server error).

| Resource | Endpoints |
|---|---|
| Auth (public) | `POST /auth/register` · `POST /auth/login` |
| Auth (token) | `GET, PUT /auth/me` · `GET /auth/session` |
| Dashboard | `GET /dashboard` |
| Officers (admin) | `GET /users?status=pending` · `POST /users` · `GET, PUT, DELETE /users/{id}` · `PUT /users/{id}/approve` · `GET /users/{id}/tickets` · `/incidents` |
| Citizens | `GET /citizens?search=` · `POST /citizens` · `GET, PUT /citizens/{id}` · `DELETE` (admin) · `GET /citizens/{id}/vehicles` · `/tickets` · `/incidents` |
| Vehicles | `GET /vehicles?status=stolen` or `?plate=` · `POST /vehicles` · `GET, PUT /vehicles/{id}` · `DELETE` (admin) |
| Violation types | `GET /violation-types` · `GET /violation-types/{id}` · `POST, PUT, DELETE` (admin) |
| Tickets | `GET /tickets?status=` · `GET /tickets/mine` · `POST /tickets` · `GET, PUT, DELETE /tickets/{id}` · `PUT /tickets/{id}/pay` · `PUT /tickets/{id}/cancel` |
| Incidents | `GET /incidents?status=` · `GET /incidents/mine` · `GET /incidents/stats` · `POST /incidents` · `GET, PUT /incidents/{id}` · `DELETE` (admin) · `GET /incidents/{id}/citizens` |
| Incident citizens | `GET, POST /incident-citizens` · `GET, PUT, DELETE /incident-citizens/{id}` |
| Weather | `GET /weather?days=3` |

Main business rules (in `backend/rest/services`): unique badge numbers, e-mails, national IDs, plates and violation codes; passwords stored only as bcrypt hashes; a new ticket gets the next ticket number, the current time, the standard fine of its violation and the officer from the token; only active officers can issue tickets or handle incidents; a paid ticket cannot be cancelled; an incident under investigation needs an officer; nobody can be added to a closed incident; a citizen with vehicles, tickets or incident records, a violation type used by tickets and an officer who has issued tickets cannot be deleted; an admin cannot delete the account they are logged in with; no HTML in text fields.

All endpoints, inputs and answers are documented in Swagger UI (see Links).

## Run locally
The pages are loaded with `fetch()` and the data with AJAX, so open the app through a web server, not by double-clicking `index.html`. The frontend and the backend must come from the SAME server (same origin), otherwise the browser blocks the answers (CORS).

### 1. Database
1. Start **Apache** and **MySQL** in the XAMPP Control Panel.
2. Import `database/sarajevo_police.sql`: open http://localhost/phpmyadmin, tab **Import**, choose the file, click **Import**. It creates the database `sarajevo_police` (and drops an old copy first).

### 2. Configuration
1. Copy `backend/config/config.example.php` to `backend/config/config.php` (this file is never committed).
2. Set your MySQL user and password (XAMPP default: `root` and an empty password).
3. Replace `JWT_SECRET` with your own random string of at least 32 characters:
   `php -r "echo bin2hex(random_bytes(32));"`

### 3. Dependencies
1. Check that PHP is 8.2 or newer: `php -v` (swagger-php 6 needs it).
2. In the `backend` folder run:
   ```
   composer install
   composer require firebase/php-jwt:^7.0
   ```
   `composer install` downloads FlightPHP and swagger-php into `backend/vendor/` (not committed); the second command adds the JWT library of Milestone 4 and updates `composer.lock` (committed). The `zip` extension must be enabled in `php.ini` (`extension=zip`), as well as `curl`, `pdo_mysql` and `mbstring`.

### 4. Open the application
- XAMPP: `http://localhost/<project-folder>/frontend/` (the API needs `mod_rewrite`, enabled in XAMPP by default)
- or, in the main project folder, `php -S localhost:8000 server.php` and then `http://localhost:8000/frontend/`

Log in with one of the test accounts above. Internet access is needed for Bootstrap, jQuery, Chart.js and the fonts (CDN) and for the weather API.

### 5. Check that everything works
| What | How |
|---|---|
| Database and DAO layer | in `backend`: `php rest/dao/test.php` (prints 6, 8, 8, 6, 10, 8, 12) and `php rest/dao/test_crud.php` (runs in a transaction and rolls back) |
| API is running | open `.../backend/` → `{"app":"Sarajevo Police Department API","message":"The backend is running."}` |
| Token is required | open `.../backend/tickets` in the browser → `{"error":"Missing authentication token."}` with status 401 |
| Swagger UI | `.../backend/public/v1/docs/` → send `POST /auth/login`, copy the token, click **Authorize**, paste it without "Bearer" |
| Roles | log in as the officer and open `#/officers` → "You do not have access to this page"; as the admin the page works |
| Logs | after a few clicks, open `backend/logs/info.log` and `backend/logs/error.log` |

## Folder structure
```
frontend/   index.html (the only page)
            views/      one HTML file per view - markup only, no data
            pages/      one page script per view: events, rendering, save
            services/   one service per entity - the only files with API paths
            utils/      config.js, auth.js (token), rest-client.js (the only $.ajax), router.js, ui.js
            assets/     css, js (app.js), img
server.php  router for PHP's built-in web server (php -S localhost:8000 server.php)
backend/    index.php          FlightPHP: global middleware, public routes, protected group
            middleware/        AuthMiddleware (401), RoleMiddleware (403), ErrorMiddleware, RequestLogMiddleware
            rest/routes/       one file per entity (presentation)
            rest/services/     business rules, including AuthService and check_owner()
            rest/dao/          SQL with PDO
            utils/             exceptions, Validator, Logger, Roles
            config/            config.example.php (committed), config.php (not)
            public/v1/docs/    Swagger UI + OpenAPI attributes
            logs/              info.log and error.log (not committed)
database/   sarajevo_police.sql (schema + sample data)
docs/       ERD, AI_LOG.md, DEFENSE.md
AGENTS.md   rules for AI assistants
```

## Links
- Swagger documentation (local): `http://localhost/<project-folder>/backend/public/v1/docs/` or `http://localhost:8000/backend/public/v1/docs/`; the public link follows with the deployment in Milestone 5
- Deployed application: coming in Milestone 5
- Defense notes (architecture, request trace, likely questions): [docs/DEFENSE.md](docs/DEFENSE.md)
