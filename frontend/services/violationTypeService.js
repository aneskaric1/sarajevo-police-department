/*
 * violationTypeService.js: the catalogue of violations.
 * Every officer may read it (the ticket form needs it); only an admin may
 * change it - the backend answers 403 for everybody else.
 */
const ViolationTypeService = {
  getAll: function (onSuccess, onError) {
    RestClient.get('violation-types', onSuccess, onError);
  },

  getById: function (id, onSuccess, onError) {
    RestClient.get('violation-types/' + id, onSuccess, onError);
  },

  create: function (violationType, onSuccess, onError) {
    RestClient.post('violation-types', violationType, onSuccess, onError);
  },

  update: function (id, violationType, onSuccess, onError) {
    RestClient.put('violation-types/' + id, violationType, onSuccess, onError);
  },

  remove: function (id, onSuccess, onError) {
    RestClient.delete('violation-types/' + id, onSuccess, onError);
  }
};
