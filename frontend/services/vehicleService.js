/* vehicleService.js: every request about vehicles. */
const VehicleService = {
  getAll: function (onSuccess, onError) {
    RestClient.get('vehicles', onSuccess, onError);
  },

  getStolen: function (onSuccess, onError) {
    RestClient.get('vehicles?status=stolen', onSuccess, onError);
  },

  // GET /vehicles?plate=A12-K-345 - a plate check during a patrol
  getByPlate: function (plate, onSuccess, onError) {
    RestClient.get('vehicles?plate=' + encodeURIComponent(plate), onSuccess, onError);
  },

  getById: function (id, onSuccess, onError) {
    RestClient.get('vehicles/' + id, onSuccess, onError);
  },

  create: function (vehicle, onSuccess, onError) {
    RestClient.post('vehicles', vehicle, onSuccess, onError);
  },

  update: function (id, vehicle, onSuccess, onError) {
    RestClient.put('vehicles/' + id, vehicle, onSuccess, onError);
  },

  // Admins only
  remove: function (id, onSuccess, onError) {
    RestClient.delete('vehicles/' + id, onSuccess, onError);
  }
};
