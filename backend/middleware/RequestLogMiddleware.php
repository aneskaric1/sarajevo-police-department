<?php
require_once __DIR__ . "/../utils/Logger.php";

/*
 * RequestLogMiddleware: one line in logs/info.log for EVERY request,
 * public or protected:
 *
 *   [2026-12-13 10:15:04] INFO GET /tickets 200 user=2 role=user 14ms
 *
 * It is registered globally in index.php, not per route:
 *   Flight::before("start", function () use ($request_logger) { $request_logger->before(); });
 *
 * The status code is only known at the very END of the request (the route may
 * answer 200, a service may throw 400, AuthMiddleware may answer 401), so the
 * line is written by a function that PHP runs when the request is finished:
 * register_shutdown_function(). The user is known for the same reason: it is
 * read at the end, after AuthMiddleware has put it into Flight.
 */
class RequestLogMiddleware
{
    public function before($params = [])
    {
        $started = microtime(true);
        $method = Flight::request()->method;
        $url = Flight::request()->url;

        register_shutdown_function(function () use ($started, $method, $url) {
            $user = Flight::get("user");                       // null = not logged in
            $milliseconds = (int) round((microtime(true) - $started) * 1000);

            Logger::info(sprintf(
                "%s %s %d user=%s role=%s %dms",
                $method,
                $url,
                Flight::response()->status(),
                $user["id"] ?? "-",
                $user["role"] ?? "-",
                $milliseconds
            ));
        });
    }
}
