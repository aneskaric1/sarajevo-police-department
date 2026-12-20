<?php
/*
 * Entry point of the REST API. Every request comes here (.htaccess / server.php).
 *
 * The order in this file IS the request path:
 *   1. global middleware  - log the request, turn every exception into JSON
 *   2. public routes      - register and login: no token yet
 *   3. protected group    - AuthMiddleware runs before EVERY route in it (401)
 *      inside it, single routes add RoleMiddleware (403) where a rule needs it
 *   4. Flight::start()
 */
require __DIR__ . "/vendor/autoload.php";               // FlightPHP, firebase/php-jwt (composer install)
require_once __DIR__ . "/utils/exceptions.php";
require_once __DIR__ . "/utils/Logger.php";
require_once __DIR__ . "/utils/Roles.php";

require_once __DIR__ . "/middleware/AuthMiddleware.php";
require_once __DIR__ . "/middleware/RoleMiddleware.php";
require_once __DIR__ . "/middleware/ErrorMiddleware.php";
require_once __DIR__ . "/middleware/RequestLogMiddleware.php";

require_once __DIR__ . "/rest/services/AuthService.php";
require_once __DIR__ . "/rest/services/UserService.php";
require_once __DIR__ . "/rest/services/CitizenService.php";
require_once __DIR__ . "/rest/services/VehicleService.php";
require_once __DIR__ . "/rest/services/ViolationTypeService.php";
require_once __DIR__ . "/rest/services/TicketService.php";
require_once __DIR__ . "/rest/services/IncidentService.php";
require_once __DIR__ . "/rest/services/IncidentCitizenService.php";
require_once __DIR__ . "/rest/services/WeatherService.php";
require_once __DIR__ . "/rest/services/DashboardService.php";

// Register every service ONCE; routes call Flight::ticket_service() etc.
Flight::register("auth_service", "AuthService");
Flight::register("user_service", "UserService");
Flight::register("citizen_service", "CitizenService");
Flight::register("vehicle_service", "VehicleService");
Flight::register("violation_type_service", "ViolationTypeService");
Flight::register("ticket_service", "TicketService");
Flight::register("incident_service", "IncidentService");
Flight::register("incident_citizen_service", "IncidentCitizenService");
Flight::register("weather_service", "WeatherService");
Flight::register("dashboard_service", "DashboardService");

/* ---------- 1. Global middleware: runs for every request ---------- */

// One line per request in logs/info.log (method, URL, status, user, role, ms)
$request_logger = new RequestLogMiddleware();
Flight::before("start", function () use ($request_logger) {
    $request_logger->before();
});

// ONE place that turns every exception into JSON and writes it to logs/error.log
$error_handler = new ErrorMiddleware();
Flight::map("error", [$error_handler, "handle"]);
Flight::map("notFound", [$error_handler, "not_found"]);

/* ---------- 2. Public routes: no token needed ---------- */

// Health check: "is the backend running?"
Flight::route("GET /", function () {
    Flight::json(["app" => "Sarajevo Police Department API", "message" => "The backend is running."]);
});

// POST /auth/register and POST /auth/login MUST stay outside the group below:
// a user who is not logged in has no token yet. The two routes of this file
// that do need a token (GET/PUT /auth/me, GET /auth/session) add
// AuthMiddleware on the route itself.
require_once __DIR__ . "/rest/routes/AuthRoutes.php";

/* ---------- 3. Protected routes: AuthMiddleware before every one of them ---------- */

// Everything about police work needs a valid token. Written once, here:
// a route file added to this group later is protected automatically.
Flight::group("", function () {
    require_once __DIR__ . "/rest/routes/UserRoutes.php";
    require_once __DIR__ . "/rest/routes/CitizenRoutes.php";
    require_once __DIR__ . "/rest/routes/VehicleRoutes.php";
    require_once __DIR__ . "/rest/routes/ViolationTypeRoutes.php";
    require_once __DIR__ . "/rest/routes/TicketRoutes.php";
    require_once __DIR__ . "/rest/routes/IncidentRoutes.php";
    require_once __DIR__ . "/rest/routes/IncidentCitizenRoutes.php";
    require_once __DIR__ . "/rest/routes/DashboardRoutes.php";
    require_once __DIR__ . "/rest/routes/WeatherRoutes.php";
}, [new AuthMiddleware()]);

Flight::start();                                // always the LAST line
