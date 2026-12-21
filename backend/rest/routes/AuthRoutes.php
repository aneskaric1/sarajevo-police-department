<?php
/*
 * Authentication routes.
 *
 * These routes are required in index.php OUTSIDE the protected group:
 * somebody who is not logged in has no token yet, so register and login
 * cannot ask for one. The two routes that DO need a token add
 * AuthMiddleware themselves.
 */

// Body: { "badge_number": "P-400", "first_name": "Lana", "last_name": "Hodzic",
//         "email": "lana.hodzic@spd.test", "password": "secret123",
//         "officer_rank": "Patrol Officer" }
// The account is created as role "user" with status "pending".
Flight::route("POST /auth/register", function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::auth_service()->register($data), 201);
});

// Body: { "email": "officer@spd.test", "password": "user123" }
// Answers { "user": {...}, "token": "..." }
Flight::route("POST /auth/login", function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::auth_service()->login($data));
});

// The signed-in officer's own account
Flight::route("GET /auth/me", function () {
    Flight::json(Flight::auth_service()->get_profile(Flight::get("user")));
})->addMiddleware(new AuthMiddleware());

Flight::route("PUT /auth/me", function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::auth_service()->update_profile($data, Flight::get("user")));
})->addMiddleware(new AuthMiddleware());

// Who am I and how long is my token valid?
Flight::route("GET /auth/session", function () {
    Flight::json(Flight::auth_service()->get_session(Flight::get("user"), Flight::get("token_exp")));
})->addMiddleware(new AuthMiddleware());
