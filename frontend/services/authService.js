/*
 * authService.js: the requests of the authentication endpoints.
 *
 * The services are the only files that know API paths. The page scripts call
 * AuthService.login(...), never RestClient or $.ajax - so when an endpoint
 * changes, only this file changes.
 */
const AuthService = {
  // POST /auth/login -> { user, token }. The page saves the token.
  login: function (credentials, onSuccess, onError) {
    RestClient.post('auth/login', credentials, onSuccess, onError);
  },

  // POST /auth/register -> the account waits for an admin to approve it
  register: function (officer, onSuccess, onError) {
    RestClient.post('auth/register', officer, onSuccess, onError);
  },

  // GET /auth/me -> the own account, fresh from the database
  getProfile: function (onSuccess, onError) {
    RestClient.get('auth/me', onSuccess, onError);
  },

  // PUT /auth/me -> change name, e-mail, rank or password
  updateProfile: function (changes, onSuccess, onError) {
    RestClient.put('auth/me', changes, onSuccess, onError);
  },

  // GET /auth/session -> who is logged in and until when
  getSession: function (onSuccess, onError) {
    RestClient.get('auth/session', onSuccess, onError);
  }
};
