# AGENTS.md

## Project
Sarajevo Police Department Portal: a web application for a police department. A public website (home, login, register) and, after login, a section for officers to manage incidents, tickets, citizens and vehicles. Administrators also manage officers and violation types.

Roles: admin, user (a police officer). Entities: users, citizens, vehicles, violation_types, tickets, incidents, incident_citizens.

## Technology stack
- Frontend: HTML, CSS, JavaScript, jQuery (AJAX), Bootstrap 5 (CDN), Chart.js (CDN), single-page application (SPA) with a hash router
- Backend: PHP 8.2+, FlightPHP (REST API), PDO, MySQL (MariaDB in XAMPP), swagger-php 6 for OpenAPI, firebase/php-jwt 7 for the tokens
- External API: Open-Meteo (weather), called only from the backend
- Local server: XAMPP, or `php -S localhost:8000 server.php` in the main folder

## Folder structure
- frontend/: index.html (the only page), assets/ (css, js, img), views/ (one HTML file per view, markup only), services/ (one file per entity: the only files that know API paths), pages/ (one file per view: events, rendering), utils/ (config, auth, rest-client, router, ui)
- backend/: index.php, config/ (config.example.php committed, config.php not), middleware/, rest/routes/, rest/services/, rest/dao/, utils/, logs/ (not committed)
- backend/middleware/: AuthMiddleware.php (401), RoleMiddleware.php (403), ErrorMiddleware.php (exception -> JSON + error.log), RequestLogMiddleware.php (every request -> info.log)
- backend/rest/dao/: BaseDao.php (connection + generic CRUD), one DAO per table, test.php and test_crud.php
- backend/utils/: exceptions.php (HttpException, ValidationException 400, UnauthorizedException 401, ForbiddenException 403, NotFoundException 404, ExternalServiceException 503), Validator.php, Logger.php, Roles.php
- backend/rest/services/: BaseService.php and one service per entity, plus AuthService.php, DashboardService.php and WeatherService.php
- backend/rest/routes/: one routes file per entity (UserRoutes.php, TicketRoutes.php, ...), loaded in index.php
- backend/public/v1/docs/: index.html (Swagger UI), swagger.php (generates the JSON), doc_setup.php (info, security scheme, schemas), paths/ (one Paths class per routes file)
- database/: sarajevo_police.sql (schema + sample data; the single source of truth for the database)
- docs/: AI_LOG.md, DEFENSE.md, erd.svg / erd.png

## Frontend rules
- Each view is in its own file in frontend/views/ and is loaded once by utils/router.js with fetch(). A view is MARKUP ONLY: no data, no `<script>`, no AJAX.
- Navigation uses hash links (#/tickets). Never use links that reload the page.
- Only files in frontend/services/ know API paths, and only utils/rest-client.js sends a request. A page script never calls `$.ajax` and never writes a URL.
- Every page object in frontend/pages/ follows the same pattern: init() (bind with `.off().on()`, then load), load(), render() inside the callback, save(), remove(); after every change load() again.
- Use the data only inside the callback: a render() after the AJAX call runs before the answer arrives.
- The token is handled only in utils/auth.js (localStorage) and sent only by rest-client.js as `Authorization: Bearer <token>`.
- Use Bootstrap 5 classes; avoid inline styles. Admin-only elements get the class `admin-only` - that is comfort, not security.
- Text that comes from the API is put into the page with UI.escape(), so data can never become HTML.
- Every answer gets a visible reaction: 200/201 toast + reload, 400 the message of the backend under the form, 401 back to the login page, 403 a message, 503 a warning in the affected card only.

## Backend rules
- Requests go: route -> middleware -> service -> DAO -> database.
- Only services call DAO classes. Routes never call DAO classes directly.
- All SQL uses PDO prepared statements. Values never go into the SQL text; column names only through the BaseDao whitelist.
- Every DAO extends BaseDao and passes its table name and writable columns to the parent constructor.
- One DAO per table. A DAO only reads and writes data: no validation, no HTTP, no JSON.
- UserDao never returns password_hash, except get_by_email() (used by login).
- Routes return JSON with correct HTTP status codes.
- A route only reads the input (path, query, JSON body), calls ONE service method and answers with Flight::json(). No SQL, no rules, no try/catch in routes.
- Services hold all business rules. They never use $_GET/$_POST, echo or status codes; they throw ValidationException / UnauthorizedException / ForbiddenException / NotFoundException / ExternalServiceException.
- BaseService::add() and update() always call validate(); child services put their rules in validate($entity, $id = null).
- Every service is registered once with Flight::register() and used as Flight::ticket_service() etc.
- REST URLs: plural nouns, ids as @id:[0-9]+, filters in the query string, actions as sub-paths (PUT /tickets/{id}/pay). POST answers 201.
- Every route has a matching OpenAPI operation in public/v1/docs/paths/ with all its responses (200/201, 400, 401, 403, 404, 503). Change the route and its docs in the same commit.
- External APIs: called only from a service, with a timeout, status and JSON checks; failures become 503 and are logged. URLs and keys live in config.php.

## Security rules (Milestone 4)
- Authentication: POST /auth/register and POST /auth/login are the only routes outside the protected group in index.php. Everything else is inside `Flight::group("", ..., [new AuthMiddleware()])`, so a new route file is protected automatically.
- The token is always checked by AuthMiddleware. Never read the Authorization header inside a route.
- The logged-in user comes from the token: `Flight::get("user")`. Never take user_id, officer_id, role or status from the request body - the server overwrites those fields.
- Roles are checked by RoleMiddleware with the constants of utils/Roles.php, never with a typed string and never with an if-block inside a route.
- A route outside the protected group needs `->addMiddleware(new AuthMiddleware())` FIRST and then RoleMiddleware, so a request without a token gets 401 and not 403.
- Ownership ("is this record mine?") is checked in the service with check_owner(), never in a middleware and never in a route: it needs the row from the database. Load the record first (404), then check the owner (403).
- Passwords are stored only as bcrypt hashes (password_hash) and checked with password_verify. Login answers the same message for an unknown e-mail and a wrong password.
- Errors: one handler (ErrorMiddleware). The client never sees a stack trace, an SQL query or a file path.
- Logging: Logger::info() for every request, logins, registrations and external API calls; Logger::error() for 401, 403, 500, unknown URLs, failed logins and failures of the external API. NEVER log a password, a hash or a token.
- JWT_SECRET and JWT_EXPIRATION live in backend/config/config.php, which is not committed.

## Conventions
- PHP classes: PascalCase (TicketService, TicketDao). Files are named after the class.
- PHP methods and variables: snake_case, as in the course lectures (get_by_id, $table_name).
- JavaScript objects: PascalCase (TicketService, TicketsPage); functions and variables: camelCase.
- Database tables and columns: snake_case, tables in plural (tickets, violation_types).
- Avoid SQL reserved words as column names (e.g. officer_rank instead of rank).

## Rules for AI assistants
- Do not add new libraries or frameworks without asking me first.
- Do not change the database schema without asking me first.
- Never put passwords, keys or secrets in code; they belong in backend/config/config.php, which is not committed. Update config.example.php instead.
- Do not edit files in backend/logs/.
- Never weaken a security rule to make something work (no "temporarily remove the middleware"). Explain the problem instead.
- Make small changes and explain what you changed and why.
- Update docs/AI_LOG.md in every milestone.
