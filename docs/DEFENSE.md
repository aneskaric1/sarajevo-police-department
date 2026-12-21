# Defense notes - Milestones 1 to 4

Everything in this file is about MY project. It is a map of the code: where each
rule lives, what happens between a click and the database, and how to make a
small change live during the defense.

---

## 1. The application in three sentences

The Sarajevo Police Department Portal is a single-page application for a police
department: officers log in, report incidents, issue tickets and keep the
registers of citizens and vehicles; administrators also manage the officer
accounts and the catalogue of violations. The frontend (HTML, CSS, jQuery) talks
only to my own REST API (PHP, FlightPHP, PDO, MySQL) with AJAX, and every
request carries a JWT. One external API (Open-Meteo) gives the patrol weather on
the dashboard.

---

## 2. The three layers, and which folder is which

```
frontend/pages/*-page.js      events + rendering (no URLs, no $.ajax)
frontend/services/*Service.js the only files that know API paths
frontend/utils/rest-client.js the only $.ajax in the whole frontend
        |  HTTP + Authorization: Bearer <token>
backend/index.php             global middleware, public routes, protected group
backend/middleware/           AuthMiddleware (401), RoleMiddleware (403),
                              ErrorMiddleware (JSON + error.log), RequestLogMiddleware (info.log)
backend/rest/routes/          presentation: read input, call ONE service method, answer JSON
backend/rest/services/        business rules, ownership (check_owner), the JWT (AuthService)
backend/rest/dao/             SQL with PDO prepared statements
MySQL
```

Why: a rule is written once. If the fine of a ticket must be calculated, it is in
`TicketService`, not in three routes and not in the browser. If the SQL of the
tickets changes, only `TicketDao` changes.

---

## 3. Request trace (the question the examiner always asks)

**"An officer clicks 'mark as paid' on one of their tickets. What happens?"**

| # | Where | What happens |
|---|---|---|
| 1 | `frontend/views/tickets.html` | the button exists only in rows where `canChange(ticket)` was true: `<button data-action="pay" data-id="5">` |
| 2 | `frontend/pages/tickets-page.js` | a **delegated** click handler on `#table-tickets` reads `data-id` and calls `TicketsPage.pay(5)` |
| 3 | `frontend/services/ticketService.js` | `TicketService.pay(5, callback)` knows the path: `tickets/5/pay` |
| 4 | `frontend/utils/rest-client.js` | the only `$.ajax`: method PUT, `contentType: application/json`, and `beforeSend` adds `Authorization: Bearer <token>` from `localStorage` |
| 5 | network | `PUT http://localhost/police-department/backend/tickets/5/pay` |
| 6 | `backend/.htaccess` | passes the Authorization header to PHP and sends the URL to `index.php` |
| 7 | `backend/index.php` | `RequestLogMiddleware` starts the timer; the route is inside `Flight::group("", ..., [new AuthMiddleware()])` |
| 8 | `backend/middleware/AuthMiddleware.php` | reads the header, `JWT::decode()` checks signature and `exp`; no/invalid token → `UnauthorizedException` → **401** and the route never runs. On success `Flight::set("user", ...)` |
| 9 | `backend/rest/routes/TicketRoutes.php` | the route calls `Flight::ticket_service()->pay(5, Flight::get("user"))` - the user comes from the TOKEN, not from the body |
| 10 | `backend/rest/services/TicketService.php` | `pay()`: `get_by_id(5)` → **404** if it does not exist; `check_owner()` → **403** if it belongs to a colleague; the rule "only an unpaid or contested ticket can be paid" → **400**; then `TicketDao::update(["status" => "paid"], 5)` |
| 11 | `backend/rest/dao/TicketDao.php` | `UPDATE tickets SET status = :status WHERE id = :id` as a PDO **prepared statement**, then the ticket is read back with its JOINs |
| 12 | back | `Flight::json($ticket)` → 200 with the ticket as JSON |
| 13 | `tickets-page.js` | the success callback shows a toast and calls `load()` again, so the table shows what the API really has |
| 14 | logs | `info.log`: `INFO TICKET PAID id=5 user=2` and `INFO PUT /tickets/5/pay 200 user=2 role=user 12ms` |

**Where is the proof?** DevTools → Network → Fetch/XHR → the row `pay`:
Headers (method, URL, status, Authorization), Payload, Response. And
`backend/logs/info.log` has the two lines above.

---

## 4. Where every Milestone 4 requirement is

| Requirement | File | Key line |
|---|---|---|
| Registration, hashed passwords | `rest/services/UserService.php` | `password_hash($user["password"], PASSWORD_BCRYPT)` |
| Login + JWT | `rest/services/AuthService.php` | `password_verify(...)`, `JWT::encode($payload, Config::JWT_SECRET(), "HS256")` |
| Token checked on all protected routes | `middleware/AuthMiddleware.php` + `index.php` | `Flight::group("", function () {...}, [new AuthMiddleware()])` |
| Role check as reusable middleware | `middleware/RoleMiddleware.php` | `new RoleMiddleware([Roles::ADMIN])` on a route |
| Ownership ("only my tickets") | `rest/services/BaseService.php` | `check_owner($entity, $current_user)` |
| Request logging middleware | `middleware/RequestLogMiddleware.php` | `register_shutdown_function(...)` - the status is only known at the end |
| Error handling middleware | `middleware/ErrorMiddleware.php` | `Flight::map("error", [$error_handler, "handle"])` |
| Info log / error log | `utils/Logger.php` | `Logger::info()` / `Logger::error()` |
| Token sent with every request | `frontend/utils/rest-client.js` | `xhr.setRequestHeader("Authorization", "Bearer " + token)` |
| 401 → login page, 403 → message | `frontend/utils/rest-client.js` | `handleError()` |
| UI follows the role | `frontend/utils/router.js`, `assets/css/style.css` | `UI.setRole()`, `body:not([data-role="admin"]) .admin-only { display: none }` |
| External API in the UI | `frontend/pages/dashboard-page.js` | `WeatherService.getPatrolWeather(3, ...)` |
| No static data | `frontend/views/*.html` | every `<tbody>` is empty; the rows come from the API |

---

## 5. The status codes of this API

| Code | Who answers it | Example |
|---|---|---|
| 200 / 201 | the route | the list of tickets / a created ticket |
| 400 | a service (`ValidationException`) | "Field 'location' is required.", "A paid ticket cannot be cancelled." |
| 401 | `AuthMiddleware` (`UnauthorizedException`) | no token, changed token, expired token; also a wrong password at login |
| 403 | `RoleMiddleware` or `check_owner()` (`ForbiddenException`) | an officer calls `GET /users`; an officer edits a colleague's ticket; an account that is not approved yet tries to log in |
| 404 | a service (`NotFoundException`) or `notFound` | ticket 999 does not exist; unknown URL |
| 503 | `WeatherService` (`ExternalServiceException`) | Open-Meteo is down - only the weather card shows a warning |
| 500 | `ErrorMiddleware` | a bug or a database error: the client gets a general message, the details go to `error.log` |

**401 vs 403:** 401 means "I do not know who you are" (no valid token), 403 means
"I know who you are and the answer is no" (wrong role, or not your record).

---

## 6. Questions I should be able to answer

**Why is the token checked in a middleware and not in every route?**
Because it is written once and registered once for the whole group in
`index.php`. A route file that I add later is protected automatically; with a
check inside every route I would only have to forget it once.

**Why must AuthMiddleware run before RoleMiddleware?**
RoleMiddleware reads `Flight::get("user")`, which AuthMiddleware puts there.
Group middleware runs before the middleware of a single route, so a request
without a token always gets 401, never 403.

**Why is "only my own tickets" not a middleware?**
A role check needs only the URL and the token. An ownership check also needs the
ROW from the database (ticket 5 was issued by officer 2), so it belongs where
the data is loaded: the service. Load first (404), then check the owner (403).

**An officer sends `"officer_id": 1` in the body. What happens?**
`TicketService::add()` overwrites the field with the id from the token, so the
ticket belongs to the officer who sent it. Taking ids from the body is called
mass assignment; it is OWASP API3.

**An officer changes the number in the URL to another ticket.**
`check_owner()` compares `officer_id` of that row with the id from the token and
throws `ForbiddenException` → 403, and `error.log` gets a line with the user and
the role. This is OWASP API1 (Broken Object Level Authorization).

**A student removes `admin-only` in DevTools and clicks "Delete citizen".**
The request is sent. `RoleMiddleware` answers 403 and the frontend shows the
message. Hiding a button is comfort; the backend is the guard.

**Somebody edits the role inside the token on jwt.io.**
The payload is only Base64-encoded, so it can be read and changed - but the
signature is calculated with `JWT_SECRET`, which only the server knows. After a
change the signature does not match and `JWT::decode()` throws → 401.

**Why does the login answer the same message for a wrong e-mail and a wrong password?**
A different message would tell an attacker which e-mail addresses exist.

**Where is the password?**
Nowhere. The database has `password_hash` (bcrypt), `password_verify()` compares
against it, the hash never leaves the server (`UserDao` does not select it,
except in `get_by_email()` for the login) and it is never written into a log.

**What is in the token?**
Header, payload, signature. The payload has the user (id, badge number, name,
e-mail, rank, role), `iat` and `exp`. No password, no hash, no secret - anybody
can read a payload.

**What happens when the token expires?**
`JWT::decode()` throws `ExpiredException` → 401 "Your session has expired".
`RestClient.handleError()` removes the token and sends the user to `#/login`.
The frontend also checks `exp` itself in `auth.js`, so an expired token does not
even start a request.

**Why does the dashboard send only two requests?**
`GET /dashboard` counts everything in SQL (`COUNT`, `GROUP BY`) and answers with
the cards, both charts and both tables at once; `GET /weather` fills the weather
card. Counting hundreds of rows in the browser would be slower and would send
data that the officer may not need.

**Why does every page script use `.off().on()`?**
`init()` runs every time the view is opened. Without `.off()` the handler would
be bound again on the second visit and one click would send two requests.

**Why is `render()` called inside the callback?**
AJAX is asynchronous: `$.ajax` returns immediately and the answer arrives later.
Code after the call runs BEFORE the data is there, so it would render an empty
table.

**Where do the logs come from and what is in them?**
`utils/Logger.php` writes `logs/info.log` (every request with status, user, role
and duration; logins; registrations; external API calls) and `logs/error.log`
(401, 403, 404 for unknown URLs, 500, failed logins, Open-Meteo failures).
Never a password, a hash or a token.

---

## 7. Live change: recipes

**"Make this endpoint admin only"** (e.g. `PUT /citizens/{id}`)
In `backend/rest/routes/CitizenRoutes.php`, add one line to the route:
```php
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));
```
Then also add `403` to that operation in `public/v1/docs/paths/CitizenPaths.php`,
and in the frontend hide the button with the class `admin-only` if asked.
Test: as the officer the request answers 403 and `error.log` gets a line.

**"Let officers read the list of officers too"**
`new RoleMiddleware([Roles::ADMIN, Roles::USER])` on `GET /users`. One line -
that is why it is middleware.

**"Make an endpoint public"**
Move its route file out of the `Flight::group(...)` in `index.php`, or give the
single route no middleware, and write `security: []` in its OpenAPI attribute.

**"Add a field"** (e.g. `notes` on a ticket)
1. `database/sarajevo_police.sql`: add the column (and run it in phpMyAdmin).
2. `TicketDao`: add `"notes"` to the writable columns in the constructor.
3. `TicketService::validate()`: add the rule (length, no HTML).
4. `views/tickets.html`: an input with `name="notes"`; `tickets-page.js`: show it
   in `row()` and fill it in `openEdit()`.
5. `doc_setup.php`: add the property to `TicketInput`.

**"Show the logs"**
`backend/logs/info.log` and `backend/logs/error.log`. Make a request without a
token first (e.g. open `.../backend/tickets` in a new tab), then show the 401
line in `error.log` and the request line in `info.log`.
