// The words of the two tools: the Rating check (src/check.js) and the Video splitter (src/splitter.js).
export default {
  check: {
    agent: 'Your task calls Gemini Agent `Monothread`. The fields here have the same names as there.',
    choose: 'Choose…', blank: '(leave blank)', chars: 'Characters: {n} (50 to 1,500)', sentences: 'Sentences: {n} (2 to 4)', clear: 'Clear all',
    ph: 'Paste or write your comment here.',
    verdict: { empty: ['Fill in your ratings', 'The check runs as you go.'], bad: ['Not yet', '{n} to fix'], open: ['So far, so good', '{n} still open'], review: ['Look at this again', 'To check: {n}'], good: ['No contradictions found', 'That’s no guarantee. Go through the checklist before you submit.'] },
    say: {
      pref: { todo: 'Choose the preference.', ok: 'Preference chosen.' },
      ranks: { todo: 'Rank all three models.', dup: '**{m}** has two ranks. Use each model exactly once.', ok: 'Each model has its own rank.' },
      outcome: { todo: 'Choose the outcome of **{m}**.', ok: 'Outcome chosen.', failedWin: '**{m}** won, but the outcome is `Failed`. That’s allowed: best among bad answers.' },
      primary: {
        todo: 'Choose the `Primary Driver`.', ok: 'The driver names a real problem.', none: 'A clean win: `None` is right.',
        noneTie: 'A tie is not a win. Choose a real problem instead of `None`.', noneLost: '**{m}** didn’t win. Choose a real problem instead of `None`.', noneOutcome: '`None` needs the outcome `Goal met well`. Choose a real problem.',
        clean: '**{m}** won and met the goal well. Did this problem really matter? If not, choose `None`.'
      },
      secondary: { same: 'The `Secondary Driver` repeats the first one. Choose another problem, or leave it blank.', withNone: 'With `None`, leave the `Secondary Driver` blank.', ok: 'Secondary driver: fine.' },
      comment: {
        todo: 'Write the comment.', short: 'Too short: at least 50 characters.', long: 'Too long: at most 1,500 characters.', few: 'Write at least 2 sentences.', many: 'Keep it to 4 sentences at most.', ok: 'The length is right.',
        names: 'Is it clear which model you mean? Not mentioned by name: {m}.', wait: 'Your driver is `Latency / slow response`. If a model got stuck, say how long you waited, for example “7 minutes”.'
      }
    }
  },
  splitter: {
    drop: 'Choose your screen recording', dropFor: 'Now the recording of {m}', opening: 'Opening the recording…', sub: 'MP4 or MOV, any size: what a Mac or a Windows PC records.', choose: 'Choose the recording', orDrop: 'or drop it here',
    limit: 'Upload limit', limitHint: 'Not sure? Keep {n}.', why: ['Stays on your device', 'Every second stays in', 'Nothing to install'],
    yours: 'Your recording', change: 'Change', which: 'Which model is it?', whichHint: 'It only decides the file name, so you don’t mix the recordings up.',
    fits: 'It already fits. Upload it as it is.', fitsText: '{a} is under {b}, so there’s nothing to do here.', splitAnyway: 'Split it anyway', lighter: 'Make it smaller',
    tooBig: 'Too big for one upload', fitsOne: 'Fits in one upload', under: 'under {n}',
    parts: 'It splits into **{n} parts**, each {u}.', one: 'In one piece it’s your own file: upload it as it is.', cantCut: 'It can’t be cut small enough as it is. Make it smaller instead.', about: 'A smaller copy would be about **{n}**.', cantCopy: 'A smaller copy can’t be made in this browser.', copyIs: 'The smaller copy is **{n}**, {u}.', onePiece: 'one file', nParts: '{n} parts', part: 'Part {n}',
    exact: 'Your original is over the limit, but an exact copy of it fits in **one file**: same picture, same sound. Save the copy below and upload that one, not the original.', modeSmall: 'One smaller file', modeSame: 'Parts, same quality', modeExact: 'One file, same quality', exactTip: 'No need to make it smaller or to split it.', modeTip: 'One file is best where possible: it keeps the recording together. Split it only if the smaller copy is still too big.',
    count: 'Parts', less: 'One part fewer', more: 'One part more', save: 'Save it', saveParts: 'Save the parts', download: 'Download', saved: 'Saved', play: 'Play', close: 'Close', range: '{a} to {b}', whole: 'One file',
    offer: 'About {a} instead of {b}', offerText: 'The words stay readable and the sound isn’t touched. It takes a few minutes, on your own device.', make: 'Make it smaller', tryAgain: 'Try again', stop: 'Stop', work: 'Leave this page open and your screen on.', ready: 'Getting ready…', soon: 'Less than a minute left.', left: 'About {n} min left.',
    checked: 'Checked: nothing is missing, {t} in all.', all: 'Save every part to a folder', allDone: 'They’re in a new folder, **{d}**, inside the one you chose.',
    upload: 'Upload it', uploadText: 'In your task, open `Conversation Evidence`. For this model, choose `No shareable link — upload screen recording` and add {what}.', theFile: 'the file you saved here', theParts: 'the parts, part 1 first', leaveNone: 'Leave none out. If the field takes only one file, make the recording smaller instead, or ask the project team.',
    again: 'Another recording?', readyTitle: 'Your smaller recording is ready', readyText: 'Open the Video splitter to save it',
    good: { h: 'Good to know', items: [
      ['Which upload limit do I choose?', 'The guidelines don’t name one. Start with {n}, unless your task shows another limit. If an upload says the file is too big, choose a smaller limit. The hub remembers it.'],
      ['Where does my recording go?', 'Nowhere. This page works on your own device. The recording leaves it only when you upload it to your task.'],
      ['What does “One smaller file” change?', 'It makes a new copy with fewer pixels and pictures per second. The words stay readable. It works best in Chrome or Edge on a computer.'],
      ['My recording is a WebM file.', 'This page can’t open WebM. Your task accepts WebM, so try to upload it as it is. Too big? Record again with your computer’s own recorder, or ask the project team.']
    ] },
    err: {
      'not-video': ['This isn’t an MP4 or MOV video', 'Choose the screen recording itself. WebM files can’t be opened here.'], 'cut-short': ['This file isn’t complete', 'Its end is missing. Copy the recording again, then choose it here.'], 'no-picture': ['There’s only sound in this file', 'Choose the screen recording itself.'],
      gone: ['The hub can’t open this file any more', 'It may have been moved, or it’s still downloading. Choose it again.'], odd: ['This video can’t be opened here', 'It’s stored in an unusual way. Choose the file exactly as your computer saved it. Still stuck? Ask the project team.']
    },
    cant: { tools: ['Making it smaller needs Chrome or Edge', 'Open the hub there, on a computer. Or split it: that works here.'], picture: ['It can’t be made smaller on this device', 'Try another computer with Chrome or Edge. Or split it: that works here.'], space: ['There isn’t enough room on this device', 'Free some space, then try again.'], broke: ['It stopped before the end', 'Keep the hub open and on screen while it works, then try again.'] },
    bad: ['The parts didn’t add up', 'So they aren’t offered here. Choose the recording again. If it happens twice, ask the project team.'], noFolder: 'This browser can’t save to a folder here. Download the parts one by one.', noSave: 'That didn’t work. The disk may be full. Try another folder, or download the parts one by one.', noPlay: 'This browser can’t play this kind of video, but the file itself is fine.', viewer: 'This preview can’t save files. Open the hub’s website to save it.'
  }
};
