<?php
/*
 * The numbers of the dashboard, in one request.
 *
 * PERMISSIONS: every logged-in officer. The ANSWER depends on who asks: the
 * personal cards ("my tickets this month", "my cases") are counted for the
 * user from the token, and only an admin also gets the number of accounts
 * waiting for approval.
 */
Flight::route("GET /dashboard", function () {
    Flight::json(Flight::dashboard_service()->get_for_user(Flight::get("user")));
});
