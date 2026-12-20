<?php
/*
 * Incidents: cases reported to the police.
 *
 * PERMISSIONS: every logged-in officer reads all cases and reports new ones
 * (the case is then assigned to them). Changing a case is allowed only for the
 * officer it is assigned to - checked with check_owner() in the service, like
 * the tickets. DELETING a case is admin only: officers close a case
 * (PUT with status "closed"), they do not remove it from the records.
 */

// GET /incidents  or  /incidents?status=open
Flight::route("GET /incidents", function () {
    $status = Flight::request()->query["status"] ?? null;
    if ($status !== null) {
        Flight::json(Flight::incident_service()->get_by_status($status));
    } else {
        Flight::json(Flight::incident_service()->get_all());
    }
});

// Dashboard chart: how many incidents of each type
Flight::route("GET /incidents/stats", function () {
    Flight::json(Flight::incident_service()->count_by_type());
});

// "My cases": the officer id comes from the token, not from the URL
Flight::route("GET /incidents/mine", function () {
    Flight::json(Flight::incident_service()->get_by_officer(Flight::get("user")["id"]));
});

Flight::route("GET /incidents/@id:[0-9]+", function ($id) {
    Flight::json(Flight::incident_service()->get_by_id($id));
});

// Body: { "title": "Bicycle stolen", "type": "Theft", "location": "Ferhadija 5",
//         "description": "..." }
// The server sets case_number, reported_at (now), status (open) and, for an
// officer, officer_id from the token.
Flight::route("POST /incidents", function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::incident_service()->add($data, Flight::get("user")), 201);
});

Flight::route("PUT /incidents/@id:[0-9]+", function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::incident_service()->update($data, $id, Flight::get("user")));
});

Flight::route("DELETE /incidents/@id:[0-9]+", function ($id) {
    Flight::incident_service()->delete($id, Flight::get("user"));
    Logger::info("INCIDENT DELETED id={$id} user=" . Flight::get("user")["id"]);
    Flight::json(["message" => "Incident deleted."]);
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

// The people involved in one incident
Flight::route("GET /incidents/@id:[0-9]+/citizens", function ($id) {
    Flight::json(Flight::incident_citizen_service()->get_by_incident($id));
});
