/*
 * weatherService.js: the external API feature (patrol weather).
 *
 * The browser never calls Open-Meteo: it calls OUR endpoint GET /weather, and
 * the backend calls Open-Meteo. That way the timeout, the checks and the error
 * handling are in one place, and the frontend has no third-party URL in it.
 * If Open-Meteo is down the answer is 503 and only the weather card shows a
 * warning - the rest of the dashboard keeps working.
 */
const WeatherService = {
  getPatrolWeather: function (days, onSuccess, onError) {
    RestClient.get('weather?days=' + encodeURIComponent(days || 3), onSuccess, onError);
  }
};
