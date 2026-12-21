/*
 * register-page.js: POST /auth/register.
 *
 * The account is created with role "user" and status "pending" - the server
 * decides both, whatever the form sends. The officer can log in once an
 * administrator approves the badge number (Officers page), so no token is
 * saved here.
 */
const RegisterPage = {
  init: function () {
    $('#register-form').off('submit').on('submit', function (event) {
      event.preventDefault();
      RegisterPage.register();
    });

    // The two passwords are compared in the browser: the backend only ever
    // sees one password, so this rule has to live here.
    $('#reg-confirm, #reg-password').off('input').on('input', function () {
      const mismatch = $('#reg-password').val() !== $('#reg-confirm').val();
      $('#reg-confirm')[0].setCustomValidity(mismatch ? 'Passwords do not match' : '');
      UI.clearFormError('#register-error');
    });
  },

  register: function () {
    const form = $('#register-form')[0];
    if (!form.checkValidity()) {
      $('#register-form').addClass('was-validated');
      return;
    }

    const officer = UI.formData('#register-form');
    delete officer.confirm;                 // only the frontend needs this field

    $('#register-submit').prop('disabled', true).text('Creating...');
    AuthService.register(officer, function (response) {
      $('#register-submit').prop('disabled', false).text('Create account');
      form.reset();
      $('#register-form').removeClass('was-validated');
      UI.clearFormError('#register-error');
      $('#register-success').text(response.message).removeClass('d-none');
      UI.toast('Account created. An administrator has to approve it.', 'success');
    }, function (message) {
      // e.g. "An officer with the e-mail '...' already exists."
      $('#register-submit').prop('disabled', false).text('Create account');
      UI.showFormError('#register-error', message);
    });
  }
};
