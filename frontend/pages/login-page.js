/*
 * login-page.js: the first AJAX call of the application.
 *
 * POST /auth/login -> { user, token }. The token is saved in localStorage and
 * from then on rest-client.js sends it with every request. Nothing else is
 * stored: the role and the name are read from the token itself (auth.js).
 */
const LoginPage = {
  // The two test accounts of the database, for the demo
  TEST_ACCOUNTS: {
    admin:   { email: 'admin@spd.test',   password: 'admin123' },
    officer: { email: 'officer@spd.test', password: 'user123' }
  },

  init: function () {
    $('#login-form').off('submit').on('submit', function (event) {
      // Without this the browser would reload the page and put the password
      // into the address bar.
      event.preventDefault();
      LoginPage.login();
    });

    $('#login-form').off('input').on('input', function () {
      UI.clearFormError('#login-error');
    });

    $('[data-fill]').off('click').on('click', function () {
      const account = LoginPage.TEST_ACCOUNTS[$(this).data('fill')];
      $('#login-email').val(account.email);
      $('#login-password').val(account.password);
    });
  },

  login: function () {
    const form = $('#login-form')[0];
    if (!form.checkValidity()) {
      $('#login-form').addClass('was-validated');
      return;
    }
    $('#login-submit').prop('disabled', true).text('Logging in...');

    AuthService.login(UI.formData('#login-form'), function (response) {
      Auth.saveToken(response.token);
      $('#login-submit').prop('disabled', false).text('Log in');
      $('#login-form')[0].reset();
      UI.toast('Welcome back, ' + response.user.first_name + '.', 'success');
      window.location.hash = '#/dashboard';
    }, function (message) {
      // 401 (wrong password) and 403 (account not approved yet) both land
      // here: the message comes from the backend and is shown as it is.
      $('#login-submit').prop('disabled', false).text('Log in');
      UI.showFormError('#login-error', message);
    });
  }
};
