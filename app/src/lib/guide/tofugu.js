// Tofugu articles that explain the same point as a Tae Kim section, keyed by heading id ("3.8.2")
// or lesson id ("5.9", shown at the top of the lesson). Shown as links under the matching heading.

const G = 'https://www.tofugu.com/japanese-grammar/';
const a = (slug, title) => ({ title, url: G + slug + '/' });
const NI_VS_DE = { title: 'に vs で', url: 'https://www.tofugu.com/japanese/ni-vs-de/' };

export const TOFUGU = {
  // 3 Basic Grammar
  '3.2.1': [a('da', 'だ')],
  '3.2.2': [a('janai-dewanai', 'じゃない・ではない')],
  '3.2.3': [a('datta', 'だった')],
  '3.3.2': [a('particle-wa', 'Particle は')],
  '3.3.3': [a('particle-mo', 'Particle も')],
  '3.3.4': [a('particle-ga', 'Particle が')],
  '3.4.2': [a('na-adjective', 'な-Adjectives')],
  '3.4.3': [a('i-adjective', 'い-Adjectives'), a('i-adjective-negative-form-kunai', 'い-Adj くない'), a('i-adjective-past-form-katta', 'い-Adj かった')],
  '3.5.1': [a('verb-plain-present-form', 'Verb dictionary form')],
  '3.5.2': [a('verb-conjugation-groups', 'Verb groups')],
  '3.6.1': [a('verb-negative-nai-form', '〜ない')],
  '3.7.1': [a('verb-past-ta-form', '〜た')],
  '3.7.2': [a('verb-past-ta-form', '〜た')],
  '3.7.3': [a('verb-negative-past-nakatta-form', '〜なかった')],
  '3.8.1': [a('particle-wo', 'Particle を')],
  '3.8.2': [a('particle-ni', 'Particle に'), NI_VS_DE, a('iru-aru', 'いる・ある')],
  '3.8.3': [a('particle-he', 'Particle へ')],
  '3.8.4': [a('particle-de', 'Particle で'), NI_VS_DE],
  '3.9.1': [a('transitivity', 'Transitive & intransitive')],
  '3.10.1': [a('sentences-and-clauses', 'Sentences and clauses')],
  '3.11.2': [a('particle-to', 'Particle と')],
  '3.11.3': [a('particle-ya', 'Particle や')],
  '3.11.4': [a('particle-no-noun-modifier', 'の (noun modifier)'), a('particle-no-nominalizer', 'の (nominalizer)')],
  '3.11.5': [a('explanatory-nda-ndesu-noda-nodesu', 'んだ・んです')],
  '3.12.1': [a('amarinai', 'あまり〜ない')],
  '3.12.3': [a('particle-ne', 'Particle ね')],
  '3.12.4': [a('particle-yo', 'Particle よ')],
  '3.12.5': [a('particle-yone', 'Particle よね')],

  // 4 Essential Grammar
  '4.1.2': [a('verb-stem-form-conjugation', 'Stem form')],
  '4.1.3': [a('masu', '〜ます')],
  '4.1.4': [a('desu', 'です'), a('deshita', 'でした')],
  '4.2.1': [a('first-person-pronouns', 'First-person pronouns')],
  '4.2.3': [a('second-person-pronouns', 'Second-person pronouns')],
  '4.2.4': [a('third-person-pronouns', 'Third-person pronouns')],
  '4.3.1': [a('particle-ka', 'Particle か')],
  '4.3.4': [a('question-words', 'Question words')],
  '4.4.2': [a('te-form', 'て form')],
  '4.4.3': [a('particle-kara', 'Particle から'), a('conjunctive-particle-node', 'ので')],
  '4.4.4': [a('conjunctive-particle-noni', 'のに')],
  '4.4.5': [a('conjunctive-particle-ga-kedo', 'が・けど')],
  '4.4.6': [a('shi', '〜し')],
  '4.4.7': [a('tarisuru', '〜たりする')],
  '4.5.1': [a('verb-continuous-form-teiru', '〜ている')],
  '4.5.3': [a('tearu', '〜てある')],
  '4.5.4': [a('teoku', '〜ておく')],
  '4.5.5': [a('teiku-tekuru', '〜ていく・〜てくる'), a('iku-kuru', '行く・来る')],
  '4.6.2': [a('verb-potential-form-reru', 'Potential form')],
  '4.7.1': [a('naru', 'なる'), a('suru', 'する')],
  '4.8.2': [a('verb-to', 'と (conditional)')],
  '4.8.3': [a('conditional-form-nara', 'なら')],
  '4.8.4': [a('verb-conditional-form-ba', '〜ば')],
  '4.8.5': [a('conditional-form-tara', '〜たら')],
  '4.9.5': [a('temoii', '〜てもいい')],
  '4.10.2': [a('tai-form', '〜たい')],
  '4.10.3': [a('tehoshii', '〜てほしい')],
  '4.10.4': [a('verb-volitional-form-you', 'Volitional form')],
  '4.12.1': [a('toiu', '〜という')],
  '4.13.2': [a('temiru', '〜てみる')],
  '4.14.1': [a('kureru-ageru-morau', 'くれる・あげる・もらう')],
  '4.15.2': [a('kudasai', 'ください')],
  '4.15.4': [a('verb-imperative-form-nasai', '〜なさい')],
  '4.15.5': [a('verb-command-form-ro', 'Command form')],
  '4.15.6': [a('na', '〜な (don’t!)')],
  '4.16.1': [a('numbers-and-counters', 'Numbers and counters'), a('date-and-time', 'Date and time')],
  '4.18.3': [a('sentence-ending-particle-wa', 'Particle わ')],

  // 5 Special Expressions
  '5.1.1': [a('verb-causative-form-saseru', 'Causative')],
  '5.1.2': [a('verb-passive-form-rareru', 'Passive')],
  '5.4.1': [a('koto', 'こと'), a('takotogaaru', '〜たことがある'), a('kotogaaru', '〜ことがある')],
  '5.5.1': [a('kamoshirenai', '〜かもしれない')],
  '5.5.2': [a('deshou', 'でしょう')],
  '5.5.3': [a('darou', 'だろう')],
  '5.6.1': [a('dake', 'だけ')],
  '5.6.5': [a('sugiru', 'すぎる')],
  '5.6.8': [a('adjective-suffix-sa', 'Adjective さ')],
  '5.7.3': [a('verb-sou', 'Verb そう'), a('adjective-sou', 'Adjective そう')],
  '5.8.2': [a('particle-yori-than', 'より (than)')],
  '5.9': [a('yasui', '〜やすい'), a('nikui', '〜にくい')],
  '5.12.3': [a('verb-nagara', '〜ながら (at the same time)')],
  '5.12.4': [a('nagara', '〜ながら (contrast)')],

  // 6 Advanced Topics
  '6.4.1': [a('i-adjective-garu', 'い-Adj がる'), a('tagaru-form', '〜たがる')],
};

/** Links for a heading or lesson id, or an empty list. */
export const tofuguFor = (id) => TOFUGU[id] || [];

/** Whether a lesson ("3.8") has a Tofugu link anywhere on its page. */
export const hasTofugu = (lessonId) =>
  Object.keys(TOFUGU).some((k) => k === lessonId || k.split('.').slice(0, 2).join('.') === lessonId);
