// Knowledge-base recipes: where to find answers for a question, keyed by the question's text.
// Questions without a recipe are left to the hand-made bank, the seeder and live checks.
//
// Source types
//   wikidata: a SPARQL WHERE clause that binds ?x. Every result needs an English Wikipedia
//             article (its title becomes the answer). Familiarity = number of Wikipedia
//             language editions covering it. Alternate names come from Wikidata aliases.
//   rhymes:   words from the CMU Pronouncing Dictionary that rhyme with `word`.
//   prefix:   common English words starting with `prefix`.
//   Word sources rank familiarity by frequency in a large English corpus (OpenSubtitles).
// Options
//   person: true   also accept a person's last name when no other answer shares it
//   max: N         keep at most the N most familiar results
//   exclude: [...]  names to drop (Wikidata mistakes found on review)
//   keepIf: 'regex' keep only names matching (e.g. stadiums, not arenas)

const PSU = 'wd:Q739627'; // Pennsylvania State University
const PA = 'wd:Q1400'; // Pennsylvania
// Counties around State College (Centre and its neighbours), found by name.
const NEARBY = `VALUES ?countyName { "Centre County"@en "Blair County"@en "Huntingdon County"@en "Mifflin County"@en "Clinton County"@en "Clearfield County"@en "Union County"@en } ?county rdfs:label ?countyName; wdt:P131 ${PA}. ?x wdt:P131+ ?county. ?x wdt:P625 ?loc. FILTER(geof:distance(?loc, "Point(-77.8586 40.7914)"^^geo:wktLiteral) < 72)`; // within ~45 miles of State College
const kindOf = name => `?x wdt:P31/wdt:P279* ?kind. ?kind rdfs:label "${name}"@en.`;
const atPSU = `?x wdt:P69 ${PSU}.`;
const position = label => `${atPSU} ?x wdt:P413 ?pos. ?pos rdfs:label ?posLabel. FILTER(LANG(?posLabel) = "en" && CONTAINS(LCASE(?posLabel), "${label}"))`;

export const RECIPES = {
  // Day 22
  'Name a Pennsylvania state park': [
    { type: 'wikidata', max: 400, where: `hint:Query hint:optimizer "None". ?loc wdt:P131* ${PA}. ?x wdt:P131 ?loc. ?x wdt:P31 ?k. ?k rdfs:label ?kl. FILTER(LANG(?kl) = "en" && CONTAINS(LCASE(?kl), "state park"))`, keepIf: 'State Park' },
  ],
  'Name a Philadelphia Phillies or Pittsburgh Pirates player (any era)': [
    { type: 'wikidata', person: true, max: 5000, where: `VALUES ?tn { "Philadelphia Phillies"@en "Pittsburgh Pirates"@en } ?t rdfs:label ?tn. ?x wdt:P54 ?t. ?x wdt:P106 wd:Q10871364.` },
  ],
  // Day 21
  "Name a Penn State women's athlete (any sport, any era)": [
    { type: 'wikidata', person: true, max: 1500, where: `${atPSU} ?x wdt:P21 wd:Q6581072. ?x wdt:P106/wdt:P279* wd:Q2066131.` },
  ],
  'Name a musician or band from Pennsylvania': [
    { type: 'wikidata', person: true, max: 2500, where: `hint:Query hint:optimizer "None". ?loc wdt:P131* ${PA}. ?x wdt:P19 ?loc. VALUES ?o { wd:Q488205 wd:Q2252262 wd:Q36834 wd:Q855091 wd:Q15981151 } ?x wdt:P106 ?o. ?x wikibase:sitelinks ?sl. FILTER(?sl >= 8)` },
    { type: 'wikidata', max: 800, where: `hint:Query hint:optimizer "None". ?loc wdt:P131* ${PA}. ?x wdt:P740 ?loc. ?x wdt:P31/wdt:P279* wd:Q215380.` },
  ],
  // Day 20
  'Name an amusement park or water park in Pennsylvania': [
    { type: 'wikidata', max: 300, where: `hint:Query hint:optimizer "None". ?loc wdt:P131* ${PA}. ?x wdt:P131 ?loc. VALUES ?k { wd:Q194195 wd:Q740326 } ?x wdt:P31 ?k.`, exclude: ['Shocktoberfest', 'Central Park'] },
  ],
  'Name a Big Ten athlete (any sport, any era)': [
    { type: 'wikidata', person: true, max: 6000, where: '?x wdt:P54 ?team. ?team wdt:P118 ?conf. ?conf rdfs:label "Big Ten Conference"@en.' },
  ],
  // Day 19
  'Name a river or creek in Pennsylvania': [
    { type: 'wikidata', max: 1500, where: `hint:Query hint:optimizer "None". ?loc wdt:P131* ${PA}. ?x wdt:P131 ?loc. VALUES ?k { wd:Q4022 wd:Q47521 } ?x wdt:P31 ?k.`, keepIf: '(River|Creek|Run|Brook|Branch|Fork|Kill)\\b' },
  ],
  'Name a Pittsburgh Steelers or Philadelphia Eagles player (any era)': [
    { type: 'wikidata', person: true, max: 3500, where: `VALUES ?tn { "Pittsburgh Steelers"@en "Philadelphia Eagles"@en } ?t rdfs:label ?tn. ?x wdt:P54 ?t. ?x wdt:P106 wd:Q19204627.` },
  ],
  // Day 18
  "Name a Penn State hockey or volleyball player (men's or women's, any era)": [
    { type: 'wikidata', person: true, max: 600, where: `${atPSU} VALUES ?occ { wd:Q11774891 wd:Q15117302 } ?x wdt:P106 ?occ.` },
  ],
  'Name a governor of Pennsylvania (any era)': [
    { type: 'wikidata', person: true, max: 200, where: `?x wdt:P39 ?pos. ?pos rdfs:label "Governor of Pennsylvania"@en.` },
  ],
  // Day 17
  'Name a word starting with "Nit"': [{ type: 'prefix', prefix: 'nit' }],
  'Name a TV show set in Pennsylvania': [
    { type: 'wikidata', max: 400, where: `hint:Query hint:optimizer "None". ?loc wdt:P131* ${PA}. ?x wdt:P840 ?loc. ?x wdt:P31/wdt:P279* wd:Q5398426.`, exclude: ['Justified', 'Recess', 'Adventure Time', 'Heartland', 'The Heartland Series', 'Appalachia: A History of Mountains and People', 'Hatfields & McCoys', 'Christy', 'Off Limits', 'Celebrate the Season Parade', 'KDKA Sports Showdown', 'Chiller Theatre', 'Studio Wrestling', 'Sirens', 'Smith', 'The High Life', 'Rollergirls', 'Flesh and Bone'] },
  ],
  // Day 16
  'Name a movie filmed in Pennsylvania': [
    { type: 'wikidata', max: 2000, where: `hint:Query hint:optimizer "None". ?loc wdt:P131* ${PA}. ?x wdt:P915 ?loc. ?x wdt:P31 wd:Q11424.`, exclude: ['The Avengers', 'Independence Day', 'Pretty Woman', 'A.I. Artificial Intelligence', 'Zack and Miri Make a Porno'] },
  ],
  'Name a famous university': [
    { type: 'wikidata', max: 2500, where: `VALUES ?k { wd:Q3918 wd:Q875538 wd:Q902104 wd:Q15936437 wd:Q62078547 } ?x wdt:P31 ?k. ?x wikibase:sitelinks ?sl. FILTER(?sl >= 20)` },
  ],
  // Day 14
  'Name a famous person from Pennsylvania': [
    { type: 'wikidata', person: true, max: 3000, where: `hint:Query hint:optimizer "None". ?loc wdt:P131* ${PA}. ?x wdt:P19 ?loc. ?x wdt:P31 wd:Q5. ?x wikibase:sitelinks ?sl. FILTER(?sl >= 12)` },
  ],
  // Day 13
  "Name a Penn State basketball player (men's or women's, any era)": [
    { type: 'wikidata', person: true, where: `${atPSU} ?x wdt:P106 ?job. ?job rdfs:label "basketball player"@en.` },
  ],
  'Name a Pennsylvania city or town': [
    { type: 'wikidata', where: `hint:Query hint:optimizer "None". ?loc wdt:P131* ${PA}. ?x wdt:P131 ?loc. ?x wdt:P31 ?k. ?k rdfs:label ?kl. VALUES ?kl { "city of Pennsylvania"@en "borough of Pennsylvania"@en "township of Pennsylvania"@en "census-designated place in the United States"@en "city in the United States"@en "borough"@en "home rule municipality"@en }` },
  ],
  'Name a famous lion (real or fictional)': [
    { type: 'wikidata', where: '?x wdt:P10241 wd:Q140.', exclude: ['Bucephalus', 'Killing of Cecil the lion'] },
    { type: 'wikidata', where: '?c rdfs:label "fictional lion"@en. ?x wdt:P31 ?c.' },
  ],
  'Name a Penn State football player who went on to play in the NFL': [
    { type: 'wikidata', person: true, where: `${atPSU} ?x wdt:P54 ?team. ?team wdt:P118 wd:Q1215884.` },
  ],
  'Name a word that rhymes with "State"': [{ type: 'rhymes', word: 'state' }],
  'Name a town near State College': [
    { type: 'wikidata', where: `${NEARBY} ?x wdt:P31/wdt:P279* wd:Q486972.` },
  ],
  'Name another college or university in Pennsylvania': [
    { type: 'wikidata', where: `hint:Query hint:optimizer "None". ?loc wdt:P131* ${PA}. ?x wdt:P131 ?loc. VALUES ?type { wd:Q3918 wd:Q189004 wd:Q2385804 wd:Q1336920 wd:Q875538 wd:Q902104 wd:Q15936437 wd:Q38723 wd:Q23002054 wd:Q1371037 } ?x wdt:P31 ?type. FILTER(?x != ${PSU})` },
  ],
  "Name a species of wild cat": [
    { type: 'wikidata', where: '?x wdt:P171+ wd:Q25265; wdt:P105 wd:Q7432; wdt:P141 ?status.' }, // living species only (has a conservation status)
  ],
  'Name a Penn State quarterback (any era)': [{ type: 'wikidata', person: true, where: position('quarterback') }],
  'Name a Penn State running back': [{ type: 'wikidata', person: true, where: position('back') + ' FILTER(!CONTAINS(LCASE(?posLabel), "line") && !CONTAINS(LCASE(?posLabel), "quarter") && !CONTAINS(LCASE(?posLabel), "corner") && !CONTAINS(LCASE(?posLabel), "defensive"))' }],
  "Name a Penn State linebacker (it's Linebacker U, after all)": [{ type: 'wikidata', person: true, where: position('linebacker') }],
  'Name a word or name that starts with "Penn"': [{ type: 'prefix', prefix: 'penn' }],
  'Name a mountain, park, stream or natural spot near State College': [
    { type: 'wikidata', where: `${NEARBY} VALUES ?cls { wd:Q8502 wd:Q4022 wd:Q47521 wd:Q22698 wd:Q35509 wd:Q23397 wd:Q4421 wd:Q15324 wd:Q46831 wd:Q34038 } ?x wdt:P31/wdt:P279* ?cls.` },
  ],
  'Name a famous Penn State alum': [{ type: 'wikidata', person: true, where: `${atPSU} ?x wdt:P31 wd:Q5.` }],
  'Name a word or phrase that starts with "Lion"': [{ type: 'prefix', prefix: 'lion' }],
  'Name an Olympian who was also on a Penn State sports team': [
    { type: 'wikidata', person: true, where: `${atPSU} ?x wdt:P1344 ?e. ?e wdt:P31 ?type. ?type rdfs:label ?tl. FILTER(LANG(?tl) = "en" && CONTAINS(?tl, "Olympic"))` },
  ],
  'Name a historic site, famous statue, or landmark in Pennsylvania': [
    // National Historic Landmarks (Q624232) in Pennsylvania; start from places in the state, which is fast.
    { type: 'wikidata', max: 1500, where: `hint:Query hint:optimizer "None". ?loc wdt:P131* ${PA}. ?x wdt:P131 ?loc. ?x wdt:P1435 wd:Q624232.` },
  ],
  'Name a Big Ten football stadium (past or present)': [
    { type: 'wikidata', where: '?x wdt:P466 ?team. ?team wdt:P118 ?conf. ?conf rdfs:label "Big Ten Conference"@en. ?team wdt:P641 ?sport. ?sport rdfs:label "American football"@en.', keepIf: 'Stadium|Field|Bowl|Coliseum|Metrodome' },
  ],
  'Name a B1G coach (past or present)': [
    { type: 'wikidata', person: true, max: 2500, where: '?x wdt:P6087 ?team. ?team wdt:P118 ?conf. ?conf rdfs:label "Big Ten Conference"@en.' },
  ],
};
