(() => {
  const KNOWN_RESULTS = ['connected', 'denied', 'capReached', 'error'];
  const result = new URLSearchParams(location.search).get('result');
  const forwarded = KNOWN_RESULTS.includes(result) ? result : 'error';
  const appLink = `blackhorsecyclingapp://oauth/garmin?result=${forwarded}`;

  document.getElementById('open-app').href = appLink;
  location.replace(appLink);
})();
