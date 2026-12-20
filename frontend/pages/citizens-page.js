/*
 * citizens-page.js: the Citizens view.
 * Shows the same five steps as the other pages, plus a server-side search and
 * the record of one person (vehicles, tickets, incidents).
 */
const CitizensPage = {
  citizens: [],
  editingId: null,
  deleteId: null,
  searchTimer: null,

  init: function () {
    $('#citizens-add').off('click').on('click', function () {
      CitizensPage.openCreate();
    });
    $('#form-citizens').off('submit').on('submit', function (event) {
      event.preventDefault();
      CitizensPage.save();
    });
    $('#citizens-delete-confirm').off('click').on('click', function () {
      CitizensPage.remove();
    });

    // The search asks the BACKEND (SQL LIKE), so it also finds people who are
    // not on the current page. We wait 300 ms after the last key, otherwise
    // every letter would send its own request (debounce).
    $('#citizens-search').off('input').on('input', function () {
      clearTimeout(CitizensPage.searchTimer);
      CitizensPage.searchTimer = setTimeout(CitizensPage.load, 300);
    });

    $('#table-citizens').off('click').on('click', 'button[data-action]', function () {
      const id = Number($(this).data('id'));
      const action = $(this).data('action');
      if (action === 'edit') CitizensPage.openEdit(id);
      if (action === 'delete') CitizensPage.askDelete(id);
      if (action === 'record') CitizensPage.openRecord(id);
    });

    CitizensPage.load();
  },

  load: function () {
    const text = String($('#citizens-search').val() || '').trim();
    $('#citizens-rows').html(UI.loadingRow(6));
    if (text.length >= 2) {
      CitizenService.search(text, CitizensPage.render);
    } else {
      CitizenService.getAll(CitizensPage.render);
    }
  },

  render: function (citizens) {
    CitizensPage.citizens = citizens;
    $('#citizens-count').text(citizens.length);
    if (citizens.length === 0) {
      $('#citizens-rows').html(UI.emptyRow(6, 'No citizen found.'));
      return;
    }
    $('#citizens-rows').html(citizens.map(CitizensPage.row).join(''));
  },

  row: function (citizen) {
    return '<tr>'
      + '<td>' + UI.escape(citizen.first_name + ' ' + citizen.last_name) + '</td>'
      + '<td>' + UI.escape(citizen.national_id) + '</td>'
      + '<td class="text-nowrap">' + UI.date(citizen.date_of_birth) + '</td>'
      + '<td>' + UI.escape(citizen.phone || '-') + '</td>'
      + '<td>' + UI.escape(citizen.address || '-') + '</td>'
      + '<td class="text-end text-nowrap">'
      + '<button class="btn btn-sm btn-outline-primary me-1" data-action="record" data-id="' + citizen.id
      + '" title="Record" aria-label="Show record"><i class="bi bi-folder2-open"></i></button>'
      + '<button class="btn btn-sm btn-outline-secondary me-1" data-action="edit" data-id="' + citizen.id
      + '" title="Edit" aria-label="Edit citizen"><i class="bi bi-pencil"></i></button>'
      // Deleting is admin only (RoleMiddleware on DELETE /citizens/{id})
      + (Auth.isAdmin() ? '<button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="' + citizen.id
        + '" title="Delete" aria-label="Delete citizen"><i class="bi bi-trash"></i></button>' : '')
      + '</td></tr>';
  },

  openCreate: function () {
    CitizensPage.editingId = null;
    $('#modal-citizens-title').text('Add a citizen');
    $('#form-citizens')[0].reset();
    $('#form-citizens').removeClass('was-validated');
    UI.clearFormError('#citizens-form-error');
    UI.modal('#modal-citizens').show();
  },

  openEdit: function (id) {
    const citizen = CitizensPage.citizens.find(function (c) { return Number(c.id) === id; });
    if (!citizen) return;
    CitizensPage.editingId = id;
    $('#modal-citizens-title').text(citizen.first_name + ' ' + citizen.last_name);
    $('#form-citizens').removeClass('was-validated');
    UI.clearFormError('#citizens-form-error');
    UI.fillForm('#form-citizens', {
      first_name: citizen.first_name,
      last_name: citizen.last_name,
      national_id: citizen.national_id,
      date_of_birth: citizen.date_of_birth,
      phone: citizen.phone || '',
      address: citizen.address || ''
    });
    UI.modal('#modal-citizens').show();
  },

  save: function () {
    const form = $('#form-citizens')[0];
    if (!form.checkValidity()) {
      $('#form-citizens').addClass('was-validated');
      return;
    }
    const citizen = UI.formData('#form-citizens');
    const done = function () {
      UI.hideModal('#modal-citizens');
      UI.toast(CitizensPage.editingId ? 'Citizen updated.' : 'Citizen added.', 'success');
      CitizensPage.load();
    };
    const failed = function (message) {
      UI.showFormError('#citizens-form-error', message);
    };

    if (CitizensPage.editingId) {
      CitizenService.update(CitizensPage.editingId, citizen, done, failed);
    } else {
      CitizenService.create(citizen, done, failed);
    }
  },

  askDelete: function (id) {
    const citizen = CitizensPage.citizens.find(function (c) { return Number(c.id) === id; });
    CitizensPage.deleteId = id;
    $('#citizens-delete-label').text(citizen ? citizen.first_name + ' ' + citizen.last_name : 'this citizen');
    UI.modal('#modal-delete-citizens').show();
  },

  remove: function () {
    CitizenService.remove(CitizensPage.deleteId, function () {
      UI.hideModal('#modal-delete-citizens');
      UI.toast('Citizen deleted.', 'success');
      CitizensPage.load();
    }, function (message) {
      UI.hideModal('#modal-delete-citizens');
      UI.toast(message, 'danger');      // e.g. "still has 2 vehicle(s)..."
    });
  },

  /*
   * The record of one person: three sub-resources of the API
   *   GET /citizens/{id}/vehicles, /tickets, /incidents
   */
  openRecord: function (id) {
    const citizen = CitizensPage.citizens.find(function (c) { return Number(c.id) === id; });
    $('#citizen-record-title').text('Record of ' + (citizen ? citizen.first_name + ' ' + citizen.last_name : 'this citizen'));
    const loading = '<li class="list-group-item text-secondary">Loading...</li>';
    $('#record-vehicles, #record-tickets, #record-incidents').html(loading);

    CitizenService.getVehicles(id, function (vehicles) {
      CitizensPage.fillList('#record-vehicles', vehicles, function (vehicle) {
        return UI.escape(vehicle.plate_number + ' - ' + vehicle.make + ' ' + vehicle.model)
          + (vehicle.status === 'stolen' ? ' <span class="badge text-bg-danger">Stolen</span>' : '');
      }, 'No vehicles.');
    });
    CitizenService.getTickets(id, function (tickets) {
      CitizensPage.fillList('#record-tickets', tickets, function (ticket) {
        return UI.escape(ticket.ticket_number + ' - ' + ticket.violation_name) + ' - ' + UI.money(ticket.fine_amount)
          + ' <span class="badge text-bg-secondary">' + UI.escape(ticket.status) + '</span>';
      }, 'No tickets.');
    });
    CitizenService.getIncidents(id, function (incidents) {
      CitizensPage.fillList('#record-incidents', incidents, function (incident) {
        return UI.escape(incident.case_number + ' - ' + incident.title)
          + ' <span class="badge text-bg-secondary">' + UI.escape(incident.involvement) + '</span>';
      }, 'No incident records.');
    });

    UI.modal('#modal-citizen-record').show();
  },

  fillList: function (selector, rows, textFunction, emptyText) {
    if (!rows || rows.length === 0) {
      $(selector).html('<li class="list-group-item text-secondary">' + emptyText + '</li>');
      return;
    }
    $(selector).html(rows.map(function (row) {
      return '<li class="list-group-item">' + textFunction(row) + '</li>';
    }).join(''));
  }
};
