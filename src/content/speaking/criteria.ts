/**
 * How PD3 oral Delprøve 1 and 2 are assessed, quoted from SIRI's public pages and
 * guides, with an English explanation and what it means in practice.
 *
 * These are official, public texts, so they live in the repo (unlike the
 * learner's own topic). The detailed bedømmelsesvejledning is only on SIRI's
 * assessor-training site, which needs a teacher login, so it isn't used.
 */

export interface CriteriaSource {
  key: 'borger' | 'emner' | 'censor';
  title: string;
  publisher: string;
  date: string;
  url: string;
}

export interface Criterion {
  /** The official wording, quoted. */
  da: string;
  en: string;
  /** What it means for preparing and giving the talk. */
  tip: string;
  source: CriteriaSource['key'];
}

export interface CriteriaGroup {
  /** Which part of the oral exam it is about: Delprøve 1, 2 or both (default 1). */
  part?: 1 | 2 | 'both';
  title: string;
  titleEn: string;
  intro: string;
  items: Criterion[];
}

export const CRITERIA_SOURCES: CriteriaSource[] = [
  {
    key: 'borger',
    title: 'Om Prøve i Dansk 3 – indhold og bedømmelse',
    publisher: 'SIRI, danskogproever.dk',
    date: 'Read December 2026',
    url: 'https://danskogproever.dk/borger/danskproever/om-proeve-i-dansk-3-indhold-og-bedoemmelse/',
  },
  {
    key: 'emner',
    title: 'Vejledning om valg af emner og opfølgende interviewspørgsmål',
    publisher: 'SIRI',
    date: 'January 2025',
    url: 'https://danskogproever.dk/media/dgxjs3fa/vejledning-om-valg-af-emner.pdf',
  },
  {
    key: 'censor',
    title: 'Censor- og eksaminatorhæfte, PD3 mundtlig',
    publisher: 'SIRI',
    date: 'May–June 2024',
    url: 'https://danskogproever.dk/media/prob2ifo/censor-og-eksaminatorhaefte-pd3-mdt.pdf',
  },
];

export const CRITERIA_GROUPS: CriteriaGroup[] = [
  {
    title: 'Præsentationen',
    titleEn: 'The 2-minute talk',
    intro: 'What the examiner and censor look at while you present, in SIRI’s own words.',
    items: [
      {
        da: 'om du kan organisere din præsentation med relevante punkter.',
        en: 'Whether you can organise your talk around relevant points.',
        tip: 'Every point should serve the topic’s focus. A clear order (introduction, points, ending) is part of the grade, not just style.',
        source: 'borger',
      },
      {
        da: 'om du kan fortælle klart og sammenhængende om punkterne.',
        en: 'Whether you can talk clearly and coherently about the points.',
        tip: 'Link the points with words like “først”, “derudover”, “til sidst” and “derfor”, so the listener can follow the thread.',
        source: 'borger',
      },
      {
        da: 'om din udtale er forståelig og understøtter formidlingen af indholdet.',
        en: 'Whether your pronunciation is understandable and helps get the content across.',
        tip: 'Stress the key words and pause between points. Practise with the recorded clips until the rhythm feels like speech, not reading.',
        source: 'borger',
      },
    ],
  },
  {
    title: 'Spørgsmål til præsentationen',
    titleEn: 'The follow-up questions',
    intro: 'About 2½ minutes of questions built on what you said.',
    items: [
      {
        da: 'om du kan forstå eksaminators spørgsmål.',
        en: 'Whether you can understand the examiner’s questions.',
        tip: 'If you miss a question, ask for it again in Danish (“Undskyld, vil du gentage spørgsmålet?”). That is better than a wrong answer.',
        source: 'borger',
      },
      {
        da: 'om du kan svare klart, forståeligt og relevant, eller om du har brug for hjælp fra eksaminator for at svare på spørgsmålene.',
        en: 'Whether you can answer clearly, understandably and to the point, or whether you need the examiner’s help to answer.',
        tip: 'Answer the question that was asked first, then add to it. Needing the examiner to rephrase or prompt you counts against you.',
        source: 'borger',
      },
      {
        da: 'om du kan uddybe dine svar, særligt hvor du skal forklare og begrunde dine meninger.',
        en: 'Whether you can expand on your answers, especially when you have to explain and justify your opinions.',
        tip: 'Use opinion → reason → example in every answer: “Jeg mener, at … fordi … For eksempel …”.',
        source: 'borger',
      },
      {
        da: 'Der skal stilles spørgsmål, der kræver ræsonnement og/eller stillingtagen.',
        en: 'The examiner must ask questions that require reasoning and/or taking a position.',
        tip: 'You will be asked what you think, whatever your talk says. Have an opinion ready on the obvious debates in your topic.',
        source: 'emner',
      },
      {
        da: 'Eksaminator skal stille spørgsmålene, så de ligger i naturlig forlængelse af det, prøvedeltager giver udtryk for.',
        en: 'The examiner must ask questions that follow naturally from what you say.',
        tip: 'Whatever you mention in the talk can become a question. Only include points you can say more about.',
        source: 'censor',
      },
    ],
  },
  {
    part: 2,
    title: 'Spørgsmål til emnet',
    titleEn: 'Questions on the topic (Delprøve 2)',
    intro: 'About 4½ minutes with no preparation: two pictures, then two obligatory questions and their follow-ups.',
    items: [
      {
        da: 'om du kan forstå eksaminators spørgsmål.',
        en: 'Whether you can understand the examiner’s questions.',
        tip: 'Nothing is written down in Delprøve 2: you hear every question once. Practise by ear, and if you miss one, ask: “Undskyld, vil du sige det igen?”',
        source: 'borger',
      },
      {
        da: 'om du kan svare klart, forståeligt og relevant på eksaminators spørgsmål, eller om du har brug for hjælp fra eksaminator for at svare på spørgsmålene.',
        en: 'Whether you can answer the examiner’s questions clearly, understandably and to the point, or whether you need the examiner’s help to answer them.',
        tip: 'Start with a direct answer to what was asked (“Jeg tror, det er, fordi …”), then give a reason and an example. Long silences that make the examiner rephrase count against you.',
        source: 'borger',
      },
      {
        da: 'om du kan uddybe dine svar, særligt spørgsmål om mere overordnede aspekter af emnet.',
        en: 'Whether you can expand on your answers, especially to questions about broader aspects of the topic.',
        tip: 'The second question (“Hvilke fordele og ulemper …?”) is the broad one: name at least one advantage and one disadvantage, for society as well as for the individual, and end with your own view.',
        source: 'borger',
      },
    ],
  },
  {
    part: 'both',
    title: 'Dit sprog',
    titleEn: 'Your language',
    intro: 'Judged across the whole oral exam.',
    items: [
      {
        da: 'om du har ord til at svare klart og præcist',
        en: 'Whether you have the words to answer clearly and precisely.',
        tip: 'Learn the topic’s key words (the Words pane) so you never have to talk around them.',
        source: 'borger',
      },
      {
        da: 'om du kan formulere korrekte og sammenhængende sætninger, der er nemme at forstå.',
        en: 'Whether you can form correct, connected sentences that are easy to understand.',
        tip: 'Short, correct sentences beat long ones with mistakes. Watch word order after “fordi”, “selvom” and fronted words.',
        source: 'borger',
      },
      {
        da: 'om du har en udtale, der er nem at forstå.',
        en: 'Whether your pronunciation is easy to understand.',
        tip: 'Easy to understand is the bar, not a native accent. Clear stress and endings matter most.',
        source: 'borger',
      },
    ],
  },
  {
    title: 'Regler for præsentationen',
    titleEn: 'Rules for the talk',
    intro: 'Points from SIRI’s guides that affect how the talk is judged.',
    items: [
      {
        da: 'Det er vigtigt, at din præsentation hverken er kortere eller længere end ca. 2 minutter.',
        en: 'It is important that your talk is neither shorter nor longer than about 2 minutes.',
        tip: 'Use the timer on the Talk pane: the green zone is 1:45–2:15.',
        source: 'borger',
      },
      {
        da: 'organisere præsentationen i en indledning med en introduktion til 2-3 relevante underpunkter',
        en: 'Organise the talk with an introduction that introduces 2–3 relevant sub-points.',
        tip: 'Name your points in the introduction (“Jeg vil tale om …, … og …”), then take them in that order and end properly.',
        source: 'borger',
      },
      {
        da: 'Du må bruge noterne som støtte, men du skal tale frit, og du må ikke læse din præsentation op',
        en: 'You may use your notes as support, but you must speak freely and must not read your talk aloud.',
        tip: 'Bring one A4 sheet of key words (the Notes pane), not the script. Reading aloud doesn’t count towards the grade.',
        source: 'borger',
      },
      {
        da: 'forklare, eksemplificere og/eller uddybe et emne uden (i særlig grad) at inddrage personlige erfaringer',
        en: 'Explain, give examples of and/or go into a topic without drawing (much) on personal experience.',
        tip: 'Keep the talk at the level of society. SIRI says personal experience fits better in the questions, for example to back up an opinion.',
        source: 'emner',
      },
    ],
  },
];

/** The groups that apply to one part of the oral exam. */
export function criteriaFor(part: 1 | 2, groups = CRITERIA_GROUPS): CriteriaGroup[] {
  return groups.filter((g) => (g.part ?? 1) === part || g.part === 'both');
}

/** Problems with the criteria data (empty when fine): kept honest by a test. */
export function validateCriteria(groups = CRITERIA_GROUPS, sources = CRITERIA_SOURCES): string[] {
  const p: string[] = [];
  const keys = new Set(sources.map((x) => x.key));
  for (const x of sources) if (!/^https:\/\//.test(x.url)) p.push(`not an https link: ${x.url}`);
  for (const part of [1, 2] as const) if (!criteriaFor(part, groups).some((g) => g.part !== 'both')) p.push(`no criteria for Delprøve ${part}`);
  for (const g of groups) {
    if (!g.items.length) p.push(`${g.title}: no items`);
    for (const c of g.items) {
      if (!c.da.trim() || !c.en.trim() || !c.tip.trim()) p.push(`${g.title}: incomplete item "${c.da}"`);
      if (!keys.has(c.source)) p.push(`${g.title}: unknown source "${c.source}"`);
    }
  }
  return p;
}
