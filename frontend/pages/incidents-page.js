/*
 * incidents-page.js: the Incidents view and the people involved in a case.
 * Same five steps as every page: init - load - render - save - remove.
 */
const IncidentsPage = {
  incidents: [],
  editingId: null,
  deleteId: null,
  peopleIncidentId: null,       // the case whose people the second modal shows

  init: function () {
    $('#incidents-add').off('click').on('click', function () {
      IncidentsPage.openCreate();
    });
    $('#incidents-filter').off('change').on('change', function () {
      IncidentsPage.load();
    });
    $('#form-incidents').off('submit').on('submit', function (event) {
      event.preventDefault();
      IncidentsPage.save();
    });
    $('#incidents-delete-confirm').off('click').on('click', function () {
      IncidentsPage.remove();
    });
    $('#form-incident-people').off('submit').on('submit', function (event) {
      event.preventDefault();
      IncidentsPage.addPerson();
    });

    // Delegated events: the buttons are created later by render()
    $('#table-incidents').off('click').on('click', 'button[data-action]', function () {
      const id = Number($(this).data('id'));
      const action = $(this).data('action');
      if (action === 'edit') IncidentsPage.openEdit(id);
      if (action === 'delete') IncidentsPage.askDelete(id);
      if (action === 'people') IncidentsPage.openPeople(id);
    });
    $('#table-incident-people').off('click').on('click', 'button[data-action="remove-person"]', function () {
      IncidentsPage.removePerson(Number($(this).data('id')));
    });

    IncidentsPage.loadFormOptions();
    IncidentsPage.load();
  },

  load: function () {
    const filter = $('#incidents-filter').val();
    $('#incidents-rows').html(UI.loadingRow(8));
    if (filter === 'mine') {
      IncidentService.getMine(IncidentsPage.render);
    } else if (filter) {
      IncidentService.getByStatus(filter, IncidentsPage.render);
    } else {
      IncidentService.getAll(IncidentsPage.render);
    }
  },

  render: function (incidents) {
    IncidentsPage.incidents = incidents;
    $('#incidents-count').text(incidents.length);
    if (incidents.length === 0) {
      $('#incidents-rows').html(UI.emptyRow(8, 'No cases for this filter yet.'));
      return;
    }
    $('#incidents-rows').html(incidents.map(IncidentsPage.row).join(''));
  },

  row: function (incident) {
    const colours = { open: 'danger', investigating: 'warning', closed: 'success' };
    return '<tr>'
      + '<td class="text-nowrap">' + UI.escape(incident.case_number) + '</td>'
      + '<td>' + UI.escape(incident.title) + '</td>'
      + '<td>' + UI.escape(incident.type) + '</td>'
      + '<td>' + UI.escape(incident.location) + '</td>'
      + '<td class="text-nowrap">' + UI.dateTime(incident.reported_at) + '</td>'
      + '<td>' + UI.escape(incident.officer_badge || 'Unassigned') + '</td>'
      + '<td>' + UI.badge(incident.status, colours) + '</td>'
      + '<td class="text-end text-nowrap">' + IncidentsPage.actions(incident) + '</td>'
      + '</tr>';
  },

  // The same rule as check_owner() in IncidentService - comfort only, the
  // backend answers 403 for a case of a colleague.
  canChange: function (incident) {
    const user = Auth.getUser();
    return Auth.isAdmin() || (user && incident.officer_id && Number(incident.officer_id) === Number(user.id));
  },

  actions: function (incident) {
    let buttons = '<button class="btn btn-sm btn-outline-primary me-1" data-action="people" data-id="' + incident.id
      + '" title="People involved" aria-label="People involved"><i class="bi bi-people"></i></button>';
    if (IncidentsPage.canChange(incident)) {
      buttons += '<button class="btn btn-sm btn-outline-secondary me-1" data-action="edit" data-id="' + incident.id
        + '" title="Edit" aria-label="Edit incident"><i class="bi bi-pencil"></i></button>';
    }
    // Deleting a case is admin only (RoleMiddleware on the route)
    if (Auth.isAdmin()) {
      buttons += '<button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="' + incident.id
        + '" title="Delete" aria-label="Delete incident"><i class="bi bi-trash"></i></button>';
    }
    return buttons;
  },

  loadFormOptions: function () {
    CitizenService.getAll(function (citizens) {
      UI.fillSelect('#people-citizen', citizens, 'id', function (c) {
        return c.first_name + ' ' + c.last_name + ' (' + c.national_id + ')';
      }, 'Choose...');
    });
    if (Auth.isAdmin()) {
      UserService.getAll(function (officers) {
        UI.fillSelect('#incidents-officer', officers, 'id', function (o) {
          return o.badge_number + ' - ' + o.first_name + ' ' + o.last_name;
        }, 'Unassigned');
      });
    }
  },

  openCreate: function () {
    IncidentsPage.editingId = null;
    $('#modal-incidents-title').text('Report an incident');
    $('#form-incidents')[0].reset();
    $('#form-incidents').removeClass('was-validated');
    UI.clearFormError('#incidents-form-error');
    UI.modal('#modal-incidents').show();
  },

  openEdit: function (id) {
    const incident = IncidentsPage.incidents.find(function (i) { return Number(i.id) === id; });
    if (!incident) return;
    IncidentsPage.editingId = id;
    $('#modal-incidents-title').text('Case ' + incident.case_number);
    $('#form-incidents').removeClass('was-validated');
    UI.clearFormError('#incidents-form-error');
    UI.fillForm('#form-incidents', {
      title: incident.title,
      type: incident.type,
      location: incident.location,
      description: incident.description || '',
      reported_at: String(incident.reported_at || '').replace(' ', 'T').slice(0, 16),
      status: incident.status,
      officer_id: incident.officer_id || ''
    });
    UI.modal('#modal-incidents').show();
  },

  save: function () {
    const form = $('#form-incidents')[0];
    if (!form.checkValidity()) {
      $('#form-incidents').addClass('was-validated');
      return;
    }
    const incident = UI.formData('#form-incidents');
    const done = function () {
      UI.hideModal('#modal-incidents');
      UI.toast(IncidentsPage.editingId ? 'Incident updated.' : 'Incident reported.', 'success');
      IncidentsPage.load();
    };
    const failed = function (message) {
      UI.showFormError('#incidents-form-error', message);
    };

    if (IncidentsPage.editingId) {
      IncidentService.update(IncidentsPage.editingId, incident, done, failed);
    } else {
      IncidentService.create(incident, done, failed);
    }
  },

  askDelete: function (id) {
    const incident = IncidentsPage.incidents.find(function (i) { return Number(i.id) === id; });
    IncidentsPage.deleteId = id;
    $('#incidents-delete-label').text(incident ? 'case ' + incident.case_number : 'this case');
    UI.modal('#modal-delete-incidents').show();
  },

  remove: function () {
    IncidentService.remove(IncidentsPage.deleteId, function () {
      UI.hideModal('#modal-delete-incidents');
      UI.toast('Case deleted.', 'success');
      IncidentsPage.load();
    }, function (message) {
      UI.hideModal('#modal-delete-incidents');
      UI.toast(message, 'danger');
    });
  },

  /* ----- The people involved in one case (incident_citizens) ----- */

  openPeople: function (id) {
    const incident = IncidentsPage.incidents.find(function (i) { return Number(i.id) === id; });
    IncidentsPage.peopleIncidentId = id;
    $('#incident-people-title').text('People in ' + (incident ? incident.case_number : 'this case'));
    UI.clearFormError('#people-form-error');
    IncidentsPage.loadPeople();
    UI.modal('#modal-incident-people').show();
  },

  loadPeople: function () {
    $('#incident-people-rows').html(UI.loadingRow(4));
    IncidentService.getCitizens(IncidentsPage.peopleIncidentId, function (people) {
      if (people.length === 0) {
        $('#incident-people-rows').html(UI.emptyRow(4, 'Nobody is recorded in this case yet.'));
        return;
      }
      const colours = { victim: 'danger', witness: 'secondary', suspect: 'warning' };
      $('#incident-people-rows').html(people.map(function (person) {
        return '<tr>'
          + '<td>' + UI.escape(person.first_name + ' ' + person.last_name) + '</td>'
          + '<td>' + UI.escape(person.national_id) + '</td>'
          + '<td>' + UI.badge(person.involvement, colours) + '</td>'
          + '<td class="text-end"><button class="btn btn-sm btn-outline-danger" data-action="remove-person" data-id="'
          + person.id + '" aria-label="Remove person"><i class="bi bi-x-lg"></i></button></td>'
          + '</tr>';
      }).join(''));
    });
  },

  addPerson: function () {
    const form = $('#form-incident-people')[0];
    if (!form.checkValidity()) {
      $('#form-incident-people').addClass('was-validated');
      return;
    }
    const link = UI.formData('#form-incident-people');
    link.incident_id = IncidentsPage.peopleIncidentId;      // the case comes from the modal, not from a field
    IncidentCitizenService.create(link, function () {
      UI.clearFormError('#people-form-error');
      form.reset();
      UI.toast('Person added to the case.', 'success');
      IncidentsPage.loadPeople();
    }, function (message) {
      UI.showFormError('#people-form-error', message);
    });
  },

  removePerson: function (linkId) {
    IncidentCitizenService.remove(linkId, function () {
      UI.toast('Person removed from the case.', 'success');
      IncidentsPage.loadPeople();
    }, function (message) {
      UI.showFormError('#people-form-error', message);
    });
  }
};
