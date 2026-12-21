<?php
require_once __DIR__ . "/BaseService.php";
require_once __DIR__ . "/../dao/IncidentCitizenDao.php";
require_once __DIR__ . "/../dao/IncidentDao.php";
require_once __DIR__ . "/../dao/CitizenDao.php";

// Who was involved in an incident and how (victim, witness, suspect)
class IncidentCitizenService extends BaseService
{
    public const INVOLVEMENTS = ["victim", "witness", "suspect"];

    protected $entity_name = "Involvement record";
    private $incident_dao;
    private $citizen_dao;

    public function __construct()
    {
        parent::__construct(new IncidentCitizenDao());
        $this->incident_dao = new IncidentDao();
        $this->citizen_dao = new CitizenDao();
    }

    // GET /incidents/{id}/citizens
    public function get_by_incident($incident_id)
    {
        if ($this->incident_dao->get_by_id($incident_id) === null) {
            throw new NotFoundException("Incident not found.");
        }
        return $this->dao->get_by_incident($incident_id);
    }

    // GET /citizens/{id}/incidents
    public function get_by_citizen($citizen_id)
    {
        if ($this->citizen_dao->get_by_id($citizen_id) === null) {
            throw new NotFoundException("Citizen not found.");
        }
        return $this->dao->get_by_citizen($citizen_id);
    }

    /*
     * An involvement record belongs to its INCIDENT, so the incident decides
     * who may add, change or remove it: the officer who handles the case, or
     * an admin. This is ownership through the parent record.
     */
    public function add($link, $current_user = null)
    {
        $link = $this->normalize($link);
        $this->validate($link);                                        // 400: both must exist, case not closed
        $this->check_incident_owner($link["incident_id"], $current_user);   // 403: not your case
        $created = $this->dao->add($link);
        return $this->get_by_id($created["id"]);
    }

    public function update($link, $id, $current_user = null)
    {
        $existing = $this->get_by_id($id);                             // 404
        $this->check_incident_owner($existing["incident_id"], $current_user);
        return parent::update($link, $id);
    }

    public function delete($id, $current_user = null)
    {
        $existing = $this->get_by_id($id);
        $this->check_incident_owner($existing["incident_id"], $current_user);
        $this->dao->delete($id);
    }

    private function check_incident_owner($incident_id, $current_user)
    {
        if ($current_user === null || ($current_user["role"] ?? null) === Roles::ADMIN) {
            return;
        }
        $incident = $this->incident_dao->get_by_id($incident_id);
        if ($incident === null) {
            throw new ValidationException("Incident {$incident_id} does not exist.");
        }
        if ((int) ($incident["officer_id"] ?? 0) !== (int) $current_user["id"]) {
            throw new ForbiddenException("You can only change the people recorded in the incidents you handle.");
        }
    }

    protected function validate($link, $id = null)
    {
        Validator::required($link, ["incident_id", "citizen_id", "involvement"]);
        Validator::integer($link["incident_id"], "incident_id", 1);
        Validator::integer($link["citizen_id"], "citizen_id", 1);
        Validator::one_of($link["involvement"], "involvement", self::INVOLVEMENTS);

        $incident = $this->incident_dao->get_by_id($link["incident_id"]);
        if ($incident === null) {
            throw new ValidationException("Incident {$link["incident_id"]} does not exist.");
        }
        if ($incident["status"] === "closed" && $id === null) {
            throw new ValidationException("Incident {$incident["case_number"]} is closed; nobody can be added to it.");
        }
        if ($this->citizen_dao->get_by_id($link["citizen_id"]) === null) {
            throw new ValidationException("Citizen {$link["citizen_id"]} does not exist.");
        }
        // The same person only once per incident (also enforced by a UNIQUE key)
        $existing = $this->dao->get_link($link["incident_id"], $link["citizen_id"]);
        if ($existing && $existing["id"] != $id) {
            throw new ValidationException("This citizen is already recorded in incident {$incident["case_number"]}.");
        }
    }
}
