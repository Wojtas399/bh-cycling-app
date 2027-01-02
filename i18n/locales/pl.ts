const pl = {
  common: {
    back: 'Wstecz',
    goBack: 'Wróć',
    close: 'Zamknij',
    showPassword: 'Pokaż hasło',
    hidePassword: 'Ukryj hasło',
    untitled: {
      workout: 'Trening',
      activity: 'Aktywność',
      race: 'Wyścig',
    },
    withheldActivity: {
      title: {
        strava: 'Aktywność ze Stravy',
        garminConnect: 'Aktywność z Garmin Connect',
        other: 'Aktywność z innego serwisu',
      },
      noData: 'Intervals.icu nie udostępnia danych',
      showHelp: 'Jak odzyskać dane',
      sheet: {
        why: 'Serwis, z którego pochodzi ta aktywność, nie pozwala Intervals.icu udostępniać jej danych innym aplikacjom, także BH Cycling.',
        openOnStrava: 'Zobacz na Stravie',
        stepsTitle: 'Jak odzyskać dane',
        downloadStep:
          'Pobierz oryginalny plik aktywności z tego serwisu (w Garmin Connect: ⚙ → Eksportuj oryginał).',
        uploadStep:
          'Wgraj go w Intervals.icu. BH Cycling pokaże wtedy pełne dane aktywności.',
        openIntervals: 'Otwórz Intervals.icu',
        connectGarminWhy:
          'Połącz Garmin, a kolejne aktywności z Garmin Connect zobaczysz w całości. Tej aktywności Garmin już nie prześle, więc odzyskasz ją tylko z pliku.',
        connectGarmin: 'Połącz Garmin',
      },
    },
    retry: 'Spróbuj ponownie',
    compliance: {
      caption: 'zgodność z planem',
      label: 'zgodność z planem {{compliance}}',
    },
  },
  landscapeView: {
    open: 'Pokaż wykres w poziomie',
  },
  renderError: {
    title: 'Coś poszło nie tak',
    body: 'Nie udało się wyświetlić tego ekranu.',
    retry: 'Spróbuj ponownie',
  },
  validation: {
    emailRequired: 'Podaj adres e-mail.',
    emailInvalid: 'Podaj prawidłowy adres e-mail.',
    passwordRequired: 'Podaj hasło.',
    passwordTooShort:
      'Hasło musi mieć co najmniej {{minPasswordLength}} znaków.',
    passwordsMismatch: 'Hasła nie są zgodne.',
  },
  signUp: {
    title: 'Utwórz konto',
    subtitle: 'Zarejestruj się, aby zacząć',
    email: 'E-mail',
    password: 'Hasło',
    confirmPassword: 'Potwierdź hasło',
    signUpButton: 'Zarejestruj się',
    or: 'lub',
    signUpWithGoogle: 'Zarejestruj się przez Google',
    hasAccount: 'Masz już konto? Zaloguj się',
    errors: {
      emailAlreadyInUse: 'Ten adres e-mail jest już zajęty.',
      invalidEmail: 'Podaj prawidłowy adres e-mail.',
      weakPassword: 'Hasło jest za słabe.',
      networkFailed: 'Brak połączenia z internetem.',
      generic: 'Wystąpił błąd. Spróbuj ponownie.',
      googleFailed: 'Rejestracja przez Google nie powiodła się.',
    },
    validation: {
      confirmPasswordRequired: 'Potwierdź hasło.',
    },
  },
  signIn: {
    title: 'Zaloguj się',
    email: 'E-mail',
    password: 'Hasło',
    forgotPassword: 'Zapomniałeś hasła?',
    signInButton: 'Zaloguj się',
    or: 'lub',
    signInWithGoogle: 'Zaloguj się przez Google',
    noAccount: 'Nie masz konta? Zarejestruj się',
    errors: {
      invalidCredential: 'Nieprawidłowy e-mail lub hasło.',
      invalidEmail: 'Podaj prawidłowy adres e-mail.',
      tooManyRequests: 'Za dużo prób logowania. Spróbuj ponownie później.',
      networkFailed: 'Brak połączenia z internetem.',
      generic: 'Wystąpił błąd. Spróbuj ponownie.',
      googleFailed: 'Logowanie przez Google nie powiodło się.',
    },
  },
  verifyEmail: {
    title: 'Zweryfikuj adres e-mail',
    subtitle:
      'Wysłaliśmy wiadomość na adres {{email}}. Kliknij link w e-mailu, aby zweryfikować swoje konto.',
    verifiedButton: 'Już zweryfikowałem',
    resendButton: 'Wyślij ponownie ({{seconds}}s)',
    signOut: 'Wyloguj się',
    errors: {
      notVerified: 'Adres e-mail nie został jeszcze zweryfikowany.',
      networkFailed: 'Brak połączenia z internetem.',
      generic: 'Wystąpił błąd. Spróbuj ponownie.',
    },
  },
  confirmPassword: {
    title: 'To konto ma też hasło',
    subtitle:
      'Do konta {{email}} można zalogować się przez Google albo hasłem. Czy to Ty je ustawiłeś?',
    mineButton: 'Tak, to moje hasło',
    notMineButton: 'Nie, to nie ja',
    confirmTitle: 'Usunąć to hasło?',
    confirmBody:
      'Ktoś inny mógł założyć konto na Twój adres. Usuniemy hasło, wylogujemy wszystkie urządzenia i odłączymy Intervals.icu. Konto, ustawienia i dane z Garmin zostaną. Potem zaloguj się przez Google, połącz Intervals.icu i ponownie potwierdź zgodę na dane o zdrowiu.',
    confirmButton: 'Usuń hasło',
    cancelButton: 'Anuluj',
    passwordRemoved: 'Hasło usunięte. Zaloguj się ponownie przez Google.',
    signInAgainFirst:
      'Zaloguj się ponownie przez Google i odpowiedz jeszcze raz.',
    signOut: 'Wyloguj się',
    error: 'Wystąpił błąd. Spróbuj ponownie.',
  },
  forgotPassword: {
    title: 'Zapomniałeś hasła',
    subtitle:
      'Wpisz swój adres e-mail, a wyślemy Ci instrukcje resetowania hasła.',
    email: 'E-mail',
    sendButton: 'Wyślij link resetujący',
    rememberPassword: 'Pamiętasz hasło? Zaloguj się',
    success: {
      title: 'Sprawdź skrzynkę',
      subtitle: 'Link do resetowania hasła został wysłany na adres {{email}}.',
      backToSignIn: 'Wróć do logowania',
      resendButton: 'Wyślij ponownie',
    },
    errors: {
      invalidEmail: 'Podaj prawidłowy adres e-mail.',
      userNotFound: 'Nie znaleziono konta z tym adresem e-mail.',
      tooManyRequests: 'Za dużo prób. Spróbuj ponownie później.',
      networkFailed: 'Brak połączenia z internetem.',
      generic: 'Wystąpił błąd. Spróbuj ponownie.',
    },
  },
  tabs: {
    home: 'Główna',
    calendar: 'Kalendarz',
    settings: 'Ustawienia',
  },
  settings: {
    title: 'Ustawienia',
    account: {
      title: 'Konto',
      email: 'E-mail',
      signInMethod: 'Sposób logowania',
      signInMethods: {
        email: 'E-mail',
        google: 'Google',
        emailAndGoogle: 'E-mail i Google',
      },
      changePassword: 'Zmień hasło',
      deleteAccount: 'Usuń konto',
    },
    integrations: {
      title: 'Integracje',
    },
    features: {
      title: 'Funkcje',
      needsIntervals: 'Wymaga połączenia z Intervals.icu',
      wellness: {
        label: 'Wellness',
        description: 'Sen, HRV, tętno spoczynkowe i Readiness z Intervals.icu',
        saveError:
          'Nie udało się zapisać ustawienia Wellness. Spróbuj ponownie.',
      },
      weight: {
        label: 'Waga',
        description:
          'Ostatni pomiar i zmiany wagi z Intervals.icu. Możesz też dodać własny pomiar.',
        saveError: 'Nie udało się zapisać ustawienia Wagi. Spróbuj ponownie.',
      },
    },
    about: {
      title: 'O aplikacji',
      version: 'Wersja',
      update: 'Aktualizacja {{id}} · {{date}}',
      privacyPolicy: 'Polityka prywatności',
      termsOfService: 'Regulamin',
    },
    logout: {
      label: 'Wyloguj się',
      confirmTitle: 'Wylogować się?',
      confirmBody: 'Zostaniesz wylogowany z aplikacji.',
      confirmButton: 'Wyloguj',
      cancelButton: 'Anuluj',
    },
  },
  changePassword: {
    title: 'Zmień hasło',
    currentPassword: 'Obecne hasło',
    newPassword: 'Nowe hasło',
    confirmPassword: 'Potwierdź nowe hasło',
    submitButton: 'Zmień hasło',
    forgotPassword: 'Nie pamiętasz obecnego hasła?',
    success: {
      title: 'Hasło zostało zmienione',
    },
    reset: {
      confirmTitle: 'Wysłać link do resetowania hasła na {{email}}?',
      confirmButton: 'Wyślij',
      cancelButton: 'Anuluj',
      successTitle: 'Sprawdź skrzynkę',
      successBody:
        'Link do resetowania hasła został wysłany na adres {{email}}.',
    },
    errors: {
      currentPasswordInvalid: 'Obecne hasło jest nieprawidłowe.',
      weakPassword: 'Hasło jest za słabe.',
      tooManyRequests: 'Za dużo prób. Spróbuj ponownie później.',
      networkFailed: 'Brak połączenia z internetem.',
      generic: 'Wystąpił błąd. Spróbuj ponownie.',
    },
    validation: {
      currentPasswordRequired: 'Podaj obecne hasło.',
      newPasswordRequired: 'Podaj nowe hasło.',
      newPasswordSameAsCurrent: 'Nowe hasło musi różnić się od obecnego.',
      confirmPasswordRequired: 'Potwierdź nowe hasło.',
    },
  },
  deleteAccount: {
    title: 'Usuń konto',
    warningTitle: 'Tej operacji nie można cofnąć',
    consequences: {
      data: 'Twoje konto i wszystkie dane w aplikacji BH Cycling zostaną trwale usunięte.',
      intervals:
        'Połączenie z Intervals.icu zostanie odłączone. Twoje treningi i aktywności na Intervals.icu pozostaną nienaruszone.',
      irreversible:
        'Aby potwierdzić, musisz ponownie potwierdzić swoją tożsamość.',
    },
    password: 'Hasło',
    googleHint:
      'Po naciśnięciu przycisku poprosimy Cię o ponowne zalogowanie przez Google.',
    deleteButton: 'Usuń konto na zawsze',
    deleted: 'Konto zostało usunięte',
    errors: {
      passwordInvalid: 'Hasło jest nieprawidłowe.',
      wrongGoogleAccount:
        'Wybrano inne konto Google niż to, na którym jesteś zalogowany. Spróbuj ponownie.',
      reauthRequired:
        'Minęło zbyt dużo czasu od ostatniego potwierdzenia tożsamości. Potwierdź ją ponownie i spróbuj jeszcze raz.',
      generic: 'Nie udało się usunąć konta. Spróbuj ponownie.',
    },
  },
  fitness: {
    labels: {
      fitness: 'Fitness',
      fatigue: 'Zmęczenie',
      form: 'Forma',
      load: 'Obciążenie',
    },
    loading: 'Wczytywanie Fitness',
    noValueToday: 'Brak danych na dziś.',
    cardLabel:
      'Fitness {{fitness}}, Zmęczenie {{fatigue}}, Forma {{form}}. Otwiera ekran Fitness i zmęczenie',
    cardLabelNoValue: 'Brak danych na dziś. Otwiera ekran Fitness i zmęczenie',
    garminAttribution: 'Częściowo na podstawie danych z urządzeń Garmin',
    chart: {
      title: 'Fitness i zmęczenie',
      landscapeTitle: 'Fitness',
      today: 'Dziś',
      ranges: {
        '6w': '6 tygodni',
        '3m': '3 miesiące',
        '1y': 'rok',
      },
      empty: 'Brak danych Fitness z Intervals.icu.',
      error: 'Nie udało się wczytać danych Fitness.',
      retry: 'Spróbuj ponownie',
    },
  },
  relativeDay: {
    today: 'Dziś',
    yesterday: 'Wczoraj',
  },
  weight: {
    loading: 'Wczytywanie wagi',
    chart: {
      title: 'Waga',
      average: 'Średnia z okresu:',
      averageTag: 'śr.',
      empty: 'Brak pomiarów wagi w tym okresie.',
      error: 'Nie udało się wczytać wagi.',
      off: 'Waga jest wyłączona. Włączysz ją w Ustawieniach, w sekcji Funkcje.',
    },
    entry: {
      add: 'Dodaj pomiar wagi',
      addMeasurement: 'Dodaj pomiar',
      title: 'Pomiar wagi',
      weightLabel: 'Waga (kg)',
      dayLabel: 'Dzień',
      earlierDay: 'Poprzedni dzień',
      laterDay: 'Następny dzień',
      replaces: 'Zastąpi {{weight}} z {{date}}',
      save: 'Zapisz',
      saved: 'Zapisano',
      saveFailed: 'Nie udało się zapisać wagi. Spróbuj ponownie.',
      delete: 'Usuń pomiar',
      deleteConfirm: {
        title: 'Usunąć {{weight}} z {{date}} z Intervals.icu?',
        cancel: 'Anuluj',
        confirm: 'Usuń',
      },
      deleted: 'Usunięto',
      deleteFailed: 'Nie udało się usunąć pomiaru. Spróbuj ponownie.',
      validation: {
        required: 'Podaj wagę.',
        format:
          'Podaj wagę w kg, z najwyżej jedną cyfrą po przecinku, np. 72,4.',
        range: 'Podaj wagę od {{minEnteredWeight}} do {{maxEnteredWeight}} kg.',
      },
      writeAccess: {
        message:
          'Aby zapisać wagę, Intervals.icu musi pozwolić BH Cycling zapisywać Twoje Wellness. Autoryzuj ponownie i wybierz UPDATE przy Wellness.',
        action: 'Autoryzuj ponownie',
      },
    },
  },
  wellnessDetails: {
    title: 'Wellness',
    garminAttribution: 'Może zawierać dane z urządzeń Garmin',
    loading: 'Wczytywanie Wellness',
    empty: 'Brak danych Wellness w tym okresie.',
    error: 'Nie udało się wczytać Wellness.',
    off: 'Wellness jest wyłączony. Włączysz go w Ustawieniach, w sekcji Funkcje.',
    openSettings: 'Otwórz Ustawienia',
    average: 'Średnia z okresu:',
    averageTag: 'śr.',
    noData: 'Brak danych w tym okresie',
    sections: {
      readiness: 'Gotowość',
      sleep: 'Sen',
      sleepScore: 'Ocena snu',
      hrv: 'HRV',
      restingHr: 'Tętno spoczynkowe',
    },
    expand: 'Pokaż wykres w poziomie: {{section}}',
    info: {
      open: 'Informacje: {{section}}',
      explanations: {
        readiness:
          'Gotowość do treningu, którą liczy Twoje urządzenie w skali 0–100. Każde urządzenie liczy ją inaczej, więc wyniki z różnych urządzeń się nie porównują. BH Cycling tylko ją pokazuje.',
        sleep:
          'Czas snu w nocy przed danym dniem, według Twojego urządzenia. Intervals.icu nie przechowuje faz snu ani godzin zaśnięcia i pobudki. Na zakresie 1 rok każdy słupek to średnia z tygodnia.',
        sleepScore:
          'Ocena nocy w skali 0–100, którą liczy Twoje urządzenie. Każde urządzenie ocenia sen inaczej, więc wyniki z różnych urządzeń się nie porównują.',
        hrv: 'Zmienność rytmu serca w milisekundach. Wyższa zwykle oznacza lepszą regenerację, ale porównuj ją z własną średnią, nie z innymi. Urządzenia mierzą HRV na dwa sposoby (rMSSD albo SDNN), a wyniki nie są porównywalne. Wykres pokazuje sposób z Twojego ostatniego pomiaru i pomija dni zmierzone drugim.',
        restingHr:
          'Najniższe tętno w spoczynku, zwykle mierzone w nocy przez Twoje urządzenie. Wzrost względem średniej może oznaczać zmęczenie, chorobę albo stres.',
      },
      hrvKindShown: 'Teraz wykres pokazuje {{kind}}.',
    },
    spoken: {
      latest: '{{section}} {{value}}, {{date}}',
      average: 'Średnia z okresu {{average}}',
      hours: '{{hours}} godz.',
      minutes: '{{minutes}} min',
    },
  },
  home: {
    health: {
      title: 'Zdrowie',
    },
    wellness: {
      title: 'Wellness',
      loading: 'Wczytywanie Wellness',
      empty: 'Brak danych na dziś.',
      rows: {
        readiness: 'Gotowość',
        sleep: 'Sen',
        sleepScore: 'Ocena snu',
        hrv: 'HRV',
        hrvSdnn: 'HRV (SDNN)',
        restingHr: 'Tętno spocz.',
      },
      cardLabel: 'Wellness: {{rows}}. Otwiera ekran Wellness',
      cardLabelEmpty: 'Brak danych na dziś. Otwiera ekran Wellness',
    },
    weight: {
      title: 'Waga',
      empty: 'Brak pomiarów wagi z ostatniego roku.',
      recentRange: '6 tyg.',
      recentAverage: 'śr. {{weight}}',
      cardLabel: 'Waga {{weight}}, {{date}}. Otwiera ekran Waga',
      cardLabelEmpty:
        'Brak pomiarów wagi z ostatniego roku. Otwiera ekran Waga',
    },
    nextRace: {
      eyebrow: 'Następny wyścig',
      today: 'Dziś',
      tomorrow: 'Jutro',
      days: 'dni',
      accessibilityLabel:
        'Najbliższy wyścig: {{priorityName}}, {{name}}, {{when}}. Otwiera szczegóły wyścigu',
      when: {
        today: 'dziś',
        tomorrow: 'jutro',
        days: 'za {{days}} dni',
      },
    },
    upcomingWorkouts: {
      title: 'Dziś i jutro',
      empty: 'Brak treningów i aktywności na dziś i jutro.',
      today: 'Dziś',
      tomorrow: 'Jutro',
    },
  },
  note: {
    untitled: 'Notatka',
    empty: 'Brak treści',
    accessibilityLabel: 'Notatka: {{title}}, {{when}}',
    weekdaysShort: ['pon.', 'wt.', 'śr.', 'czw.', 'pt.', 'sob.', 'niedz.'],
    monthsShort: [
      'sty',
      'lut',
      'mar',
      'kwi',
      'maj',
      'cze',
      'lip',
      'sie',
      'wrz',
      'paź',
      'lis',
      'gru',
    ],
  },
  noteDetails: {
    notFound: {
      title: 'Notatka nie istnieje',
      body: 'Ta notatka mogła zostać usunięta z Intervals.icu.',
    },
    error: 'Nie udało się wczytać notatki.',
    retry: 'Spróbuj ponownie',
    loading: 'Wczytywanie notatki',
  },
  race: {
    priorityName: {
      goal: 'Wyścig docelowy',
      important: 'Wyścig ważny',
      minor: 'Wyścig pomniejszy',
    },
    completed: 'ukończony',
    sport: 'Sport',
    date: 'Termin',
    duration: 'Planowany czas',
    distance: 'Planowany dystans',
  },
  sport: {
    ride: 'Jazda rowerem',
    run: 'Bieg',
    walk: 'Marsz',
    swim: 'Pływanie',
    strength: 'Trening siłowy',
    rowing: 'Wiosłowanie',
    winter: 'Sporty zimowe',
    yoga: 'Joga i pilates',
    other: 'Aktywność',
  },
  activityTile: {
    load: 'Obciążenie {{load}}',
  },
  calendar: {
    monthly: 'Miesięczny',
    weekly: 'Tygodniowy',
    previous: 'Poprzedni',
    next: 'Następny',
    today: 'Dziś',
    refresh: 'Odśwież',
    error: 'Nie udało się wczytać kalendarza.',
    emptyDay: 'Brak treningów w tym dniu.',
    notes: 'Notatki',
    dayCounts: {
      racePriority: {
        goal: 'docelowy',
        important: 'ważny',
        minor: 'pomniejszy',
      },
      race: 'wyścig {{priorityName}}',
      races_few: '{{count}} wyścigi: {{priorityNames}}',
      races_many: '{{count}} wyścigów: {{priorityNames}}',
      races_other: '{{count}} wyścigu: {{priorityNames}}',
      workouts_one: '{{count}} trening',
      workouts_few: '{{count}} treningi',
      workouts_many: '{{count}} treningów',
      workouts_other: '{{count}} treningu',
      activities_one: '{{count}} aktywność',
      activities_few: '{{count}} aktywności',
      activities_many: '{{count}} aktywności',
      activities_other: '{{count}} aktywności',
      notes_one: '{{count}} notatka',
      notes_few: '{{count}} notatki',
      notes_many: '{{count}} notatek',
      notes_other: '{{count}} notatki',
    },
    week: {
      today: '{{day}}, dziś',
      opensDay: 'Otwiera dzień',
      rest: 'Odpoczynek',
      moreNotes_one: '+{{count}} notatka',
      moreNotes_few: '+{{count}} notatki',
      moreNotes_many: '+{{count}} notatek',
      moreNotes_other: '+{{count}} notatki',
      moreNotesLabel_one: 'Jeszcze {{count}} notatka',
      moreNotesLabel_few: 'Jeszcze {{count}} notatki',
      moreNotesLabel_many: 'Jeszcze {{count}} notatek',
      moreNotesLabel_other: 'Jeszcze {{count}} notatki',
      load: 'Obc. {{load}}',
      workout: {
        completed: 'Trening wykonany',
        planned: 'Trening zaplanowany',
        missed: 'Trening pominięty',
      },
      activity: 'Aktywność',
      race: '{{priorityName}}',
      racePaired: '{{priorityName}} wykonany',
      hours: '{{hours}} godz.',
      minutes: '{{minutes}} min',
      loadSpoken: 'obciążenie {{load}}',
    },
    monthNames: [
      'Styczeń',
      'Luty',
      'Marzec',
      'Kwiecień',
      'Maj',
      'Czerwiec',
      'Lipiec',
      'Sierpień',
      'Wrzesień',
      'Październik',
      'Listopad',
      'Grudzień',
    ],
    monthNamesGenitive: [
      'stycznia',
      'lutego',
      'marca',
      'kwietnia',
      'maja',
      'czerwca',
      'lipca',
      'sierpnia',
      'września',
      'października',
      'listopada',
      'grudnia',
    ],
    weekdays: [
      'Poniedziałek',
      'Wtorek',
      'Środa',
      'Czwartek',
      'Piątek',
      'Sobota',
      'Niedziela',
    ],
    weekdaysShort: ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'],
  },
  workoutDetails: {
    title: 'Trening',
    status: {
      planned: 'Zaplanowany',
      missed: 'Pominięty',
      completed: 'Wykonany',
    },
    missedBanner:
      'Ten trening nie został wykonany — brak sparowanej aktywności.',
    profileLabel:
      'Profil treningu: {{duration}}, {{steps}}, maks. {{peak}}% FTP. {{power}}',
    profilePower: {
      watts: 'Moc szczytowa {{peak}} W, średnia {{average}} W',
      ftpPct: 'Moc szczytowa {{peak}}% FTP, średnia {{average}}% FTP',
    },
    comparedProfilesLabel: 'Plan i wykonanie. {{planned}}. {{recorded}}',
    strip: {
      planned: 'Plan',
      recorded: 'Wykonanie',
    },
    readout: {
      hide: 'Ukryj',
    },
    timeInZone: {
      row: 'Strefa {{zone}}: {{time}}',
      comparedRow: 'Strefa {{zone}}: plan {{planned}}, wykonanie {{recorded}}',
      legend: 'Plan (blady pasek) / wykonanie',
    },
    steps_one: '{{count}} krok',
    steps_few: '{{count}} kroki',
    steps_many: '{{count}} kroków',
    steps_other: '{{count}} kroku',
    kroki: {
      title: 'Kroki',
      step: 'Krok',
      warmup: 'Rozgrzewka',
      cooldown: 'Schłodzenie',
      repeat: '{{reps}}× powtórz',
      repeatWithTotal: '{{reps}}× powtórz · łącznie {{total}}',
    },
    notFound: {
      title: 'Trening nie istnieje',
      body: 'Ten trening mógł zostać usunięty z Intervals.icu.',
    },
    error: 'Nie udało się wczytać treningu.',
    retry: 'Spróbuj ponownie',
    loading: 'Wczytywanie treningu',
    routeMissing: 'Ten trening nie ma zapisanej trasy.',
    comparison: {
      title: 'Plan vs wykonanie',
      planned: 'Plan',
      actual: 'Wykonanie',
      difference: 'Różnica',
      metrics: {
        duration: 'Czas',
        load: 'Obciążenie',
        intensity: 'Intensywność',
        work: 'Praca',
      },
    },
    activity: {
      title: 'Wykonanie',
      metrics: {
        ridingTime: 'Czas jazdy',
        movingTime: 'Czas ruchu',
        time: 'Czas',
        distance: 'Dystans',
        load: 'Obciążenie',
        intensity: 'Intensywność',
        averagePower: 'Śr. moc',
        normalizedPower: 'NP',
        averageHeartRate: 'Śr. tętno',
        maxHeartRate: 'Maks. tętno',
        cadence: 'Kadencja',
        elevationGain: 'Przewyższenie',
        calories: 'Kalorie',
        averageSpeed: 'Śr. prędkość',
        averagePace: 'Śr. tempo',
        elapsedTime: 'Czas całkowity',
        variabilityIndex: 'VI',
      },
    },
    withheldActivity: {
      title: 'Wykonanie',
    },
    plan: {
      title: 'Plan',
      duration: 'Czas',
      load: 'Obciążenie',
      intensity: 'Intensywność',
      work: 'Praca',
      distance: 'Dystans',
    },
    description: 'Opis',
  },
  route: {
    title: 'Trasa',
    titleWithDistance: 'Trasa, {{distance}}',
    showMap: 'Pokaż mapę',
    pill: '{{distance}} · Pokaż mapę',
    hint: 'Otwiera mapę na pełnym ekranie',
    error: 'Nie udało się wczytać trasy.',
    retry: 'Spróbuj ponownie',
    loading: 'Wczytywanie trasy',
    map: {
      label: 'Mapa trasy',
      labelWithDistance: 'Mapa trasy, {{distance}}',
      distance: 'Dystans',
      start: 'Start',
      finish: 'Meta',
      chip: '{{label}}, {{value}}',
      attribution: 'Informacje o mapie',
    },
  },
  activityDetails: {
    title: 'Aktywność',
    raceHeader: '{{priorityName}}: {{name}}. Otwiera szczegóły wyścigu',
    summary: 'Podsumowanie',
    profileLabel:
      'Profil aktywności: {{duration}}, {{segments}}, maks. {{peak}}% FTP. {{power}}',
    segments_one: '{{count}} odcinek',
    segments_few: '{{count}} odcinki',
    segments_many: '{{count}} odcinków',
    segments_other: '{{count}} odcinka',
    notFound: {
      title: 'Aktywność nie istnieje',
      body: 'Ta aktywność mogła zostać usunięta z Intervals.icu.',
    },
    error: 'Nie udało się wczytać aktywności.',
    retry: 'Spróbuj ponownie',
    loading: 'Wczytywanie aktywności',
    routeMissing: 'Ta aktywność nie ma zapisanej trasy.',
  },
  garmin: {
    title: 'Garmin Connect™',
    needsIntervals:
      'BH Cycling działa na Intervals.icu. Garmin uzupełnia tylko to, czego Intervals.icu nie udostępnia.',
    notConnected: 'Uzupełnia to, czego Intervals.icu nie udostępnia',
    connectedOn: 'Połączono {{date}}',
    partialPermissions: 'Część danych jest wyłączona w Garmin Connect',
    endedInGarmin: 'Połączenie zakończono w Garmin Connect',
    howItWorks: {
      title: 'Jak to działa',
      intervalsFirst: 'Połącz Intervals.icu. Na nim działa BH Cycling.',
      thenGarmin: 'Potem połącz Garmin Connect™ tutaj, w Ustawieniach.',
      fromNowOn:
        'Garmin wysyła dane od chwili połączenia. Wcześniejszych nie prześle.',
      connectIntervals: 'Połącz Intervals.icu',
    },
    connectButton: 'Połącz',
    reconnectButton: 'Połącz ponownie',
    disconnectButton: 'Rozłącz',
    disconnect: {
      title: 'Rozłączyć Garmin Connect?',
      body: 'Bezpowrotnie usuniemy wszystkie aktywności, sen, tętno spoczynkowe i HRV otrzymane od Garmin. Garmin nie prześle ich ponownie.',
      confirm: 'Rozłącz',
      cancel: 'Anuluj',
      failed: 'Nie udało się rozłączyć Garmin Connect. Spróbuj ponownie.',
    },
    connect: {
      fromNowOn: {
        title: 'Dane od chwili połączenia',
        onlyNew:
          'Garmin wysyła tylko dane zapisane od chwili połączenia. Wcześniejszych nie prześle.',
        olderActivities:
          'Starsze aktywności wgraj do Intervals.icu jako pliki FIT.',
        emptyHistory:
          'Po rozłączeniu i ponownym połączeniu historia zaczyna się od nowa, bez wcześniejszych danych.',
      },
      stored: {
        title: 'Co przechowuje BH Cycling',
        whatLabel: 'Co',
        what: 'Aktywności, sen, tętno spoczynkowe i HRV, które prześle Garmin.',
        whereLabel: 'Gdzie',
        where:
          'Na serwerach BH Cycling w Unii Europejskiej (Google Firebase). Odczytać je może tylko Twoje konto.',
        howLongLabel: 'Jak długo',
        howLong: 'Dopóki połączenie z Garmin trwa.',
        removeLabel: 'Jak usunąć',
        remove:
          'Usuwamy je, gdy rozłączysz Garmin, wycofasz zgodę na dane o zdrowiu, rozłączysz Intervals.icu, usuniesz BH Cycling w Garmin Connect albo usuniesz konto.',
      },
      privacyPolicy: 'Polityka prywatności',
      consentFirst:
        'Najpierw zgoda na dane o zdrowiu. Po niej Intervals.icu poprosi o potwierdzenie dostępu, a potem połączysz Garmin.',
      giveConsent: 'Wyraź zgodę',
      goToGarmin: 'Przejdź do Garmin Connect',
      outcome: {
        connectedTitle: 'Połączono z Garmin Connect',
        connected:
          'Od teraz Garmin będzie przesyłać nowe aktywności, sen, tętno spoczynkowe i HRV.',
        done: 'Gotowe',
        denied:
          'Nic nie połączono, bo na stronie Garmin nie zezwolono na dostęp.',
        capReached:
          'Limit połączeń z Garmin jest wyczerpany. Spróbuj później albo wgraj pliki FIT do Intervals.icu.',
        error: 'Nie udało się połączyć z Garmin Connect. Spróbuj ponownie.',
      },
    },
  },
  intervals: {
    title: 'Intervals.icu',
    connectPrompt: {
      message: 'Połącz konto Intervals.icu, aby zobaczyć swoje treningi.',
      action: 'Przejdź do ustawień',
      garminHint:
        'Używasz Garmina? Najpierw połącz Intervals.icu, Garmin dodasz potem w Ustawieniach.',
    },
    connectButton: 'Połącz',
    disconnectButton: 'Rozłącz',
    connectedAs: 'Połączono jako {{name}}',
    connected: 'Połączono z Intervals.icu',
    disconnectConfirmTitle: 'Rozłączyć Intervals.icu?',
    disconnectConfirmBody:
      'Twoje konto Intervals.icu zostanie odłączone od aplikacji.',
    disconnectConfirmBodyWithGarmin:
      'Twoje konto Intervals.icu zostanie odłączone od aplikacji.\n\nPołączenie z Garmin Connect też zostanie zakończone, a wszystkie dane otrzymane od Garmin bezpowrotnie usunięte.',
    disconnectConfirmButton: 'Rozłącz',
    disconnectCancelButton: 'Anuluj',
    errors: {
      exchangeFailed:
        'Nie udało się połączyć z Intervals.icu. Spróbuj ponownie.',
      disconnectFailed:
        'Nie udało się rozłączyć konta Intervals.icu. Spróbuj ponownie.',
    },
    reconnectBanner: {
      message: 'Połączenie z Intervals.icu wygasło.',
      action: 'Połącz ponownie',
    },
    healthDataConsentPrompt: {
      title: 'Zgoda na dane o zdrowiu',
      whatWeRead:
        'Aby pokazać Twój sen, tętno spoczynkowe, HRV i wagę, tętno z Twoich aktywności oraz Fitness, Zmęczenie i Formę, BH Cycling odczyta je z Intervals.icu.',
      whatWeSave:
        'Wagę, którą wpiszesz w aplikacji, BH Cycling zapisze w Intervals.icu.',
      notStored:
        'Tych danych ani Twoich aktywności nie przechowujemy na naszych serwerach, chyba że połączysz Garmin.',
      garminStored:
        'Aktywności, sen, tętno spoczynkowe i HRV otrzymane od Garmin przechowujemy w Unii Europejskiej, dopóki połączenie z Garmin trwa. Wycofanie zgody kończy to połączenie i usuwa te dane.',
      withdraw: 'Zgodę możesz w każdej chwili wycofać w Ustawieniach.',
      privacyPolicy: 'Polityka prywatności',
      ageStatement: 'Mam co najmniej 16 lat',
      agree: 'Zgadzam się',
      decline: 'Nie, dziękuję',
      declined: 'Zgodę możesz dać w Ustawieniach',
      declineError: 'Nie udało się zapisać odmowy. Spróbuj ponownie.',
    },
    healthDataConsentNotGiven:
      'Nie udzielono zgody na dane o zdrowiu, bo Intervals.icu ich nie udostępnia. Zaznacz Wellness na stronie Intervals.icu.',
    healthDataConsentSwitch: {
      label: 'Dane o zdrowiu',
      description:
        'Sen, tętno spoczynkowe, HRV, waga, tętno w aktywnościach oraz Fitness, Zmęczenie i Forma',
      cancel: 'Anuluj',
      agree: 'Mam co najmniej 16 lat i się zgadzam',
      withdrawn: 'Wycofano zgodę na dane o zdrowiu',
      withdrawTitle: 'Wycofać zgodę na dane o zdrowiu?',
      withdrawBody:
        'Intervals.icu poprosi o ponowne potwierdzenie dostępu, tym razem bez danych o zdrowiu. Zostaw zaznaczenia bez zmian i naciśnij OK.\n\nJeśli anulujesz na stronie Intervals.icu, zgoda zostanie zachowana.',
      withdrawBodyWithGarmin:
        'Wycofanie zgody zakończy też połączenie z Garmin Connect i bezpowrotnie usunie wszystkie dane otrzymane od Garmin.\n\nIntervals.icu poprosi o ponowne potwierdzenie dostępu, tym razem bez danych o zdrowiu. Zostaw zaznaczenia bez zmian i naciśnij OK.\n\nJeśli anulujesz na stronie Intervals.icu, zgoda i połączenie z Garmin zostaną zachowane.',
      continue: 'Kontynuuj',
    },
    healthDataReauthorizationPrompt: {
      message:
        'Intervals.icu nie udostępnia BH Cycling Twojego Wellness. Autoryzuj ponownie, aby zobaczyć Fitness i Wellness. Tętno w aktywnościach nadal widzisz, bo Twoja zgoda na dane o zdrowiu w BH Cycling obowiązuje. Aby je ukryć, wycofaj zgodę w Ustawieniach.',
      action: 'Autoryzuj ponownie',
    },
  },
} as const;

export default pl;
