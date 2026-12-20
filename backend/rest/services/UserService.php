<?php
require_once __DIR__ . "/BaseService.php";
require_once __DIR__ . "/../dao/UserDao.php";
require_once __DIR__ . "/../dao/TicketDao.php";

// Officers and administrators. The client sends "password"; only its hash is stored.
class UserService extends BaseService
{
    public const ROLES = [Roles::ADMIN, Roles::USER];
    public const STATUSES = ["active", "pending"];

    protected $entity_name = "Officer";

    public function __construct()
    {
        parent::__construct(new UserDao());
    }

    public function get_by_status($status)
    {
        Validator::one_of($status, "status", self::STATUSES);
        return $this->dao->get_by_status($status);
    }

    public function add($user)
    {
        $user = $this->normalize($user);
        unset($user["password_hash"]);              // the client may never set the hash itself
        Validator::required($user, ["password"]);
        Validator::length($user["password"], "password", 8, 72);
        $this->validate($user);

        $user["password_hash"] = password_hash($user["password"], PASSWORD_BCRYPT);
        unset($user["password"]);
        $created = $this->dao->add($user);
        return $this->get_by_id($created["id"]);
    }

    public function update($user, $id)
    {
        $user = $this->normalize($user);
        unset($user["password_hash"]);
        if (!empty($user["password"])) {            // a new password is optional on update
            Validator::length($user["password"], "password", 8, 72);
            $user["password_hash"] = password_hash($user["password"], PASSWORD_BCRYPT);
        }
        unset($user["password"]);
        return parent::update($user, $id);
    }

    /*
     * PUT /users/{id}/approve - an officer who registered gets their account
     * unlocked. Until then login answers 403 (AuthService::login).
     */
    public function approve($id)
    {
        $user = $this->get_by_id($id);
        if ($user["status"] === "active") {
            throw new ValidationException("Officer {$user["badge_number"]} is already active.");
        }
        $this->dao->update(["status" => "active"], $id);
        return $this->get_by_id($id);
    }

    /*
     * An admin must not delete the account they are logged in with: that would
     * lock them out in the middle of the work. $current_user comes from the token.
     */
    public function delete($id, $current_user = null)
    {
        $user = $this->get_by_id($id);
        if ($current_user !== null && (int) $current_user["id"] === (int) $user["id"]) {
            throw new ValidationException("You cannot delete the account you are logged in with.");
        }
        // A ticket must always say who issued it, so an officer with tickets
        // stays in the records. (Incidents are kept: their officer_id becomes
        // NULL through ON DELETE SET NULL.)
        $tickets = count((new TicketDao())->get_by_officer($id));
        if ($tickets > 0) {
            throw new ValidationException(
                "Officer {$user["badge_number"]} has issued $tickets ticket(s) and cannot be deleted. Set the account to pending instead."
            );
        }
        $this->dao->delete($id);
    }

    protected function validate($user, $id = null)
    {
        Validator::required($user, ["badge_number", "first_name", "last_name", "email"]);
        Validator::pattern($user["badge_number"], "badge_number", '/^[A-Z]-[0-9]{3}$/', "P-214");
        Validator::length($user["first_name"], "first_name", 2, 50);
        Validator::length($user["last_name"], "last_name", 2, 50);
        Validator::no_html($user["first_name"], "first_name");
        Validator::no_html($user["last_name"], "last_name");
        Validator::email($user["email"], "email");
        if (isset($user["officer_rank"])) Validator::length($user["officer_rank"], "officer_rank", 2, 50);
        if (isset($user["role"]))         Validator::one_of($user["role"], "role", self::ROLES);
        if (isset($user["status"]))       Validator::one_of($user["status"], "status", self::STATUSES);

        $same_email = $this->dao->get_by_email($user["email"]);
        if ($same_email && $same_email["id"] != $id) {
            throw new ValidationException("An officer with the e-mail '{$user["email"]}' already exists.");
        }
        $same_badge = $this->dao->get_by_badge_number($user["badge_number"]);
        if ($same_badge && $same_badge["id"] != $id) {
            throw new ValidationException("Badge number '{$user["badge_number"]}' is already taken.");
        }
    }
}
