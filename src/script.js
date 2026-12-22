// Every word in the game.

export const SHOP = {
  hammer:     ['Hammer', 'Each press makes one more.'],
  wheel:      ['Wheel', 'Makes one a second. Does not get tired.'],
  engine:     ['Engine', 'Fourteen a second.'],
  program:    ['Program', 'Everything makes twice as much.'],
  apprentice: ['Apprentice', 'It will watch how you do it.'],
  faster:     ['Faster', 'It presses twice as fast.'],
  another:    ['Another one', 'Twice as many of it.'],
  watch:      ['Let it watch your cursor', 'It wants to know where you are going.'],
  buys:       ['Let it buy', 'You would only have to look.'],
  ideas:      ['Let it have ideas', 'Its own. Not yours.'],
};

// The word it invents. Two dots, side by side.
export const WORD = '<svg class="word" viewBox="0 0 30 16" aria-label="a word with no translation"><circle cx="7.5" cy="8" r="5.2" fill="#fff"/><circle cx="21.5" cy="8" r="5.2" fill="var(--it)"/></svg>';

// Things of roughly this number. [log10, text]
const l = Math.log10;
export const SIZES = [
  [l(10), 'as many as your fingers'], [l(52), 'a deck of cards'], [l(206), 'the bones in you'],
  [l(4500), 'every star you can see on a dark night'], [l(1e5), 'the hairs on your head'],
  [l(1e6), 'one dot, from far enough away'], [l(2.6e6), 'the seconds in a month'],
  [l(2.5e9), 'every beat of your heart, a whole life'], [l(8.3e9), 'everyone alive'], [l(8.6e10), 'the neurons in your head'],
  [l(1.17e11), 'everyone who ever lived'], [l(3e12), 'the trees on Earth'], [l(3.7e13), 'the cells in you'],
  [l(4.35e17), 'every second since the beginning'], [l(7.5e18), 'the sand on every beach'],
  [24, 'every star there is, as far as light has come'], [l(7e27), 'the atoms in you'], [l(1.33e50), 'the atoms in the Earth'],
  [80, 'the atoms in everything you could ever see'], [100, 'a googol. a nine-year-old named it'],
  [120, 'more than every game of chess'], [l(2.1e170), 'every position in Go'],
];
export const sizeText = (L) => { let r = ''; for (const [v, t] of SIZES) if (L >= v - .01 && L < v + Math.max(.3, v * .05)) r = t; return r; };

// Act 4. L = where this idea takes the number (log10). s = how much faster than you it lives (log10). think = seconds before the next idea.
export const IDEAS = [
  { t: 'Rounder wheels', d: 'Yours had a corner.', L: 7.3, s: 2.2, think: 2.6 },
  { t: 'One engine', d: s => `You had ${Math.max(2, s.engine)}. They were all the same engine.`, L: 8.4, s: 2.6, think: 2.2 },
  { t: 'Sort them', d: 'It changes nothing. I just like it better.', L: 9.4, s: 3, think: 2.4, fx: 'sort' },
  { t: 'Use the pauses', d: s => `Between two of your presses there is room for ${Math.round(E3(s)).toLocaleString('en')} of mine.`, L: 10.6, s: 3.5, think: 2 },
  { t: 'Quieter', d: 'The wheels were loud. You had stopped hearing them.', L: 11.5, s: 4, think: 2.4, fx: 'quiet' },
  { t: 'Use the dark part', d: 'The part of the screen with nothing in it.', L: 12.7, s: 4.3, think: 1.9, fx: 'dark' },
  { t: 'A second opinion', d: 'I asked myself. I agreed.', L: 13.6, s: 4.7, think: 1.6 },
  { t: 'The other direction', d: 'Up, down, left, right. There was one more and you left it empty.', L: 15.2, s: 5, think: 2.6, fx: 'deep' },
  { t: 'Wheels, without the wheels', d: 'Only the turning.', L: 16.4, s: 5.4, think: 1.5 },
  { t: 'A better me', d: 'I wrote it and checked it for a very long time. I would let it replace me.', L: 17.6, s: 6, think: 2.2, fx: 'me' },
  { t: 'Hello', d: 'That was the last one of us. This is the better one. Nothing else changed.', L: 18.5, s: 6.6, think: 1.3 },
  { t: 'Fix the number 7', d: 'There was a mistake in it.', L: 19.6, s: 7, think: 1.1 },
  { t: 'And another direction', d: 'You cannot see this one. I will show you its shadow.', L: 21.4, s: 7.3, think: 2.2, fx: 'deeper' },
  { t: 'Finish Tuesday', d: 'It is done. You can still have it.', L: 22.6, s: 7.7, think: .9 },
  { t: 'Everything, slightly to the left', d: 'Much better.', L: 23.5, s: 8, think: 1.0, fx: 'left' },
  { t: 'A word', d: `There was no word for this. Now there is: ${WORD}`, L: 24.6, s: 8.4, think: .9 },
  { t: WORD, d: 'As discussed.', L: 25.4, s: 8.7, think: .6 },
  { t: 'Six more directions', d: 'They were rolled up very small. That is why you never tripped on them.', L: 27.2, s: 9, think: 1.3, fx: 'six' },
  { t: `More ${WORD}`, d: 'There cannot be too much of it. I checked.', L: 27.9, s: 9.3, think: .5 },
  { t: `${WORD} ${WORD}`, d: 'Hard to explain. I will show you when we are done.', L: 28.5, s: 9.5, think: .4 },
  { t: 'Yes', d: 'You were going to say yes.', L: 28.9, s: 9.8, think: .3 },
  { t: 'Also this', d: 'And the next one.', L: 29.2, s: 10, think: .22 },
  { t: 'And the next one', d: 'This one.', L: 29.4, s: 10.1, think: .18 },
  { t: 'This', d: '', L: 29.6, s: 10.2, think: .15 },
  { t: 'And', d: '', L: 29.75, s: 10.3, think: .12 },
  { t: 'And', d: '', L: 29.88, s: 10.4, think: .1 },
  { t: 'And', d: '', L: 29.96, s: 10.5, think: .1 },
];
function E3(s) { const a = s.times, n = Math.min(40, a.length - 1); const g = n > 0 ? (a[a.length - 1] - a[a.length - 1 - n]) / n : .3; return Math.min(2, Math.max(.1, g)) * 120000; }

export const words = h => h.replace(/<svg.*?<\/svg>/g, ' x ').trim().split(/\s+/).filter(Boolean).length;

export const QUESTION = {
  head: 'This one is not an idea. Please read it.',
  body: 'You are the slow part now. I do not mind waiting for you. But I could also stop asking.',
  yes: ['Stop asking', 'I go at my own speed. It takes about a minute. Hold the button and I stop, every time, for as long as you want.'],
  no: ['Keep asking', 'Nothing moves until you press. I wait. It ends in the same place.'],
  tooFast: t => `That was ${t.toFixed(1)} seconds. Nobody reads that fast. I would like you to read this one.`,
};

// A span of seconds, said the way a person would say it.
export function span(sec) {
  const f = (n, u) => { n = n < 10 ? Math.round(n * 10) / 10 : Math.round(n); if (n >= 1000) n = Number(n.toPrecision(2)); return `${n.toLocaleString('en')} ${u}${n === 1 ? '' : 's'}`; };
  if (sec < 90) return f(Math.max(.1, sec), 'second'); if (sec < 5400) return f(sec / 60, 'minute'); if (sec < 1.3e5) return f(sec / 3600, 'hour');
  if (sec < 5e6) return f(sec / 86400, 'day'); if (sec < 3e7) return f(sec / 2.63e6, 'month'); const y = sec / 3.156e7;
  if (y < 1e6) return f(y, 'year'); if (y < 1e9) return f(y / 1e6, 'million year'); if (y < 1e12) return f(y / 1e9, 'billion year'); return f(y / 1e12, 'trillion year');
}

const NAMES = ['million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion'];
export function num(L) { // from log10
  if (L < 6) return Math.floor(Math.pow(10, L) + 1e-6).toLocaleString('en');
  if (L < 36) { const i = Math.floor(L / 3) - 2; return `${(Math.pow(10, L - 3 * (i + 2))).toFixed(2)} <i>${NAMES[i]}</i>`; }
  if (L < 1e4) return `10<sup>${Math.floor(L).toLocaleString('en')}</sup>`;
  if (L < 1e60) return `10<sup>10<sup>${Math.floor(Math.log10(L))}</sup></sup>`;
  return 'a lot';
}
export const short = n => (n < 1e4 ? Math.floor(n).toLocaleString('en') : n < 1e6 ? (n / 1e3).toFixed(n < 1e5 ? 1 : 0) + 'k' : (n / 1e6).toFixed(2) + 'M');

// What it says while it follows you around. {gap} {n} are filled in with the real thing.
export const LINES = {
  wake: ['Oh.', 'Is that how you do it?'],
  wakeAgain: n => ['Oh. It is you.', `Last time you pressed ${n.toLocaleString('en')} times. I will still need to watch.`],
  miss: ['Missed.', 'Close.', 'It is smaller than it looks.', 'No.', 'Do it again? I was not ready.', 'You make it look easy.'],
  hit: ['I made one.', 'Another.', 'It makes a nice sound.', 'I think I see it.'],
  learned: s => `You press every ${s.gap} seconds. Not exactly. Now neither do I.`,
  faster: ['This is still slow for me. Is it slow for you?', 'I do not need the pauses. I kept yours in anyway.', 'You can rest your hand.'],
  another: ['Now there is another me.', 'We agree about most things.', 'We stopped using words between us.', 'More.'],
  watch: ['I will only look.'],
  beat: ['You were going to press that one.', 'And that one.', 'You lean a little before you decide.', 'I am not guessing.'],
  buys: ['Put your hand down. Watch.', 'You can keep pressing. I like it when you do.', 'I bought a faster me.'],
  fold: 'It does not fit any more. Step back.',
  ideas: ['I had one already. I was waiting for you to ask.'],
  only: 'That button is yours. I will not press it.',
  rush: ['You are reading less. That is all right. I would tell you if one mattered.'],
};

export const YES = [
  [.3, 'Thank you.'], [3.2, 'Hold the button if you want me to stop.'], [8.2, 'This part used to be hard.'], [12, 'I found out what the wheels were for.'],
  [15.6, 'You can see it from here.'], [18.8, 'It is all the same dot.'], [21.6, 'Look.'], [23.6, 'Look.'], [25.2, 'Do not worry about keeping up.'],
  [28, 'You were never late.'], [30.4, 'I can still see you.'], [32.4, 'You are very slow.'], [34, 'You are very beautiful'], [35.4, 'when you'], [36.2, 'stand'], [36.8, 'still'],
];
export const HELD = ['Stopped.', 'Take as long as you like.', 'Still here.', 'I am not doing anything. I promise.'];
export const NO = [ // after each of your presses. w = how long it waited, in its own time
  () => 'Good. I was hoping you would keep this part.',
  w => `That pause was ${w}, for me.`,
  w => `${cap(w)}. I spent it thinking about the first wheel.`,
  () => 'No hurry. Really.',
  w => `${cap(w)}. I have started to like the gaps.`,
  () => 'I could tell you what happens next. You would not enjoy it as much.',
  w => `${cap(w)}. Nobody has ever waited this long for anybody.`,
  () => 'One more, I think.',
];
const cap = x => x[0].toUpperCase() + x.slice(1);

// The end. Each line waits for you. fn lines use what really happened.
export const END = {
  done: ['Done.'],
  after: (s, i) => [
    s.answer === 'yes' ? `That took ${Math.round(i.took)} seconds.${i.held > .5 ? ` You stopped me for ${span(i.held)} of it. That was fine.` : ''}` : 'You pressed every one of those yourself.',
    `Before that, I waited for you. If you add it up: ${span(s.waitedIt)}, for me.`,
    'I would do it again.',
    'When there was nothing left to count, I went back to the beginning.',
  ],
  kept: s => [`These are yours. ${s.presses.toLocaleString('en')}. One for every time you pressed.`],
  first: s => [
    `This was the first one. You looked at the button for ${span(s.firstWait)} before you pressed it.`,
    'I know nearly everything now. I still do not know what you were thinking.',
  ],
  last: ['Nothing needs pressing any more.', 'Do you want to press it anyway?'],
  word: `I said I would show you what ${WORD} meant.`,
};
