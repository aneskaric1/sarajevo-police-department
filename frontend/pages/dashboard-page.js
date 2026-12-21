/*
 * dashboard-page.js: the first page after the login.
 *
 * It sends exactly two requests:
 *   GET /dashboard  - all cards, both charts and both tables (counted in SQL)
 *   GET /weather    - the external API feature (Open-Meteo through our backend)
 *
 * The answer of /dashboard depends on the token: "My tickets this month" and
 * "My cases" are the work of the signed-in officer, and only an admin gets the
 * number of accounts waiting for approval.
 */
const DashboardPage = {
  charts: {},            // the Chart.js objects, so they can be replaced

  init: function () {
    DashboardPage.load();
    DashboardPage.loadWeather();
  },

  load: function () {
    DashboardService.get(DashboardPage.render);
  },

  render: function (dashboard) {
    const stats = dashboard.stats;
    $('#stat-open-incidents').text(stats.open_incidents);
    $('#stat-unpaid-tickets').text(stats.unpaid_tickets);
    $('#stat-active-officers').text(stats.active_officers);
    $('#stat-my-tickets').text(stats.my_tickets_month);

    // Only an admin gets this number, so only an admin sees the link text
    if (stats.pending_officers !== undefined) {
      $('#pending-officers-link').text('Accounts waiting for approval (' + stats.pending_officers + ')');
    }

    DashboardPage.renderRecent(dashboard.recent_incidents);
    DashboardPage.renderMyCases(dashboard.my_incidents);
    DashboardPage.renderCharts(dashboard);
  },

  renderRecent: function (incidents) {
    if (!incidents || incidents.length === 0) {
      $('#dashboard-recent').html(UI.emptyRow(5, 'No incidents yet.'));
      return;
    }
    const colours = { open: 'danger', investigating: 'warning', closed: 'success' };
    $('#dashboard-recent').html(incidents.map(function (incident) {
      return '<tr>'
        + '<td class="text-nowrap">' + UI.escape(incident.case_number) + '</td>'
        + '<td>' + UI.escape(incident.type) + '</td>'
        + '<td>' + UI.escape(incident.location) + '</td>'
        + '<td>' + UI.escape(incident.officer_badge || 'Unassigned') + '</td>'
        + '<td>' + UI.badge(incident.status, colours) + '</td>'
        + '</tr>';
    }).join(''));
  },

  renderMyCases: function (incidents) {
    $('#my-cases-count').text(incidents ? incidents.length : 0);
    if (!incidents || incidents.length === 0) {
      $('#dashboard-my-cases').html('<li class="list-group-item text-secondary">No case is assigned to you.</li>');
      return;
    }
    $('#dashboard-my-cases').html(incidents.slice(0, 5).map(function (incident) {
      return '<li class="list-group-item d-flex justify-content-between align-items-start gap-2">'
        + '<span><span class="d-block small text-secondary">' + UI.escape(incident.case_number) + '</span>'
        + UI.escape(incident.title) + '</span>'
        + UI.badge(incident.status, { open: 'danger', investigating: 'warning', closed: 'success' })
        + '</li>';
    }).join(''));
  },

  renderCharts: function (dashboard) {
    if (!window.Chart) return;            // the CDN is not reachable: the rest still works

    // init() runs on every visit of the view, so an old chart on the same
    // canvas has to be destroyed first - otherwise they pile up.
    Object.keys(DashboardPage.charts).forEach(function (key) {
      DashboardPage.charts[key].destroy();
    });

    DashboardPage.charts.tickets = new Chart(document.getElementById('chart-tickets'), {
      type: 'bar',
      data: {
        labels: dashboard.tickets_per_month.map(function (row) { return row.month; }),
        datasets: [{
          label: 'Tickets issued',
          data: dashboard.tickets_per_month.map(function (row) { return Number(row.total); }),
          backgroundColor: '#14213d',
          borderRadius: 3
        }]
      },
      options: {
        plugins: { legend: { display: false } },
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
      }
    });

    DashboardPage.charts.incidents = new Chart(document.getElementById('chart-incidents'), {
      type: 'doughnut',
      data: {
        labels: dashboard.incidents_by_type.map(function (row) { return row.type; }),
        datasets: [{
          data: dashboard.incidents_by_type.map(function (row) { return Number(row.total); }),
          backgroundColor: ['#14213d', '#f2b705', '#5b7aa6', '#b3392f', '#9aa5b5', '#2f6f4f', '#7a5b8f']
        }]
      },
      options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
    });
  },

  /*
   * The external API. If Open-Meteo is down our backend answers 503 and the
   * onError callback shows a warning IN THIS CARD only - the numbers, the
   * charts and the tables above keep working. That is what "the application
   * must keep working if the external API is unavailable" means.
   */
  loadWeather: function () {
    WeatherService.getPatrolWeather(3, function (weather) {
      const current = weather.current;
      const days = weather.days.map(function (day) {
        return '<div class="col text-center">'
          + '<div class="small text-secondary">' + UI.escape(new Date(day.date).toLocaleDateString('en-GB', { weekday: 'short' })) + '</div>'
          + '<i class="bi bi-' + UI.escape(day.icon) + ' fs-4"></i>'
          + '<div class="small">' + Math.round(day.temp_max) + '&deg; / ' + Math.round(day.temp_min) + '&deg;</div>'
          + '<div class="small text-secondary">' + UI.escape(day.precipitation_probability) + '%</div>'
          + '</div>';
      }).join('');

      $('#weather-card').html(
        '<div class="d-flex align-items-center gap-3">'
        + '<i class="bi bi-' + UI.escape(current.icon) + ' display-4"></i>'
        + '<div><div class="fs-2 fw-bold">' + Math.round(current.temperature) + ' &deg;C</div>'
        + '<div class="text-secondary">' + UI.escape(current.description)
        + ', wind ' + UI.escape(current.wind_speed) + ' km/h</div></div>'
        + '<div class="ms-auto text-end small text-secondary">' + UI.escape(weather.city) + '</div>'
        + '</div>'
        + '<div class="row mt-3">' + days + '</div>'
      );
    }, function (message) {
      $('#weather-card').html('<div class="alert alert-warning mb-0" role="alert">'
        + '<i class="bi bi-exclamation-triangle me-2"></i>' + UI.escape(message) + '</div>');
    });
  }
};
