(() => {
  const APP_PACKAGES = {
    production: 'com.wojtas.blackhorsecyclingapp',
    staging: 'com.wojtas.blackhorsecyclingapp.staging',
    dev: 'com.wojtas.blackhorsecyclingapp.dev',
  };
  const STATE = /^(production|staging|dev)\.[A-Za-z0-9_-]{43}$/;
  const CODE = /^(?:[A-Za-z0-9\-._~!$'()*+,;=:@/?]|%[0-9A-Fa-f]{2}){1,2048}$/;

  function rawValues(search, name) {
    return search
      .replace(/^\?/, '')
      .split('&')
      .filter(pair => pair === name || pair.startsWith(`${name}=`))
      .map(pair => pair.slice(name.length + 1));
  }

  function appLink(search) {
    const states = rawValues(search, 'state');
    const codes = rawValues(search, 'code').filter(code => code !== '');
    const knownApp = states.length === 1 ? STATE.exec(states[0]) : null;
    const usableCodes =
      codes.length <= 1 && codes.every(code => CODE.test(code));

    if (!knownApp || !usableCodes) return null;

    const query = codes.length === 1 ? `code=${codes[0]}&` : '';
    const appPackage = APP_PACKAGES[knownApp[1]];

    return `intent://oauth/garmin?${query}state=${states[0]}#Intent;scheme=blackhorsecyclingapp;package=${appPackage};end`;
  }

  function show(title, message) {
    document.getElementById('title').textContent = title;
    document.getElementById('message').textContent = message;
  }

  const link = appLink(location.search);

  if (link === null) {
    show(
      'Nie rozpoznano logowania',
      'Wróć do aplikacji BH Cycling i połącz Garmin jeszcze raz.',
    );
  } else if (!/Android/i.test(navigator.userAgent)) {
    show(
      'Wróć do aplikacji',
      'Ta strona otworzyła się w przeglądarce zamiast w aplikacji BH Cycling. Wróć do aplikacji i połącz Garmin jeszcze raz.',
    );
  } else {
    show(
      'Wracasz do BH Cycling',
      'Jeśli aplikacja nie otworzyła się sama, naciśnij przycisk.',
    );
    document.getElementById('open-app').href = link;
    document.getElementById('open-app-row').hidden = false;
    location.replace(link);
  }
})();
