/*
 * config.js: the few constants of the frontend.
 *
 * The address of the API is COMPUTED from the address of this page: the
 * backend folder lives next to the frontend folder, so
 *   http://localhost/police-department/frontend/  ->  .../police-department/backend/
 *   http://localhost:8000/frontend/               ->  http://localhost:8000/backend/
 * and after the deployment in Milestone 5 it is right as well, without
 * changing a line. No page script ever writes http://localhost/... itself.
 *
 * Frontend and backend must be served by the SAME server (XAMPP, or
 * php -S localhost:8000 server.php). Opening the frontend with the VS Code
 * Live Server (port 5500) is a different origin: the browser then blocks the
 * answers (CORS) and the Network tab shows status 0.
 */
const Constants = {
  API_BASE_URL: window.location.origin + window.location.pathname.replace(/frontend\/?.*$/, 'backend/'),
  TOKEN_KEY: 'spd_token',
  ADMIN_ROLE: 'admin',
  USER_ROLE: 'user'
};
