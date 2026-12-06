/**
 * An invented Delprøve 2 pack for tests. Not real exam content: the topics,
 * questions and answers are made up for this file.
 */

import { D2_PACK_ID, type D2Pack, type D2Question } from '../content/speaking/delproeve2';

const ans =
  'Jeg tror, det er sådan, fordi mange mennesker har travlt i hverdagen. For eksempel arbejder begge forældre ofte fuld tid, og ' +
  'så er der ikke så meget tid tilbage til andre ting. Derfor vælger mange den nemmeste løsning, selvom den måske ikke er den bedste.';

const q = (text: string): D2Question => ({
  q: text,
  a: ans,
  en: 'An invented question with an invented answer.',
});

export const FIXTURE_PACK: D2Pack = {
  id: D2_PACK_ID,
  version: 'fixture-1',
  topics: [
    {
      id: '2030-s-cykler',
      year: 2030,
      term: 'S',
      label: 'A',
      title: 'Cykler i byen',
      theme: 'Bolig og transport',
      intro: 'Her er der to billeder, som viser, hvordan folk kommer rundt i byen.',
      pictures: [
        { situation: 'A', caption: 'Mange cykler på en bro om morgenen.' },
        { situation: 'B', caption: 'En lang kø af biler på motorvejen.' },
      ],
      first: {
        A: {
          lead: 'Se på billede A.',
          question: q('Mange cykler til arbejde. Hvorfor tror du, det er sådan?'),
          followUps: [q('Cykler du selv?'), q('Hvad kunne få flere til at cykle?')],
        },
        B: {
          question: q('Mange sidder i kø hver dag. Hvorfor tror du, det er sådan?'),
          followUps: [q('Hvad kan man gøre ved det?')],
        },
      },
      second: {
        question: q('Hvilke fordele og ulemper mener du, der kan være ved at bo i en storby?'),
        followUps: [q('Hvor vil du helst bo?')],
      },
      source: 'Invented for tests',
    },
    {
      id: '2030-v-skaerme',
      year: 2030,
      term: 'V',
      label: 'B',
      title: 'Børn og skærme',
      theme: 'Teknologi og medier',
      intro: 'Her er der to billeder, som viser børn og skærme.',
      pictures: [
        { situation: 'A', caption: 'Et barn med en tablet ved middagsbordet.' },
        { situation: 'B', caption: 'Børn der leger udenfor i parken.' },
      ],
      first: {
        B: {
          question: q('Børn leger mindre udenfor. Hvorfor tror du, det er sådan?'),
          followUps: [q('Hvordan var det, da du var barn?')],
        },
      },
      second: {
        question: q('Hvilke fordele og ulemper mener du, der kan være ved, at børn har en mobiltelefon?'),
        followUps: [],
      },
      source: 'Invented for tests',
    },
    {
      id: '2029-s-motion',
      year: 2029,
      term: 'S',
      label: 'C',
      title: 'Motion',
      theme: 'Sundhed',
      intro: 'Her er der to billeder, som viser motion.',
      pictures: [
        { situation: 'A', caption: 'En kvinde løber en tur i regnvejr.' },
        { situation: 'B', caption: 'Et fitnesscenter fuld af mennesker.' },
      ],
      first: {
        A: {
          question: q('Mange løber om morgenen. Hvorfor tror du, det er sådan?'),
          followUps: [],
        },
        B: {
          question: q('Fitnesscentre er populære. Hvorfor tror du, det er sådan?'),
          followUps: [],
        },
      },
      second: {
        question: q('Hvilke fordele og ulemper mener du, der kan være ved, at arbejdspladsen betaler for motion?'),
        followUps: [q('Hvem bør betale?')],
      },
      source: 'Invented for tests',
    },
    {
      id: '2031-s-hjemmearbejde',
      year: 2031,
      term: 'S',
      label: 'A',
      title: 'Arbejde hjemmefra',
      theme: 'Arbejde',
      intro: 'Her er der to billeder, som viser arbejde hjemmefra.',
      pictures: [
        { situation: 'A', caption: 'En mand arbejder ved køkkenbordet.' },
        { situation: 'B', caption: 'Et tomt kontor en fredag.' },
      ],
      first: {
        A: {
          question: q('Mange arbejder hjemme. Hvorfor tror du, det er sådan?'),
          followUps: [q('Kan du lide at arbejde hjemme?')],
        },
      },
      second: {
        question: q('Hvilke fordele og ulemper mener du, der kan være ved at arbejde hjemmefra?'),
        followUps: [],
      },
      source: 'Invented for tests',
    },
    {
      id: '2031-s-efteruddannelse',
      year: 2031,
      term: 'S',
      label: 'B',
      title: 'Efteruddannelse',
      theme: 'Uddannelse og skole',
      intro: 'Her er der to billeder, som viser voksne, der lærer noget nyt.',
      pictures: [
        { situation: 'A', caption: 'Voksne på et aftenkursus.' },
        { situation: 'B', caption: 'En kvinde læser til eksamen om natten.' },
      ],
      first: {
        A: {
          question: q('Mange voksne tager et kursus. Hvorfor tror du, det er sådan?'),
          followUps: [],
        },
      },
      second: {
        question: q('Hvilke fordele og ulemper mener du, der kan være ved at uddanne sig som voksen?'),
        followUps: [],
      },
      source: 'Invented for tests',
    },
    {
      id: '2031-s-sociale-medier',
      year: 2031,
      term: 'S',
      label: 'C',
      title: 'Sociale medier',
      theme: 'Teknologi og medier',
      intro: 'Her er der to billeder, som viser sociale medier.',
      pictures: [
        { situation: 'A', caption: 'Unge kigger på deres telefoner.' },
        { situation: 'B', caption: 'En ældre mand ringer til sin familie på video.' },
      ],
      first: {
        B: {
          question: q('Mange ældre bruger videoopkald. Hvorfor tror du, det er sådan?'),
          followUps: [],
        },
      },
      second: {
        question: q('Hvilke fordele og ulemper mener du, der kan være ved sociale medier?'),
        followUps: [],
      },
      source: 'Invented for tests',
    },
    {
      id: '2028-v-genbrug',
      year: 2028,
      term: 'V',
      label: 'A',
      title: 'Genbrug',
      theme: 'Klima og miljø',
      intro: 'Her er der to billeder, som viser genbrug.',
      pictures: [
        { situation: 'A', caption: 'En familie sorterer affald.' },
        { situation: 'B', caption: 'Et loppemarked i en park.' },
      ],
      first: {
        A: {
          question: q('Mange sorterer affald. Hvorfor tror du, det er sådan?'),
          followUps: [],
        },
      },
      second: {
        question: q('Hvilke fordele og ulemper mener du, der kan være ved at købe brugt?'),
        followUps: [],
      },
      source: 'Invented for tests',
    },
  ],
  sets: [
    {
      id: 'set-2031-06-02',
      from: '2031-06-02',
      status: 'likely',
      topics: ['2031-s-hjemmearbejde', '2031-s-efteruddannelse', '2031-s-sociale-medier'],
    },
    {
      id: 'set-2030-12-04',
      from: '2030-12-04',
      status: 'used',
      seen: ['2032-11-30'],
      topics: ['2030-s-cykler', '2030-v-skaerme', '2029-s-motion'],
    },
  ],
  prep: {
    '2031-s-hjemmearbejde': {
      summary: 'Invented summary: many people in Denmark now work from home one or two days a week.',
      notes: [
        { heading: 'Fordele', points: ['Man sparer tid på transport.', 'Man kan arbejde i ro.'] },
        { heading: 'Ulemper', points: ['Man ser ikke sine kolleger.'] },
      ],
      words: [
        { da: 'hjemmearbejdsplads', gender: 'en', en: 'home office' },
        { da: 'kollega', gender: 'en', en: 'colleague' },
        { da: 'fleksibel', gender: '', en: 'flexible' },
      ],
      phrases: [{ da: 'Det giver mere frihed i hverdagen.', en: 'It gives more freedom in everyday life.' }],
      links: [{ title: 'Invented article', outlet: 'example.com', url: 'https://example.com/', lang: 'en' }],
    },
    '2028-v-genbrug': {
      summary: 'Invented summary: a topic in no set, so its area is unknown.',
      notes: [{ heading: 'Eksempler', points: ['Man kan købe tøj i en genbrugsbutik.'] }],
      words: [{ da: 'affald', gender: 'et', en: 'waste' }],
      phrases: [{ da: 'Jeg sorterer altid mit affald.', en: 'I always sort my waste.' }],
      links: [],
    },
  },
  patterns: [
    {
      id: 'hvorfor-saadan',
      pattern: '… Hvorfor tror du, det er sådan?',
      wants: 'A reason for what the picture shows, with an example.',
      frame: 'Jeg tror, det er, fordi … For eksempel … Derfor …',
      phrases: [
        { da: 'Det kan skyldes, at …', en: 'It may be because …' },
        {
          da: 'En anden grund kan være, at …',
          en: 'Another reason may be that …',
        },
      ],
      count: 3,
    },
  ],
};
