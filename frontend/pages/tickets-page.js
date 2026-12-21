/*
 * tickets-page.js: the Tickets view.
 *
 * Every page object in pages/ follows the same five steps:
 *   init()    runs each time the view is opened (router.js): bind + load
 *   load()    ask a service for the data
 *   render()  turn the data into HTML - INSIDE the callback, never after it
 *   save()    POST or PUT, then load() again so the table shows the truth
 *   remove()  DELETE, then load() again
 *
 * It never calls $.ajax or RestClient itself: it asks TicketService.
 */
const TicketsPage = {
  tickets: [],
  editingId: null,         // null = the modal is creating, a number = editing
  deleteId: null,

  init: function () {
    // .off().on(): init() runs on every visit, and without .off() the same
    // click would send two or three requests after the second visit.
    $('#tickets-add').off('click').on('click', function () {
      TicketsPage.openCreate();
    });
    $('#tickets-filter').off('change').on('change', function () {
      TicketsPage.load();
    });
    $('#form-tickets').off('submit').on('submit', function (event) {
      event.preventDefault();                       // no page reload
      TicketsPage.save();
    });
    $('#tickets-delete-confirm').off('click').on('click', function () {
      TicketsPage.remove();
    });

    // The buttons of the rows do not exist yet when this runs: they are
    // created later by render(). So the click is caught on the table
    // (a delegated event) and the row id is read from data-id.
    $('#table-tickets').off('click').on('click', 'button[data-action]', function () {
      const id = Number($(this).data('id'));
      const action = $(this).data('action');
      if (action === 'edit') TicketsPage.openEdit(id);
      if (action === 'delete') TicketsPage.askDelete(id);
      if (action === 'pay') TicketsPage.pay(id);
      if (action === 'cancel') TicketsPage.cancelTicket(id);
    });

    TicketsPage.loadFormOptions();
    TicketsPage.load();
  },

  // GET /tickets, /tickets?status=... or /tickets/mine
  load: function () {
    const filter = $('#tickets-filter').val();
    $('#tickets-rows').html(UI.loadingRow(9));
    if (filter === 'mine') {
      TicketService.getMine(TicketsPage.render);
    } else if (filter) {
      TicketService.getByStatus(filter, TicketsPage.render);
    } else {
      TicketService.getAll(TicketsPage.render);
    }
  },

  // The data is only here, inside the callback
  render: function (tickets) {
    TicketsPage.tickets = tickets;
    $('#tickets-count').text(tickets.length);
    if (tickets.length === 0) {
      $('#tickets-rows').html(UI.emptyRow(9, 'No tickets for this filter yet.'));
      return;
    }
    $('#tickets-rows').html(tickets.map(TicketsPage.row).join(''));
  },

  row: function (ticket) {
    const colours = { unpaid: 'danger', paid: 'success', contested: 'warning', cancelled: 'secondary' };
    return '<tr>'
      + '<td>' + UI.escape(ticket.ticket_number) + '</td>'
      + '<td class="text-nowrap">' + UI.dateTime(ticket.issued_at) + '</td>'
      + '<td>' + UI.escape(ticket.citizen_name) + '</td>'
      + '<td>' + UI.escape(ticket.plate_number || '-') + '</td>'
      + '<td>' + UI.escape(ticket.violation_name) + '</td>'
      + '<td class="text-nowrap">' + UI.money(ticket.fine_amount) + '</td>'
      + '<td>' + UI.escape(ticket.officer_badge) + '</td>'
      + '<td>' + UI.badge(ticket.status, colours) + '</td>'
      + '<td class="text-end text-nowrap">' + TicketsPage.actions(ticket) + '</td>'
      + '</tr>';
  },

  /*
   * Which buttons a row gets. canChange() is the same rule as check_owner()
   * in the backend, but it is only COMFORT: it hides buttons that would
   * answer 403 anyway. Remove the class in DevTools and click - the request
   * is sent and the backend refuses it. The backend is the guard.
   */
  canChange: function (ticket) {
    const user = Auth.getUser();
    return Auth.isAdmin() || (user && Number(ticket.officer_id) === Number(user.id));
  },

  actions: function (ticket) {
    if (!TicketsPage.canChange(ticket)) {
      return '<span class="small text-secondary">Another officer</span>';
    }
    let buttons = '';
    if (ticket.status === 'unpaid' || ticket.status === 'contested') {
      buttons += '<button class="btn btn-sm btn-outline-success me-1" data-action="pay" data-id="' + ticket.id
        + '" title="Mark as paid" aria-label="Mark ticket as paid"><i class="bi bi-cash-coin"></i></button>';
      buttons += '<button class="btn btn-sm btn-outline-warning me-1" data-action="cancel" data-id="' + ticket.id
        + '" title="Cancel the ticket" aria-label="Cancel ticket"><i class="bi bi-x-circle"></i></button>';
    }
    buttons += '<button class="btn btn-sm btn-outline-secondary me-1" data-action="edit" data-id="' + ticket.id
      + '" title="Edit" aria-label="Edit ticket"><i class="bi bi-pencil"></i></button>';
    buttons += '<button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="' + ticket.id
      + '" title="Delete" aria-label="Delete ticket"><i class="bi bi-trash"></i></button>';
    return buttons;
  },

  // The selects of the form come from the API too - no hard-coded lists
  loadFormOptions: function () {
    CitizenService.getAll(function (citizens) {
      UI.fillSelect('#tickets-citizen', citizens, 'id', function (c) {
        return c.first_name + ' ' + c.last_name + ' (' + c.national_id + ')';
      }, 'Choose...');
    });
    VehicleService.getAll(function (vehicles) {
      UI.fillSelect('#tickets-vehicle', vehicles, 'id', function (v) {
        return v.plate_number + ' - ' + v.make + ' ' + v.model;
      }, 'No vehicle');
    });
    ViolationTypeService.getAll(function (violations) {
      UI.fillSelect('#tickets-violation', violations, 'id', function (v) {
        return v.code + ' - ' + v.name + ' (' + UI.money(v.standard_fine) + ')';
      }, 'Choose...');
    });
    if (Auth.isAdmin()) {
      UserService.getAll(function (officers) {
        UI.fillSelect('#tickets-officer', officers, 'id', function (o) {
          return o.badge_number + ' - ' + o.first_name + ' ' + o.last_name;
        }, 'Me');
      });
    }
  },

  openCreate: function () {
    TicketsPage.editingId = null;
    $('#modal-tickets-title').text('Issue a ticket');
    $('#form-tickets')[0].reset();
    $('#form-tickets').removeClass('was-validated');
    UI.clearFormError('#tickets-form-error');
    // A new ticket is always unpaid (the server decides), so the field is
    // disabled - a disabled field is not sent at all.
    $('#tickets-status').val('unpaid').prop('disabled', true);
    UI.modal('#modal-tickets').show();
  },

  openEdit: function (id) {
    const ticket = TicketsPage.tickets.find(function (t) { return Number(t.id) === id; });
    if (!ticket) return;
    TicketsPage.editingId = id;
    $('#modal-tickets-title').text('Ticket ' + ticket.ticket_number);
    $('#form-tickets').removeClass('was-validated');
    UI.clearFormError('#tickets-form-error');
    UI.fillForm('#form-tickets', {
      citizen_id: ticket.citizen_id,
      vehicle_id: ticket.vehicle_id || '',
      violation_type_id: ticket.violation_type_id,
      location: ticket.location,
      fine_amount: ticket.fine_amount,
      issued_at: String(ticket.issued_at || '').replace(' ', 'T').slice(0, 16),
      officer_id: ticket.officer_id,
      status: ticket.status
    });
    $('#tickets-status').prop('disabled', false);
    UI.modal('#modal-tickets').show();
  },

  // POST or PUT, depending on editingId
  save: function () {
    const form = $('#form-tickets')[0];
    if (!form.checkValidity()) {                    // HTML5 check in the browser ...
      $('#form-tickets').addClass('was-validated');  // ... the backend validates again
      return;
    }
    const ticket = UI.formData('#form-tickets');
    const done = function () {
      UI.hideModal('#modal-tickets');
      UI.toast(TicketsPage.editingId ? 'Ticket updated.' : 'Ticket issued.', 'success');
      TicketsPage.load();                            // the table shows what the API has
    };
    // The 400 message of the backend is shown in the form, not in a toast:
    // it belongs to the field the officer has to correct.
    const failed = function (message) {
      UI.showFormError('#tickets-form-error', message);
    };

    if (TicketsPage.editingId) {
      TicketService.update(TicketsPage.editingId, ticket, done, failed);
    } else {
      TicketService.create(ticket, done, failed);
    }
  },

  askDelete: function (id) {
    const ticket = TicketsPage.tickets.find(function (t) { return Number(t.id) === id; });
    TicketsPage.deleteId = id;
    $('#tickets-delete-label').text(ticket ? 'ticket ' + ticket.ticket_number : 'this ticket');
    UI.modal('#modal-delete-tickets').show();
  },

  remove: function () {
    TicketService.remove(TicketsPage.deleteId, function () {
      UI.hideModal('#modal-delete-tickets');
      UI.toast('Ticket deleted.', 'success');
      TicketsPage.load();
    }, function (message) {
      UI.hideModal('#modal-delete-tickets');
      UI.toast(message, 'danger');
    });
  },

  pay: function (id) {
    TicketService.pay(id, function () {
      UI.toast('Ticket marked as paid.', 'success');
      TicketsPage.load();
    });
  },

  cancelTicket: function (id) {
    TicketService.cancel(id, function () {
      UI.toast('Ticket cancelled.', 'success');
      TicketsPage.load();
    });
  }
};
