/*
 * app.js: the last script of index.html. It puts the application together.
 *
 * Each view gets its page object; router.js calls that object's init() every
 * time the view is opened, and init() loads the data from the API.
 *
 * The chain of one click, for the defense:
 *   click -> pages/*-page.js -> services/*Service.js -> utils/rest-client.js
 *         -> backend route -> middleware -> service -> DAO -> SQL
 *         -> JSON -> callback -> render()
 */

// The search box above a table filters the rows that are already loaded
UI.handleTableSearch();

// Logging out only throws the token away: a JWT is not stored on the server,
// so there is no "logout" endpoint to call.
document.getElementById('logout-link').addEventListener('click', function (event) {
  event.preventDefault();
  Auth.logout();
});

// view name (see ROUTES in router.js) -> page object
Router.register('login', LoginPage);
Router.register('register', RegisterPage);
Router.register('dashboard', DashboardPage);
Router.register('incidents', IncidentsPage);
Router.register('tickets', TicketsPage);
Router.register('citizens', CitizensPage);
Router.register('vehicles', VehiclesPage);
Router.register('violations', ViolationsPage);
Router.register('officers', OfficersPage);
Router.register('profile', ProfilePage);

Router.start();
