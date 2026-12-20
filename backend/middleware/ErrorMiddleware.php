<?php
require_once __DIR__ . "/../utils/exceptions.php";
require_once __DIR__ . "/../utils/Logger.php";

/*
 * ErrorMiddleware: the ONE place that turns an exception into a JSON answer
 * and writes the problem to logs/error.log.
 *
 * Registered in index.php:
 *   Flight::map("error",    [$error_handler, "handle"]);     every exception
 *   Flight::map("notFound", [$error_handler, "not_found"]);  unknown URL
 *
 * Rules:
 * - An HttpException keeps its own status (400, 401, 403, 404, 503) and its
 *   message is written for the user, so it is sent as it is.
 * - Anything else (PDOException, a bug) becomes 500 with a general message.
 *   Class, message, file and line go to error.log ONLY - the client never sees
 *   a stack trace, an SQL query or a file path.
 */
class ErrorMiddleware
{
    // Every exception thrown in a middleware, a route or a service ends here
    public function handle(Throwable $e)
    {
        if ($e instanceof HttpException) {
            $status = $e->get_status();
            $message = $e->getMessage();
            $log_message = $message;
        } else {
            $status = 500;
            $message = "Something went wrong on the server. Please try again later.";
            $log_message = get_class($e) . ": " . $e->getMessage()
                . " (" . basename($e->getFile()) . ":" . $e->getLine() . ")";
        }

        // 400 and 404 are normal client mistakes and are already in info.log.
        // The error log keeps what matters: rejected requests (401/403),
        // server errors (500) and failures of the external API (503).
        if ($status === 401 || $status === 403 || $status >= 500) {
            $this->log($status, $log_message);
        }

        $this->send($status, $message);
    }

    // A URL that matches no route. Many 404s in a short time are often a sign
    // that somebody is scanning the API, so they are logged too.
    public function not_found()
    {
        $method = Flight::request()->method;
        $url = Flight::request()->url;
        $message = "Endpoint {$method} {$url} does not exist.";
        $this->log(404, $message);
        $this->send(404, $message);
    }

    // [2026-12-13 10:17:02] ERROR GET /tickets 401 user=- role=- Missing authentication token.
    private function log($status, $message)
    {
        $user = Flight::get("user");               // null when AuthMiddleware refused
        Logger::error(sprintf(
            "%s %s %d user=%s role=%s %s",
            Flight::request()->method,
            Flight::request()->url,
            $status,
            $user["id"] ?? "-",
            $user["role"] ?? "-",
            $message
        ));
    }

    // Every error answer of this API has the same shape: {"error": "..."}
    private function send($status, $message)
    {
        Flight::response()
            ->clearBody()
            ->status($status)
            ->header("Content-Type", "application/json")
            ->write(json_encode(["error" => $message]))
            ->send();
    }
}
