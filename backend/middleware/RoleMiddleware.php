<?php
require_once __DIR__ . "/../utils/exceptions.php";
require_once __DIR__ . "/../utils/Roles.php";

/*
 * RoleMiddleware: answers the question "may your ROLE call this endpoint?"
 * (403 when the answer is no).
 *
 * The allowed roles are a constructor parameter, so the same class works for
 * every rule - one line per route:
 *
 *   ->addMiddleware(new RoleMiddleware([Roles::ADMIN]))
 *
 * Changing a rule is changing that one line. This is why it is middleware and
 * not an if-block copied into every route.
 *
 * It must run AFTER AuthMiddleware, because it needs the user from the token.
 * In index.php the group middleware (AuthMiddleware) runs before the route's
 * own middleware, so a request without a token always gets 401 and not 403.
 */
class RoleMiddleware
{
    private $allowed_roles;

    public function __construct($allowed_roles)
    {
        $this->allowed_roles = $allowed_roles;
    }

    public function before($params = [])
    {
        $user = Flight::get("user");
        // in_array(..., true) compares strictly. A missing role (null) is never
        // in the list, so the default answer is "no" (deny by default).
        if (!in_array($user["role"] ?? null, $this->allowed_roles, true)) {
            throw new ForbiddenException("You do not have permission to do this.");
        }
    }
}
