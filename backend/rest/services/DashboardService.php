<?php
require_once __DIR__ . "/../dao/TicketDao.php";
require_once __DIR__ . "/../dao/IncidentDao.php";
require_once __DIR__ . "/../dao/UserDao.php";
require_once __DIR__ . "/../../utils/Roles.php";

/*
 * DashboardService: everything the dashboard shows, in ONE answer.
 *
 * The frontend could ask for the tickets, the incidents and the officers and
 * count them itself, but that would be four requests and would send hundreds
 * of rows just to show four numbers. Counting belongs in SQL (COUNT, GROUP BY),
 * so the DAOs count and this service only puts the numbers together.
 *
 * The answer DEPENDS ON WHO ASKS (the user comes from the token):
 * - every officer sees the department numbers and their own work,
 * - an admin also sees how many accounts are waiting for approval.
 */
class DashboardService
{
    private $ticket_dao;
    private $incident_dao;
    private $user_dao;

    public function __construct()
    {
        $this->ticket_dao = new TicketDao();
        $this->incident_dao = new IncidentDao();
        $this->user_dao = new UserDao();
    }

    public function get_for_user($current_user)
    {
        $first_of_month = date("Y-m-01 00:00:00");

        $dashboard = [
            "stats" => [
                "open_incidents"   => $this->incident_dao->count_by_status("open"),
                "unpaid_tickets"   => $this->ticket_dao->count_by_status("unpaid"),
                "active_officers"  => $this->user_dao->count_by_status("active"),
                // personal: only the tickets THIS officer issued this month
                "my_tickets_month" => $this->ticket_dao->count_by_officer_since($current_user["id"], $first_of_month),
            ],
            // Newest first from SQL; the chart reads them left to right, so turn them around
            "tickets_per_month" => array_reverse($this->ticket_dao->count_per_month(6)),
            "incidents_by_type" => $this->incident_dao->count_by_type(),
            "recent_incidents"  => $this->incident_dao->get_recent(5),
            "my_incidents"      => $this->incident_dao->get_by_officer($current_user["id"]),
        ];

        if (($current_user["role"] ?? null) === Roles::ADMIN) {
            $dashboard["stats"]["pending_officers"] = $this->user_dao->count_by_status("pending");
        }

        return $dashboard;
    }
}
