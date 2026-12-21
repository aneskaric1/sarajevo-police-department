/* vehicles-page.js: the Vehicles view (init - load - render - save - remove). */
const VehiclesPage = {
  vehicles: [],
  editingId: null,
  deleteId: null,
  plateTimer: null,

  init: function () {
    $('#vehicles-add').off('click').on('click', function () {
      VehiclesPage.openCreate();
    });
    $('#vehicles-filter').off('change').on('change', function () {
      $('#vehicles-plate').val('');
      VehiclesPage.load();
    });
    // A plate check during a patrol: GET /vehicles?plate=... (debounced)
    $('#vehicles-plate').off('input').on('input', function () {
      clearTimeout(VehiclesPage.plateTimer);
      VehiclesPage.plateTimer = setTimeout(VehiclesPage.load, 300);
    });
    $('#form-vehicles').off('submit').on('submit', function (event) {
      event.preventDefault();
      VehiclesPage.save();
    });
    $('#vehicles-delete-confirm').off('click').on('click', function () {
      VehiclesPage.remove();
    });
    $('#table-vehicles').off('click').on('click', 'button[data-action]', function () {
      const id = Number($(this).data('id'));
      if ($(this).data('action') === 'edit') VehiclesPage.openEdit(id);
      if ($(this).data('action') === 'delete') VehiclesPage.askDelete(id);
    });

    VehiclesPage.loadFormOptions();
    VehiclesPage.load();
  },

  load: function () {
    const plate = String($('#vehicles-plate').val() || '').trim();
    $('#vehicles-rows').html(UI.loadingRow(7));
    if (plate.length >= 2) {
      // The API answers with one vehicle or 404; a 404 means "not registered"
      VehicleService.getByPlate(plate, function (vehicle) {
        VehiclesPage.render(vehicle ? [vehicle] : []);
      }, function () {
        VehiclesPage.render([]);
      });
    } else if ($('#vehicles-filter').val() === 'stolen') {
      VehicleService.getStolen(VehiclesPage.render);
    } else {
      VehicleService.getAll(VehiclesPage.render);
    }
  },

  render: function (vehicles) {
    VehiclesPage.vehicles = vehicles;
    $('#vehicles-count').text(vehicles.length);
    if (vehicles.length === 0) {
      $('#vehicles-rows').html(UI.emptyRow(7, 'No vehicle found.'));
      return;
    }
    $('#vehicles-rows').html(vehicles.map(VehiclesPage.row).join(''));
  },

  row: function (vehicle) {
    const colours = { registered: 'success', stolen: 'danger' };
    return '<tr>'
      + '<td class="fw-semibold">' + UI.escape(vehicle.plate_number) + '</td>'
      + '<td>' + UI.escape(vehicle.make) + '</td>'
      + '<td>' + UI.escape(vehicle.model) + '</td>'
      + '<td>' + UI.escape(vehicle.colour || '-') + '</td>'
      + '<td>' + UI.badge(vehicle.status, colours) + '</td>'
      + '<td>' + UI.escape(vehicle.owner_name || '-') + '</td>'
      + '<td class="text-end text-nowrap">'
      + '<button class="btn btn-sm btn-outline-secondary me-1" data-action="edit" data-id="' + vehicle.id
      + '" title="Edit" aria-label="Edit vehicle"><i class="bi bi-pencil"></i></button>'
      + (Auth.isAdmin() ? '<button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="' + vehicle.id
        + '" title="Delete" aria-label="Delete vehicle"><i class="bi bi-trash"></i></button>' : '')
      + '</td></tr>';
  },

  loadFormOptions: function () {
    CitizenService.getAll(function (citizens) {
      UI.fillSelect('#vehicles-owner', citizens, 'id', function (c) {
        return c.first_name + ' ' + c.last_name + ' (' + c.national_id + ')';
      }, 'Choose...');
    });
  },

  openCreate: function () {
    VehiclesPage.editingId = null;
    $('#modal-vehicles-title').text('Add a vehicle');
    $('#form-vehicles')[0].reset();
    $('#form-vehicles').removeClass('was-validated');
    UI.clearFormError('#vehicles-form-error');
    UI.modal('#modal-vehicles').show();
  },

  openEdit: function (id) {
    const vehicle = VehiclesPage.vehicles.find(function (v) { return Number(v.id) === id; });
    if (!vehicle) return;
    VehiclesPage.editingId = id;
    $('#modal-vehicles-title').text(vehicle.plate_number);
    $('#form-vehicles').removeClass('was-validated');
    UI.clearFormError('#vehicles-form-error');
    UI.fillForm('#form-vehicles', {
      plate_number: vehicle.plate_number,
      citizen_id: vehicle.citizen_id,
      make: vehicle.make,
      model: vehicle.model,
      colour: vehicle.colour || '',
      status: vehicle.status
    });
    UI.modal('#modal-vehicles').show();
  },

  save: function () {
    const form = $('#form-vehicles')[0];
    if (!form.checkValidity()) {
      $('#form-vehicles').addClass('was-validated');
      return;
    }
    const vehicle = UI.formData('#form-vehicles');
    const done = function () {
      UI.hideModal('#modal-vehicles');
      UI.toast(VehiclesPage.editingId ? 'Vehicle updated.' : 'Vehicle added.', 'success');
      VehiclesPage.load();
    };
    const failed = function (message) {
      UI.showFormError('#vehicles-form-error', message);
    };

    if (VehiclesPage.editingId) {
      VehicleService.update(VehiclesPage.editingId, vehicle, done, failed);
    } else {
      VehicleService.create(vehicle, done, failed);
    }
  },

  askDelete: function (id) {
    const vehicle = VehiclesPage.vehicles.find(function (v) { return Number(v.id) === id; });
    VehiclesPage.deleteId = id;
    $('#vehicles-delete-label').text(vehicle ? vehicle.plate_number : 'this vehicle');
    UI.modal('#modal-delete-vehicles').show();
  },

  remove: function () {
    VehicleService.remove(VehiclesPage.deleteId, function () {
      UI.hideModal('#modal-delete-vehicles');
      UI.toast('Vehicle deleted.', 'success');
      VehiclesPage.load();
    }, function (message) {
      UI.hideModal('#modal-delete-vehicles');
      UI.toast(message, 'danger');
    });
  }
};
