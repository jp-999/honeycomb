// Die Wörter der beiden Werkzeuge auf Deutsch: Bewertungs-Check und Video-Teiler.
export default {
  check: {
    agent: 'In deiner Aufgabe heißt Gemini Agent `Monothread`. Die Felder hier heißen genauso wie dort.',
    choose: 'Auswählen …', blank: '(leer lassen)', chars: 'Zeichen: {n} (50 bis 1.500)', sentences: 'Sätze: {n} (2 bis 4)', clear: 'Alles löschen',
    ph: 'Füge deinen Kommentar hier ein oder schreib ihn hier.',
    verdict: { empty: ['Trag deine Bewertung ein', 'Der Check läuft dabei mit.'], bad: ['Noch nicht', 'Zu korrigieren: {n}'], open: ['So weit, so gut', 'Noch offen: {n}'], review: ['Sieh dir das noch einmal an', 'Zu prüfen: {n}'], good: ['Keine Widersprüche gefunden', 'Das ist keine Garantie. Geh vor dem Abschicken die Checkliste durch.'] },
    say: {
      pref: { todo: 'Wähle die Präferenz.', ok: 'Präferenz gewählt.' },
      ranks: { todo: 'Gib allen drei Modellen einen Rang.', dup: '**{m}** hat zwei Ränge. Nimm jedes Modell genau einmal.', ok: 'Jedes Modell hat seinen eigenen Rang.' },
      outcome: { todo: 'Wähle das Outcome von **{m}**.', ok: 'Outcome gewählt.', failedWin: '**{m}** hat gewonnen, aber das Outcome ist `Failed`. Das ist erlaubt: der Beste unter schlechten Antworten.' },
      primary: {
        todo: 'Wähle den `Primary Driver`.', ok: 'Der Driver nennt ein echtes Problem.', none: 'Ein klarer Sieg: `None` ist richtig.',
        noneTie: 'Unentschieden ist kein Sieg. Wähle ein echtes Problem statt `None`.', noneLost: '**{m}** hat nicht gewonnen. Wähle ein echtes Problem statt `None`.', noneOutcome: '`None` geht nur mit dem Outcome `Goal met well`. Wähle ein echtes Problem.',
        clean: '**{m}** hat gewonnen und das Ziel gut erreicht. War dieses Problem wirklich wichtig? Wenn nicht, wähle `None`.'
      },
      secondary: { same: 'Der `Secondary Driver` wiederholt den ersten. Wähle ein anderes Problem oder lass das Feld leer.', withNone: 'Bei `None` bleibt der `Secondary Driver` leer.', ok: 'Secondary Driver: passt.' },
      comment: {
        todo: 'Schreib den Kommentar.', short: 'Zu kurz: mindestens 50 Zeichen.', long: 'Zu lang: höchstens 1.500 Zeichen.', few: 'Schreib mindestens 2 Sätze.', many: 'Bleib bei höchstens 4 Sätzen.', ok: 'Die Länge passt.',
        names: 'Ist klar, welches Modell du meinst? Nicht beim Namen genannt: {m}.', wait: 'Dein Driver ist `Latency / slow response`. Hing ein Modell, schreib, wie lange du gewartet hast, zum Beispiel „7 Minuten“.'
      }
    }
  },
  splitter: {
    drop: 'Wähle deine Bildschirmaufnahme', dropFor: 'Jetzt die Aufnahme von {m}', opening: 'Die Aufnahme wird geöffnet …', sub: 'MP4 oder MOV, beliebig groß: so nehmen Mac und Windows auf.', choose: 'Aufnahme auswählen', orDrop: 'oder hier ablegen',
    limit: 'Upload-Limit', limitHint: 'Unsicher? Bleib bei {n}.', why: ['Bleibt auf deinem Gerät', 'Keine Sekunde geht verloren', 'Nichts zu installieren'],
    yours: 'Deine Aufnahme', change: 'Ändern', which: 'Welches Modell ist es?', whichHint: 'Das bestimmt nur den Dateinamen, damit du die Aufnahmen nicht verwechselst.',
    fits: 'Sie passt schon. Lade sie so hoch, wie sie ist.', fitsText: '{a} ist weniger als {b}, hier gibt es also nichts zu tun.', splitAnyway: 'Trotzdem teilen', lighter: 'Kleiner machen',
    tooBig: 'Zu groß für einen Upload', fitsOne: 'Passt in einen Upload', under: 'unter {n}',
    parts: 'Sie wird in **{n} Teile** geteilt, jeder {u}.', one: 'In einem Stück ist es deine eigene Datei: Lade sie so hoch, wie sie ist.', cantCut: 'So lässt sie sich nicht klein genug teilen. Mach sie stattdessen kleiner.', about: 'Eine kleinere Kopie hätte etwa **{n}**.', cantCopy: 'Eine kleinere Kopie geht in diesem Browser nicht.', copyIs: 'Die kleinere Kopie: **{n}**, {u}.', onePiece: 'eine Datei', nParts: '{n} Teile', part: 'Teil {n}',
    exact: 'Dein Original liegt über dem Limit, aber eine exakte Kopie passt in **eine Datei**: gleiches Bild, gleicher Ton. Speichere unten die Kopie und lade sie hoch, nicht das Original.', modeSmall: 'Eine kleinere Datei', modeSame: 'Teile, gleiche Qualität', modeExact: 'Eine Datei, gleiche Qualität', exactTip: 'Du musst sie weder verkleinern noch teilen.', modeTip: 'Wenn es geht, ist eine einzige Datei am besten: So bleibt die Aufnahme zusammen. Teile sie nur, wenn auch die kleinere Kopie noch zu groß ist.',
    count: 'Teile', less: 'Ein Teil weniger', more: 'Ein Teil mehr', save: 'Speichern', saveParts: 'Die Teile speichern', download: 'Herunterladen', saved: 'Gespeichert', play: 'Abspielen', close: 'Schließen', range: '{a} bis {b}', whole: 'Eine Datei',
    offer: 'Etwa {a} statt {b}', offerText: 'Die Schrift bleibt lesbar, der Ton unverändert. Es dauert ein paar Minuten, auf deinem eigenen Gerät.', make: 'Kleiner machen', tryAgain: 'Noch einmal', stop: 'Abbrechen', work: 'Lass diese Seite offen und den Bildschirm an.', ready: 'Es geht gleich los …', soon: 'Weniger als eine Minute.', left: 'Noch etwa {n} min.',
    checked: 'Geprüft: Es fehlt nichts, insgesamt {t}.', all: 'Alle Teile in einen Ordner speichern', allDone: 'Sie liegen im neuen Ordner **{d}** in dem Ordner, den du gewählt hast.',
    upload: 'Hochladen', uploadText: 'Öffne in deiner Aufgabe `Conversation Evidence`. Wähle für dieses Modell `No shareable link — upload screen recording` und füge {what} hinzu.', theFile: 'die hier gespeicherte Datei', theParts: 'die Teile, Teil 1 zuerst', leaveNone: 'Lass keinen Teil weg. Nimmt das Feld nur eine Datei an, mach die Aufnahme stattdessen kleiner oder frag das Projektteam.',
    again: 'Noch eine Aufnahme?', readyTitle: 'Deine kleinere Aufnahme ist fertig', readyText: 'Öffne den Video-Teiler und speichere sie',
    good: { h: 'Gut zu wissen', items: [
      ['Welches Upload-Limit wähle ich?', 'Die Richtlinien nennen keins. Fang mit {n} an, wenn deine Aufgabe nichts anderes zeigt. Heißt es beim Hochladen, die Datei ist zu groß, wähle ein kleineres Limit. Der Hub merkt es sich.'],
      ['Wohin geht meine Aufnahme?', 'Nirgendwohin. Diese Seite arbeitet auf deinem eigenen Gerät. Die Aufnahme verlässt es erst, wenn du sie in deine Aufgabe hochlädst.'],
      ['Was ändert „Eine kleinere Datei“?', 'Es entsteht eine neue Kopie mit weniger Pixeln und weniger Bildern pro Sekunde. Die Schrift bleibt lesbar. Am besten geht es in Chrome oder Edge am Computer.'],
      ['Meine Aufnahme ist eine WebM-Datei.', 'WebM lässt sich hier nicht öffnen. Deine Aufgabe nimmt WebM an, also versuch, sie so hochzuladen. Zu groß? Nimm noch einmal mit dem Rekorder deines Computers auf, oder frag das Projektteam.']
    ] },
    err: {
      'not-video': ['Das ist kein MP4- oder MOV-Video', 'Wähle die Bildschirmaufnahme selbst. WebM-Dateien lassen sich hier nicht öffnen.'], 'cut-short': ['Diese Datei ist nicht vollständig', 'Das Ende fehlt. Kopier die Aufnahme noch einmal und wähle sie dann hier.'], 'no-picture': ['Diese Datei enthält nur Ton', 'Wähle die Bildschirmaufnahme selbst.'],
      gone: ['Der Hub kann diese Datei nicht mehr öffnen', 'Vielleicht wurde sie verschoben, oder sie wird noch heruntergeladen. Wähle sie noch einmal.'], odd: ['Dieses Video lässt sich hier nicht öffnen', 'Es ist ungewöhnlich gespeichert. Wähle genau die Datei, die dein Computer gespeichert hat. Klappt es nicht? Frag das Projektteam.']
    },
    cant: { tools: ['Zum Verkleinern brauchst du Chrome oder Edge', 'Öffne den Hub dort, an einem Computer. Oder teile die Aufnahme: Das geht hier.'], picture: ['Auf diesem Gerät lässt sie sich nicht verkleinern', 'Versuch es an einem anderen Computer mit Chrome oder Edge. Oder teile sie: Das geht hier.'], space: ['Auf diesem Gerät ist nicht genug Platz', 'Mach etwas Platz frei und versuch es noch einmal.'], broke: ['Es wurde vorzeitig abgebrochen', 'Lass den Hub dabei offen und sichtbar, dann versuch es noch einmal.'] },
    bad: ['Die Teile ergeben nicht das Ganze', 'Darum gibt es sie hier nicht. Wähle die Aufnahme noch einmal. Passiert es wieder, frag das Projektteam.'], noFolder: 'Dieser Browser kann hier nicht in einen Ordner speichern. Lade die Teile einzeln herunter.', noSave: 'Das hat nicht geklappt. Vielleicht ist der Speicher voll. Versuch einen anderen Ordner, oder lade die Teile einzeln herunter.', noPlay: 'Dieser Browser kann das Video nicht abspielen, aber die Datei selbst ist in Ordnung.', viewer: 'Diese Vorschau kann keine Dateien speichern. Öffne dafür die Website des Hubs.'
  }
};
