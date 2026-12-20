/*
 * rest-client.js: the ONLY place in the frontend that sends an AJAX request.
 *
 * Everything that every request needs is written here once:
 *   - the base URL of the API            (Constants.API_BASE_URL)
 *   - JSON in and JSON out               (contentType + JSON.stringify, dataType)
 *   - the token                          (Authorization: Bearer <token>)
 *   - the reaction to 401, 403 and "no answer"
 *
 * A request is ASYNCHRONOUS: $.ajax() returns at once and the function we pass
 * (the callback) runs later, when the answer arrives. That is why the data may
 * only be used INSIDE the callback - a render() on the next line would run
 * before the data is there.
 *
 * The page scripts never call $.ajax: they call a service
 * (services/*Service.js), and the service calls RestClient.
 */
const RestClient = {
  request: function (method, url, data, onSuccess, onError) {
    $.ajax({
      url: Constants.API_BASE_URL + url,
      type: method,
      contentType: 'application/json',                 // we SEND JSON ...
      dataType: 'json',                                // ... and expect JSON back
      // Without JSON.stringify jQuery would send name=value&name=value
      // and the backend would find no fields at all.
      data: data ? JSON.stringify(data) : undefined,
      beforeSend: function (xhr) {
        const token = Auth.getToken();
        // The header is called Authorization (not Authentication) and the
        // scheme is "Bearer " + token - exactly what AuthMiddleware reads.
        if (token) xhr.setRequestHeader('Authorization', 'Bearer ' + token);
      },
      success: function (response) {
        if (onSuccess) onSuccess(response);
      },
      error: function (xhr) {
        RestClient.handleError(xhr, url, onError);
      }
    });
  },

  get: function (url, onSuccess, onError) {
    RestClient.request('GET', url, null, onSuccess, onError);
  },
  post: function (url, data, onSuccess, onError) {
    RestClient.request('POST', url, data, onSuccess, onError);
  },
  put: function (url, data, onSuccess, onError) {
    RestClient.request('PUT', url, data, onSuccess, onError);
  },
  delete: function (url, onSuccess, onError) {
    RestClient.request('DELETE', url, null, onSuccess, onError);
  },

  /*
   * One answer for every status code, so no page has to repeat it.
   * jQuery calls error() for every status >= 400 and for "no answer" (0).
   */
  handleError: function (xhr, url, onError) {
    // The backend always answers {"error": "..."} - a message written for the user
    const message = (xhr.responseJSON && xhr.responseJSON.error)
      || 'Something went wrong. Please try again.';

    if (xhr.status === 0) {
      UI.toast('Cannot reach the server. Is the backend running?', 'danger');
      return;
    }

    // 401: the token is missing, changed or expired -> back to the login page.
    // The login form itself is the exception: there a 401 means "wrong
    // password", and the user is already on the login page.
    if (xhr.status === 401 && url.indexOf('auth/login') === -1) {
      Auth.clear();
      UI.toast('Your session has expired. Please log in again.', 'warning');
      window.location.hash = '#/login';
      return;
    }

    // 403: we know who you are and the answer is no (wrong role, or a record
    // of a colleague). This is the proof that hiding a button is not security:
    // the request was sent and the BACKEND refused it.
    if (xhr.status === 403) {
      if (onError) {
        onError(message);            // the page shows it where it belongs (e.g. under a form)
      } else {
        UI.toast(message, 'danger');
      }
      return;
    }

    // 400 and 404: the page decides what to do - usually show the message
    // next to the form; 503 is the external API being down.
    if (onError) {
      onError(message);
    } else {
      UI.toast(message, 'danger');
    }
  }
};
