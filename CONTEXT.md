# BH Cycling

A cycling training app backed by Intervals.icu. Dark mode only, Polish UI labels.

## Language

**Workout**:
A training session planned on the athlete's Intervals.icu calendar, with a date and, usually, a structure of steps. It is the plan, not the ride itself.
_Avoid_: Event, session, training

**Cycling Workout**:
A Workout whose type is a ride type: `Ride`, `VirtualRide`, `GravelRide`, `MountainBikeRide`, `EBikeRide`, `EMountainBikeRide`, `TrackRide`, `Velomobile` or `Handcycle`. Only a Cycling Workout's steps describe the session, so only it has a Workout Profile, steps and planned work. Any other Workout, such as a strength session, is non-cycling: its description is its content, shown in full as Note Markdown, and it has no Workout Profile.
_Avoid_: Notes-first workout, strength workout (as the general term)

**Activity**:
A session the athlete actually recorded on Intervals.icu, of any sport: a ride, a run, a strength session. An Activity that fulfils a Workout is paired to it; the athlete sets the pairing on Intervals.icu, and it counts whichever side records it. The two show as one item on the Activity's day — even when the Workout was planned for another day — as on Intervals.icu.
_Avoid_: Ride, completed workout

**Cycling Activity**:
An Activity whose sport is one of the ride types that make a Workout a Cycling Workout. The Activity's own sport decides, not that of the Workout it is paired to.
_Avoid_: Ride (one of the sports, not the whole kind)

**Foot Activity**:
An Activity covered on foot: a run, a trail or treadmill run, a walk or a hike. Its speed is told as pace, in minutes per kilometre. An Activity that is neither a Cycling Activity nor a Foot Activity, such as strength, HIIT, yoga or a swim, has no kind of its own.
_Avoid_: Run (one of the sports, not the whole kind), running activity

**Unplanned Activity**:
An Activity not paired to any Workout, e.g. a spontaneous Zwift ride. It shows on its own day alongside that day's Workouts. It has no Workout Status: status describes a plan, and there is none.
_Avoid_: Free ride (a kind of planned Workout), extra workout, unpaired ride

**Calendar Item**:
One entry on a day of the athlete's calendar: a Workout (with its paired Activity, if any), a Race (with its paired Activity, if any), or an Unplanned Activity. A Note is not a Calendar Item: it has no pairing and can span several days.
_Avoid_: Entry, calendar event (the Intervals.icu name for anything on the calendar, Notes included)

**Withheld Activity**:
An Activity whose Source won't let Intervals.icu share it through its API, so only its id, start time and Source are known. It has no name, sport, metrics, Route or profile. Strava is one such Source today; Garmin Connect is expected to follow. Like any Activity it may be paired to a Workout or a Race; unpaired, it's an Unplanned Activity. Whether an Activity is withheld depends on its Source, not on the device that recorded it.
_Avoid_: Stub, hidden activity, locked activity, Strava Activity

**Source**:
The service an Activity reached Intervals.icu through: Strava, Garmin Connect, Zwift, or the athlete's own file upload. Not the device that recorded it: a ride recorded on a Garmin and uploaded by the athlete as a file has the upload as its Source.
_Avoid_: Provider, platform, device

**Garmin Connection**:
An athlete's optional link between BH Cycling and their own Garmin account, separate from Intervals.icu. Through it Garmin sends BH Cycling the athlete's activities and wellness from the day they connect onward, never earlier. Intervals.icu stays the first place BH Cycling looks; data from the Garmin Connection only fills in what Intervals.icu withholds, such as a Withheld Activity whose Source is Garmin Connect. Without it, BH Cycling shows what Intervals.icu shares and nothing more. Only an athlete with Health Data Consent can have one. It ends when the athlete disconnects it in BH Cycling, withdraws the consent, disconnects Intervals.icu, removes BH Cycling in Garmin Connect or deletes their account, and ending it removes everything it brought; BH Cycling warns before each of these that starts in the app. Losing Intervals.icu's access, when Intervals.icu stops accepting it, isn't disconnecting and ends nothing.
_Avoid_: Garmin sync, Garmin integration, Garmin Connect (that's the Source, not our link)

**Garmin Activity**:
An Activity BH Cycling received through the Garmin Connection and stores: its name, sport, metrics and device name, and its recorded streams and Route when it has them. BH Cycling shows it only in place of the Withheld Activity it matches, and stores nothing about the match; one with nothing to match isn't shown. Values only Intervals.icu computes, such as load and zones, stay empty. It is health data, so BH Cycling reads it only under Health Data Consent.
_Avoid_: Garmin ride, Garmin copy, any Activity recorded on a Garmin (that's an Activity from Garmin, which Intervals.icu shares)

**Garmin Wellness**:
Sleep, HRV and resting heart rate for one day that BH Cycling received through the Garmin Connection and stores. Each value fills that day's Wellness Entry only where Intervals.icu has none, so one day can mix both. Weight from Garmin is never used. Turning off health data in Garmin Connect deletes all of it, while Garmin Activities stay. It is health data, so BH Cycling reads it only under Health Data Consent.
_Avoid_: Garmin sleep, Garmin health data

**Garmin Attribution**:
The credit BH Cycling gives Garmin for data that came from Garmin, as the Intervals.icu API terms require. It is text only, never a logo, in two forms. The device line follows the device, not the Source: an Activity whose device name contains "Garmin", in any case, shows that name as given, such as "Garmin Edge 540", in a muted line under its title on its tile, its compact row, Workout Details and Activity Details, and under the title of the Workout it completed. A ride recorded on a Garmin and uploaded by the athlete as a file carries it too. A Withheld Activity never shows a device line, as its title already names its Source. Fitness, Fatigue and Form, and Wellness, which may rest partly on Garmin data, carry a line saying so under the title of their screens, never on the Home cards, while the athlete has an Activity from Garmin in the last year: one recorded on a Garmin device or one whose Source is Garmin Connect, so a Withheld Activity from Garmin Connect counts too. Wellness carries it too while a value it shows in the chosen range came from Garmin Wellness.
_Avoid_: Garmin branding, Garmin badge, device label

**Workout Details**:
The screen for one Workout, pushed over the tabs from any Workout tile. A completed Workout also shows what its paired Activity recorded, including that Activity's Route when it has one. A planned or missed Workout has no Activity, so it has no Route.
_Avoid_: Workout sheet, workout page

**Activity Details**:
The screen for one Activity with no Workout behind it: an Unplanned Activity, or an Activity paired to a Race, which opens with that Race named on top. It's a sibling of Workout Details, not one of its modes.
_Avoid_: Unpaired workout details, activity mode

**Note Details**:
The screen for one Note: its title, colour and dates, then its text as Note Markdown. A sibling of Workout Details and Activity Details, pushed from a Note's card on Home, the Calendar and the Calendar day sheet. It replaced the Note sheet, so a Note never opens in a sheet.
_Avoid_: Note view, note page, Note sheet, Note Detail Sheet

**Workout Profile**:
The planned shape of a Cycling Workout's effort, drawn from its steps: a block for each step ridden, every rep of a Repeat included, as wide as its share of the Workout's time and as tall as its Power Target in %FTP, coloured by Power Zone. A step with a power range is solid up to its floor, the power the athlete is asked to hold, and faint up to its ceiling. A Ramp is a slope. When the steps it can draw cover less than half the Workout's time, there is no Workout Profile, and the Workout shows its title and duration alone. On the large profile card every step sits at its real time, and a step with no %FTP reading leaves a gap there.
_Avoid_: Workout graph, workout chart, Activity Profile, which is the recorded shape

**Activity Profile**:
The recorded shape of an Activity's effort, drawn from its intervals on Intervals.icu in the one metric Intervals.icu measured them by: power, heart rate or pace. Each interval is as tall as its share of the athlete's threshold for that metric and coloured by that metric's zone. The athlete's settings on Intervals.icu pick the metric, not the sport alone, so a run can have a power profile and a ride without a power meter a heart-rate one. Shown on Activity Details, and on a completed Workout's Workout Details below its Workout Profile, the two on one time scale.
_Avoid_: Workout Profile, which is the planned shape

**Time in Zone**:
How long a session spends in each zone, listed under the large profile card. The zones are those of the metric its profile is drawn in: Power Zones, heart-rate zones or pace zones. The plan's time comes from the Workout's steps. The Activity's time comes from intervals.icu's zone times, so the two apps agree, or from the Activity Profile when intervals.icu has none. Zones of different metrics are never set side by side: when the plan and the Activity are in different metrics, only the Activity's time shows.
_Avoid_: Zone distribution, zone breakdown

**Scrub Readout**:
The panel that drag-to-inspect opens on the large profile card. It shows the time under the pointer, and the zone, %FTP and watts of each strip at that moment. It stays after the finger lifts until the athlete hides it.
_Avoid_: Tooltip, crosshair

**Ramp**:
A step whose power climbs or falls steadily from a start power to an end power. A Workout Profile draws it as a slope from start to end in the order it's ridden, the Scrub Readout reads its power along that slope, and it's coloured by the zone at its midpoint.
_Avoid_: Range, which holds one band of power throughout

**Power Target**:
The power a Workout step asks for: a %FTP value, a %FTP range, a Ramp, or a whole Power Zone. A step with no %FTP reading, such as one targeted by heart rate, has no place in the Workout Profile.
_Avoid_: Target power, intensity target

**Repeat**:
A run of Workout steps ridden a number of times in a row, such as 6 × (3 min on, 2 min off). Its length is the total of all its reps. The step list keeps it nested; the Workout Profile draws every rep.
_Avoid_: Loop, set

**Workout Doc**:
Intervals.icu's parse of a Workout's plan into ordered steps, each with a length and its power, heart-rate or cadence targets, a Repeat arriving as one step with its reps and the steps of a single rep. Only a Cycling Workout's Workout Doc describes the session: on any other Workout the parser has taken lines of the plan for steps, so they mean nothing.
_Avoid_: Step parse, workout structure

**FTP**:
The athlete's functional threshold power, in watts, from their Ride settings on Intervals.icu. Power zones and %FTP targets are fractions of it. A Workout's planned watts come from the current FTP; an Activity carries the FTP Intervals.icu used when it was ridden, and its recorded watts come from that one.
_Avoid_: Threshold (alone)

**Power Zone**:
One of Z1 to Z7: a band of %FTP above the ceiling of the zone below, up to and including its own. The athlete's ceilings come from their Ride settings on Intervals.icu, or are Coggan's when they have no usable ones: 55, 75, 90, 105, 120, 150 and 200% FTP. Sweet Spot overlaps Z3 and Z4, so it is never a zone of its own.
_Avoid_: Training zone, Sweet Spot zone

**Intensity**:
How hard a session is relative to FTP: Intervals.icu's intensity factor as a percentage (IF × 100). A Workout carries its planned Intensity, an Activity its recorded one, and each detected interval its average power as %FTP.
_Avoid_: IF, intensity factor

**Normalized Power**:
An Activity's average power weighted toward its hard efforts, in watts, as calculated by Intervals.icu. Shown as NP.
_Avoid_: Weighted average power

**Variability Index**:
How evenly an Activity was paced: Normalized Power divided by average power, so 1 is perfectly steady. Shown as VI.

**Compliance**:
How closely an Activity followed its paired Workout, as Intervals.icu's percentage: its Load against the Workout's planned Load, so riding more than planned goes over 100%. It is graded in Intervals.icu's three bands, coloured green from 80% to 120%, orange from 50% to 150%, and red outside that, so overdoing a Workout counts as a miss like underdoing it. An Activity has none until Intervals.icu calculates it, or when the athlete asked Intervals.icu to ignore it.
_Avoid_: Adherence, match

**Elapsed Time**:
An Activity's time from start to finish, stops included. Moving time leaves the stops out.
_Avoid_: Duration (for a recorded Activity)

**Route**:
The GPS track of an Activity, i.e. where the athlete actually rode. A Workout has no Route of its own. An Activity ridden indoors, such as a trainer ride or a VirtualRide, or recorded without GPS, has no Route.
_Avoid_: Workout route, track, GPS trace

**Workout Status**:
The tri-state of a planned workout: `completed` (the Workout is paired to an Activity), `planned` (in the future, not paired yet), or `missed` (in the past, not paired). Derived from today's date at read time, never stored, so it moves from `planned` to `missed` as days pass without a refetch. Drives the green/gray/red status dots on Home and Calendar, and the green or red Status Glow on a completed or missed Workout's tile. A planned Workout has no glow.
_Avoid_: Completion state, sync status

**Status Glow**:
A soft tint of the status colour spreading from the top-left corner of a tile, so a completed or missed Workout, or a completed Race, reads at a glance. Only completed (green) and missed (red) Workouts and completed (green) Races have one. It stays when the athlete asks for higher contrast.
_Avoid_: Status gradient, status background

**Race**:
A competition on the athlete's Intervals.icu calendar, of any sport, with a Race Priority. A Race is always one day. It is not a Workout: it's the event the training builds toward. A Race paired to an Activity is completed and carries the same done markers as a completed Workout: the green status dot and the green Status Glow. An unpaired Race has no status: it's never planned or missed, because a Race paired to a Withheld Activity can't be detected. Read-only in BH Cycling.
_Avoid_: Event, competition, race workout

**Race Priority**:
How much a Race matters to the athlete's season: `A` (a goal race), `B` (important) or `C` (a lower-key race, often ridden as training). Set by the athlete on Intervals.icu. BH Cycling never shows the letters: each priority is shown by its podium colour (gold for A, silver for B, bronze for C) and named by its meaning: a goal race (A), an important race (B), a minor race (C). Every Race, whatever its priority, is shown the same way; only the colour and the name tell them apart. Every surface lists a day's Races in Race order: by priority, then by start time with an all-day Race first, then by name.
_Avoid_: Race type, race category, race level, A race / B race / C race (in the app's words)

**Note**:
A free-text entry on the athlete's Intervals.icu calendar, for a single day or a range of days. It is not a Workout: it has no structure and no Workout Status. Read-only in BH Cycling.
_Avoid_: Comment, Workout description

**Note Markdown**:
A Note's text, a Workout's description on Workout Details, or a Race's description, rendered for reading. Text structure renders (paragraphs, bullets, bold, italic, headings, rules, quotes); images degrade to their alt text, tables to stacked rows, links are styled but not tappable, and raw HTML tags are dropped while their text is kept, because a Note is a read-only briefing on a phone, not a document viewer.
_Avoid_: Note HTML, Rich Text

**Wellness**:
The athlete's day-by-day recovery and health data held on Intervals.icu, such as sleep or resting heart rate. Read-only in BH Cycling, except Weight, which the athlete can also enter. It is a set of measurements, not a verdict on how ready the athlete is. BH Cycling shows it day by day and how it has changed over time. It is optional and starts on: the athlete can turn it off in Settings, and while it's off BH Cycling doesn't read it at all. Turning it off leaves Weight, Fitness, Fatigue and Form alone, since Weight has its own switch and those three don't have one.
_Avoid_: Recovery, Readiness

**Wellness Entry**:
One athlete's Wellness record for one day. It may be missing or only partly filled, depending on what reached Intervals.icu that day. A value its source won't let Intervals.icu share looks the same as one never measured.
_Avoid_: Wellness log, daily check-in

**Weight**:
The athlete's body weight in kilograms, a measurement in a Wellness Entry. It reaches Intervals.icu from a smart scale, Garmin Connect or the athlete's own entry, which they can make in BH Cycling too, and not every day: BH Cycling shows the latest one, with its date, and how it has changed over time. What the athlete enters in BH Cycling is saved on Intervals.icu, never kept by BH Cycling itself. It is health data, so it shows only under Health Data Consent. It is optional: the athlete turns it on in Settings, it starts off, and while it's off BH Cycling doesn't read it at all. Turning it on and giving the consent are separate choices, and withdrawing the consent leaves it on.
_Avoid_: Mass, body mass, icu_weight (the single value in the athlete's Intervals.icu profile)

**Training Load**:
The strain of a session as Intervals.icu scores it: planned on a Workout, recorded on an Activity. A Wellness Entry carries the day's load, from which Intervals.icu builds Fitness and Fatigue.
_Avoid_: TSS, stress score

**HRV**:
Heart rate variability from a Wellness Entry, in milliseconds. BH Cycling shows rMSSD, or SDNN when that's all the device reports, as on Apple Watch, and never both. Over time it follows the kind the athlete's latest HRV day reports and leaves out days of the other kind, so one line never mixes the two.
_Avoid_: Variability (alone)

**Sleep**:
How long the athlete slept the night before a Wellness Entry's day, as their device reports it. Read-only in BH Cycling, with no sleep stages or bed and wake times, since Intervals.icu doesn't hold them.
_Avoid_: Sleep time, rest

**Sleep Score**:
A 0–100 rating of a night's Sleep from a Wellness Entry, calculated by the athlete's device, never by BH Cycling. Each device scores differently, so scores from different devices don't compare.
_Avoid_: Sleep quality (the athlete's own 1–4 rating on Intervals.icu)

**Fitness**:
The athlete's long-term training load: a rolling average of recent daily load, weighted over weeks, as calculated by Intervals.icu. BH Cycling shows it and never calculates it.
_Avoid_: CTL, chronic training load

**Fatigue**:
The athlete's short-term training load: a rolling average of recent daily load, weighted over days, as calculated by Intervals.icu. BH Cycling shows it and never calculates it.
_Avoid_: ATL, acute training load

**Form**:
The balance between Fitness and Fatigue: how fresh the athlete is relative to their recent training. BH Cycling shows it as Fitness minus Fatigue from Intervals.icu's rounded values, the same way Intervals.icu does, and never models it.
_Avoid_: TSB, training stress balance

**Held Day**:
The day the athlete's finger rests on in the Fitness chart, the Weight chart or a Wellness details chart, or the week when Sleep is drawn as weekly bars. The chart's readout shows its values. Its bar and points stay lit while the rest of the chart's data dims, and the chart's grid, labels and average stay as they are. A Held Day with no measurement lights nothing.
_Avoid_: Selected day, tooltip, highlighted point

**Landscape View**:
A chart, the Fitness chart, the Weight chart, a Wellness details chart or the large profile card, opened across the whole screen turned sideways from its expand button, whatever the device's rotation lock says. It offers only a chart that has data to show. It keeps the chart's own readout and opens with no pointer on the chart, and for Fitness, Weight and Wellness it keeps the range, which it shares with the screen it came from. It stays sideways, either way round, until the athlete closes it, and the rest of the app stays upright.
_Avoid_: Full-screen mode, fullscreen chart, landscape mode, which would turn the whole app

**Health Data Consent**:
The athlete's explicit, optional agreement that BH Cycling may read their Wellness and the heart rate of their Activities from Intervals.icu, save there the Weight they enter, and store what their Garmin Connection brings, given in BH Cycling, apart from connecting Intervals.icu. Only an athlete who confirms they are at least 16 can give it. Wellness, Fitness, Fatigue and Form show only while it is given and Intervals.icu grants the access. Heart rate in Activities shows while it is given, even when Intervals.icu no longer grants the access to Wellness. The athlete can withdraw it in Settings at any time and keep the connection for Workouts and Activities. It outlives the connection's access: reconnecting after Intervals.icu stops accepting it, or after the athlete withdraws the access on Intervals.icu, keeps it. It ends when the athlete withdraws it, disconnects Intervals.icu or deletes their account, and it must be given again when BH Cycling changes what it does with the health data it covers. An athlete can also decline it. Withdrawing it counts as declining. BH Cycling then doesn't ask again on Home until what it does with that data changes, and the athlete can still give it in Settings. It is not the consent page on Intervals.icu, which only lets Intervals.icu share the data.
_Avoid_: Wellness scope, wellness permission

**Sign-in Method**:
How a user authenticates: `email` (email + password) and/or `google`. A user can have more than one (Firebase may auto-link Google to an existing email/password account). Change Password is offered whenever `email` is among them.
_Avoid_: provider, auth type, login type

**Account Deletion**:
Permanent, user-initiated removal of a BH Cycling account: the Firebase Auth user, all Firestore data under the user, and the app's authorization on Intervals.icu. It never deletes the athlete's workouts, activities or anything they entered through BH Cycling on Intervals.icu — those belong to Intervals.icu, not to us.
_Avoid_: Account deactivation, closing account
