/* violations-page.js: the catalogue of violations (admin page). */
const ViolationsPage = {
  violations: [],
  editingId: null,
  deleteId: null,

  init: function () {
    $('#violations-add').off('click').on('click', function () {
      ViolationsPage.openCreate();
    });
    $('#form-violations').off('submit').on('submit', function (event) {
      event.preventDefault();
      ViolationsPage.save();
    });
    $('#violations-delete-confirm').off('click').on('click', function () {
      ViolationsPage.remove();
    });
    $('#table-violations').off('click').on('click', 'button[data-action]', function () {
      const id = Number($(this).data('id'));
      if ($(this).data('action') === 'edit') ViolationsPage.openEdit(id);
      if ($(this).data('action') === 'delete') ViolationsPage.askDelete(id);
    });

    ViolationsPage.load();
  },

  load: function () {
    $('#violations-rows').html(UI.loadingRow(5));
    ViolationTypeService.getAll(ViolationsPage.render);
  },

  render: function (violations) {
    ViolationsPage.violations = violations;
    $('#violations-count').text(violations.length);
    if (violations.length === 0) {
      $('#violations-rows').html(UI.emptyRow(5, 'The catalogue is empty.'));
      return;
    }
    $('#violations-rows').html(violations.map(ViolationsPage.row).join(''));
  },

  row: function (violation) {
    return '<tr>'
      + '<td class="fw-semibold">' + UI.escape(violation.code) + '</td>'
      + '<td>' + UI.escape(violation.name) + '</td>'
      + '<td class="text-nowrap">' + UI.money(violation.standard_fine) + '</td>'
      + '<td class="small text-secondary">' + UI.escape(violation.description || '-') + '</td>'
      + '<td class="text-end text-nowrap">'
      + '<button class="btn btn-sm btn-outline-secondary me-1" data-action="edit" data-id="' + violation.id
      + '" title="Edit" aria-label="Edit violation type"><i class="bi bi-pencil"></i></button>'
      + '<button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="' + violation.id
      + '" title="Delete" aria-label="Delete violation type"><i class="bi bi-trash"></i></button>'
      + '</td></tr>';
  },

  openCreate: function () {
    ViolationsPage.editingId = null;
    $('#modal-violations-title').text('Add a violation type');
    $('#form-violations')[0].reset();
    $('#form-violations').removeClass('was-validated');
    UI.clearFormError('#violations-form-error');
    UI.modal('#modal-violations').show();
  },

  openEdit: function (id) {
    const violation = ViolationsPage.violations.find(function (v) { return Number(v.id) === id; });
    if (!violation) return;
    ViolationsPage.editingId = id;
    $('#modal-violations-title').text(violation.code + ' - ' + violation.name);
    $('#form-violations').removeClass('was-validated');
    UI.clearFormError('#violations-form-error');
    UI.fillForm('#form-violations', {
      code: violation.code,
      name: violation.name,
      standard_fine: violation.standard_fine,
      description: violation.description || ''
    });
    UI.modal('#modal-violations').show();
  },

  save: function () {
    const form = $('#form-violations')[0];
    if (!form.checkValidity()) {
      $('#form-violations').addClass('was-validated');
      return;
    }
    const violation = UI.formData('#form-violations');
    const done = function () {
      UI.hideModal('#modal-violations');
      UI.toast(ViolationsPage.editingId ? 'Violation type updated.' : 'Violation type added.', 'success');
      ViolationsPage.load();
    };
    const failed = function (message) {
      UI.showFormError('#violations-form-error', message);
    };

    if (ViolationsPage.editingId) {
      ViolationTypeService.update(ViolationsPage.editingId, violation, done, failed);
    } else {
      ViolationTypeService.create(violation, done, failed);
    }
  },

  askDelete: function (id) {
    ViolationsPage.deleteId = id;
    UI.modal('#modal-delete-violations').show();
  },

  remove: function () {
    ViolationTypeService.remove(ViolationsPage.deleteId, function () {
      UI.hideModal('#modal-delete-violations');
      UI.toast('Violation type deleted.', 'success');
      ViolationsPage.load();
    }, function (message) {
      UI.hideModal('#modal-delete-violations');
      UI.toast(message, 'danger');
    });
  }
};
