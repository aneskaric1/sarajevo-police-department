/*
 * dashboardService.js: the numbers of the dashboard.
 *
 * GET /dashboard answers with all cards and charts at once, instead of four
 * requests that would send hundreds of rows to show four numbers. What it
 * contains depends on the officer in the token (own tickets, and for an admin
 * the accounts waiting for approval).
 */
const DashboardService = {
  get: function (onSuccess, onError) {
    RestClient.get('dashboard', onSuccess, onError);
  }
};
