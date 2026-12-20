/* citizenService.js: every request about citizens. */
const CitizenService = {
  getAll: function (onSuccess, onError) {
    RestClient.get('citizens', onSuccess, onError);
  },

  // GET /citizens?search=muj - the search runs as SQL LIKE in the backend
  search: function (text, onSuccess, onError) {
    RestClient.get('citizens?search=' + encodeURIComponent(text), onSuccess, onError);
  },

  getById: function (id, onSuccess, onError) {
    RestClient.get('citizens/' + id, onSuccess, onError);
  },

  create: function (citizen, onSuccess, onError) {
    RestClient.post('citizens', citizen, onSuccess, onError);
  },

  update: function (id, citizen, onSuccess, onError) {
    RestClient.put('citizens/' + id, citizen, onSuccess, onError);
  },

  // Admins only: the backend answers 403 for an officer
  remove: function (id, onSuccess, onError) {
    RestClient.delete('citizens/' + id, onSuccess, onError);
  },

  // Everything recorded about one person
  getVehicles: function (id, onSuccess, onError) {
    RestClient.get('citizens/' + id + '/vehicles', onSuccess, onError);
  },

  getTickets: function (id, onSuccess, onError) {
    RestClient.get('citizens/' + id + '/tickets', onSuccess, onError);
  },

  getIncidents: function (id, onSuccess, onError) {
    RestClient.get('citizens/' + id + '/incidents', onSuccess, onError);
  }
};
