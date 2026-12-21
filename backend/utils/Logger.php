<?php
/*
 * Logger: writes the two log files in backend/logs/.
 *
 *   Logger::info()  -> logs/info.log   every request, logins, registrations,
 *                                      calls to the external API
 *   Logger::error() -> logs/error.log  unhandled exceptions, database errors,
 *                                      failed logins, rejected requests (401/403),
 *                                      failures of the external API
 *
 * Every line starts with the date and the time:
 *   [2026-12-13 10:15:04] INFO GET /tickets 200 user=2 role=user 14ms
 *
 * NEVER log a password, a password hash or a token. A log line says who did
 * what (user id, URL, status) and nothing more - log files are read by more
 * people than the database.
 */
class Logger
{
    private const FOLDER = __DIR__ . "/../logs";

    public static function info($message)
    {
        self::write("info.log", "INFO", $message);
    }

    public static function error($message)
    {
        self::write("error.log", "ERROR", $message);
    }

    private static function write($file, $level, $message)
    {
        if (!is_dir(self::FOLDER)) {
            @mkdir(self::FOLDER, 0775, true);
        }
        $line = "[" . date("Y-m-d H:i:s") . "] {$level} {$message}" . PHP_EOL;
        // LOCK_EX: two requests at the same time never write into the same line.
        // The @ keeps a log problem (full disk, no rights) from breaking the API.
        @file_put_contents(self::FOLDER . "/" . $file, $line, FILE_APPEND | LOCK_EX);
    }
}
