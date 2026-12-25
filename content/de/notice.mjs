// Die Nachricht, die bei jedem Öffnen des Hubs erscheint. Gleiche Form wie content/en/notice.mjs.
export default {
  tag: 'Bekanntes Problem', t: 'Neon oder Shopping Research geht bei dir vielleicht noch nicht',
  d: 'Prüf beides vor jeder Aufgabe mit zwei Modellen. Geht eines davon nicht, **überspring die Aufgabe**.',
  items: [
    { t: 'Gemini: Neon fehlt oder ist gesperrt', d: 'Wenn das in beiden Google-Konten aus deiner Aufgabe so ist, im Hauptkonto und im Ersatzkonto:', no: '**Kauf es nicht.**', yes: '**Überspring die Aufgabe** und schreib das Problem in den Grund für das Überspringen.' },
    { t: 'GPT: Shopping Research fehlt', d: 'Öffne einen neuen Chat und tipp `/shoppingresearch` ein. Wenn GPT nur mit Text antwortet, wie auf den Bildern unten:', no: 'Du hast noch keinen Zugang und **kannst diese Art von Aufgabe** vorerst nicht machen.', yes: '**Überspring die Aufgabe.**' }
  ],
  bad: 'Kein Zugang: GPT antwortet nur mit Text, auch wenn dort „ready“ steht', good: 'Zugang: Nach deinem ersten Prompt fragt GPT mit Feldern zum Anklicken nach', alt: 'Kein Zugang, Beispiel {n}: GPT antwortet auf den Befehl mit einem Text',
  where: '**Bisher bestätigt:** Shopping Research geht in Deutschland und Kanada. In den USA und in Korea geht es nicht.',
  six: '**Du musst den Befehl in jedem Chat als Nachricht schicken?** Dann hättest du 6 statt 5 Nachrichten und kannst die Aufgabe nicht abgeben.',
  go: 'Zum Beitrag', ok: 'Verstanden', foot: 'Diese Nachricht erscheint bei jedem Öffnen des Hubs, bis das Problem behoben ist.',
  now: 'Im Moment: ein bekanntes Problem', nowD: 'Neon und Shopping Research gehen noch nicht bei allen. Geht eines davon bei dir nicht, überspring die Aufgabe.', what: 'Was du tun kannst'
};
