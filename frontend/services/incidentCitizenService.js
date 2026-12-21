/* incidentCitizenService.js: who was involved in an incident and how. */
const IncidentCitizenService = {
  create: function (link, onSuccess, onError) {
    RestClient.post('incident-citizens', link, onSuccess, onError);
  },

  update: function (id, link, onSuccess, onError) {
    RestClient.put('incident-citizens/' + id, link, onSuccess, onError);
  },

  remove: function (id, onSuccess, onError) {
    RestClient.delete('incident-citizens/' + id, onSuccess, onError);
  }
};
