/*
 * auth.js: the token in the browser.
 *
 * The JWT is kept in localStorage, so a page reload does not log the officer
 * out (DevTools -> Application -> Local Storage). It is read from there by
 * rest-client.js and sent with every request.
 *
 * READING the token is not VERIFYING it: anybody can change the payload in
 * DevTools, but then the signature no longer matches JWT_SECRET and the
 * backend answers 401. The frontend uses the role only to decide what to SHOW;
 * the backend decides what is allowed (RoleMiddleware, check_owner).
 */
const Auth = {
  saveToken: function (token) {
    localStorage.setItem(Constants.TOKEN_KEY, token);
  },

  getToken: function () {
    return localStorage.getItem(Constants.TOKEN_KEY);
  },

  clear: function () {
    localStorage.removeItem(Constants.TOKEN_KEY);
  },

  // The officer from the middle part of the token, or null when there is no
  // token or it has expired. Base64Url has - and _ instead of + and /, and
  // TextDecoder keeps letters like c, s and z with diacritics readable.
  getUser: function () {
    const token = Auth.getToken();
    if (!token) return null;
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const payload = JSON.parse(new TextDecoder().decode(bytes));
      if (payload.exp && payload.exp * 1000 < Date.now()) {   // expired: do not even try
        Auth.clear();
        return null;
      }
      return payload.user;
    } catch (error) {
      Auth.clear();                                          // unreadable token
      return null;
    }
  },

  isLoggedIn: function () {
    return Auth.getUser() !== null;
  },

  isAdmin: function () {
    const user = Auth.getUser();
    return user !== null && user.role === Constants.ADMIN_ROLE;
  },

  fullName: function () {
    const user = Auth.getUser();
    return user ? user.first_name + ' ' + user.last_name : '';
  },

  logout: function () {
    Auth.clear();
    window.location.hash = '#/home';
  }
};
