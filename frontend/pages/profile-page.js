/*
 * profile-page.js: the account of the signed-in officer.
 *
 * The data is read with GET /auth/me (from the database), not from the token:
 * the token is a snapshot of the login moment and may be hours old.
 */
const ProfilePage = {
  init: function () {
    $('#form-profile').off('submit').on('submit', function (event) {
      event.preventDefault();
      ProfilePage.save();
    });
    ProfilePage.load();
    ProfilePage.loadSession();
  },

  load: function () {
    AuthService.getProfile(ProfilePage.render);
  },

  render: function (officer) {
    $('#profile-name').text(officer.first_name + ' ' + officer.last_name);
    $('#profile-rank').text(officer.officer_rank || 'Officer');
    $('#profile-role').text(officer.role === Constants.ADMIN_ROLE ? 'administrator' : 'officer');
    UI.fillForm('#form-profile', {
      first_name: officer.first_name,
      last_name: officer.last_name,
      email: officer.email,
      officer_rank: officer.officer_rank || ''
    });
    // After fillForm: it resets the form first, and the badge number field has
    // no name (it is disabled), so a reset would empty it again.
    $('#pf-badge').val(officer.badge_number);
  },

  // GET /auth/session: until when is the token valid
  loadSession: function () {
    AuthService.getSession(function (session) {
      $('#profile-session').text(UI.dateTime(session.expires_at));
    }, function () {
      $('#profile-session').text('unknown');
    });
  },

  save: function () {
    const form = $('#form-profile')[0];
    if (!form.checkValidity()) {
      $('#form-profile').addClass('was-validated');
      return;
    }
    // Disabled fields (badge number) are not serialized, and role and status
    // are not in this form at all - the backend removes them in any case.
    AuthService.updateProfile(UI.formData('#form-profile'), function (officer) {
      UI.clearFormError('#profile-form-error');
      $('#pf-password').val('');
      UI.toast('Profile saved.', 'success');
      ProfilePage.render(officer);
    }, function (message) {
      UI.showFormError('#profile-form-error', message);
    });
  }
};
