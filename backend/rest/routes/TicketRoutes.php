<?php
/*
 * Tickets: a fine issued by an officer to a citizen.
 *
 * PERMISSIONS: every logged-in officer reads all tickets and issues new ones.
 * Changing a ticket (edit, delete, pay, cancel) is allowed only for the
 * officer who ISSUED it; an admin may change every ticket.
 *
 * The role alone cannot answer that: "may an officer edit a ticket?" is yes,
 * "may this officer edit THIS ticket?" needs the row from the database. That
 * is why there is no RoleMiddleware on these routes - the route passes the
 * user from the token to the service, and TicketService::check_owner() decides
 * (403 when the ticket belongs to a colleague).
 */

// GET /tickets  or  /tickets?status=unpaid
Flight::route("GET /tickets", function () {
    $status = Flight::request()->query["status"] ?? null;
    if ($status !== null) {
        Flight::json(Flight::ticket_service()->get_by_status($status));
    } else {
        Flight::json(Flight::ticket_service()->get_all());
    }
});

// "My tickets": the id comes from the TOKEN, so nobody can ask for the
// tickets of a colleague by putting another id in the URL.
// It is written before the /tickets/{id} route and "mine" is not a number,
// so the two never collide.
Flight::route("GET /tickets/mine", function () {
    Flight::json(Flight::ticket_service()->get_by_officer(Flight::get("user")["id"]));
});

Flight::route("GET /tickets/@id:[0-9]+", function ($id) {
    Flight::json(Flight::ticket_service()->get_by_id($id));
});

// Body: { "citizen_id": 1, "vehicle_id": 1, "violation_type_id": 1,
//         "location": "Zmaja od Bosne, Marijin Dvor" }
// The server sets ticket_number, issued_at (now), status (unpaid), the fine of
// the violation when none is sent - and officer_id from the token.
Flight::route("POST /tickets", function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::ticket_service()->add($data, Flight::get("user")), 201);
});

Flight::route("PUT /tickets/@id:[0-9]+", function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::ticket_service()->update($data, $id, Flight::get("user")));
});

Flight::route("DELETE /tickets/@id:[0-9]+", function ($id) {
    Flight::ticket_service()->delete($id, Flight::get("user"));
    Logger::info("TICKET DELETED id={$id} user=" . Flight::get("user")["id"]);
    Flight::json(["message" => "Ticket deleted."]);
});

// Actions on one ticket get their own sub-path
Flight::route("PUT /tickets/@id:[0-9]+/pay", function ($id) {
    $ticket = Flight::ticket_service()->pay($id, Flight::get("user"));
    Logger::info("TICKET PAID id={$id} user=" . Flight::get("user")["id"]);
    Flight::json($ticket);
});

Flight::route("PUT /tickets/@id:[0-9]+/cancel", function ($id) {
    $ticket = Flight::ticket_service()->cancel($id, Flight::get("user"));
    Logger::info("TICKET CANCELLED id={$id} user=" . Flight::get("user")["id"]);
    Flight::json($ticket);
});
