<?php
/*
 * The two roles of this application, as constants.
 * They must match the ENUM of the column users.role in the database.
 *
 * Why constants and not plain strings: a typing mistake in a string ('admn')
 * is silent and the check simply fails, while a wrong constant name
 * (Roles::ADMN) is an error you see at once.
 *
 * The role reaches the API inside the signed JWT (AuthService::create_token).
 * It is never read from the request body, so a client cannot give itself
 * another role. A role changed in the database counts after the next login,
 * at the latest when the old token expires.
 */
class Roles
{
    const ADMIN = "admin";   // administration: full CRUD on every entity
    const USER  = "user";    // police officer: reads everything, changes own records

    public static function all()
    {
        return [self::ADMIN, self::USER];
    }
}
