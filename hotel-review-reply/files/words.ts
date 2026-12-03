import type { LanguageTag } from './hotel-types';

/**
 * The words that flag a review for management instead of a draft, per language, as data: `safety` (an injury, a
 * danger, a theft, an assault), `health` (illness, pests, mould) and `discrimination`. A review is checked against
 * them in that order, and the first kind that matches is its flag.
 *
 * A word matches as a whole word or phrase (`rash` is no part of `crashing`); a word written `*wanze` matches any word
 * containing `wanze` (`Bettwanzen`). Words are compared after NFKC, lower case and punctuation turned into spaces, and
 * every language's words are matched whatever the review's language is. A language without a list, or with an empty
 * kind, is not screened: its reviews are flagged `unscreened-language`, never drafted.
 */
export type FlagWords = Record<LanguageTag, { safety: string[]; health: string[]; discrimination: string[] }>;

/**
 * English and German. A flag costs a person a look; a missed one costs a public reply to a serious complaint, so the
 * lists lean to flagging. Words common in an everyday complaint are tied to their harm: `fell on`, not `fell`, which
 * also falls in love; `there was a fire`, not `fire`, which is also a fire pit; `burned my`, not `burnt`, which is
 * also the toast; `broke my`, not `broken`, which is also the TV; `mich verbrannt`, not `verbrannt`, das Brot;
 * `with a knife`, not `knife`, which is also blunt; `threatened me`, not `threatened`, which is also a late fee;
 * `disabled son` and `because of my disability`, not `wheelchair`, which is also an accessible room (German compounds
 * keep `rollstuhl` apart from `rollstuhlgerecht`).
 */
export const FLAG_WORDS: FlagWords = {
  en: {
    safety: [
      'injured', 'injury', 'injuries', 'hurt', 'unsafe', 'danger', 'dangerous', 'hazard', 'hazardous', 'fell down',
      'fell off', 'fell over', 'fell on', 'fell in the', 'fell from', 'slipped', 'tripped', 'broke my', 'broken bone',
      'broken arm', 'broken leg', 'broken wrist', 'broken ankle', 'broken nose', 'burned my', 'burnt my', 'got burned',
      'got burnt', 'scalded', 'bleeding', 'stitches', 'drowned', 'drowning', 'there was a fire', 'fire broke out',
      'fire alarm', 'smoke alarm', 'fire exit', 'caught fire', 'on fire', 'carbon monoxide', 'gas leak',
      'electric shock', 'theft', 'stolen', 'robbed', 'break in', 'broke in', 'assault', 'assaulted', 'attacked',
      'harassed', 'harassment', 'police', 'ambulance', 'emergency', 'groped', 'grabbed me', 'raped', 'rape',
      'molested', 'sexually assaulted', 'sexual assault', 'threatened me', 'threatened us', 'threatened my',
      'was threatened', 'were threatened', 'death threat', 'with a knife', 'pulled a knife', 'with a gun',
      'pulled a gun', 'weapon', 'hidden camera', 'spy camera', 'tried to force', 'forced the door', 'forced our door',
      'railing', 'smoke detector',
    ],
    health: [
      'food poisoning', 'poisoning', 'poisoned', 'bedbug', 'bedbugs', 'bed bug', 'bed bugs', 'cockroach', 'cockroaches',
      'roaches', 'rats', 'mice', 'fleas', 'lice', 'vermin', 'mold', 'mould', 'moldy', 'mouldy', 'sick', 'became ill',
      'fell ill', 'got ill', 'was ill', 'were ill', 'illness', 'vomiting', 'vomited', 'diarrhea', 'diarrhoea', 'rash',
      'bitten', 'infection', 'legionella', 'allergic reaction', 'doctor', 'in hospital', 'to hospital',
      'in the hospital', 'to the hospital', 'syringe', 'syringes', 'used needle', 'heart attack', 'collapsed',
      'unconscious', 'seizure', 'anaphylactic', 'anaphylaxis',
    ],
    discrimination: [
      'racist', 'racism', 'racial', 'discriminate', 'discriminated', 'discrimination', 'discriminatory', 'prejudice',
      'prejudiced', 'homophobic', 'homophobia', 'transphobic', 'sexist', 'sexism', 'antisemitic', 'anti semitic',
      'islamophobic', 'xenophobic', 'bigoted', 'slur', 'slurs', 'skin colour', 'skin color', 'guide dog',
      'service dog', 'assistance dog', 'because we are gay', 'because i am gay', 'because we are lesbian',
      'because i am lesbian', 'because of our religion', 'because of my religion', 'because of my disability',
      'because i am disabled', 'disabled son', 'disabled daughter', 'disabled child', 'disabled husband',
      'disabled wife', 'disabled mother', 'disabled father', 'mocked',
    ],
  },
  de: {
    safety: [
      '*verletz', 'unfall', 'gefahr', 'gefährlich', 'gestürzt', 'hingefallen', 'ausgerutscht', 'blutete', 'geblutet',
      'blutung', 'mich verbrannt', 'sich verbrannt', 'verbrennung', 'verbrennungen', '*verbrüh', 'gebrannt',
      'feueralarm', 'rauchmelder', 'notausgang', 'brandschutz', 'kohlenmonoxid', 'gasgeruch', 'gasleck', 'stromschlag',
      'diebstahl', 'gestohlen', 'einbruch', 'eingebrochen', 'überfallen', 'angegriffen', '*belästig', 'polizei',
      'krankenwagen', 'notarzt', 'notfall', 'begrapscht', 'begrabscht', '*vergewaltig', 'bedroht', 'bedrohung',
      'mit einem messer', 'mit einer waffe', 'waffe', 'versteckte kamera', 'versteckten kamera', '*geländer',
    ],
    health: [
      '*vergiftung', 'vergiftet', '*wanze', '*kakerlake', 'schaben', 'ratten', 'ratte', 'mäuse', 'flöhe', 'läuse',
      '*ungeziefer', '*schimmel', 'krank', '*krankheit', 'erkrankt', 'übelkeit', 'erbrochen', 'durchfall', 'ausschlag',
      'legionellen', 'allergische reaktion', 'arzt', 'krankenhaus', 'spritze', 'benutzte spritzen', 'herzinfarkt',
      'bewusstlos', '*anaphylakt', 'kollabiert', 'zusammengebrochen',
    ],
    discrimination: [
      '*rassis', '*diskriminier', 'homophob', 'transphob', 'sexistisch', 'antisemitisch', 'islamfeindlich',
      'fremdenfeindlich', 'ausländerfeindlich', '*vorurteil', 'hautfarbe', 'blindenhund', 'assistenzhund',
      'rollstuhl', 'wegen unserer herkunft', 'wegen meiner herkunft', 'wegen unserer religion',
      'wegen meiner religion', 'wegen meiner behinderung', 'wegen seiner behinderung', 'wegen ihrer behinderung',
      'behinderter sohn', 'behinderten sohn', 'behinderte tochter', 'behinderten tochter', 'behindertes kind',
      'behinderten kind', '*schwul', '*lesbisch', 'verspottet',
    ],
  },
};
