<?php
require_once __DIR__ . "/UserService.php";
require_once __DIR__ . "/../dao/UserDao.php";
require_once __DIR__ . "/../../config/config.php";
require_once __DIR__ . "/../../utils/exceptions.php";
require_once __DIR__ . "/../../utils/Validator.php";
require_once __DIR__ . "/../../utils/Logger.php";
require_once __DIR__ . "/../../utils/Roles.php";

use Firebase\JWT\JWT;

/*
 * AuthService: registration, login and the JWT.
 *
 * Like every service it knows nothing about HTTP: it returns arrays or throws
 * an exception, and AuthRoutes turns that into a JSON answer.
 */
class AuthService
{
    private $user_dao;
    private $user_service;

    public function __construct()
    {
        $this->user_dao = new UserDao();
        $this->user_service = new UserService();   // re-uses the rules and the password hashing
    }

    /*
     * POST /auth/register
     * A new officer registers with their badge number. The account is created
     * as role "user" and status "pending": an administrator has to approve it
     * before the officer can log in (see login() below). The client may send
     * "role": "admin" as often as it likes - both fields are thrown away here,
     * the server decides them. This is why registration does not simply call
     * POST /users.
     */
    public function register($data)
    {
        if (!is_array($data)) {
            throw new ValidationException("The request body must be a JSON object.");
        }
        unset($data["role"], $data["status"]);
        $data["role"] = Roles::USER;
        $data["status"] = "pending";

        $user = $this->user_service->add($data);   // validates, hashes the password
        Logger::info("REGISTER user={$user["id"]} badge={$user["badge_number"]}");

        return [
            "user" => $user,
            "message" => "Your account was created. An administrator has to approve your badge number before you can log in.",
        ];
    }

    /*
     * POST /auth/login -> { "user": {...}, "token": "..." }
     */
    public function login($data)
    {
        Validator::required($data, ["email", "password"]);
        $user = $this->user_dao->get_by_email(strtolower(trim($data["email"])));

        // The SAME message for "unknown e-mail" and "wrong password": a
        // different message would tell an attacker which e-mails exist.
        // password_verify() compares the password with the bcrypt hash that
        // password_hash() stored; the password itself is never in the database.
        if (!$user || !password_verify($data["password"], $user["password_hash"])) {
            Logger::error("LOGIN FAILED email=" . ($data["email"] ?? "-"));
            throw new UnauthorizedException("Invalid email or password.");
        }

        // The credentials are right, so this is not 401 any more: we know who
        // this is and still say no -> 403.
        if ($user["status"] !== "active") {
            Logger::error("LOGIN BLOCKED user={$user["id"]} status={$user["status"]}");
            throw new ForbiddenException("Your account is still waiting for an administrator to approve it.");
        }

        unset($user["password_hash"]);             // the hash never leaves the server
        Logger::info("LOGIN user={$user["id"]} role={$user["role"]}");

        return ["user" => $user, "token" => $this->create_token($user)];
    }

    // GET /auth/me - always read from the database, not from the token:
    // the token is a snapshot of the login moment and may be hours old.
    public function get_profile($current_user)
    {
        return $this->user_service->get_by_id($current_user["id"]);
    }

    /*
     * PUT /auth/me
     * An officer may correct their own name, e-mail and password. Badge number,
     * role and status are administration fields and are removed here, so an
     * officer cannot promote themselves to admin with PUT /auth/me.
     */
    public function update_profile($data, $current_user)
    {
        if (!is_array($data)) {
            throw new ValidationException("The request body must be a JSON object.");
        }
        unset($data["role"], $data["status"], $data["badge_number"]);
        $user = $this->user_service->update($data, $current_user["id"]);
        Logger::info("PROFILE UPDATED user={$current_user["id"]}");
        return $user;
    }

    /*
     * GET /auth/session - who is logged in and how long the token is still
     * valid. The frontend shows it in the top bar ("session ends at 18:20").
     */
    public function get_session($current_user, $token_exp)
    {
        return [
            "user"       => $current_user,
            "expires_at" => $token_exp ? date("Y-m-d H:i:s", (int) $token_exp) : null,
            "expires_in" => $token_exp ? max(0, (int) $token_exp - time()) : null,
        ];
    }

    /*
     * The token. Three Base64Url parts joined with dots:
     * header.payload.signature. The payload is only ENCODED, not encrypted -
     * anybody can read it on jwt.io - so it holds no password and no hash,
     * only what the frontend needs to show. The signature is calculated with
     * JWT_SECRET, so a payload changed in the browser no longer matches it
     * and AuthMiddleware answers 401.
     */
    private function create_token($user)
    {
        $payload = [
            "user" => [
                "id"           => (int) $user["id"],
                "badge_number" => $user["badge_number"],
                "first_name"   => $user["first_name"],
                "last_name"    => $user["last_name"],
                "email"        => $user["email"],
                "officer_rank" => $user["officer_rank"],
                "role"         => $user["role"],
            ],
            "iat" => time(),                                      // issued at
            "exp" => time() + (int) Config::JWT_EXPIRATION(),     // expires
        ];
        return JWT::encode($payload, Config::JWT_SECRET(), "HS256");
    }
}
