/*
 * userService.js: the officer accounts. Every endpoint here is admin only;
 * for an officer the backend answers 403, which is why the Officers page is
 * not even in their menu.
 */
const UserService = {
  getAll: function (onSuccess, onError) {
    RestClient.get('users', onSuccess, onError);
  },

  // GET /users?status=pending - the accounts waiting for approval
  getByStatus: function (status, onSuccess, onError) {
    RestClient.get('users?status=' + encodeURIComponent(status), onSuccess, onError);
  },

  getById: function (id, onSuccess, onError) {
    RestClient.get('users/' + id, onSuccess, onError);
  },

  create: function (officer, onSuccess, onError) {
    RestClient.post('users', officer, onSuccess, onError);
  },

  update: function (id, officer, onSuccess, onError) {
    RestClient.put('users/' + id, officer, onSuccess, onError);
  },

  // Unlock a registered account: status pending -> active
  approve: function (id, onSuccess, onError) {
    RestClient.put('users/' + id + '/approve', null, onSuccess, onError);
  },

  remove: function (id, onSuccess, onError) {
    RestClient.delete('users/' + id, onSuccess, onError);
  },

  getTickets: function (id, onSuccess, onError) {
    RestClient.get('users/' + id + '/tickets', onSuccess, onError);
  },

  getIncidents: function (id, onSuccess, onError) {
    RestClient.get('users/' + id + '/incidents', onSuccess, onError);
  }
};
