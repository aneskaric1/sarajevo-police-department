<?php
use OpenApi\Attributes as OA;

/* General information about the API and the shapes of the data (schemas).
   The client sends ...Input; the API answers with the full object (Input + what the server adds).
   Comments in these files use a single star on purpose: swagger-php turns doc comments into descriptions. */

#[OA\Info(
    title: 'Sarajevo Police Department API',
    description: 'REST API of the Sarajevo Police Department portal: officers, citizens, vehicles, violation types, tickets and incidents, plus patrol weather from Open-Meteo. IT 2001 Web Programming project.

**Logging in:** send POST /auth/login, copy the token from the answer, click **Authorize** at the top of this page and paste it WITHOUT the word Bearer. Swagger UI then sends it with every request. Endpoints with a lock need the token (401 without it); endpoints marked "Admins only" answer 403 for a regular officer.

Test accounts: admin@spd.test / admin123 (admin) and officer@spd.test / user123 (officer).',
    version: '1.1',
    contact: new OA\Contact(name: 'Anes Karic', email: 'anes.karic1@stu.ibu.edu.ba')
)]
#[OA\Server(url: API_BASE_URL, description: 'This server')]
/* The Authorize button. type http + scheme bearer means the header
   "Authorization: Bearer <token>" - the same header AuthMiddleware reads. */
#[OA\SecurityScheme(
    securityScheme: 'bearerAuth',
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
    description: 'Paste only the token from POST /auth/login, without the word Bearer.'
)]
/* Every endpoint needs the token, EXCEPT the ones that say security: []
   (POST /auth/register and POST /auth/login). */
#[OA\OpenApi(security: [['bearerAuth' => []]])]
#[OA\Tag(name: 'status', description: 'Health check of the API')]
#[OA\Tag(name: 'auth', description: 'Registration, login and the signed-in officer')]
#[OA\Tag(name: 'dashboard', description: 'The numbers of the dashboard, in one request')]
#[OA\Tag(name: 'users', description: 'Officers and administrators (admins only)')]
#[OA\Tag(name: 'citizens', description: 'People known to the department')]
#[OA\Tag(name: 'vehicles', description: 'Registered vehicles and their owners')]
#[OA\Tag(name: 'violation-types', description: 'Catalogue of violations with the standard fine')]
#[OA\Tag(name: 'tickets', description: 'Fines issued by officers')]
#[OA\Tag(name: 'incidents', description: 'Reported cases')]
#[OA\Tag(name: 'incident-citizens', description: 'Who was involved in an incident and how')]
#[OA\Tag(name: 'weather', description: 'External API: patrol weather from Open-Meteo')]
#[OA\Schema(
    schema: 'Error',
    properties: [
        new OA\Property(property: 'error', type: 'string', example: 'Field \'location\' is required.')
    ]
)]
#[OA\Schema(
    schema: 'Message',
    properties: [
        new OA\Property(property: 'message', type: 'string', example: 'Ticket deleted.')
    ]
)]
#[OA\Schema(
    schema: 'UserInput',
    description: 'password is required when creating, optional when updating (min 8 characters)',
    required: ['badge_number', 'first_name', 'last_name', 'email', 'password'],
    properties: [
        new OA\Property(property: 'badge_number', type: 'string', example: 'P-400'),
        new OA\Property(property: 'first_name', type: 'string', example: 'Lana'),
        new OA\Property(property: 'last_name', type: 'string', example: 'Hodzic'),
        new OA\Property(property: 'email', type: 'string', format: 'email', example: 'lana.hodzic@spd.test'),
        new OA\Property(property: 'password', type: 'string', format: 'password', example: 'secret123'),
        new OA\Property(property: 'officer_rank', type: 'string', example: 'Patrol Officer'),
        new OA\Property(property: 'role', type: 'string', enum: ['admin', 'user'], example: 'user'),
        new OA\Property(property: 'status', type: 'string', enum: ['active', 'pending'], example: 'pending')
    ]
)]
#[OA\Schema(
    schema: 'User',
    description: 'The password hash is never returned.',
    properties: [
        new OA\Property(property: 'id', type: 'integer', example: 2),
        new OA\Property(property: 'badge_number', type: 'string', example: 'P-214'),
        new OA\Property(property: 'first_name', type: 'string', example: 'Emir'),
        new OA\Property(property: 'last_name', type: 'string', example: 'Kovac'),
        new OA\Property(property: 'email', type: 'string', format: 'email', example: 'officer@spd.test'),
        new OA\Property(property: 'officer_rank', type: 'string', example: 'Patrol Officer'),
        new OA\Property(property: 'role', type: 'string', enum: ['admin', 'user'], example: 'user'),
        new OA\Property(property: 'status', type: 'string', enum: ['active', 'pending'], example: 'active'),
        new OA\Property(property: 'created_at', type: 'string', example: '2026-10-30 01:00:00')
    ]
)]
#[OA\Schema(
    schema: 'LoginInput',
    required: ['email', 'password'],
    properties: [
        new OA\Property(property: 'email', type: 'string', format: 'email', example: 'officer@spd.test'),
        new OA\Property(property: 'password', type: 'string', format: 'password', example: 'user123')
    ]
)]
#[OA\Schema(
    schema: 'LoginResponse',
    description: 'The token is signed with JWT_SECRET and is valid for JWT_EXPIRATION seconds.',
    properties: [
        new OA\Property(property: 'user', ref: '#/components/schemas/User'),
        new OA\Property(property: 'token', type: 'string', example: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...')
    ]
)]
#[OA\Schema(
    schema: 'RegisterResponse',
    description: 'A new account has role user and status pending: an administrator approves it before the first login.',
    properties: [
        new OA\Property(property: 'user', ref: '#/components/schemas/User'),
        new OA\Property(property: 'message', type: 'string', example: 'Your account was created. An administrator has to approve your badge number before you can log in.')
    ]
)]
#[OA\Schema(
    schema: 'Session',
    properties: [
        new OA\Property(property: 'user', ref: '#/components/schemas/User'),
        new OA\Property(property: 'expires_at', type: 'string', example: '2026-12-13 18:20:03'),
        new OA\Property(property: 'expires_in', type: 'integer', description: 'Seconds until the token expires', example: 28795)
    ]
)]
#[OA\Schema(
    schema: 'MonthCount',
    properties: [
        new OA\Property(property: 'month', type: 'string', example: '2026-10'),
        new OA\Property(property: 'total', type: 'integer', example: 7)
    ]
)]
#[OA\Schema(
    schema: 'Dashboard',
    description: 'The answer depends on who asks: my_tickets_month and my_incidents belong to the signed-in officer, pending_officers is only sent to an admin.',
    properties: [
        new OA\Property(property: 'stats', type: 'object', properties: [
            new OA\Property(property: 'open_incidents', type: 'integer', example: 3),
            new OA\Property(property: 'unpaid_tickets', type: 'integer', example: 4),
            new OA\Property(property: 'active_officers', type: 'integer', example: 5),
            new OA\Property(property: 'my_tickets_month', type: 'integer', example: 2),
            new OA\Property(property: 'pending_officers', type: 'integer', description: 'Admins only', example: 1)
        ]),
        new OA\Property(property: 'tickets_per_month', type: 'array', items: new OA\Items(ref: '#/components/schemas/MonthCount')),
        new OA\Property(property: 'incidents_by_type', type: 'array', items: new OA\Items(ref: '#/components/schemas/IncidentTypeCount')),
        new OA\Property(property: 'recent_incidents', type: 'array', items: new OA\Items(ref: '#/components/schemas/Incident')),
        new OA\Property(property: 'my_incidents', type: 'array', items: new OA\Items(ref: '#/components/schemas/Incident'))
    ]
)]
#[OA\Schema(
    schema: 'CitizenInput',
    required: ['first_name', 'last_name', 'national_id', 'date_of_birth'],
    properties: [
        new OA\Property(property: 'first_name', type: 'string', example: 'Mirza'),
        new OA\Property(property: 'last_name', type: 'string', example: 'Hodzic'),
        new OA\Property(property: 'national_id', type: 'string', example: '0505990170033'),
        new OA\Property(property: 'date_of_birth', type: 'string', format: 'date', example: '1990-05-05'),
        new OA\Property(property: 'phone', type: 'string', nullable: true, example: '061 555 909'),
        new OA\Property(property: 'address', type: 'string', nullable: true, example: 'Titova 10, Sarajevo')
    ]
)]
#[OA\Schema(
    schema: 'Citizen',
    allOf: [new OA\Schema(ref: '#/components/schemas/CitizenInput')],
    properties: [
        new OA\Property(property: 'id', type: 'integer', example: 1)
    ]
)]
#[OA\Schema(
    schema: 'VehicleInput',
    required: ['plate_number', 'make', 'model', 'citizen_id'],
    properties: [
        new OA\Property(property: 'plate_number', type: 'string', example: 'A99-K-111'),
        new OA\Property(property: 'make', type: 'string', example: 'Skoda'),
        new OA\Property(property: 'model', type: 'string', example: 'Fabia'),
        new OA\Property(property: 'colour', type: 'string', nullable: true, example: 'White'),
        new OA\Property(property: 'status', type: 'string', enum: ['registered', 'stolen'], example: 'registered'),
        new OA\Property(property: 'citizen_id', type: 'integer', example: 2)
    ]
)]
#[OA\Schema(
    schema: 'Vehicle',
    allOf: [new OA\Schema(ref: '#/components/schemas/VehicleInput')],
    properties: [
        new OA\Property(property: 'id', type: 'integer', example: 1),
        new OA\Property(property: 'owner_name', type: 'string', example: 'Lejla Hadzic')
    ]
)]
#[OA\Schema(
    schema: 'ViolationTypeInput',
    required: ['code', 'name', 'standard_fine'],
    properties: [
        new OA\Property(property: 'code', type: 'string', example: 'V-07'),
        new OA\Property(property: 'name', type: 'string', example: 'Driving without a licence'),
        new OA\Property(property: 'standard_fine', type: 'number', format: 'float', example: 200),
        new OA\Property(property: 'description', type: 'string', nullable: true, example: 'Driving without a valid driving licence')
    ]
)]
#[OA\Schema(
    schema: 'ViolationType',
    allOf: [new OA\Schema(ref: '#/components/schemas/ViolationTypeInput')],
    properties: [
        new OA\Property(property: 'id', type: 'integer', example: 1)
    ]
)]
#[OA\Schema(
    schema: 'TicketInput',
    description: 'ticket_number and status are set by the server. Without fine_amount the standard fine of the violation is used; without issued_at the current time. officer_id is taken from the token for an officer (a value sent here is ignored); only an admin may name another officer.',
    required: ['citizen_id', 'violation_type_id', 'location'],
    properties: [
        new OA\Property(property: 'citizen_id', type: 'integer', example: 1),
        new OA\Property(property: 'vehicle_id', type: 'integer', nullable: true, example: 1),
        new OA\Property(property: 'violation_type_id', type: 'integer', example: 1),
        new OA\Property(property: 'officer_id', type: 'integer', example: 2),
        new OA\Property(property: 'location', type: 'string', example: 'Zmaja od Bosne, Marijin Dvor'),
        new OA\Property(property: 'fine_amount', type: 'number', format: 'float', example: 80),
        new OA\Property(property: 'issued_at', type: 'string', example: '2026-11-21 10:30:00')
    ]
)]
#[OA\Schema(
    schema: 'Ticket',
    allOf: [new OA\Schema(ref: '#/components/schemas/TicketInput')],
    properties: [
        new OA\Property(property: 'id', type: 'integer', example: 1),
        new OA\Property(property: 'ticket_number', type: 'string', example: 'TCK-88231'),
        new OA\Property(property: 'status', type: 'string', enum: ['unpaid', 'paid', 'contested', 'cancelled'], example: 'unpaid'),
        new OA\Property(property: 'citizen_name', type: 'string', example: 'Adnan Mujic'),
        new OA\Property(property: 'plate_number', type: 'string', nullable: true, example: 'A12-K-345'),
        new OA\Property(property: 'violation_code', type: 'string', example: 'V-01'),
        new OA\Property(property: 'violation_name', type: 'string', example: 'Speeding'),
        new OA\Property(property: 'officer_badge', type: 'string', example: 'P-214'),
        new OA\Property(property: 'officer_name', type: 'string', example: 'Emir Kovac')
    ]
)]
#[OA\Schema(
    schema: 'IncidentInput',
    description: 'case_number is set by the server. An incident with status investigating needs an officer_id.',
    required: ['title', 'type', 'location'],
    properties: [
        new OA\Property(property: 'title', type: 'string', example: 'Bicycle stolen'),
        new OA\Property(property: 'type', type: 'string', enum: ['Theft', 'Traffic accident', 'Disturbance', 'Vandalism', 'Assault', 'Vehicle theft', 'Other'], example: 'Theft'),
        new OA\Property(property: 'location', type: 'string', example: 'Ferhadija 5'),
        new OA\Property(property: 'description', type: 'string', nullable: true, example: 'A bicycle was taken from the bike rack.'),
        new OA\Property(property: 'reported_at', type: 'string', example: '2026-11-21 13:00:00'),
        new OA\Property(property: 'status', type: 'string', enum: ['open', 'investigating', 'closed'], example: 'open'),
        new OA\Property(property: 'officer_id', type: 'integer', nullable: true, example: 2)
    ]
)]
#[OA\Schema(
    schema: 'Incident',
    allOf: [new OA\Schema(ref: '#/components/schemas/IncidentInput')],
    properties: [
        new OA\Property(property: 'id', type: 'integer', example: 1),
        new OA\Property(property: 'case_number', type: 'string', example: 'INC-2026-0412'),
        new OA\Property(property: 'officer_badge', type: 'string', nullable: true, example: 'P-214'),
        new OA\Property(property: 'officer_name', type: 'string', nullable: true, example: 'Emir Kovac')
    ]
)]
#[OA\Schema(
    schema: 'IncidentTypeCount',
    properties: [
        new OA\Property(property: 'type', type: 'string', example: 'Theft'),
        new OA\Property(property: 'total', type: 'integer', example: 3)
    ]
)]
#[OA\Schema(
    schema: 'IncidentCitizenInput',
    required: ['incident_id', 'citizen_id', 'involvement'],
    properties: [
        new OA\Property(property: 'incident_id', type: 'integer', example: 8),
        new OA\Property(property: 'citizen_id', type: 'integer', example: 1),
        new OA\Property(property: 'involvement', type: 'string', enum: ['victim', 'witness', 'suspect'], example: 'witness')
    ]
)]
#[OA\Schema(
    schema: 'IncidentCitizen',
    allOf: [new OA\Schema(ref: '#/components/schemas/IncidentCitizenInput')],
    properties: [
        new OA\Property(property: 'id', type: 'integer', example: 1)
    ]
)]
#[OA\Schema(
    schema: 'CitizenInIncident',
    description: 'An involvement record with the name of the citizen',
    allOf: [new OA\Schema(ref: '#/components/schemas/IncidentCitizen')],
    properties: [
        new OA\Property(property: 'first_name', type: 'string', example: 'Lejla'),
        new OA\Property(property: 'last_name', type: 'string', example: 'Hadzic'),
        new OA\Property(property: 'national_id', type: 'string', example: '1505985175034')
    ]
)]
#[OA\Schema(
    schema: 'IncidentOfCitizen',
    description: 'An involvement record with the incident it belongs to',
    allOf: [new OA\Schema(ref: '#/components/schemas/IncidentCitizen')],
    properties: [
        new OA\Property(property: 'case_number', type: 'string', example: 'INC-2026-0412'),
        new OA\Property(property: 'title', type: 'string', example: 'Phone stolen at the market'),
        new OA\Property(property: 'incident_status', type: 'string', example: 'investigating')
    ]
)]
#[OA\Schema(
    schema: 'WeatherDay',
    properties: [
        new OA\Property(property: 'date', type: 'string', format: 'date', example: '2026-11-22'),
        new OA\Property(property: 'temp_max', type: 'number', example: 8.5),
        new OA\Property(property: 'temp_min', type: 'number', example: 1.2),
        new OA\Property(property: 'precipitation_probability', type: 'integer', example: 70),
        new OA\Property(property: 'description', type: 'string', example: 'Light rain'),
        new OA\Property(property: 'icon', type: 'string', example: 'cloud-rain')
    ]
)]
#[OA\Schema(
    schema: 'Weather',
    properties: [
        new OA\Property(property: 'city', type: 'string', example: 'Sarajevo'),
        new OA\Property(property: 'current', type: 'object', properties: [
            new OA\Property(property: 'temperature', type: 'number', example: 7.4),
            new OA\Property(property: 'wind_speed', type: 'number', example: 12.1),
            new OA\Property(property: 'description', type: 'string', example: 'Light rain'),
            new OA\Property(property: 'icon', type: 'string', example: 'cloud-rain')
        ]),
        new OA\Property(property: 'days', type: 'array', items: new OA\Items(ref: '#/components/schemas/WeatherDay')),
        new OA\Property(property: 'source', type: 'string', example: 'Open-Meteo')
    ]
)]
class OpenApiSpec {}
