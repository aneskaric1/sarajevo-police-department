/*
 * router.js: the hash router of the single-page application.
 *
 * "index.html#/tickets" -> views/tickets.html is fetched ONCE, put into the
 * page and after that only shown or hidden. The page itself never reloads;
 * only the data inside it is replaced by the page scripts.
 *
 * Every view has a page object (pages/*-page.js) that is registered here.
 * Its init() runs EVERY TIME the view is opened, so the data is fresh: the
 * handlers inside init() are bound with .off().on(), otherwise one click
 * would send two or three requests after the second visit.
 *
 * The guards below only decide what is SHOWN. They are comfort, not security:
 * whoever types #/officers in the address bar as an officer still gets no
 * data, because the backend answers 403 (RoleMiddleware).
 */
const Router = (() => {
  // layout: where the view is shown. access: "public" | "auth" | "admin"
  const ROUTES = {
    home:       { title: 'Home',            layout: 'public', access: 'public' },
    login:      { title: 'Login',           layout: 'public', access: 'public' },
    register:   { title: 'Register',        layout: 'public', access: 'public' },
    dashboard:  { title: 'Dashboard',       layout: 'app',    access: 'auth' },
    incidents:  { title: 'Incidents',       layout: 'app',    access: 'auth' },
    tickets:    { title: 'Tickets',         layout: 'app',    access: 'auth' },
    citizens:   { title: 'Citizens',        layout: 'app',    access: 'auth' },
    vehicles:   { title: 'Vehicles',        layout: 'app',    access: 'auth' },
    profile:    { title: 'My profile',      layout: 'app',    access: 'auth' },
    violations: { title: 'Violation types', layout: 'app',    access: 'admin' },
    officers:   { title: 'Officers',        layout: 'app',    access: 'admin' },
    forbidden:  { title: 'No access',       layout: 'app',    access: 'auth' },
    notfound:   { title: 'Not found',       layout: 'public', access: 'public' }
  };

  const loaded = {};   // view name -> true after its HTML was fetched
  const pages = {};    // view name -> page object with init()

  // app.js registers one page object per view
  function register(name, page) {
    pages[name] = page;
  }

  function currentName() {
    return location.hash.replace(/^#\/?/, '').split('?')[0] || 'home';
  }

  async function loadView(name, container) {
    if (loaded[name]) return;
    const response = await fetch('views/' + name + '.html');
    if (!response.ok) throw new Error('View not found: ' + name);
    const section = document.createElement('section');
    section.dataset.view = name;
    section.innerHTML = await response.text();
    container.appendChild(section);
    loaded[name] = true;
  }

  async function render() {
    UI.closeModals();                     // a modal of the old view must not block the new one
    let name = currentName();
    if (!ROUTES[name]) name = 'notfound';
    let route = ROUTES[name];
    const user = Auth.getUser();          // null when there is no token or it expired

    if (route.access !== 'public' && !user) { location.hash = '#/login'; return; }
    if (route.access === 'admin' && user.role !== Constants.ADMIN_ROLE) {
      name = 'forbidden';
      route = ROUTES[name];
    }
    if (user && (name === 'login' || name === 'register')) { location.hash = '#/dashboard'; return; }

    UI.setRole(user ? user.role : 'guest');
    const isApp = route.layout === 'app';
    document.getElementById('public-layout').classList.toggle('d-none', isApp);
    document.getElementById('app-layout').classList.toggle('d-none', !isApp);
    if (isApp) {
      document.getElementById('role-badge').textContent = user.role === Constants.ADMIN_ROLE ? 'admin' : 'officer';
      document.getElementById('user-name').textContent = Auth.fullName() + ' (' + user.badge_number + ')';
      document.getElementById('page-title').textContent = route.title;
    }

    const container = document.getElementById(isApp ? 'app-view' : 'public-view');
    try {
      await loadView(name, container);
    } catch (error) {
      container.innerHTML = '<div class="container py-5"><div class="alert alert-danger">Could not load this page. Open the app through a web server (XAMPP or php -S), not by double-clicking index.html.</div></div>';
      return;
    }
    container.querySelectorAll(':scope > section').forEach(s => { s.hidden = s.dataset.view !== name; });
    document.title = route.title + ' | Sarajevo Police Department';
    document.querySelectorAll('[data-route]').forEach(a => {
      a.classList.toggle('active', a.dataset.route === name);
    });
    window.scrollTo(0, 0);

    // The data is loaded here, on every visit - not once when the HTML arrives
    if (pages[name] && typeof pages[name].init === 'function') {
      pages[name].init();
    }
  }

  function start() {
    window.addEventListener('hashchange', render);
    render();
  }

  return { start, register, current: currentName };
})();
