/*
 * ui.js: small helpers that every page uses - toasts, modals, form data,
 * escaping, dates and the search box above a table.
 * No AJAX here: that is rest-client.js.
 */
const UI = {
  // Bootstrap toast in the bottom right corner. type: success | danger | warning | dark
  toast: function (message, type) {
    const element = document.getElementById('app-toast');
    const body = document.getElementById('app-toast-body');
    if (!element || !body) return;
    body.textContent = message;
    element.className = 'toast align-items-center border-0 text-bg-' + (type || 'dark');
    if (window.bootstrap) bootstrap.Toast.getOrCreateInstance(element, { delay: 4000 }).show();
  },

  // The role is written on <body>; the CSS hides .admin-only for everybody else.
  // This is only comfort for the user: the backend answers 403 anyway.
  setRole: function (role) {
    document.body.dataset.role = role;
  },

  /*
   * Text that comes from the database is put into HTML, so it must never be
   * able to BE HTML: a citizen called <img onerror=...> would otherwise run
   * script in the browser of the next officer (cross-site scripting).
   */
  escape: function (value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  },

  // All named fields of a form as one object: { email: "...", password: "..." }
  // Empty fields are left out, so a PUT only sends what the user filled in.
  formData: function (selector) {
    const data = {};
    $(selector).serializeArray().forEach(function (field) {
      if (field.value !== '') data[field.name] = field.value;
    });
    return data;
  },

  // Fill a <form> from an object (for the edit modal)
  fillForm: function (selector, values) {
    const form = $(selector)[0];
    if (!form) return;
    form.reset();
    Object.keys(values || {}).forEach(function (name) {
      const field = form.elements[name];
      if (field && values[name] !== null && values[name] !== undefined) {
        field.value = values[name];
      }
    });
  },

  modal: function (selector) {
    return window.bootstrap ? bootstrap.Modal.getOrCreateInstance($(selector)[0]) : null;
  },

  hideModal: function (selector) {
    const modal = UI.modal(selector);
    if (modal) modal.hide();
  },

  /*
   * Close every open modal. The router calls this on every view change:
   * in a single-page app the page does not reload, so a modal that is open
   * when the user clicks a menu entry would stay - and its grey backdrop
   * would block the whole new view.
   */
  closeModals: function () {
    if (window.bootstrap) {
      $('.modal.show').each(function () {
        const instance = bootstrap.Modal.getInstance(this);
        if (instance) instance.hide();
      });
    }
    // If an animation was interrupted, the backdrop can stay behind
    $('.modal-backdrop').remove();
    $('body').removeClass('modal-open').css({ overflow: '', 'padding-right': '' });
  },

  // Error text under a form, e.g. the 400 message of the backend
  showFormError: function (selector, message) {
    $(selector).text(message).removeClass('d-none');
  },

  clearFormError: function (selector) {
    $(selector).text('').addClass('d-none');
  },

  // <option> list for a select, e.g. all citizens in the ticket form
  fillSelect: function (selector, rows, valueKey, textFunction, placeholder) {
    const options = rows.map(function (row) {
      return '<option value="' + UI.escape(row[valueKey]) + '">' + UI.escape(textFunction(row)) + '</option>';
    });
    if (placeholder) options.unshift('<option value="">' + UI.escape(placeholder) + '</option>');
    $(selector).html(options.join(''));
  },

  // "2026-10-21 10:20:00" -> "21 Oct 2026, 10:20"
  dateTime: function (value) {
    if (!value) return '';
    const date = new Date(String(value).replace(' ', 'T'));
    if (isNaN(date)) return UI.escape(value);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      + ', ' + date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  },

  date: function (value) {
    if (!value) return '';
    const date = new Date(String(value).replace(' ', 'T'));
    if (isNaN(date)) return UI.escape(value);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  },

  money: function (amount) {
    return amount === null || amount === undefined ? '' : 'KM ' + Number(amount).toFixed(2);
  },

  // Coloured badge for a status, e.g. "unpaid" -> red
  badge: function (status, colours) {
    const colour = (colours && colours[status]) || 'secondary';
    const label = String(status || '').charAt(0).toUpperCase() + String(status || '').slice(1);
    return '<span class="badge text-bg-' + colour + '">' + UI.escape(label) + '</span>';
  },

  // One row that says "nothing here yet" instead of an empty table
  emptyRow: function (columns, text) {
    return '<tr class="empty-state"><td colspan="' + columns + '" class="text-center text-secondary py-4">'
      + UI.escape(text) + '</td></tr>';
  },

  // A spinner row while the request is running
  loadingRow: function (columns) {
    return '<tr class="loading-row"><td colspan="' + columns + '" class="text-center text-secondary py-4">'
      + '<span class="spinner-border spinner-border-sm me-2"></span>Loading...</td></tr>';
  },

  /*
   * The search box above a table filters the rows that are ALREADY loaded,
   * in the browser: typing sends no request. Written once for every table
   * (the box carries data-table-search="#table-tickets").
   */
  handleTableSearch: function () {
    $(document).on('input', '[data-table-search]', function () {
      const text = $(this).val().toLowerCase();
      $($(this).data('table-search') + ' tbody tr').each(function () {
        if ($(this).hasClass('empty-state') || $(this).hasClass('loading-row')) return;
        $(this).toggle($(this).text().toLowerCase().indexOf(text) !== -1);
      });
    });
  }
};
