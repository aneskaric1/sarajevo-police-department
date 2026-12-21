<?php
require_once __DIR__ . "/../config/config.php";
require_once __DIR__ . "/../utils/exceptions.php";

use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Firebase\JWT\ExpiredException;

/*
 * AuthMiddleware: answers the question "WHO are you?" (401 when it cannot).
 *
 * A FlightPHP middleware is a class with the method before(). FlightPHP calls
 * before() BEFORE the route function; if it throws, the route never runs.
 * It is registered once for the whole protected group in index.php:
 *
 *   Flight::group("", function () { ...route files... }, [new AuthMiddleware()]);
 *
 * so a route that is added to that group later is protected automatically -
 * nobody can forget the check. This is the reason the token is NOT read inside
 * each route: the check is written once, in one place.
 */
class AuthMiddleware
{
    public function before($params = [])
    {
        $token = $this->read_token();
        if ($token === null) {
            throw new UnauthorizedException("Missing authentication token.");
        }

        try {
            // decode() checks the signature, the algorithm and the claim exp.
            // Change one character of the token and the signature no longer matches.
            $decoded = JWT::decode($token, new Key(Config::JWT_SECRET(), "HS256"));
        } catch (ExpiredException $e) {
            throw new UnauthorizedException("Your session has expired. Please log in again.");
        } catch (Exception $e) {
            throw new UnauthorizedException("Invalid authentication token.");
        }

        // From here every route and service can ask who is logged in:
        //   Flight::get("user")["id"], Flight::get("user")["role"]
        // The data comes from the VERIFIED token, so it can be trusted -
        // unlike anything in the request body.
        Flight::set("user", (array) $decoded->user);
        Flight::set("token_exp", $decoded->exp ?? null);   // used by GET /auth/session
    }

    // Reads "Authorization: Bearer <token>" from the request headers
    private function read_token()
    {
        // Apache sometimes moves the header to REDIRECT_HTTP_AUTHORIZATION
        // (see the RewriteRule in backend/.htaccess)
        $header = $_SERVER["HTTP_AUTHORIZATION"]
            ?? $_SERVER["REDIRECT_HTTP_AUTHORIZATION"]
            ?? "";

        if ($header === "" && function_exists("apache_request_headers")) {
            $headers = apache_request_headers();
            $header = $headers["Authorization"] ?? $headers["authorization"] ?? "";
        }

        if (preg_match('/^Bearer\s+(\S+)$/i', trim($header), $match)) {
            return $match[1];
        }
        return null;
    }
}
