/* incidentService.js: every request about incidents (cases). */
const IncidentService = {
  getAll: function (onSuccess, onError) {
    RestClient.get('incidents', onSuccess, onError);
  },

  getByStatus: function (status, onSuccess, onError) {
    RestClient.get('incidents?status=' + encodeURIComponent(status), onSuccess, onError);
  },

  // GET /incidents/mine - the cases of the signed-in officer
  getMine: function (onSuccess, onError) {
    RestClient.get('incidents/mine', onSuccess, onError);
  },

  getById: function (id, onSuccess, onError) {
    RestClient.get('incidents/' + id, onSuccess, onError);
  },

  create: function (incident, onSuccess, onError) {
    RestClient.post('incidents', incident, onSuccess, onError);
  },

  update: function (id, incident, onSuccess, onError) {
    RestClient.put('incidents/' + id, incident, onSuccess, onError);
  },

  remove: function (id, onSuccess, onError) {
    RestClient.delete('incidents/' + id, onSuccess, onError);
  },

  // The people involved in one case (victim, witness, suspect)
  getCitizens: function (id, onSuccess, onError) {
    RestClient.get('incidents/' + id + '/citizens', onSuccess, onError);
  }
};
