import type { Book } from './library'
import { village } from './cottage'
import { reactionsOf } from './reactions'
import { sadWords } from './sadWords'
import { seededText, villagerOf } from './surprise'
import { shopkeeperOf, shops } from './shops'
import { treeGifts, villageGifts } from './tree/choiceTree'
import type { Tree } from './tree/store'
import { tropesOf } from './tropes'
import { nookOpen } from './nook'
import { DAY } from './worldAnswersMark'
import type { AnswerMark } from './worldAnswersMark'

/**
 * Her worlds answer a book she just finished (Hanna, 31 December 2026, T-0295, D-0175): now and then a
 * fitting book is lying in one of them. An animal of the village reads it aloud, the fish look at it on
 * the sand, or the cat sleeps beside it in the reading nook. Worked out from her books, so every device
 * finds the same; only "seen" is a mark on the device. One waits at most, for as long as it takes: it
 * has no date and no number, and nothing asks her to look.
 */

/** Only books finished from this day on: her old books give nothing. */
export const ANSWERS_FROM = '2027-01-01'
/** The same for the local try-out (`?surprise=all`), which began a day earlier. */
const TRY_FROM = '2026-12-31'
/** About one in this many fitting books (Hanna's pick). */
export const ONE_IN = 3
/** A long title is cut after this many letters. */
export const TITLE_MAX = 40

export type AnswerWorld = 'village' | 'aquarium' | 'nook'

/** An animal of the village: who it is and at which stop of the lane it lives. */
export interface Neighbour {
  /** the stop's key (villagePage.ts) */
  stop: string
  first: string
  animal: string
  round: number
}

export interface Answer {
  /** the reading: this book, and which time she finished it */
  key: string
  bookId: string
  world: AnswerWorld
  /** clearly a light book: the playful line */
  light: boolean
  /** the title as it is shown */
  title: string
  /** the book's own colour */
  colour: string
  /** what the book in the scene is called for a screen reader */
  name: string
  /** the words on a tap */
  words: string
  reader?: Neighbour
  listener?: Neighbour
}

// ---- which books fit ------------------------------------------------------------------------------

/** A text as " word word ", lower case: whole words only, and "ä" stays "ä" (a Bär is no bar). */
const wordsOf = (text: string) => ` ${(text.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join(' ')} `
const list = (text: string) => text.split(',').map((w) => ` ${w.trim()} `)
/** Where the first of these words stands in a text; -1 without one. */
const placeOf = (text: string, words: readonly string[]) =>
  words.reduce((best, w) => {
    const at = text.indexOf(w)
    return at >= 0 && (best < 0 || at < best) ? at : best
  }, -1)

/**
 * The village's ten animals in English, Dutch and German. A word that means something else in one of the
 * three stands with its article: "beer", "das", "seal of".
 */
const ANIMALS: Readonly<Record<string, readonly string[]>> = {
  owl: list('owl,owls,uil,uilen,uiltje,eule,eulen'),
  hedgehog: list('hedgehog,hedgehogs,egel,egels,egeltje,igel'),
  mouse: list('mouse,mice,muis,muizen,muisje,maus,mäuse,mäuschen'),
  seal: list('seal,seals,zeehond,zeehonden,zeehondje,robbe,robben,seehund,seehunde'),
  rabbit: list('rabbit,rabbits,bunny,bunnies,konijn,konijnen,konijntje,kaninchen'),
  badger: list('badger,badgers,de das,dassen,dachs,dachse'),
  bear: list('bear,bears,de beer,een beer,beren,beertje,bär,bären'),
  cat: list('cat,cats,kitten,kittens,kat,katten,poes,poezen,katje,katze,katzen,kätzchen'),
  fox: list('fox,foxes,vos,vossen,vosje,fuchs,füchse'),
  squirrel: list('squirrel,squirrels,eekhoorn,eekhoorns,eekhoorntje,eichhörnchen'),
}
/** These hold an animal's word, and no animal. */
const NO_ANIMAL = list('seventh seal,seal of,seal team,navy seal,navy seals,bear witness,bear it,to bear,cat and mouse,kat en muis,katz und maus')
const SEA = list(
  'sea,seas,ocean,oceans,ship,ships,sailor,sailors,sailing,island,islands,isle,isles,lighthouse,mermaid,mermaids,pirate,pirates,whale,whales,harbour,harbor,boat,boats,' +
    'zee,zeeën,oceaan,oceanen,schip,schepen,eiland,eilanden,vuurtoren,zeemeermin,piraat,piraten,walvis,walvissen,noordzee,oostzee,' +
    'das meer,am meer,ans meer,im meer,dem meer,des meeres,nordsee,ostsee,ozean,ozeane,schiff,schiffe,insel,inseln,leuchtturm,meerjungfrau,pirat,hafen',
)
const COSY = list(
  'cosy,cozy,tea,teas,teashop,tearoom,teahouse,garden,gardens,gardening,winter,' +
    'gezellig,gezellige,knus,knusse,thee,theehuis,tuin,tuinen,tuintje,' +
    'gemütlich,gemütliche,gemütlicher,tee,teehaus,teeladen,garten,gärten,gärtchen',
)

/** A sad or heavy book never gets a jolly line: better no surprise than a wrong one. */
const HEAVY_GENRE = /horror|\bwar\b|warfare|military|oorlog|krieg|grief|bereave|rouw|trauer|memoir|biogra|autobiog|holocaust|genocid|death|dood|\btod\b|dying|suicid|trauma|abuse|illness|cancer|tragedy|tragedie|tragödie|slavery|dystop|true crime|sad\b|tearjerker|terminal|refugee|vluchteling|flüchtling|massacre|massaker|herinneringen|erinnerungen|sterven|sterben|\bloss\b|verlies|verlust/
/** Dark as well, unless it is a cosy one. */
const DARK_GENRE = /thriller|crime|krimi|murder|suspense|spannungsroman/
const HEAVY_TITLE =
  /(^| )(war|wars|oorlog|dead|death|deaths|dying|dood|dode|doden|tod|tote|toten|murder|murders|murdered|moord|moorden|mord|morde|killer|killing|kill|kills|grave|graves|graf|grab|grief|grieving|mourning|rouw|verdriet|trauer|widow|weduwe|witwe|funeral|begrafenis|blood|bloody|bloed|blut|cancer|kanker|suicide|zelfmoord|selbstmord|auschwitz|holocaust|orphan|orphans|drowned|drowning|verdronken|ertrunken|lijk|leiche|leichen|horror|soldier|soldiers|refugee|refugees|vluchteling|vluchtelingen|flüchtling|flüchtlinge|massacre|massaker|bloedbad|sterven|sterft|stervende|sterben|stirbt|sterbende|uitvaart|beerdigung|months to live|weeks to live) |krieg|wereldoorlog|solda+t/
const HEAVY_STORY =
  /world war|\bwwii?\b|\bnazis?\b|holocaust|auschwitz|concentration camp|genocide|grief|grieving|mourning|bereave|terminally ill|\bcancer\b|suicide|sexual(ly)? (abuse|assault)|oorlog|concentratiekamp|\brouw|zelfmoord|kanker|misbruik|krieg|konzentrationslager|trauer|selbstmord|missbrauch|\bdying\b(?! to)|(months|weeks|year|days) (left )?to live|(maanden|weken) te leven|(monate|wochen) zu leben|funeral|begrafenis|uitvaart|beerdigung|massacre|massaker|bloedbad|refugee|vluchteling|flüchtling|soldier|solda+t|\bsterven|\bsterft|\bsterben|\bstirbt/
/** Known ones whose title and genres don't tell. */
const HEAVY_KNOWN = new Set([
  'maus', 'of mice and men', 'van muizen en mensen', 'von mäusen und menschen', 'salt to the sea', 'the light between oceans', 'het licht tussen de oceanen',
  'the island of sea women', 'the travelling cat chronicles', 'the traveling cat chronicles', 'reisverslag van een kat', 'satoru und das geheimnis des glücks',
  'if cats disappeared from the world', 'als katten van de wereld verdwenen', 'wenn alle katzen von der welt verschwänden', 'sea prayer', 'am abend vor dem meer',
  'the island of missing trees', 'het eiland van de verdwenen bomen', 'das flüstern der feigenbäume', 'shutter island', 'the winter soldier', 'migrations', 'zugvögel',
  'goodbye mog', 'goodbye, mog', 'pax', 'watership down', 'waterschapsheuvel', 'unten am fluss',
  'the old man and the sea', 'de oude man en de zee', 'der alte mann und das meer', 'the sea', 'the island', 'winter garden', 'the bear',
])

/**
 * Clearly light: only then the playful line. No list knows every sad book, so every other one that fits gets a
 * gentle line that suits any book.
 */
const LIGHT_GENRE =
  /\bchildren|picture books?\b|\bhumou?r|\bcomed(y|ies)\b|romcom|\bfunny\b|fairy ?tales?\b|\bco[sz]y\b|feel-?good|kinderboek|prentenboek|sprookje|grappig|komisch|gezellig|kinderb(uch|üch)|bilderb(uch|üch)|märchen|lustig|gemütlich/
const LIGHT_TITLE = list('cosy,cozy,fairy tale,fairy tales,fairytale,gezellig,gezellige,knus,knusse,sprookje,sprookjes,gemütlich,gemütliche,gemütlicher,märchen')
const NOT_LIGHT = /\bdark|\bblack (humou?r|comedy)|\bnoir\b|zwarte humor|schwarzer humor|düster|duister|satir/
/** With a sad word in what the book is about (`sadWords.ts`) it gets the gentle line too. */
export function light(book: Book): boolean {
  const genres = (book.genres ?? []).join(' | ').toLowerCase()
  return !NOT_LIGHT.test(genres) && !sadWords(book.description ?? '') && (LIGHT_GENRE.test(genres) || placeOf(wordsOf(book.title), LIGHT_TITLE) >= 0)
}

/** Is this one too sad or too heavy for a jolly line? */
export function heavy(book: Book): boolean {
  const genres = (book.genres ?? []).join(' | ').toLowerCase()
  const tropes = tropesOf(book).join(' | ').toLowerCase()
  const title = wordsOf(book.title)
  if (HEAVY_GENRE.test(genres) || HEAVY_GENRE.test(tropes) || HEAVY_TITLE.test(title) || HEAVY_KNOWN.has(wordsOf(plainTitle(book.title)).trim())) return true
  if (DARK_GENRE.test(genres) && !/cosy|cozy/.test(genres)) return true
  if (HEAVY_STORY.test((book.description ?? '').toLowerCase())) return true
  // her own word for it
  return reactionsOf(book).some((r) => r === 'cried' || r === 'heartbreak' || r === 'scary')
}

export interface Fits {
  /** the village's animals in the title, in its order, then those of the genres */
  animals: string[]
  sea: boolean
  cosy: boolean
}

/** Where a book would fit: nowhere when it is heavy, or while its genres haven't been looked up. */
export function fits(book: Book): Fits {
  const none: Fits = { animals: [], sea: false, cosy: false }
  if (!book.genres || heavy(book)) return none
  const title = wordsOf(book.title)
  const genres = book.genres.map(wordsOf).join('|')
  const found = (text: string) =>
    Object.entries(ANIMALS)
      .map(([animal, words]): [string, number] => [animal, placeOf(text, words)])
      .filter(([, at]) => at >= 0)
      .sort((a, b) => a[1] - b[1])
      .map(([animal]) => animal)
  const animals = [...new Set([...(placeOf(title, NO_ANIMAL) < 0 ? found(title) : []), ...found(genres)])]
  return { animals, sea: placeOf(title + genres, SEA) >= 0, cosy: placeOf(title + genres, COSY) >= 0 }
}

/** Without a trailing ": A Novel", in three languages. */
const plainTitle = (title: string) =>
  title.trim().replace(/(?:\s*[:,–—]\s*|\s+-\s+|\s*\()(?:(?:an?|een|ein|eine)\s+)?(?:novel|novella|roman|novelle)\)?$/iu, '') || title.trim()

/** The title on her screen: whole, or its first whole words up to 40 letters. */
export function shortTitle(title: string): string {
  const letters = [...plainTitle(title)]
  if (letters.length <= TITLE_MAX) return letters.join('')
  const cut = letters.slice(0, TITLE_MAX).join('')
  // in the middle of a word: back to the one before it (a single endless word is cut where it is)
  const words = /\s/u.test(letters[TITLE_MAX]) ? cut : cut.replace(/\s+\S*$/u, '')
  const open = words.replace(/\s*[([{][^)\]}]*$/u, '')
  return `${(open || words).replace(/[\s\p{P}]+$/u, '') || cut}…`
}

/** A sentence that ends with the title: no full stop after "?", "!", "." or "…". */
const stop = (title: string) => (/[.?!…]["'’”»)]*$/u.test(title) ? title : `${title}.`)
/** The title before a comma. */
const bare = (title: string) => title.replace(/[\s.?!…,;:]+$/u, '') || title

/** Now and then: fixed by the book and the day she finished it. */
export const comesUp = (bookId: string, day: string) => seededText(`worlds|${bookId}|${day}`) < 1 / ONE_IN

// ---- who lives in the village ---------------------------------------------------------------------

/** The village's animals on a day, the newest house first. */
export function villagersOn(books: readonly Book[], tree: Tree | undefined, day: string): Neighbour[] {
  const at: Array<Neighbour & { day: string }> = []
  for (const s of shops(books, day, villageGifts(treeGifts(tree, books, day))).done) {
    const { first, animal, round } = shopkeeperOf(s.kind, s.round)
    at.push({ stop: `s${s.index}`, first, animal, round, day: s.finishedOn ?? '' })
  }
  for (const c of village(books, day).done)
    if (c.surprise) {
      const { first, animal, round } = villagerOf(c.surprise.kind, c.surprise.round)
      at.push({ stop: `c${c.index}`, first, animal, round, day: c.finishedOn ?? '' })
    }
  return at.sort((a, b) => b.day.localeCompare(a.day) || b.stop.localeCompare(a.stop)).map(({ day: _, ...n }) => n)
}

const HE = new Set('Barnaby,Conker,Milo,Crumb,Seb,Finn,Basil,Bertie,Jasper,Bruno,Biscuit,Barley,Quill,Earl,Felix,Tod,Monty,Gouda,Fudge,Wilfred,Fiddle'.split(','))

// ---- the readings ---------------------------------------------------------------------------------

/** A reading: the book and which time she finished it, so a day she corrects is still the same reading. */
const readingKey = (id: string, nth: number) => JSON.stringify([id, nth])

const dayAfter = (day: string) => new Date(Date.parse(`${day}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10)

export interface AnswerInput {
  books: readonly Book[]
  tree?: Tree
  today: string
  mark: AnswerMark
  /** the local try-out: every fitting book, one after the other */
  all?: boolean
  /** she is still on the page where she saw the last one: that one */
  stay?: boolean
}
export interface Found {
  answer: Answer
  /** she hasn't looked yet: the gold dot */
  waiting: boolean
}

/** What one of her worlds has to show today, if anything. */
export function worldAnswer({ books, tree, today, mark, all = false, stay = false }: AnswerInput): Found | null {
  // set back to Reading it keeps its finish day in the book: only one that is read now counts
  const readings = books.filter((b) => b.status === 'read').flatMap((book) =>
    [...(book.finished ?? [])]
      .filter((d) => typeof d === 'string' && DAY.test(d))
      .sort()
      .map((day, nth) => ({ book, day, key: readingKey(book.id, nth) })),
  )
  const make = (r: (typeof readings)[number]) => answerOf(r.book, r.day, r.key, books, tree, today)
  const comes = (r: (typeof readings)[number]) => r.day <= today && r.day >= (all ? TRY_FROM : ANSWERS_FROM) && (all || comesUp(r.book.id, r.day))
  // a clock that once ran far ahead must not hold everything back
  const on = mark.on && mark.on <= dayAfter(today) ? mark.on : undefined
  const seen = new Set(mark.seen)
  const next = readings
    // what she finished while another one waited gives none
    .filter((r) => comes(r) && !seen.has(r.key) && (all || !on || r.day > on || r.key === mark.wait))
    .sort((a, b) => Number(b.key === mark.wait) - Number(a.key === mark.wait) || a.day.localeCompare(b.day) || a.book.addedAt - b.book.addedAt || a.book.id.localeCompare(b.book.id))
  // seen today: that one, for the rest of the day
  if (stay || (on && on >= today && !(all && next.some(make)))) {
    const last = readings.find((r) => r.key === mark.seen.at(-1))
    const answer = last && comes(last) && make(last)
    return answer ? { answer, waiting: false } : null
  }
  for (const r of next) {
    const answer = make(r)
    if (answer) return { answer, waiting: true }
  }
  return null
}

/** The words in the aquarium, for as many fish as look at the book: in January there may be one. */
export function sandWords({ title, light }: Pick<Answer, 'title' | 'light'>, fish: number, evening: boolean): string {
  const lies = `${title} lies open on the sand.`
  if (fish === 0) return lies
  const who = fish === 1 ? 'A fish' : fish === 2 ? 'Two fish' : 'The fish'
  if (!light) return `${lies} ${who} came to look.`
  // the others are asleep by then
  if (evening) return `${lies} ${fish > 2 ? 'Some fish' : who} stayed up to see the pictures.`
  return `${lies} ${fish > 2 ? 'Everyone wants to see the pictures.' : `${who} came to see the pictures.`}`
}

function answerOf(book: Book, day: string, key: string, books: readonly Book[], tree: Tree | undefined, today: string): Answer | null {
  const f = fits(book)
  if (!f.animals.length && !f.sea && !f.cosy) return null
  const title = shortTitle(book.title)
  const playful = light(book)
  const base = { key, bookId: book.id, light: playful, title, colour: /^#[0-9a-f]{6}$/i.test(book.color ?? '') ? book.color : '#8a7aa8' }
  if (f.animals.length) {
    // the village as it was that day, so a house built later doesn't move what waits elsewhere
    const there = villagersOn(books, tree, day)
    const reader = f.animals.map((a) => there.find((v) => v.animal === a)).find((v) => v)
    if (reader) {
      const others = there.filter((v) => v.animal !== reader.animal)
      const listener = others[Math.floor(seededText(`listens|${key}`) * others.length)]
      const he = HE.has(reader.first)
      const to = listener ? ` to ${listener.first}` : ''
      return {
        ...base,
        world: 'village',
        name: `${reader.first} the ${reader.animal}, reading ${title}${to}`,
        words: `${reader.first} is reading ${stop(title + to)} ${playful ? `The ${reader.animal} is ${he ? 'his' : 'her'} favourite.` : listener ? 'They take their time.' : `${he ? 'He takes his' : 'She takes her'} time.`}`,
        reader,
        ...(listener && { listener }),
      }
    }
  }
  if (f.sea) return { ...base, world: 'aquarium', name: `${bare(title)}, open on the sand`, words: sandWords(base, 5, false) }
  if (f.cosy && nookOpen(today)) return { ...base, world: 'nook', name: `${bare(title)}, open on the daybed, the cat asleep beside it`, words: `The cat fell asleep ${playful ? 'on page 12 of' : 'beside'} ${stop(title)} It is warm there.` }
  return null
}
