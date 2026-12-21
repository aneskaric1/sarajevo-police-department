/* officers-page.js: the officer accounts (admin page). */
const OfficersPage = {
  officers: [],
  editingId: null,
  deleteId: null,

  init: function () {
    $('#officers-add').off('click').on('click', function () {
      OfficersPage.openCreate();
    });
    $('#officers-filter').off('change').on('change', function () {
      OfficersPage.load();
    });
    $('#form-officers').off('submit').on('submit', function (event) {
      event.preventDefault();
      OfficersPage.save();
    });
    $('#officers-delete-confirm').off('click').on('click', function () {
      OfficersPage.remove();
    });
    $('#table-officers').off('click').on('click', 'button[data-action]', function () {
      const id = Number($(this).data('id'));
      const action = $(this).data('action');
      if (action === 'edit') OfficersPage.openEdit(id);
      if (action === 'delete') OfficersPage.askDelete(id);
      if (action === 'approve') OfficersPage.approve(id);
    });

    OfficersPage.load();
  },

  load: function () {
    const status = $('#officers-filter').val();
    $('#officers-rows').html(UI.loadingRow(7));
    if (status) {
      UserService.getByStatus(status, OfficersPage.render);
    } else {
      UserService.getAll(OfficersPage.render);
    }
  },

  render: function (officers) {
    OfficersPage.officers = officers;
    $('#officers-count').text(officers.length);
    if (officers.length === 0) {
      $('#officers-rows').html(UI.emptyRow(7, 'No account for this filter.'));
      return;
    }
    $('#officers-rows').html(officers.map(OfficersPage.row).join(''));
  },

  row: function (officer) {
    const user = Auth.getUser();
    const isMe = user && Number(user.id) === Number(officer.id);
    let actions = '';
    // An account that registered itself has to be unlocked first
    if (officer.status === 'pending') {
      actions += '<button class="btn btn-sm btn-outline-success me-1" data-action="approve" data-id="' + officer.id
        + '" title="Approve" aria-label="Approve account"><i class="bi bi-check-lg"></i></button>';
    }
    actions += '<button class="btn btn-sm btn-outline-secondary me-1" data-action="edit" data-id="' + officer.id
      + '" title="Edit" aria-label="Edit account"><i class="bi bi-pencil"></i></button>';
    // The own account is not offered for deletion: the backend refuses it too
    if (!isMe) {
      actions += '<button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="' + officer.id
        + '" title="Delete" aria-label="Delete account"><i class="bi bi-trash"></i></button>';
    }

    return '<tr>'
      + '<td class="fw-semibold">' + UI.escape(officer.badge_number) + '</td>'
      + '<td>' + UI.escape(officer.first_name + ' ' + officer.last_name) + (isMe ? ' <span class="badge text-bg-dark">you</span>' : '') + '</td>'
      + '<td>' + UI.escape(officer.email) + '</td>'
      + '<td>' + UI.escape(officer.officer_rank || '-') + '</td>'
      + '<td>' + UI.badge(officer.role === 'admin' ? 'admin' : 'officer', { admin: 'dark', officer: 'secondary' }) + '</td>'
      + '<td>' + UI.badge(officer.status, { active: 'success', pending: 'warning' }) + '</td>'
      + '<td class="text-end text-nowrap">' + actions + '</td>'
      + '</tr>';
  },

  openCreate: function () {
    OfficersPage.editingId = null;
    $('#modal-officers-title').text('Add an officer account');
    $('#form-officers')[0].reset();
    $('#form-officers').removeClass('was-validated');
    UI.clearFormError('#officers-form-error');
    $('#officers-password').attr('required', true);
    $('#officers-password-help').text('At least 8 characters.');
    UI.modal('#modal-officers').show();
  },

  openEdit: function (id) {
    const officer = OfficersPage.officers.find(function (o) { return Number(o.id) === id; });
    if (!officer) return;
    OfficersPage.editingId = id;
    $('#modal-officers-title').text(officer.badge_number + ' - ' + officer.first_name + ' ' + officer.last_name);
    $('#form-officers').removeClass('was-validated');
    UI.clearFormError('#officers-form-error');
    // A new password is optional when editing: the API keeps the old hash
    $('#officers-password').removeAttr('required');
    $('#officers-password-help').text('Leave empty to keep the current password.');
    UI.fillForm('#form-officers', {
      badge_number: officer.badge_number,
      officer_rank: officer.officer_rank || '',
      first_name: officer.first_name,
      last_name: officer.last_name,
      email: officer.email,
      role: officer.role,
      status: officer.status
    });
    UI.modal('#modal-officers').show();
  },

  save: function () {
    const form = $('#form-officers')[0];
    if (!form.checkValidity()) {
      $('#form-officers').addClass('was-validated');
      return;
    }
    const officer = UI.formData('#form-officers');
    const done = function () {
      UI.hideModal('#modal-officers');
      UI.toast(OfficersPage.editingId ? 'Account updated.' : 'Account created.', 'success');
      OfficersPage.load();
    };
    const failed = function (message) {
      UI.showFormError('#officers-form-error', message);
    };

    if (OfficersPage.editingId) {
      UserService.update(OfficersPage.editingId, officer, done, failed);
    } else {
      UserService.create(officer, done, failed);
    }
  },

  approve: function (id) {
    UserService.approve(id, function (officer) {
      UI.toast('Account of ' + officer.badge_number + ' approved - the officer can log in now.', 'success');
      OfficersPage.load();
    });
  },

  askDelete: function (id) {
    const officer = OfficersPage.officers.find(function (o) { return Number(o.id) === id; });
    OfficersPage.deleteId = id;
    $('#officers-delete-label').text(officer ? officer.badge_number + ' - ' + officer.first_name + ' ' + officer.last_name : 'this account');
    UI.modal('#modal-delete-officers').show();
  },

  remove: function () {
    UserService.remove(OfficersPage.deleteId, function () {
      UI.hideModal('#modal-delete-officers');
      UI.toast('Account deleted.', 'success');
      OfficersPage.load();
    }, function (message) {
      UI.hideModal('#modal-delete-officers');
      UI.toast(message, 'danger');
    });
  }
};
