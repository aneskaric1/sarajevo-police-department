/* ticketService.js: every request about tickets. */
const TicketService = {
  getAll: function (onSuccess, onError) {
    RestClient.get('tickets', onSuccess, onError);
  },

  // GET /tickets?status=unpaid - the backend filters in SQL, not the browser
  getByStatus: function (status, onSuccess, onError) {
    RestClient.get('tickets?status=' + encodeURIComponent(status), onSuccess, onError);
  },

  // GET /tickets/mine - the officer id comes from the token
  getMine: function (onSuccess, onError) {
    RestClient.get('tickets/mine', onSuccess, onError);
  },

  getById: function (id, onSuccess, onError) {
    RestClient.get('tickets/' + id, onSuccess, onError);
  },

  // The server adds ticket_number, issued_at, status and the officer from the token
  create: function (ticket, onSuccess, onError) {
    RestClient.post('tickets', ticket, onSuccess, onError);
  },

  update: function (id, ticket, onSuccess, onError) {
    RestClient.put('tickets/' + id, ticket, onSuccess, onError);
  },

  remove: function (id, onSuccess, onError) {
    RestClient.delete('tickets/' + id, onSuccess, onError);
  },

  // Actions have their own endpoints, so the rules stay in the service layer
  pay: function (id, onSuccess, onError) {
    RestClient.put('tickets/' + id + '/pay', null, onSuccess, onError);
  },

  cancel: function (id, onSuccess, onError) {
    RestClient.put('tickets/' + id + '/cancel', null, onSuccess, onError);
  }
};
