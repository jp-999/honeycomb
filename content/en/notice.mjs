// The message that pops up every time the hub is opened. On or off, its link and its pictures: content/site.json → notice.
// Source: the QM team's thread in Project Announcements on the Outlier Community, 25 December 2026.
export default {
  tag: 'Known problem', t: 'Neon or Shopping Research may not work for you yet',
  d: 'Check both before you start a task with two models. If one of them doesn’t work, **skip the task**.',
  items: [
    { t: 'Gemini: Neon is missing or locked', d: 'If it’s like that in both Google accounts from your task, the main one and the backup:', no: '**Don’t buy it.**', yes: '**Skip the task**, and write the problem in the reason for skipping.' },
    { t: 'GPT: Shopping Research is missing', d: 'Open a new chat and type `/shoppingresearch`. If GPT only answers with text, as in the pictures below:', no: 'You don’t have access yet, so you **can’t do this type of task** for now.', yes: '**Skip the task.**' }
  ],
  bad: 'No access: GPT only answers with text, even if it says “ready”', good: 'Access: after your first prompt, GPT asks with choices to click', alt: 'No access, example {n}: GPT answers the command with a text',
  where: '**Confirmed so far:** Shopping Research works in Germany and Canada. It doesn’t work in the US and Korea.',
  six: '**You have to send the command as a message in every chat?** Then you would have 6 messages instead of 5, and you can’t submit the task.',
  go: 'Read the thread', ok: 'Got it', foot: 'This message comes up every time you open the hub, until the problem is fixed.',
  now: 'Right now: a known problem', nowD: 'Neon and Shopping Research don’t work for everyone yet. If one of them doesn’t work for you, skip the task.', what: 'What to do'
};
