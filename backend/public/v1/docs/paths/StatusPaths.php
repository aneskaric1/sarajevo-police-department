<?php
use OpenApi\Attributes as OA;

/* Documentation of the health check in index.php */
class StatusPaths
{
    #[OA\Get(
        path: '/', tags: ['status'], summary: 'Is the backend running?',
        description: 'Public: the only route outside the protected group besides register and login. Useful after installing or deploying the project.',
        security: [],
        responses: [
            new OA\Response(response: 200, description: 'The API answers', content: new OA\JsonContent(properties: [
                new OA\Property(property: 'app', type: 'string', example: 'Sarajevo Police Department API'),
                new OA\Property(property: 'message', type: 'string', example: 'The backend is running.')
            ]))
        ]
    )]
    public function getStatus() {}
}
