import { AlbumLink } from '../albums/openAlbum'
import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { ReactNode } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { addDays } from '#/lib/creatures/days'
import { SHEEP_HOW, SHEEP_NAME, fullDay, newestSheep, sheepName, yearFlock } from '#/lib/garden/sheep'
import type { Sheep, SheepKind } from '#/lib/garden/sheep'
import { LULLABY_BEAT, lullaby, lullabyLength, nightLullabyLine, nightStage } from '#/lib/music/nightStage'
import { nightLullabies } from '#/lib/music/lullabies'
import type { Lullaby } from '#/lib/music/lullabies'
import type { NightStage as Stage } from '#/lib/music/nightStage'
import { DEFAULT_VOLUME } from '#/lib/sounds'
import { litStars, nightBooks, skyNow, starSky } from '#/lib/stars/starSky'
import type { LitConstellation } from '#/lib/stars/starSky'
import { moonPhase } from '#/lib/night/moon'
import { lieAfter } from '#/lib/night/flockMoves'
import { moversOf, nightHill, placeFlock } from '#/lib/night/flockSpots'
import { SHARE_SCENE, SHARE_SIZE, nightShareSpec, shareNight, sharePieces } from '#/lib/night/nightShare'
import type { ShareShape } from '#/lib/night/nightShare'
import { SEASONS } from '#/lib/garden/seasons'
import { constellationsOf } from '#/lib/stars/constellations'
import { fullSky, nightSkyPreviewOf } from '#/lib/devPreview'
import {
  listeningLine,
  milestonesOn,
  milestonesToday,
  nightMilestones,
  nightNumbers,
  numbersLine,
  sameStep,
  seasonSteps,
  stepLabel,
  stepOf,
  tonightsRead,
  topLine,
  viewDay,
} from '#/lib/night/night'
import type { Milestone } from '#/lib/night/night'
import { Cover } from '../common'
import { ROUND, SidePanel } from '../Dialog'
import { DEFAULT_COLOURS, useDog } from '../dog/DogContext'
import { usePhoneAtOnce, useReducedMotion, webglAvailable } from '../creatures/pageHooks'
import { playLullaby } from '../music/playLullaby'
import { ConstellationStory } from '../StarSky'
import { GoldenStar } from './HillPicture'
import { NightScene } from './NightScene'
import { PHONE_SCENE, SHARE_HILL, WIDE_SCENE } from '#/lib/night/sceneSizes'
import { sharePictures } from './HillSheep'
import { SHEEP_STILL_SIZE, daySheep } from '../sheep/sheepStillPaths'
import { QuiltPicture } from './QuiltPicture'
import { quiltMatrix, yarnPlace } from './QuiltOnGrass'
import { paintQuilt } from './useQuiltYarn'
import { nightQuiltDemo, nightQuiltPreview } from '#/lib/nightQuiltDemo'
import { hillSheep, quiltAlbum, quiltLine, quiltOn } from '#/lib/night/quilt'
import type { Quilt } from '#/lib/night/quilt'
import type { NightHill } from '#/lib/night/flockSpots'
import type { Pick } from './NightScene'
import type { SheepStage as SheepStageType } from './SheepStage'
import { SleepMonthShelf } from './SleepMonth'

/**
 * The 🌙 Night page (Hanna, 4 December 2026): always night, the whole page dark, also in light
 * mode. One night scene (her season's sky, tonight's real moon, the flock on its hill with the
 * fence and her dog, the night stage), a season switch, golden milestone lines, a card that slides
 * up for whatever she taps, and below it Tonight's listening, the star list and Counting sheep.
 * Nothing plays by itself: only ▶ Lullaby, and an instrument's own ▶ in its card. Worked out
 * from her books; nothing new is saved (only the jump's "seen today" mark on this device).
 * The shelf of sleep reads of the month (T-0258) saves her picks in the games room.
 */

export const NIGHT_JUMP_KEY = 'hannas-reading-list:night-sheep-jumped'

const readMark = () => {
  try {
    return localStorage.getItem(NIGHT_JUMP_KEY)
  } catch {
    return null
  }
}

/** "3 December 2026" */

interface Props {
  books: Book[]
  /** the day, for tests; the device's own otherwise */
  today?: string
  /** her calm-sounds volume (0 to 1), which the lullaby plays at */
  soundVolume?: number
  onShowBook?: (id: string) => void
  /** whose sleep reads of the month (T-0258) */
  accountId?: string | null
  /** "🌙 Sleep bookcase ›": the shelf, on the Sleep bookcase */
  onOpenSleepCase?: () => void
  /** something lies over the page (an open book): the sheep wait */
  paused?: boolean
  /** what follows on the page: the evening concert (T-0234), in the same scroll as the night */
  after?: ReactNode
}

/** ▶ a lullaby (all of it, or one instrument's part), stopped on leaving, hiding or a second press. */
function useLullaby(volume: number) {
  const [playing, setPlaying] = useState<null | 'all' | number>(null)
  // which lullaby plays (Hanna, 5 December 2026: one more with each night instrument)
  const [tune, setTune] = useState<string | null>(null)
  const stop = useRef<(() => void) | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const end = () => {
    stop.current?.()
    stop.current = null
    clearTimeout(timer.current)
    setPlaying(null)
    setTune(null)
  }
  useEffect(() => end, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onHide = () => document.hidden && end()
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const play = (stage: Stage, which: 'all' | number, song: Lullaby) => {
    const was = playing
    const wasTune = tune
    end()
    if (was === which && wasTune === song.id) return
    const n = stage.instruments.length
    // without instruments yet the tune plays alone, on a soft bell
    const notes = n ? lullaby(n, song.parsed).filter((x) => which === 'all' || x.part === which) : lullaby(1, song.parsed)
    const voices = n ? stage.instruments.map((i) => i.voice) : (['bell'] as const)
    stop.current = playLullaby(notes, voices, volume)
    setPlaying(which)
    setTune(song.id)
    timer.current = setTimeout(end, (lullabyLength(notes) + LULLABY_BEAT * 3) * 1000)
  }
  return { playing, tune, play, end }
}

/** How long a tap on Share waits for the quilt's yarn. */
const SHARE_WAIT = 2000
/** The quilt for the share picture, or nothing when its yarn doesn't come in time: then the plain one is drawn. */
async function shareYarn(quilt: Quilt, hill: NightHill, scale: number) {
  const painting = paintQuilt(quilt, Math.round(hill.quilt.size * scale), true)
  let late = false
  painting.then(
    (p) => late && p.bitmap.close(),
    () => {},
  )
  try {
    const p = await Promise.race([painting, new Promise<null>((done) => setTimeout(() => done(null), SHARE_WAIT))])
    if (p) return { image: p.bitmap, ...yarnPlace(p), matrix: quiltMatrix(hill) }
    late = true
  } catch {
    // offline
  }
  return null
}

function Milestones({ list }: { list: readonly Milestone[] }) {
  if (!list.length) return null
  return (
    <ul className="night-gold" aria-label="Milestones">
      {list.map((m) => (
        <li key={`${m.kind}-${m.text}`}>✨ {m.text}</li>
      ))}
    </ul>
  )
}

export function NightPage({ books: own, today = localDay(), soundVolume = DEFAULT_VOLUME, onShowBook, accountId = null, onOpenSleepCase, paused = false, after }: Props) {
  // ?preview=night-quilt… on the dev server: made-up nights and her dog
  const [demo] = useState(() => nightQuiltDemo(nightQuiltPreview()))
  const books = demo?.books ?? own
  const phone = usePhoneAtOnce()
  const reduce = useReducedMotion()
  const dogApi = useDog()
  const steps = useMemo(() => seasonSteps(books, today), [books, today])
  const nowStep = stepOf(today)
  const [picked, setPicked] = useState(nowStep)
  const step = steps.find((s) => sameStep(s, picked)) ?? nowStep
  const isNow = sameStep(step, nowStep)
  const day = viewDay(step, today)
  const at = steps.findIndex((s) => sameStep(s, step))
  // her sheep and the stage go by the calendar year, also in a winter that runs over New Year (D-0176)
  const year = Number(day.slice(0, 4))

  const sky = useMemo(() => starSky(books, day), [books, day])
  const now = useMemo(() => skyNow(sky, day), [sky, day])
  const flock = useMemo(() => yearFlock(books, year, day), [books, year, day])
  const stage = useMemo(() => nightStage(books, year, day), [books, year, day])
  const moon = useMemo(() => moonPhase(day), [day])
  const listening = useMemo(() => tonightsRead(books), [books])
  const numbers = useMemo(() => nightNumbers(books, today), [books, today])
  const milestones = useMemo(() => nightMilestones(books, starSky(books, today), today), [books, today])
  // ?preview=fullsky / fullsky-all on the dev server: every constellation finished, to check the figures and lines
  const [preview] = useState(() => (import.meta.env.DEV && typeof location !== 'undefined' ? nightSkyPreviewOf(location.search) : null))
  const skyList = useMemo(
    () => (preview === 'all' ? fullSky(SEASONS.flatMap((x) => constellationsOf(x)), day) : preview === 'season' ? fullSky(now.sky.constellations.map((l) => l.c), day) : now.sky.constellations),
    [preview, now, day],
  )
  const empty = !preview && !sky.years.some((y) => Object.values(y.seasons).some((s) => litStars(s) > 0)) && flock.sheep.length === 0

  // last night's sheep jumps once on the first open of Night that day (on this device); the fence replays it
  // the patchwork quilt (Hanna, 4 December 2026): only this month's sheep on the hill; every
  // earlier month of the year is a square of the quilt on the grass
  const onHill = useMemo(() => hillSheep(flock.sheep, day), [flock, day])
  const quilt = useMemo(() => demo?.quilt ?? quiltOn(flock.sheep, day), [demo, flock, day])
  const album = useMemo(() => quiltAlbum(books, today), [books, today])
  const hillFlock = useMemo(() => ({ ...flock, sheep: onHill }), [flock, onHill])
  const newest = onHill.at(-1) ?? null
  const [mark] = useState(readMark)
  const firstToday = isNow && !!newest && newest.day === addDays(today, -1) && mark !== today
  const [jumpKey, setJumpKey] = useState(0)
  useEffect(() => {
    if (!firstToday) return
    try {
      localStorage.setItem(NIGHT_JUMP_KEY, today)
    } catch {
      /* a private window: it jumps again next time, which is fine */
    }
  }, [firstToday, today])
  const jumping = !!newest && (firstToday || jumpKey > 0)
  // the flock fills the hill (Hanna, 4 December 2026)
  const max = phone ? 35 : 50
  const { shown, more } = useMemo(() => newestSheep(hillFlock, max), [hillFlock, max])
  const squares = quilt.squares.length
  const hill = useMemo(() => nightHill({ ...(preview === 'all' ? { w: 800, h: 1150 } : phone ? PHONE_SCENE : WIDE_SCENE), squares }), [preview, phone, squares])
  const placed = useMemo(() => placeFlock(hill, shown, jumping), [hill, shown, jumping])

  const music = useLullaby(soundVolume)
  useEffect(() => music.end(), [step.year, step.season]) // eslint-disable-line react-hooks/exhaustive-deps
  const lullabyOn = music.playing === 'all'
  // Brahms' first, then one more lullaby with each night instrument (Hanna, 5 December 2026); ▶
  // Lullaby plays the newest, the list any of them
  const lullabies = useMemo(() => nightLullabies(stage.instruments.length), [stage.instruments.length])
  const newestSong = lullabies[lullabies.length - 1]
  const song = lullabies.find((l) => l.id === music.tune) ?? newestSong
  const lullabySeconds = useMemo(() => lullabyLength(lullaby(Math.max(1, stage.instruments.length), song.parsed)), [stage.instruments.length, song])

  // the front five move by themselves (T-0276, D-0153): their 3D comes after the page, in a file of
  // its own. Without 3D, with reduce motion or once the 3D is lost, the pictures do it all
  const [Stage3d, setStage3d] = useState<typeof SheepStageType | null>(null)
  const [no3d, setNo3d] = useState(false)
  const [moving, setMoving] = useState(false)
  const some = shown.length > 0
  useEffect(() => {
    if (Stage3d || no3d || reduce || !some) return
    let gone = false
    // a moment later: the page first, and by then it is known whether she wants less motion
    const wait = setTimeout(() => {
      if (!webglAvailable()) return setNo3d(true)
      import('./SheepStage').then(
        (m) => !gone && setStage3d(() => m.SheepStage),
        () => !gone && setNo3d(true),
      )
    }, 250)
    return () => {
      gone = true
      clearTimeout(wait)
    }
  }, [Stage3d, no3d, reduce, some])
  const staged = !!Stage3d && !no3d && !reduce && some
  useEffect(() => {
    if (!staged) setMoving(false)
  }, [staged])
  const movers = useMemo(
    () => moversOf(placed).map((m) => ({ ...m, lie: lieAfter(m === placed.jumper ? placed.flock.length : placed.flock.indexOf(m), placed.flock.length, lullabySeconds) })),
    [placed, lullabySeconds],
  )
  const live = useMemo(() => new Set(staged && moving ? movers.map((m) => m.sheep.day) : []), [staged, moving, movers])

  const [card, setCard] = useState<Pick | null>(null)
  useEffect(() => setCard(null), [step.year, step.season])

  const dog = demo ? { colours: DEFAULT_COLOURS, name: 'Luna' } : dogApi?.met ? { colours: dogApi.colours, name: dogApi.name } : null
  // 📤 Share sky: the same scene drawn in its share mode (no names, nothing to tap), kept out of sight
  const [shape, setShape] = useState<ShareShape>('square')
  const [shareState, setShareState] = useState<'idle' | 'busy' | 'saved' | 'failed'>('idle')
  const shareRef = useRef<HTMLDivElement>(null)
  const shareScene = useMemo(() => {
    const { shown: sheep, more: rest } = newestSheep(hillFlock, shape === 'tall' ? 20 : 24)
    const on = nightHill({ ...SHARE_HILL[shape], squares })
    return { hill: on, sheep: placeFlock(on, sheep).flock, more: rest }
  }, [hillFlock, shape, squares])
  // the hidden copy gets the plain quilt only when it is needed: as a rule the yarn is painted into the picture
  const [sharePlain, setSharePlain] = useState(false)
  const share = async () => {
    setShareState('busy')
    try {
      const drawn = shareRef.current?.querySelector('svg')
      // the toys' pictures, asked for together with the yarn
      const pieces = drawn ? sharePieces(drawn) : undefined
      const painted = await shareYarn(quilt, shareScene.hill, SHARE_SIZE[shape].w / SHARE_SCENE[shape].w)
      flushSync(() => setSharePlain(!painted))
      const svg = shareRef.current?.querySelector('svg')
      if (!svg) return setShareState('idle')
      const how = await shareNight(svg, shape, nightShareSpec(books, step, today), sharePictures(shareScene.sheep), painted, await pieces)
      painted?.image.close()
      setShareState(how === 'downloaded' ? 'saved' : 'idle')
    } catch {
      setShareState('failed')
    }
  }
  // ✨ Your stars (Hanna, 4 December 2026): only the season sky shown in the scene, its finished
  // constellations newest first, then the one being filled
  const finished = useMemo(
    () => now.sky.constellations.filter((l) => l.doneOn).sort((a, b) => (b.doneOn ?? '').localeCompare(a.doneOn ?? '')),
    [now],
  )
  const line = isNow
    ? topLine({ listening, now, sheep: flock.sheep.length })
    : `${stepLabel(step)} · ${litStars(now.sky)} ${litStars(now.sky) === 1 ? 'star' : 'stars'} · ${flock.sheep.length} sheep by its end`

  return (
    <div className="dashboard night-page">
    <div className="night-own">
      <header className="challenges-head night-head">
        <h1>🌙 Night</h1>
        <button type="button" className="btn primary night-lullaby" aria-pressed={lullabyOn} onClick={() => (lullabyOn ? music.end() : music.play(stage, 'all', newestSong))}>
          {lullabyOn ? '■ Stop' : '▶ Lullaby'}
        </button>
      </header>
      <p className="night-top">{line}</p>
      <div className="night-switch" role="group" aria-label="Season">
        <button type="button" className={ROUND} aria-label="The season before" disabled={at <= 0} onClick={() => setPicked(steps[at - 1])}>
          ‹
        </button>
        <span className="night-season">{stepLabel(step)}</span>
        <button type="button" className={ROUND} aria-label="The season after" disabled={at >= steps.length - 1} onClick={() => setPicked(steps[at + 1])}>
          ›
        </button>
        {!isNow && (
          <button type="button" className="btn small" onClick={() => setPicked(nowStep)}>
            Now
          </button>
        )}
        <span className="night-share">
          <button type="button" className="btn small share-btn" onClick={share} disabled={shareState === 'busy' || empty} title="Share a picture of your night sky">
            {shareState === 'busy' ? 'Drawing…' : shareState === 'saved' ? 'Saved ✓' : shareState === 'failed' ? 'Try again' : '📤 Share sky'}
          </button>
          <span className="segmented night-share-shape" role="group" aria-label="Picture shape">
            {(['square', 'tall'] as const).map((s) => (
              <button key={s} type="button" className={shape === s ? 'active' : undefined} aria-pressed={shape === s} onClick={() => setShape(s)}>
                {s === 'square' ? 'Square' : 'Tall'}
              </button>
            ))}
          </span>
        </span>
      </div>

      <div className="night-stage-wrap">
        <NightScene
          hill={hill}
          constellations={skyList}
          moon={moon}
          season={step.season}
          sheep={placed.flock}
          quilt={quilt}
          more={more}
          jumper={placed.jumper}
          jumpKey={jumpKey}
          live={live}
          instruments={stage.instruments}
          dog={dog}
          lullaby={lullabyOn}
          lullabySeconds={lullabySeconds}
          reduce={reduce}
          empty={empty}
          onPick={setCard}
          onFence={() => newest && isNow && setJumpKey((k) => k + 1)}
        />
        {staged && (
          <Stage3d
            hill={hill}
            movers={movers}
            jumper={placed.jumper?.sheep.day ?? null}
            lullaby={lullabyOn}
            phone={phone}
            // on a phone her card lies over the hill
            paused={paused || (phone && !!card)}
            onReady={() => setMoving(true)}
            onLost={() => {
              setMoving(false)
              setNo3d(true)
            }}
          />
        )}
        <p className="night-moon-name small-text">{moon.name}</p>
        {empty && <p className="night-empty">Your first sleep read lights the first star.</p>}
        {isNow && <Milestones list={milestonesToday(milestones, today)} />}
        {card && (
          <NightCard
            card={card}
            books={books}
            stage={stage}
            milestones={milestones}
            playing={music.playing}
            onPlay={(i) => music.play(stage, i, song)}
            onShowBook={onShowBook}
            onClose={() => setCard(null)}
          />
        )}
        {lullabyOn && (
          <p className="visually-hidden" role="status">
            {song.title} is playing.
          </p>
        )}
      </div>

      <div className="night-share-scene" ref={shareRef} aria-hidden="true">
        <NightScene
          hill={shareScene.hill}
          constellations={skyList}
          moon={moon}
          season={step.season}
          sheep={shareScene.sheep}
          more={shareScene.more}
          quilt={quilt}
          plain={sharePlain}
          jumper={null}
          jumpKey={0}
          instruments={stage.instruments}
          dog={dog && { colours: dog.colours, name: '' }}
          lullaby={false}
          lullabySeconds={0}
          reduce
          empty={empty}
          onPick={() => {}}
          onFence={() => {}}
          share
        />
      </div>

      <div className="night-below">
        <section className="dash-card night-listening" aria-labelledby="night-listening-title">
          <h2 id="night-listening-title">Tonight's listening</h2>
          {listening ? (
            <button type="button" className="night-listening-book" aria-label={`Open ${listening.book.title}`} onClick={() => onShowBook?.(listening.book.id)}>
              <Cover book={listening.book} small />
              <span>
                <strong>{listening.book.title}</strong>
                {listeningLine(listening) && (
                  <>
                    <br />
                    <span className="small-text">{listeningLine(listening)}</span>
                  </>
                )}
              </span>
            </button>
          ) : (
            <p className="small-text">No sleep read on the go right now.</p>
          )}
          <p className="small-text night-numbers">{numbersLine(numbers)}</p>
          {onOpenSleepCase && (
            <button type="button" className="link-btn" onClick={onOpenSleepCase}>
              🌙 Sleep bookcase ›
            </button>
          )}
        </section>
        <SleepMonthShelf books={books} accountId={accountId} today={today} onShowBook={onShowBook} />
        <section className="dash-card night-lullabies" aria-labelledby="night-lullabies-title">
          <h2 id="night-lullabies-title">Lullabies</h2>
          <p className="small-text">
            {nightLullabyLine(stage, lullabies.length < 9)}
          </p>
          <ul className="repertoire-list">
            {[...lullabies].reverse().map((l) => {
              const on = lullabyOn && music.tune === l.id
              return (
                <li key={l.id} className="repertoire-piece">
                  <button type="button" className={`${ROUND} repertoire-play`} aria-pressed={on} aria-label={`${on ? 'Stop' : 'Play'} ${l.title}`} onClick={() => music.play(stage, 'all', l)}>
                    {on ? '■' : '▶'}
                  </button>
                  <span>
                    <strong>{l.title}</strong> <span className="small-text">· {l.composer}</span>
                    <br />
                    <span className="small-text">{l.story}</span>
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
        {/* her stars, rare sheep and quilts are in 📚 Albums now (Hanna, 5 Dec 2026) */}
        <section className="dash-card night-albums" aria-labelledby="night-albums-title">
          <h2 id="night-albums-title">Your night albums</h2>
          <AlbumLink id="stars" label={`✨ Your stars · ${finished.length} finished this ${now.season}`} />
          <AlbumLink id="sheep" label={`🐑 Rare sheep · ${flock.rare.length} in ${flock.year}`} />
          <AlbumLink id="quilts" label={`🧵 Quilts · ${album.filter((q) => q.sheep > 0).reduce((n, q) => n + q.squares.length, 0)} squares`} />
        </section>
      </div>
    </div>
    {after}
    </div>
  )
}

function SheepBody({ sheep, books, milestones, onShowBook }: { sheep: Sheep; books: Book[]; milestones: readonly Milestone[]; onShowBook?: (id: string) => void }) {
  const read = nightBooks(books, sheep.day)
  const rare = sheep.kind !== 'white'
  return (
    <>
      <div className="night-sheep-words">
        <img src={daySheep(sheep.kind, 'awake')} alt="" width={SHEEP_STILL_SIZE} height={SHEEP_STILL_SIZE} draggable={false} />
        <p className="small-text">
          {rare ? `${SHEEP_NAME[sheep.kind]} of ${fullDay(sheep.day)} · comes ${SHEEP_HOW[sheep.kind as Exclude<SheepKind, 'white'>]}` : `${SHEEP_NAME.white} · the night of ${fullDay(sheep.day)}`}
        </p>
      </div>
      {read.length > 0 && (
        <ul className="sky-books">
          {read.map((b) => (
            <li key={b.id}>
              <button type="button" className="cover-btn" aria-label={`Open ${b.title}`} onClick={() => onShowBook?.(b.id)}>
                <Cover book={b} small />
              </button>
              <span className="small-text">{b.title}</span>
            </li>
          ))}
        </ul>
      )}
      <Milestones list={milestonesOn(milestones, [sheep.day], ['sheep', 'rare'])} />
    </>
  )
}

function NightCard({
  card,
  books,
  stage,
  milestones,
  playing,
  onPlay,
  onShowBook,
  onClose,
}: {
  card: Pick
  books: Book[]
  stage: Stage
  milestones: readonly Milestone[]
  playing: null | 'all' | number
  onPlay: (i: number) => void
  onShowBook?: (id: string) => void
  onClose: () => void
}) {
  let title = ''
  let body: React.ReactNode = null
  if (card.kind === 'constellation') {
    const l: LitConstellation = card.l
    title = l.c.name
    body = (
      <>
        <ConstellationStory l={l} books={books} onShowBook={onShowBook} figure Star={GoldenStar} />
        <Milestones list={milestonesOn(milestones, l.nights, ['stars'])} />
      </>
    )
  } else if (card.kind === 'sheep') {
    title = sheepName(card.sheep)
    body = <SheepBody sheep={card.sheep} books={books} milestones={milestones} onShowBook={onShowBook} />
  } else if (card.kind === 'quilt') {
    title = `The ${card.quilt.year} quilt`
    body = (
      <>
        <p className="small-text">{quiltLine(card.quilt)}</p>
        <QuiltPicture quilt={card.quilt} label={`The ${card.quilt.year} quilt, ${quiltLine(card.quilt)}`} />
      </>
    )
  } else {
    const inst = stage.instruments[card.index]
    if (!inst) return null
    title = inst.name
    const on = playing === card.index
    body = (
      <>
        <p className="small-text">Joined the night stage on the night of {fullDay(inst.day)}.</p>
        <button type="button" className="btn small" aria-pressed={on} onClick={() => onPlay(card.index)}>
          {on ? '■ Stop' : '▶ Its part of the lullaby'}
        </button>
        <Milestones list={milestonesOn(milestones, [inst.day], ['instrument'])} />
      </>
    )
  }
  return (
    // one of its own per thing, so the focus goes to the new title
    <SidePanel key={title} title={title} className={card.kind === 'instrument' ? 'night-card left' : 'night-card'} onClose={onClose}>
      {body}
    </SidePanel>
  )
}
