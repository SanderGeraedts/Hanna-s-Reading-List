/**
 * Does this description speak of dying, a loss, war or fleeing (T-0315)? A sad children's book has such words, and so has
 * many a happy one: with one of them her worlds give the gentle line, which suits both. When in doubt a word is on the list.
 * Every book may be described in English, Dutch or German, or in two of them, so a word that is harmless in another of the
 * three stands with what is around it: English "dies" is German for "this", "war" is "was", German "tot" is Dutch for "until".
 *
 * Word families per language; `~` stands for the rest of a word (Todesfall, overlijdt), a space for any white space.
 */
const ENGLISH = [
  'died', 'dead', 'deadly', 'deaths?', 'deathbeds?', 'deceased', 'demise', '(to|will|must|may|might|could|would|can|did|not|never|they|all|we|let) die', 'dying(?! to )',
  '(he|she|it|who|mother|father|mum|mom|dad|parent|grand~|granny|brother|sister|friend|dog|cat|pet|king|queen) dies',
  'dies(?= ?([^\\p{L} ]|$)| (and|or|of|from|in|at|on|before|after|when|while|with|without|during|because|but|as|by|too|the|his|her|their|one|leaving|shortly|suddenly|unexpectedly|peacefully|tragically|alone|young|giving|saving|protecting)\\b)',
  '(pass|passed|passes|passing) (\\p{L}+ )?away', '(the|his|her|their) passing', '(lost|lose|loses|losing) (his|her|its|their|my) (life|lives)', 'corpses?', 'brain tumou?rs?', 'no longer (alive|with us|living)', '(not|isn[’\']t|wasn[’\']t|aren[’\']t) alive', '(was|were|been|being|is|are|gets?|got) shot', '(has|have|had|with) no (parents|mother|father|mum|mom|dad|family)', 'no (parents|mother|father|mum|mom|dad|family) (any ?more|left)',
  '(?<!made )(in|to) heaven(?! on earth)', '(looks?|looking|watch|watches|watching|smiles?|smiling) (\\p{L}+ ){0,4}from heaven', '(dog|cat|pet|animal) heaven', 'rainbow bridge', 'last breath', 'put (him |her |it )?to rest', 'laid to rest', 'in memory of',
  '(his|her|their|the|my|your|our) late (\\p{L}+ )?(husband|wife|mother|father|mum|mom|dad|parents?|grand~|brother|sister|friend|son|daughter|aunt|uncle)',
  'terminally', 'terminal (illness|cancer|disease|diagnosis)', 'incurabl[ey]', 'cancer', 'leuka?emia', 'hospice', 'euthan~',
  'grief~', 'griev~', 'mourn~', 'bereave~', 'bereft', 'sorrow~', 'sadness', 'tears', 'heart-?break~', 'heart-?broken', 'bittersweet', 'tragic~', 'tragedy', 'tragedies',
  'funerals?', 'burials?', 'buried(?! treasure)', 'cremat~', 'coffins?', 'graves?', 'graveyards?', 'gravestones?', 'tombs?', 'tombstones?', 'cemeter(y|ies)',
  'widow(s|ed|er|ers)?', 'orphan~', 'good-?byes?', 'farewells?', 'kill(s|ed|ing|ings)?', 'killers?(?! whale)', 'murder~', 'slain', 'suicid~', 'drown~', 'perish~',
  '(?<!at a )loss', 'abandon(s|ed|ing)?', 'destruction', 'destroy(s|ed|ing)?', 'bloodthirsty', 'flee(s|ing)?', 'warfare', 'wartime', 'war-torn',
  '(the|a|at|by|of|and|civil|from|to) war', 'war (is|has|looms|comes|breaks|broke|begins|rages|between)',
]
const DUTCH = [
  'dood', 'dode', 'doden', 'doodt', 'doodga~', 'dood(ging|gingen|gegaan|gemaakt|gereden|gevonden|geschoten|gevroren|geboren)', 'doodsbed~', 'doodskist~', 'doodsbericht~', 'doodsoorzaak', 'doods?strijd', 'doodziek~', 'levenloos', 'levenloze', 'dodelijk~', '(zijn|haar|hun|het) leven (verloor|verloren|verliest)', '(verloor|verloren|verliest) (zijn|haar|hun|het) leven', 'hersentumor',
  'sterf~', 'sterv~', 'stierf', 'stierven', '(ge|uitge|afge)storven~', 'overlijd~', 'overleden~', 'overleed', 'wijlen', 'heengaan', 'heengegaan', 'ontslapen', 'om het leven', 'omgekomen', 'omkomen', 'omkomt', 'omkwam~', 'verongeluk~',
  'niet (meer|langer) (leeft|leven|leefde|leefden|in leven)', '(leeft|leven|leefde|leefden) (\\p{L}+ ){0,2}niet (meer|langer)(?! alleen)', 'geen (\\p{L}+ )?(ouders|moeder|vader|mama|papa|opa|oma|familie) meer', '\\p{L}{2,}dood', '(neer|dood|aan)geschoten~', '(wordt|worden|werd|werden|is|zijn) geschoten', '(is|zijn|was) er niet meer', 'er niet meer (is|zijn|was)', 'laatste adem', '(laten|laat) inslapen', 'euthanasie',
  'begra(af|ven|fenis)~', 'uitvaart~', 'crematie~', 'gecremeerd', 'graf', 'grafsteen', 'grafstenen', 'kerkhof', 'kerkhoven', 'rouw~', 'verdriet~', 'treur~', 'droevig~', 'gemis', 'tranen', 'afscheid~', 'nabestaande~',
  'ongeneeslijk~', 'terminaal', 'terminale', 'kanker~', 'leukemie', 'weduw~', 'weeskind~', 'wees(jongen|meisje|huis)~', '(het|een|dit|dat|groot|van|na) verlies', 'verlies van',
  'moord~', 'vermoord~', 'gedood~', 'zelfmoord~', 'zelfdoding', 'verdronken', 'verdrink~', 'verdronk', 'vluchten',
]
const GERMAN = [
  'tod', 'tode', 'todes~', '(tod|tot|sterbens)krank~', 'todgeweiht~', 'todtraurig~', 'todunglücklich~', 'todbringend~', 'unfalltod', 'freitod',
  'tote(?! bag)', 'toter', 'totes', 'toten~', 'totge~', 'totschlag', 'mausetot~', 'scheintot~', '(ist|sind|sei|seien) (\\p{L}+ ){0,3}tot(?! (de|het|een|en|morgen|nu|aan|in|op|over|ziens)\\b)',
  'tot(?= ?([^\\p{L}\\p{N} ]|$)| (und|oder|ist|war|sind|waren|sein|aber|auf|im|am|neben|zu|umfällt|umfiel|gefunden|aufgefunden|gefahren|geboren|geglaubt)\\b)',
  'sterb~', 'stirb~', 'starb(en)?', 'gestorben~', 'versterben', 'verstorben~', 'verstirb~', 'verstarb~', 'umgekommen~', 'umkommt', 'umkam', 'ums leben', 'nicht mehr (am leben|lebt|leben|lebte|lebten|da ist)', '(lebt|leben|lebte|lebten) (\\p{L}+ ){0,2}nicht mehr(?! allein)', 'keinen? (\\p{L}+ )?(eltern|mutter|vater|mama|papa|opa|oma|großeltern|familie) mehr', '\\p{L}{2,}tod(e|es)?', 'erschossen~', 'erschieß~', 'angeschossen~', '(wird|werden|wurde|wurden) geschossen', 'flüchtling~', 'letzte[nr]? atemzug', 'entschlafen~', 'leblos~', 'ableben', 'leichen?', 'leichnam~', '(sein|ihr|das) leben (verlor|verloren|verliert)', '(verlor|verliert|verloren) (sein|ihr|das) leben', 'hirntumor',
  'beerdig~', 'begräbnis~', 'begraben~', 'bestattung~', 'friedh(of|öf)~', '(am|das|dem|ein|im|ins|zum|vom|sein|ihr|mein|deren|dessen) grab', 'grabstein~', 'grabes', 'gräbern?', 'sarg', 'sarges', 'särgen?',
  'trauer~', 'trauert~', 'traurig~', 'betrauer~', 'kummer~', 'tränen~', 'abschied~', 'hinterbliebene~', 'unheilbar~', '(an|hat|gegen|mit) krebs', 'krebskrank~', 'krebserkrankung', 'leukämie', 'hospiz', 'witwe~', 'waisen?', 'waisen(kind|haus|junge|mädchen)~', 'verluste?s?',
  'tödlich~', 'töten', 'tötet', 'tötete~', 'getötet~', 'ermord~', 'mord', 'morde', 'mörder~', 'umgebracht~', 'selbstmord~', 'suizid~', 'ertrunken~', 'ertrink~', 'ertrank~', 'flucht', 'fliehen',
]

/** "Lost her beloved old dog", "verloor zijn moeder", "hat ihre Oma verloren": who is lost, with a few words before it. */
const WHOM =
  '(mother|father|mum|mom|dad|mummy|daddy|parents?|grand~|granny|nan|gran|brothers?|sisters?|twin|son|daughter|child|baby|wife|husband|friends?|aunt|uncle|teacher|dogs?|cats?|kitten|puppy|pets?|horse|pony|rabbit|bunny|hamster|fox|bear|bird|family|home|love|' +
  'moeder|vader|mama|papa|ouders|opa|oma|grootouders|grootvader|grootmoeder|broer~|zus~|tweeling~|zoon|dochter|kind|vrouw|man|vriend~|tante|oom|juf|hond~|kat|kater|poes|huisdier|paard|konijn|cavia|vos|beer|vogel|familie|gezin|' +
  'mutter|vater|eltern|großeltern|großvater|großmutter|bruder|schwester|zwilling~|sohn|tochter|frau|mann|freund~|onkel|lehrerin|hund|katze|haustier|pferd|kaninchen|meerschweinchen|fuchs|bär|vogel|familie|heimat)(?![’\']s)'
/** Who is called by that word alone: "losing Grandpa". */
const KIN = '(grand(pa|ma|dad|mum|mom|father|mother|parents)|gran|granny|nan|nana|mum|mom|dad|mummy|mommy|daddy|parents|opa|oma|mama|papa|mutti|vati|ouders|eltern|großeltern)(?![’\']s)'
const WHOSE = '(his|her|their|its|my|our|both|an?|the|zijn|haar|hun|mijn|een|de|het|seine[nrs]?|ihre[nrs]?|sein|ihr|meine[nrs]?|eine[nr]?|die|den|das|der)'
/** A describing word, not the beginning of something else ("lost his way to the family", "lost a sock and the dog..."). */
const SOME = '((?!(and|or|but|way|to|in|on|at|from|with|when|while|so|for|of|en|of|maar|weg|naar|op|met|toen|und|oder|aber|weg|zu|im|am|mit|als)\\b)[\\p{L}’\'-]+,? )'
const LOST = [`(lose|loses|losing|lost|loss of|verliest|verliezen|verloor|verloren|verliert|verlieren|verlor) (both |dear |lieve |liebe )?${KIN}`, `${KIN} verloren`, `(lose|loses|losing|lost|loss of|verliest|verliezen|verloor|verloren|verliert|verlieren|verlor) ${WHOSE} ${SOME}{0,4}${WHOM}`, `${WHOSE} ${SOME}{0,3}${WHOM} (\\p{L}+ ){0,2}(verloren|verloor|verliest|verliert|verlor)`]

/**
 * Someone is in heaven, or goes there. In Dutch and German that is the word for the sky too, so not the stars, the moon, or
 * what stands, flies or falls there.
 */
const NO_SKY = '(?<!(?<!\\p{L})(sterren?|sterretjes?|maan|zon|wolk~|regenboog|vliegers?|ballon~|sterne?n?|mond|sonne|wolken?|regenbogen|drachen?|luftballons?) (\\p{L}+ ){0,4})'
const HEAVEN = [
  `${NO_SKY}(is|zijn|was|waren|woont|wonen|leeft|leven|zit|gaat|gaan|ging|nu|kwam|komt) (\\p{L}+ ){0,2}(in|naar) de hemel`,
  `${NO_SKY}(ist|sind|war|waren|wohnt|wohnen|lebt|leben|kommt|kommen|kam|jetzt|nun) (\\p{L}+ ){0,2}(im|in den) himmel`,
  'in den himmel (gekommen|gegangen|kommt|kommen|geht)', 'naar de hemel (gegaan|is|gaat|ging)', 'in de hemel (is|zijn|woont|zit)(?= ?([^\\p{L} ]|$))', 'im himmel (ist|sind|wohnt|lebt)(?= ?([^\\p{L} ]|$))',
  `(im himmel|in de hemel) (ist|sind|wohnt|lebt|is|zijn|woont|leeft) (${WHOSE} )?(\\p{L}+ )?${WHOM}`, `(${KIN}|${WHOSE} ${WHOM}) (im himmel|in de hemel)`,
  '(kijkt|kijken|schaut|schauen|sieht|passt|lächelt|waakt) (\\p{L}+ ){0,5}(vanuit de|uit de|vom) hemel', '(schaut|schauen|sieht|sehen|passt|lächelt) (\\p{L}+ ){0,5}vom himmel', 'regenboogbrug', 'regenbogenbrücke',
]

/** Umlauts are also written out: Traenen, getoetet, Begraebnis, Grosseltern. */
const written = (words: string) => words.replaceAll('ä', '(ä|ae)').replaceAll('ö', '(ö|oe)').replaceAll('ü', '(ü|ue)').replaceAll('ß', '(ß|ss)')

const SAD = new RegExp(
  `(?<![\\p{L}])(${written([...ENGLISH, ...DUTCH, ...GERMAN, ...LOST, ...HEAVEN].join('|')).replaceAll('~', '\\p{L}*').replaceAll('\\b', '(?![\\p{L}])')})(?![\\p{L}])`,
  'u',
)

export const sadWords = (text: string) => SAD.test(text.normalize('NFC').toLowerCase().replace(/\s+/gu, ' ').trim())
