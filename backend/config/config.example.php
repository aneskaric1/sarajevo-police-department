<?php
// Copy this file to config.php (same folder) and put your own values in it.
// config.php is listed in .gitignore and is never committed to GitHub.
// Environment variables on the server win over the defaults written here.

class Config
{
    public static function DB_HOST()     { return self::get_env("DB_HOST", "127.0.0.1"); }
    public static function DB_PORT()     { return self::get_env("DB_PORT", "3306"); }
    public static function DB_NAME()     { return self::get_env("DB_NAME", "sarajevo_police"); }
    public static function DB_USER()     { return self::get_env("DB_USER", "root"); }
    public static function DB_PASSWORD() { return self::get_env("DB_PASSWORD", ""); }

    // External API: Open-Meteo weather forecast (free, no API key needed)
    public static function OPEN_METEO_FORECAST_URL() { return self::get_env("OPEN_METEO_FORECAST_URL", "https://api.open-meteo.com/v1/forecast"); }
    public static function OPEN_METEO_TIMEOUT()      { return self::get_env("OPEN_METEO_TIMEOUT", "5"); }   // seconds
    // Where the patrol weather is shown for: Sarajevo
    public static function PATROL_CITY()      { return self::get_env("PATROL_CITY", "Sarajevo"); }
    public static function PATROL_LATITUDE()  { return self::get_env("PATROL_LATITUDE", "43.8563"); }
    public static function PATROL_LONGITUDE() { return self::get_env("PATROL_LONGITUDE", "18.4131"); }

    /* ---------- Authentication (JWT) ---------- */
    // JWT_SECRET signs every token: anybody who knows it can create a valid
    // token for any user. In your own config.php put a random string of at
    // least 32 characters, for example the output of
    //   php -r "echo bin2hex(random_bytes(32));"
    public static function JWT_SECRET() { return self::get_env("JWT_SECRET", "change-me-to-a-long-random-string-of-at-least-32-characters"); }
    // How long a token stays valid, in seconds. Without an expiry a stolen
    // token would work forever.
    public static function JWT_EXPIRATION() { return self::get_env("JWT_EXPIRATION", 60 * 60 * 8); }   // 8 hours (one shift)

    private static function get_env($name, $default)
    {
        $value = getenv($name);
        return ($value === false || $value === "") ? $default : $value;
    }
}
