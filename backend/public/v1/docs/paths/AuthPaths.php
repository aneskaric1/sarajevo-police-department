<?php
use OpenApi\Attributes as OA;

/* Documentation of rest/routes/AuthRoutes.php.
   security: [] marks the two endpoints that must work WITHOUT a token;
   everything else in this API uses the global bearerAuth of doc_setup.php. */
class AuthPaths
{
    #[OA\Post(
        path: '/auth/register', tags: ['auth'], summary: 'Register a new officer account',
        description: 'Creates the account with role "user" and status "pending". role and status sent by the client are ignored: an administrator approves the account with PUT /users/{id}/approve before the first login.',
        security: [],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/UserInput')),
        responses: [
            new OA\Response(response: 201, description: 'The account was created and waits for approval', content: new OA\JsonContent(ref: '#/components/schemas/RegisterResponse')),
            new OA\Response(response: 400, description: 'Invalid data, or the e-mail or badge number is already taken', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function postAuthRegister() {}

    #[OA\Post(
        path: '/auth/login', tags: ['auth'], summary: 'Log in and get a JWT',
        description: 'Copy the token from the answer, click Authorize at the top of this page and paste it without the word Bearer.',
        security: [],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/LoginInput')),
        responses: [
            new OA\Response(response: 200, description: 'The officer and the token', content: new OA\JsonContent(ref: '#/components/schemas/LoginResponse')),
            new OA\Response(response: 400, description: 'E-mail or password is missing', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 401, description: 'Invalid email or password (the same message for both)', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'The account still waits for the approval of an administrator', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function postAuthLogin() {}

    #[OA\Get(
        path: '/auth/me', tags: ['auth'], summary: 'The account of the signed-in officer',
        description: 'Read from the database, not from the token: the token is a snapshot of the login moment.',
        responses: [
            new OA\Response(response: 200, description: 'The own account', content: new OA\JsonContent(ref: '#/components/schemas/User')),
            new OA\Response(response: 401, description: 'Missing, invalid or expired token', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getAuthMe() {}

    #[OA\Put(
        path: '/auth/me', tags: ['auth'], summary: 'Change the own account',
        description: 'First name, last name, e-mail, rank and password. badge_number, role and status are removed by the server, so an officer cannot make themselves an admin here.',
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/UserInput')),
        responses: [
            new OA\Response(response: 200, description: 'The updated account', content: new OA\JsonContent(ref: '#/components/schemas/User')),
            new OA\Response(response: 400, description: 'Invalid data or an e-mail that is already taken', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 401, description: 'Missing, invalid or expired token', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function putAuthMe() {}

    #[OA\Get(
        path: '/auth/session', tags: ['auth'], summary: 'Who is logged in and how long the token is valid',
        responses: [
            new OA\Response(response: 200, description: 'The session', content: new OA\JsonContent(ref: '#/components/schemas/Session')),
            new OA\Response(response: 401, description: 'Missing, invalid or expired token', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getAuthSession() {}
}
