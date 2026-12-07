/**
 * The Speak tab's crash course: a fast way back into spoken Danish for the
 * PD3 oral exam. Public and generic (no learner's own topic in it): the
 * examples use the usual PD3 society themes (work, health, education, media,
 * environment).
 *
 *   ANSWER_STEPS      the four-step answer every reply can follow
 *   ENGINE            the word-order rules that build a spoken sentence
 *   ORDER_FIXES       sentences with one word-order mistake, to put right
 *   SHORT_ANSWERS     yes/no answers that echo the examiner's verb
 *   QUESTION_TYPES    the common question shapes, what they want, and the
 *                     answer opener that turns each question into an answer
 *   PHRASE_GROUPS     the phrase bank, by what you need to do in an answer
 *   REDUCTIONS        how written words sound in quick speech
 *   EXAMINER_LINES    lines the examiner says, for listening practice
 *   WORD_GROUPS       high-frequency words, verbs with their forms
 *   MUST_HAVE         the one-screen list for the morning of the exam
 *   EXAM_TIPS         how to stay calm and keep talking
 */

export interface DaEn {
  da: string;
  en: string;
}

export interface AnswerStep {
  /** The step's Danish key word, e.g. "Svar". */
  key: string;
  title: string;
  what: string;
  /** Openers for this step. */
  starts: string[];
}

export interface EngineRule {
  id: string;
  title: string;
  /** The rule as a formula, e.g. "Derfor + VERB + subject". */
  formula: string;
  explain: string;
  examples: DaEn[];
  /** The mistake to avoid. */
  trap?: { wrong: string; right: string };
}

export interface ShortAnswer {
  /** The verb the question starts with. */
  verb: string;
  q: string;
  yes: string;
  no: string;
  en: string;
}

export type QuestionPart = 'both' | 'd1' | 'd2';

export interface QuestionType {
  id: string;
  title: string;
  part: QuestionPart;
  /** The shapes it comes in (Danish). */
  forms: string[];
  /** What to listen for. */
  cue: string;
  /** What the examiner wants from you. */
  wants: string;
  /** How the question becomes the start of your answer. */
  echo: { from: string; to: string };
  /** A worked example: the question (heard first), its English, the answer. */
  example: { q: string; qEn: string; a: string; aEn: string };
  /** Extra answer openers. */
  openers: string[];
}

export interface PhraseGroup {
  id: string;
  title: string;
  /** When to reach for these. */
  use: string;
  phrases: DaEn[];
}

export interface Reduction {
  written: string;
  /** Roughly how it sounds (English-style spelling). */
  sounds: string;
  en: string;
  example?: string;
}

export interface WordItem {
  da: string;
  en: string;
  /** Verb forms "nutid · datid · har/er + participle", or a noun's gender/plural. */
  forms?: string;
}

export interface WordGroup {
  id: string;
  title: string;
  hint: string;
  items: WordItem[];
}

export interface ExamTip {
  title: string;
  body: string;
}

/* ── The four-step answer ─────────────────────────────────────────── */

export const ANSWER_STEPS: AnswerStep[] = [
  {
    key: 'Svar',
    title: 'Answer the question',
    what: 'Turn the question into your first sentence (the echo). Yes or no, or your view, straight away.',
    starts: ['Ja, det synes jeg.', 'Nej, det tror jeg ikke.', 'Jeg tror, det betyder, at …'],
  },
  {
    key: 'Fordi',
    title: 'Give a reason',
    what: 'Never stop after the answer. Add one reason with "fordi" or "det er, fordi".',
    starts: ['… fordi …', 'Det er, fordi …', 'Det skyldes, at …'],
  },
  {
    key: 'Fx',
    title: 'Give an example',
    what: 'Make it concrete: a group of people, a place, something you have seen.',
    starts: ['For eksempel …', 'Det kan for eksempel være …', 'I Danmark ser man fx, at …'],
  },
  {
    key: 'Derfor',
    title: 'Round it off',
    what: 'Close the loop and stop. One short sentence that repeats your view.',
    starts: ['Derfor synes jeg, at …', 'Så alt i alt …', 'Så det er min holdning.'],
  },
];

/** One whole answer built on the four steps, to hear the rhythm. */
export const ANSWER_MODEL: { q: string; qEn: string; parts: DaEn[] } = {
  q: 'Synes du, at unge bruger for meget tid på sociale medier? Hvorfor, eller hvorfor ikke?',
  qEn: 'Do you think young people spend too much time on social media? Why, or why not?',
  parts: [
    { da: 'Ja, det synes jeg faktisk.', en: 'Yes, I actually do.' },
    {
      da: 'Det er, fordi de sociale medier er lavet til, at man bliver ved med at scrolle.',
      en: 'That is because social media are made so that you keep scrolling.',
    },
    {
      da: 'For eksempel kan mange unge ikke lægge telefonen fra sig, når de skal lave lektier eller sove.',
      en: 'For example, many young people can’t put their phone down when they have homework or need to sleep.',
    },
    {
      da: 'Derfor synes jeg, at både forældrene og skolen skal hjælpe dem med at finde en god balance.',
      en: 'So I think both the parents and the school should help them find a good balance.',
    },
  ],
};

/* ── The sentence engine ──────────────────────────────────────────── */

export const ENGINE: EngineRule[] = [
  {
    id: 'v2',
    title: 'The verb is always word number 2',
    formula: '[one thing] + VERB + subject + the rest',
    explain:
      'In a main clause the verb comes second. If you start with anything other than the subject (Derfor, I Danmark, I dag, Hvis …), the subject moves behind the verb.',
    examples: [
      { da: 'Jeg synes, at det er en god idé.', en: 'I think it’s a good idea.' },
      { da: 'Derfor synes jeg, at det er en god idé.', en: 'That’s why I think it’s a good idea.' },
      { da: 'I Danmark har man ret til gratis uddannelse.', en: 'In Denmark you have the right to free education.' },
      { da: 'I dag bruger mange mennesker telefonen hele tiden.', en: 'Today many people use their phone all the time.' },
    ],
    trap: { wrong: 'Derfor jeg synes, at …', right: 'Derfor synes jeg, at …' },
  },
  {
    id: 'hvis',
    title: 'A "hvis/når" clause first counts as word number 1',
    formula: 'Hvis/Når …, + VERB + subject …',
    explain:
      'A whole clause can be the first thing. Then the verb of the main clause comes right after the comma, before the subject.',
    examples: [
      { da: 'Hvis man mister sit arbejde, får man hjælp fra staten.', en: 'If you lose your job, you get help from the state.' },
      { da: 'Når børn bevæger sig, lærer de bedre.', en: 'When children move about, they learn better.' },
      { da: 'Selvom det er dyrt, synes jeg, det er pengene værd.', en: 'Even though it’s expensive, I think it’s worth the money.' },
    ],
    trap: { wrong: 'Hvis man mister sit arbejde, man får hjælp.', right: 'Hvis man mister sit arbejde, får man hjælp.' },
  },
  {
    id: 'at',
    title: 'Opinions go in an "at" clause',
    formula: 'Jeg synes / mener / tror / tænker, + at + subject + verb …',
    explain:
      'After synes, mener, tror and siger comes a clause with "at" (you may drop "at" in speech). Inside it the word order is plain: subject, then verb.',
    examples: [
      { da: 'Jeg mener, at staten skal betale.', en: 'I believe the state should pay.' },
      { da: 'Jeg tror, det bliver mere almindeligt i fremtiden.', en: 'I think it will become more common in the future.' },
      { da: 'Mange siger, at det er for dyrt.', en: 'Many people say it’s too expensive.' },
    ],
  },
  {
    id: 'ikke',
    title: '"ikke" moves in front of the verb in a sub-clause',
    formula: 'main: subject + VERB + ikke · sub-clause (at, fordi, hvis, når, som): subject + ikke + VERB',
    explain:
      'In a main clause "ikke" comes after the verb. After at, fordi, hvis, når, selvom and som it jumps in front of the verb. The same goes for altid, aldrig, også, kun, ofte.',
    examples: [
      { da: 'Det er ikke rimeligt.', en: 'It isn’t fair.' },
      { da: 'Jeg synes, at det ikke er rimeligt.', en: 'I think it isn’t fair.' },
      { da: 'Mange stopper, fordi de ikke har tid.', en: 'Many stop because they don’t have time.' },
      { da: 'Det er et problem, hvis man aldrig får motion.', en: 'It’s a problem if you never get exercise.' },
    ],
    trap: { wrong: '… fordi de har ikke tid.', right: '… fordi de ikke har tid.' },
  },
  {
    id: 'fordi',
    title: 'fordi · for · derfor',
    formula: 'X, fordi Y (sub-clause) · X, for Y (main clause) · X. Derfor + VERB + subject',
    explain:
      '"fordi" (because) starts a sub-clause, so "ikke" goes before the verb. "for" also means because but keeps main-clause order. "derfor" (so, that’s why) goes first in a new sentence and pulls the verb forward.',
    examples: [
      { da: 'Jeg cykler, fordi det er sundt.', en: 'I cycle because it’s healthy.' },
      { da: 'Jeg cykler, for det er sundt.', en: 'I cycle, for it’s healthy.' },
      { da: 'Det er sundt. Derfor cykler jeg.', en: 'It’s healthy. That’s why I cycle.' },
    ],
    trap: { wrong: 'Derfor jeg cykler.', right: 'Derfor cykler jeg.' },
  },
  {
    id: 'modal',
    title: 'kan, skal, vil, bør, må + the infinitive, no "at"',
    formula: 'subject + kan/skal/vil/bør/må + (ikke) + infinitive',
    explain:
      'After a modal verb the next verb is in the infinitive, with no "at" in front. "Det er + adjective + at + infinitive" does take "at".',
    examples: [
      { da: 'Man bør tænke mere på miljøet.', en: 'People should think more about the environment.' },
      { da: 'Kommunen kan ikke betale for det hele.', en: 'The municipality can’t pay for all of it.' },
      { da: 'Det er vigtigt at lære sproget.', en: 'It’s important to learn the language.' },
      { da: 'Det er svært at finde et arbejde.', en: 'It’s hard to find a job.' },
    ],
    trap: { wrong: 'Man skal at betale skat.', right: 'Man skal betale skat.' },
  },
  {
    id: 'indirect',
    title: 'A question inside a sentence keeps plain order',
    formula: '… hvad / hvorfor / hvordan / om + subject + verb',
    explain:
      'When you repeat or refer to a question, it becomes a sub-clause: no inversion, and "ikke" before the verb. Use "om" for yes/no questions.',
    examples: [
      { da: 'Jeg ved ikke, hvad det betyder.', en: 'I don’t know what it means.' },
      { da: 'Det kommer an på, hvor meget det koster.', en: 'It depends on how much it costs.' },
      { da: 'Du spørger, om det er et problem.', en: 'You’re asking whether it’s a problem.' },
    ],
    trap: { wrong: 'Jeg ved ikke, hvad betyder det.', right: 'Jeg ved ikke, hvad det betyder.' },
  },
  {
    id: 'man',
    title: '"man" and "det": talk about society, not yourself',
    formula: 'Man + verb … · Det er + adjective + at …',
    explain:
      '"man" is the general "you/people". "det" is the empty subject. With these two you can say almost anything about society without naming anyone.',
    examples: [
      { da: 'Man kan sige, at det er et stort problem.', en: 'You could say it’s a big problem.' },
      { da: 'Man skal huske, at ikke alle har råd.', en: 'You have to remember that not everyone can afford it.' },
      { da: 'Det er godt for samfundet.', en: 'It’s good for society.' },
      { da: 'Der er mange, der arbejder for meget.', en: 'There are many people who work too much.' },
    ],
  },
  {
    id: 'compare',
    title: 'Comparing and changes over time',
    formula: 'mere/mindre … end · flere og flere · jo mere …, jo …',
    explain:
      'Exam questions often ask about change ("i dag", "i fremtiden") and about which is better. These patterns carry most of those answers.',
    examples: [
      { da: 'Det er dyrere at bo i byen end på landet.', en: 'It’s more expensive to live in the city than in the country.' },
      { da: 'Flere og flere arbejder hjemmefra.', en: 'More and more people work from home.' },
      { da: 'Jo mere man bevæger sig, jo bedre har man det.', en: 'The more you move, the better you feel.' },
      { da: 'Før i tiden var det anderledes.', en: 'In the past it was different.' },
    ],
  },
];

/** Sentences with one word-order mistake each, for the Drill pane (with the rule they break). */
export const ORDER_FIXES: { wrong: string; right: string; rule: string }[] = [
  { wrong: 'I dag mange mennesker arbejder hjemmefra.', right: 'I dag arbejder mange mennesker hjemmefra.', rule: 'Verb second after a fronted time word' },
  { wrong: 'Derfor det er vigtigt at lære dansk.', right: 'Derfor er det vigtigt at lære dansk.', rule: 'Derfor + verb + subject' },
  { wrong: 'I Danmark man betaler høj skat.', right: 'I Danmark betaler man høj skat.', rule: 'Verb second after a place' },
  { wrong: 'Hvis det regner, jeg tager bussen.', right: 'Hvis det regner, tager jeg bussen.', rule: 'Verb right after the hvis clause' },
  { wrong: 'Når man bliver ældre, man har brug for hjælp.', right: 'Når man bliver ældre, har man brug for hjælp.', rule: 'Verb right after the når clause' },
  { wrong: 'Jeg synes, at det er ikke rimeligt.', right: 'Jeg synes, at det ikke er rimeligt.', rule: '"ikke" before the verb in an at clause' },
  { wrong: 'Mange bliver stressede, fordi de har ikke tid.', right: 'Mange bliver stressede, fordi de ikke har tid.', rule: '"ikke" before the verb after fordi' },
  { wrong: 'Det er et problem, hvis man får aldrig motion.', right: 'Det er et problem, hvis man aldrig får motion.', rule: '"aldrig" before the verb in a hvis clause' },
  { wrong: 'Jeg tror, at de unge bruger også meget tid på telefonen.', right: 'Jeg tror, at de unge også bruger meget tid på telefonen.', rule: '"også" before the verb in an at clause' },
  { wrong: 'Man skal at huske, at alle er forskellige.', right: 'Man skal huske, at alle er forskellige.', rule: 'No "at" after a modal verb' },
  { wrong: 'Staten bør at betale for det.', right: 'Staten bør betale for det.', rule: 'No "at" after a modal verb' },
  { wrong: 'Det er svært finde en bolig i byen.', right: 'Det er svært at finde en bolig i byen.', rule: 'Det er + adjective + at + infinitive' },
  { wrong: 'Jeg ved ikke, hvorfor gør de det.', right: 'Jeg ved ikke, hvorfor de gør det.', rule: 'A question inside a sentence keeps plain order' },
  { wrong: 'Det kommer an på, hvor meget koster det.', right: 'Det kommer an på, hvor meget det koster.', rule: 'A question inside a sentence keeps plain order' },
  { wrong: 'Ja, jeg synes det.', right: 'Ja, det synes jeg.', rule: 'Short answer: det + verb + jeg' },
  { wrong: 'Nej, jeg tror ikke det.', right: 'Nej, det tror jeg ikke.', rule: 'Short answer: det + verb + jeg + ikke' },
  { wrong: 'For eksempel mange ældre bor alene.', right: 'For eksempel bor mange ældre alene.', rule: 'Verb second after "For eksempel"' },
  { wrong: 'På den anden side det koster mange penge.', right: 'På den anden side koster det mange penge.', rule: 'Verb second after "På den anden side"' },
  { wrong: 'Selvom det er dyrt, mange vælger det.', right: 'Selvom det er dyrt, vælger mange det.', rule: 'Verb right after the selvom clause' },
  { wrong: 'Derudover man kan spare penge.', right: 'Derudover kan man spare penge.', rule: 'Derudover + verb + subject' },
];

/* ── Short answers: echo the verb ─────────────────────────────────── */

export const SHORT_ANSWERS: ShortAnswer[] = [
  {
    verb: 'synes',
    q: 'Synes du, at det er en god idé?',
    yes: 'Ja, det synes jeg.',
    no: 'Nej, det synes jeg ikke.',
    en: 'Do you think it’s a good idea? Yes, I do. / No, I don’t.',
  },
  {
    verb: 'mener',
    q: 'Mener du, at staten skal betale?',
    yes: 'Ja, det mener jeg.',
    no: 'Nej, det mener jeg ikke.',
    en: 'Do you believe the state should pay?',
  },
  {
    verb: 'tror',
    q: 'Tror du, det bliver bedre i fremtiden?',
    yes: 'Ja, det tror jeg.',
    no: 'Nej, det tror jeg ikke.',
    en: 'Do you think it will get better in the future?',
  },
  {
    verb: 'er',
    q: 'Er det et problem?',
    yes: 'Ja, det er det.',
    no: 'Nej, det er det ikke.',
    en: 'Is it a problem? Yes, it is. / No, it isn’t.',
  },
  {
    verb: 'har',
    q: 'Har du selv prøvet det?',
    yes: 'Ja, det har jeg.',
    no: 'Nej, det har jeg ikke.',
    en: 'Have you tried it yourself?',
  },
  {
    verb: 'kan',
    q: 'Kan man gøre noget ved det?',
    yes: 'Ja, det kan man godt.',
    no: 'Nej, det kan man ikke rigtigt.',
    en: 'Can anything be done about it?',
  },
  {
    verb: 'bør / skal',
    q: 'Bør man forbyde det?',
    yes: 'Ja, det bør man.',
    no: 'Nej, det bør man ikke.',
    en: 'Should it be banned?',
  },
  {
    verb: 'other verbs → gør',
    q: 'Bruger du selv sociale medier?',
    yes: 'Ja, det gør jeg.',
    no: 'Nej, det gør jeg ikke.',
    en: 'Do you use social media yourself? Any other verb: answer with "gør".',
  },
  {
    verb: 'negative question → jo',
    q: 'Kan du ikke fortælle lidt mere om det?',
    yes: 'Jo, gerne.',
    no: 'Nej, desværre.',
    en: 'A question with "ikke" in it: "yes" is "jo", not "ja".',
  },
];

/* ── Question types ──────────────────────────────────────────────── */

export const QUESTION_TYPES: QuestionType[] = [
  {
    id: 'yes-no-opinion',
    title: 'Yes/no on your opinion',
    part: 'both',
    forms: ['Synes du, at …?', 'Mener du, at …?', 'Er du enig i, at …?'],
    cue: 'The question starts with the verb (Synes / Mener / Er). You owe a yes or no first.',
    wants: 'A clear yes or no, then your reason. Answer with the verb you heard.',
    echo: { from: 'Synes du, at …?', to: 'Ja, det synes jeg, fordi … / Nej, det synes jeg ikke, fordi …' },
    example: {
      q: 'Synes du, at alle børn skal lære at svømme i skolen?',
      qEn: 'Do you think all children should learn to swim at school?',
      a: 'Ja, det synes jeg, fordi Danmark har vand alle steder. For eksempel kan det redde liv om sommeren. Derfor synes jeg, at det skal være gratis for alle.',
      aEn: 'Yes, I do, because Denmark has water everywhere. For example, it can save lives in summer. So I think it should be free for everyone.',
    },
    openers: ['Ja, det synes jeg bestemt.', 'Nej, det synes jeg egentlig ikke.', 'Både ja og nej.'],
  },
  {
    id: 'why',
    title: 'Hvorfor: the reason behind something',
    part: 'both',
    forms: ['Hvorfor tror du, at …?', 'Hvorfor tror du, de gør det?', 'Hvad tror du, grunden er til, at …?'],
    cue: '"Hvorfor" (sounds like "vor-for") at the start. You are asked for causes, not your opinion.',
    wants: 'One or two causes, each with an example. "Tror du" means a guess is fine.',
    echo: { from: 'Hvorfor tror du, at …?', to: 'Jeg tror, det er, fordi …' },
    example: {
      q: 'Hvorfor tror du, at flere og flere arbejder hjemmefra?',
      qEn: 'Why do you think more and more people work from home?',
      a: 'Jeg tror, det især er, fordi teknologien er blevet bedre. Man kan holde møder på computeren. Derudover sparer man tid, fordi man ikke skal køre til arbejde. Derfor er det blevet mere almindeligt.',
      aEn: 'I think it’s mainly because technology has got better. You can hold meetings on the computer. Also, you save time because you don’t have to drive to work. That’s why it has become more common.',
    },
    openers: ['Jeg tror, det først og fremmest er, fordi …', 'Det kan skyldes, at …', 'En anden grund kan være, at …'],
  },
  {
    id: 'what-think',
    title: 'Hvad synes du om …: your view of a thing',
    part: 'both',
    forms: ['Hvad synes du om …?', 'Hvad mener du om …?', 'Hvad er din holdning til …?'],
    cue: '"Hvad synes du om" + a thing. Not yes/no: you describe your view.',
    wants: 'Your view in one sentence (good, bad, both), then why.',
    echo: { from: 'Hvad synes du om …?', to: 'Jeg synes, (at) … er …, fordi …' },
    example: {
      q: 'Hvad synes du om, at mange ældre bor alene?',
      qEn: 'What do you think about many elderly people living alone?',
      a: 'Jeg synes, det er lidt trist, fordi mange af dem bliver ensomme. For eksempel ser nogle ikke deres familie i flere uger. Derfor synes jeg, at kommunen skal hjælpe med fællesskaber for ældre.',
      aEn: 'I think it’s a bit sad, because many of them become lonely. For example, some don’t see their family for weeks. So I think the municipality should help with communities for the elderly.',
    },
    openers: ['Jeg synes, det er en god udvikling, fordi …', 'Jeg har blandede følelser, fordi …', 'Min holdning er, at …'],
  },
  {
    id: 'effect',
    title: 'Hvad betyder det: effects and consequences',
    part: 'both',
    forms: ['Hvad tror du, det betyder for …, at …?', 'Hvad betyder det for samfundet?', 'Hvilke konsekvenser kan det have?'],
    cue: '"betyder for" or "konsekvenser". You are asked what happens as a result.',
    wants: 'A result for a group of people (or society), and, if you can, a second, different result.',
    echo: { from: 'Hvad tror du, det betyder for børn, at …?', to: 'Jeg tror, det betyder, at børn …' },
    example: {
      q: 'Hvad tror du, det betyder for børn, at de bruger meget tid på skærme?',
      qEn: 'What do you think it means for children that they spend a lot of time on screens?',
      a: 'Jeg tror, det betyder, at de bevæger sig mindre. Det kan give problemer med sundheden. Men det kan også betyde, at de lærer meget om teknologi. Så det kan både være positivt og negativt.',
      aEn: 'I think it means they move less. That can cause health problems. But it can also mean they learn a lot about technology. So it can be both positive and negative.',
    },
    openers: ['Det kan have stor betydning for …', 'Konsekvensen er, at …', 'Det fører til, at …'],
  },
  {
    id: 'pros-cons',
    title: 'Fordele og ulemper: both sides',
    part: 'both',
    forms: ['Hvilke fordele og ulemper er der ved …?', 'Hvilke fordele og ulemper mener du, der kan være ved det for samfundet?'],
    cue: '"fordele og ulemper". The examiner expects both sides, then your conclusion.',
    wants: 'One advantage, one disadvantage, each with a reason, then which weighs more.',
    echo: { from: 'Hvilke fordele og ulemper er der ved …?', to: 'Der er både fordele og ulemper ved … En fordel er, at … En ulempe er, at …' },
    example: {
      q: 'Hvilke fordele og ulemper er der ved, at man kan handle på nettet?',
      qEn: 'What are the advantages and disadvantages of being able to shop online?',
      a: 'Der er både fordele og ulemper. En fordel er, at det er nemt, fordi man kan handle hjemmefra. En ulempe er, at de små butikker i byen mister kunder. Alt i alt synes jeg, at fordelene er størst, men vi skal passe på butikkerne.',
      aEn: 'There are both advantages and disadvantages. One advantage is that it’s easy, because you can shop from home. A disadvantage is that the small shops in town lose customers. All in all I think the advantages are bigger, but we must look after the shops.',
    },
    openers: ['På den ene side … På den anden side …', 'Den største fordel er, at …', 'Alt i alt mener jeg, at …'],
  },
  {
    id: 'what-can-be-done',
    title: 'Hvad kan man gøre: solutions',
    part: 'both',
    forms: ['Hvad kan man gøre for at …?', 'Hvad tror du, man kan gøre ved det?', 'Hvordan kan man løse det problem?'],
    cue: '"gøre for at" or "løse". You are asked for solutions.',
    wants: 'One or two concrete ideas, and who should do it (staten, kommunen, skolen, den enkelte).',
    echo: { from: 'Hvad kan man gøre for at …?', to: 'Man kan for eksempel …' },
    example: {
      q: 'Hvad kan man gøre for at få flere til at cykle?',
      qEn: 'What can be done to get more people to cycle?',
      a: 'Man kan for eksempel bygge flere og bedre cykelstier. Derudover kan arbejdspladserne lave gode steder at parkere cyklen. På den måde bliver det nemmere at vælge cyklen frem for bilen.',
      aEn: 'For example, you can build more and better cycle paths. In addition, workplaces can make good places to park bikes. That way it becomes easier to choose the bike over the car.',
    },
    openers: ['Det vigtigste er, at …', 'Kommunen kunne …', 'Den enkelte kan også …'],
  },
  {
    id: 'should',
    title: 'Bør / skal: what ought to happen',
    part: 'both',
    forms: ['Mener du, at … bør …?', 'Skal staten betale for …?', 'Synes du, det er rimeligt, at …?'],
    cue: '"bør", "skal" or "rimeligt". A question about right and wrong, or responsibility.',
    wants: 'Your position, why, and often a condition ("så længe …", "hvis …").',
    echo: { from: 'Mener du, at staten bør …?', to: 'Ja, jeg mener, at staten bør …, fordi …' },
    example: {
      q: 'Synes du, det er rimeligt, at man skal betale for at gå til tandlæge?',
      qEn: 'Do you think it’s fair that you have to pay to go to the dentist?',
      a: 'Nej, det synes jeg egentlig ikke. Tænderne er en del af kroppen, ligesom alt andet. Hvis man ikke har råd, går man ikke til tandlæge, og så bliver problemet større. Derfor synes jeg, at det burde være gratis, ligesom lægen.',
      aEn: 'No, I don’t really. Teeth are part of the body like everything else. If you can’t afford it, you don’t go to the dentist, and then the problem gets bigger. So I think it ought to be free, like the doctor.',
    },
    openers: ['Efter min mening bør man …', 'Det er rimeligt, så længe …', 'Det er ikke rimeligt, hvis …'],
  },
  {
    id: 'future',
    title: 'Tror du …: the future and guesses',
    part: 'both',
    forms: ['Tror du, at … vil …?', 'Tror du, det bliver anderledes i fremtiden?', 'Hvordan tror du, det ser ud om 20 år?'],
    cue: '"Tror du" + "i fremtiden" / "om … år" / "vil". A guess about what will happen.',
    wants: 'Your guess, why, and a "måske" or "det kommer an på" to show nuance.',
    echo: { from: 'Tror du, at … vil …?', to: 'Ja, det tror jeg. Jeg tror, at … vil …' },
    example: {
      q: 'Tror du, at flere vil spise mindre kød i fremtiden?',
      qEn: 'Do you think more people will eat less meat in the future?',
      a: 'Ja, det tror jeg. Mange unge tænker meget på klimaet, og der kommer flere gode vegetariske retter i supermarkedet. Men det kommer an på prisen. Hvis kød bliver dyrere, tror jeg, det sker hurtigere.',
      aEn: 'Yes, I think so. Many young people think a lot about the climate, and more good vegetarian dishes are arriving in the supermarket. But it depends on the price. If meat gets more expensive, I think it will happen faster.',
    },
    openers: ['Det er svært at sige, men …', 'Måske bliver det …', 'Det kommer an på, om …'],
  },
  {
    id: 'problem',
    title: 'Er det et problem: problems and risks',
    part: 'both',
    forms: ['Er det et problem, at …?', 'Kan der være nogen problemer ved …?', 'Mener du, der kan være nogen problemer ved det?'],
    cue: '"problem" or "problemer ved". Usually a yes/no question: answer it first.',
    wants: 'Yes/no, the biggest problem, who it hurts, and how serious it is.',
    echo: { from: 'Kan der være nogen problemer ved …?', to: 'Ja, det kan der godt. Det største problem er, at …' },
    example: {
      q: 'Kan der være nogen problemer ved, at mange unge tager et sabbatår?',
      qEn: 'Can there be any problems with many young people taking a gap year?',
      a: 'Ja, det kan der godt. Det største problem er, at nogle mister lysten til at studere. Men for de fleste er det godt, fordi de finder ud af, hvad de vil. Så jeg synes ikke, det er et stort problem.',
      aEn: 'Yes, there can. The biggest problem is that some lose the wish to study. But for most it’s good, because they find out what they want. So I don’t think it’s a big problem.',
    },
    openers: ['Det kan gå ud over …', 'Det er et problem både for den enkelte og for samfundet.', 'Det er ikke et stort problem, hvis …'],
  },
  {
    id: 'how',
    title: 'Hvordan: how something works or happens',
    part: 'both',
    forms: ['Hvordan kan man …?', 'Hvordan påvirker det …?', 'Hvordan er det i dit hjemland?'],
    cue: '"Hvordan" (sounds like "vor-dan"). Explain a way, a process, or a situation.',
    wants: 'A description in two or three steps, or a comparison.',
    echo: { from: 'Hvordan påvirker det …?', to: 'Det påvirker … på den måde, at …' },
    example: {
      q: 'Hvordan påvirker det familien, når begge forældre arbejder fuld tid?',
      qEn: 'How does it affect the family when both parents work full time?',
      a: 'Det påvirker familien på den måde, at der er mindre tid sammen. Børnene er længe i institution, og om aftenen er alle trætte. Til gengæld har familien flere penge. Så det er en balance.',
      aEn: 'It affects the family in that there is less time together. The children are in childcare for a long time, and in the evening everyone is tired. On the other hand the family has more money. So it’s a balance.',
    },
    openers: ['Det sker for eksempel ved, at …', 'Først … og så …', 'Det kan man gøre ved at …'],
  },
  {
    id: 'which',
    title: 'Hvilke / Hvad er: name some things',
    part: 'both',
    forms: ['Hvilke muligheder er der for …?', 'Hvad er de vigtigste grunde til …?', 'Hvem har ansvaret for …?'],
    cue: '"Hvilke" (sounds like "vil-ge") or "Hvem". You are asked to list or point to someone.',
    wants: 'Two or three items, numbered, each with half a sentence of detail.',
    echo: { from: 'Hvilke muligheder er der for …?', to: 'Der er flere muligheder. For det første … For det andet …' },
    example: {
      q: 'Hvem har ansvaret for, at børn spiser sundt?',
      qEn: 'Who is responsible for children eating healthily?',
      a: 'Jeg synes, at det først og fremmest er forældrene, fordi børnene spiser det meste derhjemme. Men skolen har også et ansvar, for eksempel med en god skolemad. Så det er et fælles ansvar.',
      aEn: 'I think it’s first and foremost the parents, because the children eat most of their food at home. But the school also has a responsibility, for example with good school meals. So it’s a shared responsibility.',
    },
    openers: ['Der er flere ting.', 'For det første … For det andet … Til sidst …', 'Det er først og fremmest …'],
  },
  {
    id: 'personal',
    title: 'Dig selv: your own experience and your country',
    part: 'both',
    forms: ['Har du selv prøvet …?', 'Kender du nogen, der …?', 'Hvordan er det i dit hjemland?', 'Er det anderledes i dit hjemland?'],
    cue: '"du selv", "kender du", "dit hjemland". Here a personal answer is welcome.',
    wants: 'A short yes/no, one real detail, then back to the general point.',
    echo: { from: 'Har du selv prøvet …?', to: 'Ja, det har jeg. / Nej, det har jeg ikke, men …' },
    example: {
      q: 'Er det anderledes i dit hjemland?',
      qEn: 'Is it different in your home country?',
      a: 'Ja, det er lidt anderledes. I mit hjemland bor familien tit sammen, så de ældre bor sjældent alene. Men det ændrer sig også i de store byer. Så jeg tror, det bliver mere og mere ligesom i Danmark.',
      aEn: 'Yes, it’s a bit different. In my home country the family often lives together, so older people rarely live alone. But that is changing in the big cities too. So I think it is becoming more and more like Denmark.',
    },
    openers: ['I mit hjemland er det sådan, at …', 'Jeg har selv oplevet, at …', 'Det minder om Danmark, men …'],
  },
  {
    id: 'clarify',
    title: 'Delprøve 1: "I didn’t quite understand …"',
    part: 'd1',
    forms: ['Du sagde …, men jeg forstod det ikke rigtigt. Kan du forklare, hvad du mener med …?', 'Hvad mener du med …?'],
    cue: '"forstod det ikke" or "hvad mener du med". The examiner wants a word or idea from your talk explained.',
    wants: 'A simple explanation in other words, and an example. Never repeat the same sentence.',
    echo: { from: 'Hvad mener du med …?', to: 'Med … mener jeg, at … For eksempel …' },
    example: {
      q: 'Du sagde, at velfærdsstaten er et sikkerhedsnet, men jeg forstod det ikke rigtigt. Kan du forklare, hvad du mener?',
      qEn: 'You said the welfare state is a safety net, but I didn’t quite understand. Can you explain what you mean?',
      a: 'Ja, selvfølgelig. Det, jeg mener, er, at staten hjælper, hvis man falder. For eksempel får man hjælp, hvis man bliver syg eller mister sit arbejde. Det er det, jeg kalder et sikkerhedsnet.',
      aEn: 'Yes, of course. What I mean is that the state helps if you fall. For example, you get help if you get ill or lose your job. That is what I call a safety net.',
    },
    openers: ['Ja, selvfølgelig.', 'Det, jeg mener, er, at …', 'Med andre ord …'],
  },
  {
    id: 'elaborate',
    title: 'Delprøve 1: "Can’t you tell me more …?"',
    part: 'd1',
    forms: ['Du sagde, at … Kan du ikke fortælle lidt mere om det?', 'Kan du give et eksempel?'],
    cue: '"fortælle lidt mere" or "give et eksempel". Note "Kan du ikke …?" is a polite request: answer "Jo".',
    wants: 'More detail on a point from your talk: an example, a number, a group of people.',
    echo: { from: 'Kan du ikke fortælle lidt mere om …?', to: 'Jo, gerne. Det handler om, at …' },
    example: {
      q: 'Du sagde, at mange danskere er medlem af en forening. Kan du ikke fortælle lidt mere om det?',
      qEn: 'You said many Danes are members of a club. Can’t you tell me a bit more about it?',
      a: 'Jo, gerne. I Danmark er der foreninger for næsten alt, for eksempel sport, musik og haver. De fleste bliver drevet af frivillige. På den måde møder man andre mennesker og bliver en del af fællesskabet.',
      aEn: 'Yes, gladly. In Denmark there are clubs for almost everything, for example sport, music and gardens. Most are run by volunteers. That way you meet other people and become part of the community.',
    },
    openers: ['Jo, gerne.', 'Et godt eksempel er …', 'Det handler om, at …'],
  },
  {
    id: 'contrast',
    title: 'Delprøve 1: "… but why then …?"',
    part: 'd1',
    forms: ['Du sagde, at …, men hvorfor tror du så, at …?', 'Men er det ikke sådan, at …?'],
    cue: '"men hvorfor … så" or "er det ikke …". The examiner points at something that seems to contradict you.',
    wants: 'Stay calm: accept the point, then explain how both can be true.',
    echo: { from: 'Men hvorfor tror du så, at …?', to: 'Det er rigtigt, at … men det hænger sammen med, at …' },
    example: {
      q: 'Du sagde, at danskerne er glade for deres skat, men hvorfor tror du så, at mange klager over den?',
      qEn: 'You said Danes are happy with their taxes, but why then do you think many complain about them?',
      a: 'Det er et godt spørgsmål. Det er rigtigt, at mange klager, især når de ser lønsedlen. Men når de bliver syge eller skal have børn i skole, er de glade for systemet. Så man kan godt klage og stadig støtte det.',
      aEn: 'That’s a good question. It’s true that many complain, especially when they see their payslip. But when they get ill or have children at school, they are glad of the system. So you can complain and still support it.',
    },
    openers: ['Det er et godt spørgsmål.', 'Det er rigtigt, at …, men …', 'Selvom …, så …'],
  },
  {
    id: 'picture',
    title: 'Delprøve 2: the picture',
    part: 'd2',
    forms: ['Hvad ser du på billedet?', 'Hvorfor tror du, de gør det?', 'Hvorfor tror du, nogle vælger at …?'],
    cue: '"billedet" or "de" (the people in it). Start from what you see, then move to why.',
    wants: 'Say what is in the picture in one sentence, then the reason or feeling behind it.',
    echo: { from: 'Hvorfor tror du, de gør det?', to: 'Jeg tror, de gør det, fordi …' },
    example: {
      q: 'Billedet viser en familie, der spiser aftensmad sammen. Hvorfor tror du, mange synes, det er vigtigt?',
      qEn: 'The picture shows a family eating dinner together. Why do you think many find that important?',
      a: 'På billedet ser jeg en familie, der hygger sig ved bordet. Jeg tror, mange synes, det er vigtigt, fordi det er det eneste tidspunkt, hvor alle er samlet. Her kan man snakke om dagen. Derfor er aftensmaden vigtig for mange danske familier.',
      aEn: 'In the picture I see a family enjoying themselves at the table. I think many find it important because it’s the only time when everyone is together. Here you can talk about the day. That’s why dinner matters to many Danish families.',
    },
    openers: ['På billedet ser jeg …', 'Det ser ud, som om …', 'Jeg tror, de gør det, fordi …'],
  },
];

/* ── The phrase bank ──────────────────────────────────────────────── */

export const PHRASE_GROUPS: PhraseGroup[] = [
  {
    id: 'time',
    title: 'Buy a few seconds',
    use: 'The first second after a question. Say one of these while you find your answer: silence is worse than a filler.',
    phrases: [
      { da: 'Det er et godt spørgsmål.', en: 'That’s a good question.' },
      { da: 'Lad mig lige tænke.', en: 'Let me just think.' },
      { da: 'Hmm, det er svært at sige, men …', en: 'Hmm, that’s hard to say, but …' },
      { da: 'Det har jeg faktisk ikke tænkt så meget over, men …', en: 'I haven’t actually thought much about that, but …' },
      { da: 'Ja, altså …', en: 'Well, you see …' },
      { da: 'Hvordan skal jeg sige det …', en: 'How shall I put it …' },
      { da: 'Det kommer lidt an på, hvordan man ser på det.', en: 'It depends a bit on how you look at it.' },
    ],
  },
  {
    id: 'opinion',
    title: 'Give your opinion',
    use: 'synes = a feeling or taste · mener = a considered view · tror = a guess or belief. Use the verb the examiner used.',
    phrases: [
      { da: 'Jeg synes, at …', en: 'I think (feel) that …' },
      { da: 'Jeg mener, at …', en: 'I believe (my view is) that …' },
      { da: 'Jeg tror, at …', en: 'I think (guess) that …' },
      { da: 'Efter min mening …', en: 'In my opinion …' },
      { da: 'Personligt synes jeg, at …', en: 'Personally, I think that …' },
      { da: 'Min holdning er, at …', en: 'My position is that …' },
      { da: 'Hvis du spørger mig, så …', en: 'If you ask me, …' },
      { da: 'Jeg er ikke helt sikker, men jeg tror, at …', en: 'I’m not quite sure, but I think that …' },
    ],
  },
  {
    id: 'reason',
    title: 'Give a reason',
    use: 'Every opinion needs one. "fordi" puts "ikke" before the verb: "fordi de ikke har tid".',
    phrases: [
      { da: '… fordi …', en: '… because …' },
      { da: 'Det er, fordi …', en: 'That’s because …' },
      { da: 'Det skyldes, at …', en: 'It’s due to the fact that …' },
      { da: 'Grunden er, at …', en: 'The reason is that …' },
      { da: 'En vigtig grund er, at …', en: 'An important reason is that …' },
      { da: 'Det hænger sammen med, at …', en: 'It has to do with the fact that …' },
      { da: 'Det handler om, at …', en: 'It’s about …' },
    ],
  },
  {
    id: 'example',
    title: 'Give an example',
    use: 'An example makes a short answer twice as long and twice as clear.',
    phrases: [
      { da: 'For eksempel …', en: 'For example …' },
      { da: 'Et godt eksempel er …', en: 'A good example is …' },
      { da: 'Det kan for eksempel være …', en: 'It could be, for example, …' },
      { da: 'Det ser man for eksempel, når …', en: 'You see that, for example, when …' },
      { da: 'Hvis vi tager … som eksempel, så …', en: 'If we take … as an example, …' },
      { da: 'Jeg har læst, at …', en: 'I have read that …' },
    ],
  },
  {
    id: 'add',
    title: 'Add a point',
    use: 'To keep talking after your first point. Derudover and Desuden pull the verb forward.',
    phrases: [
      { da: 'Derudover …', en: 'In addition …' },
      { da: 'Desuden …', en: 'Besides …' },
      { da: 'Og så …', en: 'And then …' },
      { da: 'Det samme gælder for …', en: 'The same goes for …' },
      { da: 'For det første … For det andet …', en: 'First … Second …' },
      { da: 'Til sidst …', en: 'Finally …' },
      { da: 'Ikke nok med det, …', en: 'Not only that, …' },
    ],
  },
  {
    id: 'contrast',
    title: 'Show the other side',
    use: 'Nuance scores well. Use one of these to add a "but" before you conclude.',
    phrases: [
      { da: 'Men …', en: 'But …' },
      { da: 'På den anden side …', en: 'On the other hand …' },
      { da: 'Til gengæld …', en: 'Then again / in return …' },
      { da: 'Alligevel …', en: 'Even so …' },
      { da: 'Selvom …, så …', en: 'Even though …, …' },
      { da: 'Det er rigtigt, at …, men …', en: 'It’s true that …, but …' },
      { da: 'Jeg forstår godt, at …, men …', en: 'I do understand that …, but …' },
    ],
  },
  {
    id: 'pros-cons',
    title: 'Advantages and disadvantages',
    use: 'The broader question in Delprøve 2 nearly always asks for both sides.',
    phrases: [
      { da: 'Der er både fordele og ulemper.', en: 'There are both advantages and disadvantages.' },
      { da: 'En stor fordel er, at …', en: 'A big advantage is that …' },
      { da: 'En ulempe kan være, at …', en: 'A disadvantage can be that …' },
      { da: 'På den ene side … På den anden side …', en: 'On the one hand … On the other hand …' },
      { da: 'Det positive er, at …', en: 'The positive thing is that …' },
      { da: 'Det negative er, at …', en: 'The negative thing is that …' },
      { da: 'Jeg synes, at fordelene er større end ulemperne.', en: 'I think the advantages outweigh the disadvantages.' },
    ],
  },
  {
    id: 'result',
    title: 'Results and consequences',
    use: 'For "hvad betyder det" and to link a reason to its effect.',
    phrases: [
      { da: 'Derfor …', en: 'Therefore / that’s why …' },
      { da: 'Det betyder, at …', en: 'That means that …' },
      { da: 'Det fører til, at …', en: 'That leads to …' },
      { da: 'Det kan gå ud over …', en: 'That can hurt / affect …' },
      { da: 'På den måde …', en: 'That way …' },
      { da: 'Resultatet er, at …', en: 'The result is that …' },
      { da: 'Så …', en: 'So …' },
    ],
  },
  {
    id: 'future',
    title: 'Guess and talk about the future',
    use: 'For "Tror du …?" and "i fremtiden". Hedging words show good command.',
    phrases: [
      { da: 'I fremtiden tror jeg, at …', en: 'In the future I think that …' },
      { da: 'Måske …', en: 'Maybe …' },
      { da: 'Det kan godt være, at …', en: 'It may well be that …' },
      { da: 'Det kommer an på, om …', en: 'It depends on whether …' },
      { da: 'Jeg forestiller mig, at …', en: 'I imagine that …' },
      { da: 'Det bliver nok mere almindeligt.', en: 'It will probably become more common.' },
      { da: 'Det er svært at forudsige.', en: 'It’s hard to predict.' },
    ],
  },
  {
    id: 'agree',
    title: 'Agree, disagree, partly',
    use: 'When the examiner says something and asks what you think of it.',
    phrases: [
      { da: 'Det er jeg enig i.', en: 'I agree with that.' },
      { da: 'Det er jeg ikke helt enig i.', en: 'I don’t quite agree with that.' },
      { da: 'Det har du ret i.', en: 'You’re right about that.' },
      { da: 'Ja, det kan man godt sige.', en: 'Yes, you could say that.' },
      { da: 'Både ja og nej.', en: 'Both yes and no.' },
      { da: 'Det afhænger af situationen.', en: 'It depends on the situation.' },
    ],
  },
  {
    id: 'society',
    title: 'Talk about society',
    use: 'PD3 questions are about society. These lift a personal answer to the general level.',
    phrases: [
      { da: 'I Danmark …', en: 'In Denmark …' },
      { da: 'I det danske samfund …', en: 'In Danish society …' },
      { da: 'Mange danskere …', en: 'Many Danes …' },
      { da: 'Det er en stor debat i Danmark.', en: 'It’s a big debate in Denmark.' },
      { da: 'Det er vigtigt både for den enkelte og for samfundet.', en: 'It matters both for the individual and for society.' },
      { da: 'Det er staten, der har ansvaret for …', en: 'It’s the state that is responsible for …' },
      { da: 'Kommunen skal sørge for, at …', en: 'The municipality must make sure that …' },
      { da: 'Det koster mange penge for samfundet.', en: 'It costs society a lot of money.' },
    ],
  },
  {
    id: 'personal',
    title: 'Bring in your own experience',
    use: 'For "du selv" and "dit hjemland" questions, or to back up an opinion. Keep it short, then back to society.',
    phrases: [
      { da: 'I mit hjemland er det sådan, at …', en: 'In my home country it’s like this: …' },
      { da: 'Det er lidt anderledes i mit hjemland.', en: 'It’s a bit different in my home country.' },
      { da: 'Da jeg kom til Danmark, lagde jeg mærke til, at …', en: 'When I came to Denmark, I noticed that …' },
      { da: 'Jeg har selv oplevet, at …', en: 'I have experienced myself that …' },
      { da: 'Jeg kender en, der …', en: 'I know someone who …' },
      { da: 'Hvis jeg skal tale ud fra mig selv, så …', en: 'If I speak from my own experience, …' },
    ],
  },
  {
    id: 'picture',
    title: 'Describe a picture (Delprøve 2)',
    use: 'One sentence of description, then move to the question. Don’t describe every detail.',
    phrases: [
      { da: 'På billedet ser jeg …', en: 'In the picture I see …' },
      { da: 'Billedet viser …', en: 'The picture shows …' },
      { da: 'Det ligner …', en: 'It looks like …' },
      { da: 'Det ser ud, som om de …', en: 'It looks as if they …' },
      { da: 'I forgrunden … I baggrunden …', en: 'In the foreground … In the background …' },
      { da: 'Det første billede viser …, mens det andet viser …', en: 'The first picture shows …, while the second shows …' },
    ],
  },
  {
    id: 'conclude',
    title: 'Round off and stop',
    use: 'End every answer cleanly. Then stop talking: the examiner will ask the next question.',
    phrases: [
      { da: 'Så alt i alt …', en: 'So all in all …' },
      { da: 'Kort sagt …', en: 'In short …' },
      { da: 'Derfor mener jeg, at …', en: 'That’s why I believe that …' },
      { da: 'Så det er min holdning.', en: 'So that’s my position.' },
      { da: 'Så det er et fælles ansvar.', en: 'So it’s a shared responsibility.' },
    ],
  },
  {
    id: 'rescue',
    title: 'Rescue: when you’re stuck',
    use: 'Asking is normal and costs little. Say it in Danish, calmly, and carry on.',
    phrases: [
      { da: 'Undskyld, kan du gentage spørgsmålet?', en: 'Sorry, can you repeat the question?' },
      { da: 'Undskyld, jeg forstod ikke helt spørgsmålet.', en: 'Sorry, I didn’t quite understand the question.' },
      { da: 'Kan du sige det på en anden måde?', en: 'Can you say it in another way?' },
      { da: 'Spørger du, om …?', en: 'Are you asking whether …?' },
      { da: 'Hvad hedder det nu …', en: 'What’s it called again …' },
      { da: 'Jeg kan ikke lige komme på ordet, men det er en slags …', en: 'I can’t think of the word, but it’s a kind of …' },
      { da: 'Undskyld, jeg mener …', en: 'Sorry, I mean …' },
      { da: 'Det, jeg prøver at sige, er, at …', en: 'What I’m trying to say is that …' },
      { da: 'Hvor var jeg … ja, …', en: 'Where was I … yes, …' },
    ],
  },
];

/* ── Listening: how Danish really sounds ─────────────────────────── */

export const REDUCTIONS: Reduction[] = [
  { written: 'hvad', sounds: 'va', en: 'what: the h and d are silent', example: 'Hvad synes du?' },
  { written: 'hvorfor', sounds: 'vor-for', en: 'why: the h is silent in every hv- word', example: 'Hvorfor tror du det?' },
  { written: 'hvordan', sounds: 'vor-dan', en: 'how', example: 'Hvordan er det i dit hjemland?' },
  { written: 'hvilke', sounds: 'vil-ge', en: 'which (plural)', example: 'Hvilke fordele er der?' },
  { written: 'jeg', sounds: 'yai', en: 'I', example: 'Jeg ved det ikke.' },
  { written: 'mig · dig · sig', sounds: 'mai · dai · sai', en: 'me · you · oneself', example: 'Det er svært for mig.' },
  { written: 'det', sounds: 'de', en: 'it: the t is silent', example: 'Det er rigtigt.' },
  { written: 'og · at (to)', sounds: 'o / å', en: 'and · to (before a verb): they sound the same', example: 'Det er vigtigt at spise og sove.' },
  { written: 'er', sounds: 'air (short)', en: 'is / are', example: 'Hvad er problemet?' },
  { written: 'har', sounds: 'ha', en: 'have / has: the r is silent', example: 'Har du prøvet det?' },
  { written: 'ikke', sounds: 'ig-ge', en: 'not', example: 'Det synes jeg ikke.' },
  { written: 'meget', sounds: 'mai-eth', en: 'very / much', example: 'Det er meget dyrt.' },
  { written: 'noget · nogle / nogen', sounds: 'no-eth · no-en', en: 'something · some / any', example: 'Er der nogen problemer?' },
  { written: 'også', sounds: 'os-se', en: 'also', example: 'Det er også dyrt.' },
  { written: 'synes', sounds: 'süns', en: 'think (feel): one syllable in speech', example: 'Hvad synes du om det?' },
  { written: 'siger · tager · bliver', sounds: 'seer · tar · bleer', en: 'says · takes · becomes: the g/v disappears', example: 'Hvad siger du til det?' },
  { written: 'skal · vil', sounds: 'ska · ve', en: 'shall / must · will', example: 'Hvad skal man gøre?' },
  { written: 'spørgsmål', sounds: 'spurs-mol', en: 'question: the g is silent', example: 'Det er et godt spørgsmål.' },
  { written: 'mad · gade · hedder', sounds: 'soft d, like English "the"', en: 'a d after a vowel is soft', example: 'Hvad hedder det?' },
];

/** Things the examiner says (heard first, then revealed), with their meaning. */
export const EXAMINER_LINES: DaEn[] = [
  { da: 'Hvad synes du om det?', en: 'What do you think of that?' },
  { da: 'Kan du fortælle lidt mere om det?', en: 'Can you tell me a bit more about it?' },
  { da: 'Kan du give et eksempel?', en: 'Can you give an example?' },
  { da: 'Hvad mener du med det?', en: 'What do you mean by that?' },
  { da: 'Hvorfor tror du, det er sådan?', en: 'Why do you think it’s like that?' },
  { da: 'Hvordan er det i dit hjemland?', en: 'What is it like in your home country?' },
  { da: 'Er du enig i det?', en: 'Do you agree with that?' },
  { da: 'Hvorfor, eller hvorfor ikke?', en: 'Why, or why not?' },
  { da: 'Tror du, det vil ændre sig i fremtiden?', en: 'Do you think it will change in the future?' },
  { da: 'Hvad tror du, man kan gøre ved det?', en: 'What do you think can be done about it?' },
  { da: 'Hvilke fordele og ulemper er der ved det?', en: 'What are the advantages and disadvantages of it?' },
  { da: 'Du sagde, at det er vigtigt. Hvorfor?', en: 'You said it’s important. Why?' },
  { da: 'Har du selv nogen erfaring med det?', en: 'Do you have any experience of it yourself?' },
  { da: 'Mener du, det er staten, der skal betale for det?', en: 'Do you think it’s the state that should pay for it?' },
  { da: 'Så du mener altså, at det er et problem?', en: 'So you’re saying it is a problem?' },
  { da: 'Tak. Så går vi videre.', en: 'Thank you. Then we’ll move on.' },
];

/* ── Words ────────────────────────────────────────────────────────── */

export const WORD_GROUPS: WordGroup[] = [
  {
    id: 'verbs',
    title: 'The 30 verbs you will use most',
    hint: 'infinitive · present · past · perfect (har/er + participle)',
    items: [
      { da: 'være', en: 'be', forms: 'er · var · har været' },
      { da: 'have', en: 'have', forms: 'har · havde · har haft' },
      { da: 'gøre', en: 'do, make', forms: 'gør · gjorde · har gjort' },
      { da: 'blive', en: 'become, stay', forms: 'bliver · blev · er blevet' },
      { da: 'få', en: 'get, receive', forms: 'får · fik · har fået' },
      { da: 'tage', en: 'take', forms: 'tager · tog · har taget' },
      { da: 'give', en: 'give', forms: 'giver · gav · har givet' },
      { da: 'gå', en: 'go, walk', forms: 'går · gik · er/har gået' },
      { da: 'komme', en: 'come', forms: 'kommer · kom · er kommet' },
      { da: 'sige', en: 'say', forms: 'siger · sagde · har sagt' },
      { da: 'se', en: 'see', forms: 'ser · så · har set' },
      { da: 'vide', en: 'know (a fact)', forms: 'ved · vidste · har vidst' },
      { da: 'kende', en: 'know (a person, place)', forms: 'kender · kendte · har kendt' },
      { da: 'synes', en: 'think, feel', forms: 'synes · syntes · har syntes' },
      { da: 'mene', en: 'believe, mean', forms: 'mener · mente · har ment' },
      { da: 'tro', en: 'think, believe', forms: 'tror · troede · har troet' },
      { da: 'tænke', en: 'think (about)', forms: 'tænker · tænkte · har tænkt' },
      { da: 'betyde', en: 'mean', forms: 'betyder · betød · har betydet' },
      { da: 'bruge', en: 'use, spend', forms: 'bruger · brugte · har brugt' },
      { da: 'arbejde', en: 'work', forms: 'arbejder · arbejdede · har arbejdet' },
      { da: 'betale', en: 'pay', forms: 'betaler · betalte · har betalt' },
      { da: 'hjælpe', en: 'help', forms: 'hjælper · hjalp · har hjulpet' },
      { da: 'vælge', en: 'choose', forms: 'vælger · valgte · har valgt' },
      { da: 'lære', en: 'learn, teach', forms: 'lærer · lærte · har lært' },
      { da: 'forstå', en: 'understand', forms: 'forstår · forstod · har forstået' },
      { da: 'leve', en: 'live (be alive)', forms: 'lever · levede · har levet' },
      { da: 'bo', en: 'live (reside)', forms: 'bor · boede · har boet' },
      { da: 'føle', en: 'feel', forms: 'føler · følte · har følt' },
      { da: 'ændre', en: 'change', forms: 'ændrer · ændrede · har ændret' },
      { da: 'stige · falde', en: 'rise · fall', forms: 'stiger · steg · er steget · falder · faldt · er faldet' },
    ],
  },
  {
    id: 'modals',
    title: 'Modal verbs',
    hint: 'followed by an infinitive with no "at"',
    items: [
      { da: 'kan', en: 'can', forms: 'kunne · har kunnet' },
      { da: 'skal', en: 'must, shall, will', forms: 'skulle · har skullet' },
      { da: 'vil', en: 'want to, will', forms: 'ville · har villet' },
      { da: 'bør', en: 'should, ought to', forms: 'burde · har burdet' },
      { da: 'må', en: 'may, must', forms: 'måtte · har måttet' },
      { da: 'behøver ikke', en: 'need not', forms: 'behøvede ikke' },
    ],
  },
  {
    id: 'judge',
    title: 'Words that judge',
    hint: 'Det er + adjective (+ at …)',
    items: [
      { da: 'vigtig', en: 'important' },
      { da: 'nødvendig', en: 'necessary' },
      { da: 'svær · let / nem', en: 'hard · easy' },
      { da: 'dyr · billig', en: 'expensive · cheap' },
      { da: 'rimelig · urimelig', en: 'fair · unfair' },
      { da: 'sund · usund', en: 'healthy · unhealthy' },
      { da: 'farlig', en: 'dangerous' },
      { da: 'almindelig', en: 'common, ordinary' },
      { da: 'mulig · umulig', en: 'possible · impossible' },
      { da: 'positiv · negativ', en: 'positive · negative' },
      { da: 'god · bedre · bedst', en: 'good · better · best' },
      { da: 'dårlig · værre · værst', en: 'bad · worse · worst' },
      { da: 'stor · større · størst', en: 'big · bigger · biggest' },
      { da: 'trist', en: 'sad' },
      { da: 'spændende', en: 'exciting, interesting' },
      { da: 'praktisk', en: 'practical' },
    ],
  },
  {
    id: 'society',
    title: 'Society nouns',
    hint: 'the word · the plural or "the …" form',
    items: [
      { da: 'samfund', en: 'society', forms: 'et · samfundet' },
      { da: 'stat', en: 'state', forms: 'en · staten' },
      { da: 'kommune', en: 'municipality', forms: 'en · kommunen' },
      { da: 'borger', en: 'citizen', forms: 'en · borgere' },
      { da: 'skat', en: 'tax', forms: 'en · skatten' },
      { da: 'velfærd', en: 'welfare', forms: 'en · velfærdssamfundet' },
      { da: 'arbejdsmarked', en: 'labour market', forms: 'et · arbejdsmarkedet' },
      { da: 'arbejdsløshed', en: 'unemployment', forms: 'en · arbejdsløs (adj)' },
      { da: 'uddannelse', en: 'education', forms: 'en · uddannelser' },
      { da: 'sundhed', en: 'health', forms: 'en · sundhedsvæsenet (health service)' },
      { da: 'miljø', en: 'environment', forms: 'et · miljøet' },
      { da: 'klima', en: 'climate', forms: 'et · klimaet' },
      { da: 'familie', en: 'family', forms: 'en · familier' },
      { da: 'ældre · unge', en: 'the elderly · young people', forms: 'de ældre · de unge' },
      { da: 'fællesskab', en: 'community', forms: 'et · fællesskabet' },
      { da: 'forening', en: 'club, association', forms: 'en · foreninger' },
      { da: 'frivillig', en: 'volunteer', forms: 'en · frivillige' },
      { da: 'ansvar', en: 'responsibility', forms: 'et · ansvaret' },
      { da: 'mulighed', en: 'possibility, chance', forms: 'en · muligheder' },
      { da: 'problem · løsning', en: 'problem · solution', forms: 'et · problemer · en · løsninger' },
      { da: 'udfordring', en: 'challenge', forms: 'en · udfordringer' },
      { da: 'fordel · ulempe', en: 'advantage · disadvantage', forms: 'en · fordele · en · ulemper' },
      { da: 'holdning', en: 'attitude, position', forms: 'en · holdninger' },
      { da: 'udvikling', en: 'development', forms: 'en · udviklingen' },
    ],
  },
  {
    id: 'small',
    title: 'Small words that make you sound Danish',
    hint: 'put them after the verb: "Det er faktisk …"',
    items: [
      { da: 'også', en: 'also' },
      { da: 'kun', en: 'only' },
      { da: 'især', en: 'especially' },
      { da: 'faktisk', en: 'actually' },
      { da: 'egentlig', en: 'really, actually' },
      { da: 'jo', en: 'you know, of course (shared knowledge)' },
      { da: 'nok', en: 'probably' },
      { da: 'vel', en: 'I suppose' },
      { da: 'stadig', en: 'still' },
      { da: 'allerede', en: 'already' },
      { da: 'ret', en: 'quite, fairly' },
      { da: 'helt', en: 'completely' },
      { da: 'næsten', en: 'almost' },
      { da: 'altså', en: 'so, well, that is' },
      { da: 'selvfølgelig', en: 'of course' },
      { da: 'måske', en: 'maybe' },
    ],
  },
  {
    id: 'time',
    title: 'Time and how often',
    hint: 'great sentence openers (the verb comes next)',
    items: [
      { da: 'i dag · nu om dage', en: 'today · nowadays' },
      { da: 'før i tiden', en: 'in the past' },
      { da: 'i fremtiden', en: 'in the future' },
      { da: 'for ti år siden', en: 'ten years ago' },
      { da: 'om ti år', en: 'in ten years' },
      { da: 'altid · aldrig', en: 'always · never' },
      { da: 'ofte · tit', en: 'often' },
      { da: 'nogle gange', en: 'sometimes' },
      { da: 'sjældent', en: 'rarely' },
      { da: 'hele tiden', en: 'all the time' },
      { da: 'mere og mere', en: 'more and more' },
    ],
  },
  {
    id: 'people',
    title: 'Talking about people',
    hint: 'general subjects for society answers',
    items: [
      { da: 'man', en: 'one, you, people (in general)' },
      { da: 'folk · mennesker', en: 'people' },
      { da: 'mange', en: 'many' },
      { da: 'de fleste', en: 'most people' },
      { da: 'nogle', en: 'some' },
      { da: 'alle', en: 'everyone' },
      { da: 'ingen', en: 'no one' },
      { da: 'den enkelte', en: 'the individual' },
      { da: 'både … og …', en: 'both … and …' },
    ],
  },
  {
    id: 'linkers',
    title: 'Linking words',
    hint: '★ = sub-clause: "ikke" goes before the verb after these',
    items: [
      { da: 'og · men · eller', en: 'and · but · or' },
      { da: 'for · så', en: 'for (because) · so' },
      { da: 'fordi ★', en: 'because' },
      { da: 'hvis ★', en: 'if' },
      { da: 'når ★', en: 'when (every time, or future)' },
      { da: 'da ★', en: 'when (once, in the past) · since' },
      { da: 'selvom ★', en: 'even though' },
      { da: 'mens ★', en: 'while' },
      { da: 'så længe ★', en: 'as long as' },
      { da: 'så … at ★', en: 'so … that' },
      { da: 'derfor', en: 'therefore (verb comes next)' },
      { da: 'alligevel', en: 'even so (verb comes next)' },
    ],
  },
];

/* ── Exam morning ─────────────────────────────────────────────────── */

/** The phrases to have ready on the morning of the exam. */
export const MUST_HAVE: DaEn[] = [
  { da: 'Det er et godt spørgsmål.', en: 'That’s a good question.' },
  { da: 'Ja, det synes jeg, fordi …', en: 'Yes, I do, because …' },
  { da: 'Nej, det tror jeg egentlig ikke, fordi …', en: 'No, I don’t really think so, because …' },
  { da: 'Jeg tror, det er, fordi …', en: 'I think it’s because …' },
  { da: 'Det betyder, at …', en: 'That means that …' },
  { da: 'For eksempel …', en: 'For example …' },
  { da: 'Derudover …', en: 'In addition …' },
  { da: 'På den anden side …', en: 'On the other hand …' },
  { da: 'Der er både fordele og ulemper.', en: 'There are both advantages and disadvantages.' },
  { da: 'Det kommer an på, om …', en: 'It depends on whether …' },
  { da: 'Det er vigtigt både for den enkelte og for samfundet.', en: 'It matters both for the individual and for society.' },
  { da: 'Derfor mener jeg, at …', en: 'That’s why I believe that …' },
  { da: 'Så alt i alt …', en: 'So all in all …' },
  { da: 'Undskyld, kan du gentage spørgsmålet?', en: 'Sorry, can you repeat the question?' },
  { da: 'Jeg kan ikke lige komme på ordet, men …', en: 'I can’t think of the word, but …' },
  { da: 'Undskyld, jeg mener …', en: 'Sorry, I mean …' },
];

export const EXAM_TIPS: ExamTip[] = [
  {
    title: 'Answer first, then build',
    body: 'Your first sentence answers the question (the echo). Then fordi, then for eksempel, then derfor. Four sentences is a good answer.',
  },
  {
    title: 'Short sentences are fine',
    body: 'Two short correct sentences beat one long broken one. Main clause, full stop, next main clause.',
  },
  {
    title: 'Never go silent',
    body: 'If you need time, say "Det er et godt spørgsmål" or "Lad mig lige tænke". If you lose a word, describe it: "det er en slags …".',
  },
  {
    title: 'Asking is allowed',
    body: 'If you didn’t catch the question, ask in Danish: "Undskyld, kan du gentage spørgsmålet?" It shows you can manage a conversation.',
  },
  {
    title: 'Correct yourself, don’t apologise',
    body: 'Heard your own mistake? "… undskyld, jeg mener …" and carry on. Self-correction is a good sign, not a bad one.',
  },
  {
    title: 'Slow is clear',
    body: 'Speak a little slower than feels natural, and finish the ends of words. The examiner grades what they can understand.',
  },
  {
    title: 'Stop when you’re done',
    body: 'End with "Så alt i alt …" or "Derfor mener jeg …" and stop. The examiner will ask the next question; you don’t have to fill the time alone.',
  },
  {
    title: 'Warm up out loud',
    body: 'On the way: say the must-have list out loud twice, and answer two questions with the four steps. Your mouth needs the practice, not just your head.',
  },
];

/* ── Helpers ──────────────────────────────────────────────────────── */

/**
 * What a play button says for a displayed text: the separators " / " and
 * " · " become pauses (commas), so the voice doesn't read "skråstreg".
 */
export function spoken(text: string): string {
  return text.replace(/\s*(?:\/|·)\s*/g, ', ');
}

/** What a word's play button says: a verb with all its forms, anything else as it is. */
export function spokenWord(w: WordItem, groupId: string): string {
  return spoken(w.forms && groupId === 'verbs' ? `${w.da} · ${w.forms}` : w.da);
}

/** The whole model answer, for "Hear it all". */
export const ANSWER_MODEL_TEXT = ANSWER_MODEL.parts.map((p) => p.da).join(' ');

/** The must-have list read in one go. */
export const MUST_HAVE_TEXT = MUST_HAVE.map((m) => m.da).join(' ');

/** Every text a play button in the crash course says (after spoken()), e.g. for recording clips. */
export function crashSpokenTexts(): string[] {
  return [
    ...new Set([
      ...ANSWER_STEPS.flatMap((s) => s.starts),
      ANSWER_MODEL.q,
      ...ANSWER_MODEL.parts.map((p) => p.da),
      ANSWER_MODEL_TEXT,
      MUST_HAVE_TEXT,
      ...ENGINE.flatMap((r) => r.examples.map((e) => e.da)),
      ...ORDER_FIXES.map((f) => f.right),
      ...SHORT_ANSWERS.flatMap((x) => [x.q, x.yes, x.no]),
      ...QUESTION_TYPES.flatMap((q) => [q.example.q, q.example.a, ...q.openers]),
      ...PHRASE_GROUPS.flatMap((g) => g.phrases.map((p) => p.da)),
      ...REDUCTIONS.flatMap((r) => (r.example ? [r.example] : [])),
      ...EXAMINER_LINES.map((l) => l.da),
      ...WORD_GROUPS.flatMap((g) => g.items.map((w) => spokenWord(w, g.id))),
      ...MUST_HAVE.map((m) => m.da),
    ].map(spoken)),
  ];
}

/** The texts played as questions you hear: recorded in the examiner's voice. */
export function crashHeardTexts(): Set<string> {
  return new Set(
    [
      ANSWER_MODEL.q,
      ...SHORT_ANSWERS.map((x) => x.q),
      ...QUESTION_TYPES.map((q) => q.example.q),
      ...EXAMINER_LINES.map((l) => l.da),
    ].map(spoken),
  );
}

/** Problems with the crash course content (an empty list when it is complete). */
export function validateCrashCourse(): string[] {
  const p: string[] = [];
  const blank = (s: string | undefined) => !s || !s.trim();
  if (ANSWER_STEPS.length !== 4) p.push('the answer has four steps');
  for (const r of ENGINE) {
    if (blank(r.title) || blank(r.formula) || blank(r.explain)) p.push(`engine rule ${r.id} incomplete`);
    if (r.examples.length < 2) p.push(`engine rule ${r.id} needs two examples`);
  }
  const qIds = new Set<string>();
  for (const q of QUESTION_TYPES) {
    if (qIds.has(q.id)) p.push(`duplicate question type ${q.id}`);
    qIds.add(q.id);
    if (!q.forms.length || blank(q.cue) || blank(q.wants)) p.push(`question type ${q.id} incomplete`);
    if (blank(q.example.q) || blank(q.example.a) || blank(q.example.qEn) || blank(q.example.aEn))
      p.push(`question type ${q.id}: example incomplete`);
    if (blank(q.echo.from) || blank(q.echo.to)) p.push(`question type ${q.id}: echo incomplete`);
  }
  const gIds = new Set<string>();
  for (const g of PHRASE_GROUPS) {
    if (gIds.has(g.id)) p.push(`duplicate phrase group ${g.id}`);
    gIds.add(g.id);
    if (g.phrases.length < 5) p.push(`phrase group ${g.id} has fewer than 5 phrases`);
    const seen = new Set<string>();
    for (const ph of g.phrases) {
      if (blank(ph.da) || blank(ph.en)) p.push(`phrase in ${g.id} incomplete`);
      if (seen.has(ph.da)) p.push(`duplicate phrase "${ph.da}" in ${g.id}`);
      seen.add(ph.da);
    }
  }
  for (const g of WORD_GROUPS) for (const w of g.items) if (blank(w.da) || blank(w.en)) p.push(`word in ${g.id} incomplete`);
  for (const r of REDUCTIONS) if (blank(r.written) || blank(r.sounds) || blank(r.en)) p.push(`reduction ${r.written} incomplete`);
  return p;
}
