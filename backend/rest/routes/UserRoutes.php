<?php
/*
 * Officers and administrators (table users).
 *
 * PERMISSIONS: every route here is ADMIN ONLY. Managing accounts - who works
 * here, who is an admin, who is approved - is administration. An officer does
 * not need this list at all (least privilege); they read and change their own
 * account through GET and PUT /auth/me.
 *
 * All these routes are inside the protected group in index.php, so
 * AuthMiddleware already ran: no token is 401, a wrong role is 403.
 */

// GET /users  or  /users?status=pending (accounts an admin still has to approve)
Flight::route("GET /users", function () {
    $status = Flight::request()->query["status"] ?? null;
    if ($status !== null) {
        Flight::json(Flight::user_service()->get_by_status($status));
    } else {
        Flight::json(Flight::user_service()->get_all());
    }
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route("GET /users/@id:[0-9]+", function ($id) {
    Flight::json(Flight::user_service()->get_by_id($id));
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

// Body: { "badge_number": "P-400", "first_name": "Lana", "last_name": "Hodzic",
//         "email": "lana.hodzic@spd.test", "password": "secret123", "officer_rank": "Patrol Officer" }
// An admin creates an account directly; an officer who registers themselves
// uses POST /auth/register and waits for approval.
Flight::route("POST /users", function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::user_service()->add($data), 201);
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route("PUT /users/@id:[0-9]+", function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::user_service()->update($data, $id));
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

// Approving a registration is its own action, like paying a ticket
Flight::route("PUT /users/@id:[0-9]+/approve", function ($id) {
    $user = Flight::user_service()->approve($id);
    Logger::info("OFFICER APPROVED id={$id} by=" . Flight::get("user")["id"]);
    Flight::json($user);
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

// The logged-in admin is passed on, so the service can refuse to delete
// the account that admin is using right now.
Flight::route("DELETE /users/@id:[0-9]+", function ($id) {
    Flight::user_service()->delete($id, Flight::get("user"));
    Logger::info("OFFICER DELETED id={$id} by=" . Flight::get("user")["id"]);
    Flight::json(["message" => "Officer deleted."]);
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

// The tickets issued and the incidents handled by one officer
Flight::route("GET /users/@id:[0-9]+/tickets", function ($id) {
    Flight::json(Flight::ticket_service()->get_by_officer($id));
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route("GET /users/@id:[0-9]+/incidents", function ($id) {
    Flight::json(Flight::incident_service()->get_by_officer($id));
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));
