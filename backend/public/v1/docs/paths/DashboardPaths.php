<?php
use OpenApi\Attributes as OA;

/* Documentation of rest/routes/DashboardRoutes.php */
class DashboardPaths
{
    #[OA\Get(
        path: '/dashboard', tags: ['dashboard'], summary: 'All numbers of the dashboard in one request',
        description: 'Counted in SQL (COUNT, GROUP BY), so the frontend does not have to load hundreds of rows to show four numbers. The personal parts are counted for the officer in the token; pending_officers is only sent to an admin.',
        responses: [
            new OA\Response(response: 200, description: 'The dashboard of the signed-in officer', content: new OA\JsonContent(ref: '#/components/schemas/Dashboard')),
            new OA\Response(response: 401, description: 'Missing, invalid or expired token', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getDashboard() {}
}
