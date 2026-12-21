<?php
/*
 * The catalogue of violations with their standard fines.
 *
 * PERMISSIONS: read for every logged-in officer - they need the catalogue to
 * write a ticket - but only an admin may add, change or remove an entry.
 * Changing a fine changes the law of the department, not one record.
 * This is the "view-only for certain entities" rule of the regular role.
 */

Flight::route("GET /violation-types", function () {
    Flight::json(Flight::violation_type_service()->get_all());
});

Flight::route("GET /violation-types/@id:[0-9]+", function ($id) {
    Flight::json(Flight::violation_type_service()->get_by_id($id));
});

// Body: { "code": "V-07", "name": "Driving without a licence", "standard_fine": 200, "description": "..." }
Flight::route("POST /violation-types", function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::violation_type_service()->add($data), 201);
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route("PUT /violation-types/@id:[0-9]+", function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::violation_type_service()->update($data, $id));
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route("DELETE /violation-types/@id:[0-9]+", function ($id) {
    Flight::violation_type_service()->delete($id);
    Flight::json(["message" => "Violation type deleted."]);
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));
