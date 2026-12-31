import { describe, expect, it } from 'vitest'
import { sadWords } from './sadWords'

/** Which descriptions get the gentle line instead of the playful one (T-0315, D-0175). Made-up sentences. */

const SAD = {
  English: [
    'Her grandfather passed away.', 'Badger passes away', 'When Badger quietly passed away', 'Then the fox dies\nand nobody knows why', 'In the end the old bear dies', 'The mouse who dies too soon', 'All things must die.', 'Badger is dying.',
    'After the death of her mother', 'on his deathbed', 'the deceased captain', 'He was terminally ill.', 'a terminal illness', 'an incurable disease', 'Her brother has cancer.', 'A story about grief', 'a grieving mouse', 'They mourn the owl.',
    'the funeral of a bird', 'They buried their hamster.', 'at the graveyard', 'a little coffin', 'An orphaned bear', 'the widowed badger', 'Learning to say good-bye', 'a goodbye', 'her late father', 'learning to live with loss',
    'She lost her beloved old dog.', 'He loses his dear, very old grandmother.', 'Losing a friend', 'She lost her\n  best friend.', 'The sailor drowned.', 'It killed the king.', 'Grandpa is no longer with us.', 'War is coming.', 'They flee at night.', 'Granny is no longer living.', 'Her dog is in heaven.', 'Grandma went to heaven.', 'Grandpa watches over them from heaven.', 'Losing Grandpa', 'How Bear lost Grandma', 'She lost both parents.', 'The deer was shot.', 'A mouse who has no parents', 'She had no family left.', 'The bird isn’t alive.', 'the passing of her uncle', 'He lost his life at sea.',
  ],
  Dutch: [
    'Haar vader stierf.', 'Zij stierven op zee.', 'Opa sterft.', 'op zijn sterfbed', 'Een stervende vos', 'De poes is gestorven.', 'Oma is overleden.', 'Als opa overlijdt', 'na het overlijden van haar moeder', 'Zijn vader overleed.', 'zijn overleden zus',
    'De vis is dood.', 'De dode vogel', 'Na de dood van', 'Kikker is bang om dood te gaan, of doodgaan', 'op haar doodsbed', 'Een doodzieke jongen', 'Ze is ongeneeslijk ziek.', 'Zij kwam om het leven.', 'De begrafenis van de merel', 'Ze begraven de merel.', 'de uitvaart',
    'bij het graf', 'op het kerkhof', 'over rouw en troost', 'rouwende dieren', 'Zijn verdriet is groot.', 'Ze nemen afscheid.', 'Hij verloor zijn lieve oude hond.', 'Ze heeft haar moeder verloren.', 'over verlies van een vriend', 'het gemis', 'Opa is er niet meer.', 'een weeskind',
    'De hond is overreden en doodgegaan.', 'de weduwe', 'een dodelijke ziekte', 'Hij verloor zijn leven.', 'na een sterfgeval', 'Opa leeft niet meer.', 'Haar ouders leven al lang niet meer.', 'omdat oma niet meer leeft', 'Oma is in de hemel.', 'Opa is nu in de hemel.', 'De hond gaat naar de hemel.', 'omdat poes in de hemel is.', 'Aan opa in de hemel', 'Hij heeft geen ouders meer.', 'Muis verliest opa.', 'Oma verloren', 'Het hert werd neergeschoten.', 'over de hondendood',
  ],
  German: [
    'Nach dem Tod seiner Mutter zieht der Fuchs ans Meer.', 'Der Vater ist tot.', 'Oma ist tot', 'Der Tod der kleinen Maus.', 'Eine tote Maus', 'Ein todkranker Junge', 'ein toter Vogel', 'Der Vogel war tot.', 'Er ist schon lange tot und keiner weiß es.', 'Sie liegt tot im Garten.',
    'ein Todesfall in der Familie', 'die Todesanzeige', 'der Totengräber', 'das Totenbett', 'Er starb.', 'Der Dachs stirbt.', 'auf dem Sterbebett', 'sterbenskrank', 'Der Opa ist gestorben.', 'ihr verstorbener Vater', 'Sie verstarb früh.', 'Er kam ums Leben.',
    'die Beerdigung der Amsel', 'das Begräbnis', 'auf dem Friedhof', 'am Grab der Oma', 'ein kleiner Sarg', 'Ein Buch über Trauer', 'sie trauern', 'Er ist unheilbar krank.', 'Sie hat Krebs.', 'der Verlust eines Freundes', 'Sie verliert ihren geliebten alten Hund.',
    'Er hat seine Mutter verloren.', 'ein Waisenkind', 'Der Tag des Abschieds', 'Die Tra\u0308nen', 'eine tödliche Krankheit', 'Opa ist nicht mehr da. Er ist nicht mehr am Leben.', 'die Witwe', 'Der Opa lebt nicht mehr.', 'Ihre Eltern leben schon lange nicht mehr.', 'weil Oma nicht mehr lebt', 'Opa ist im Himmel.', 'Der Hund ist jetzt im Himmel.', 'Kommt mein Hamster in den Himmel?', 'Ist Oma in den Himmel gekommen?', 'Ein Brief an Oma im Himmel', 'Im Himmel ist mein Hund.', 'Oma schaut vom Himmel zu.', 'Er hat keine Eltern mehr.', 'Wie es ist, Opa zu vermissen und Oma verloren zu haben', 'Das Reh wurde erschossen.', 'Hundetod', 'nach dem Unfalltod des Vaters', 'viele Traenen', 'eine toedliche Krankheit', 'Er wurde getoetet.', 'das Begraebnis', 'Sie verlor ihre Grosseltern.', 'das Ableben des Königs', 'Er verlor sein Leben.', 'Er ist vor kurzem verstorben.', 'bis zum Tode', 'Er war tot, als sie kam.', 'Der Hund ist gestern Nacht tot umgefallen.',
  ],
}
const HARMLESS = {
  English: [
    'A fox finds a warm scarf and a friend.', 'An award for a toddler who studies today.', 'Tom sews a tote bag.', 'She lost her red mitten.', 'He lost his way home.', 'He lost a sock and the dog finds it.', 'Mouse is at a loss for words.', 'dying to know the secret',
    'the buried treasure', 'a friendly killer whale', 'Grab your bucket!', 'Starboard, says the captain.', 'The bodies of water', 'Ladies and puppies', 'A skillful otter meets the deadline.', 'The train leaves from the terminal.', 'passing the lighthouse', 'A heavenly cake', 'the stars in the sky', 'For heaven’s sake, says Goose.', 'a match made in heaven', 'in seventh heaven', 'a little heaven on earth', 'She lost Grandpa’s glasses.', 'lost her dad’s hat', 'He takes a shot at the goal.', 'a new method', 'It passed the shop and went away for the summer.',
  ],
  Dutch: [
    'De vos is in de war en zoekt tot de avond.', 'Tot morgen, zegt beer.', 'Ze spelen tot het donker is.', 'Van een tot tien tellen', 'tot en met zondag', 'Tot ziens!', 'De vissen waren tot laat op.', 'Hij was tot aan zijn buik nat.', 'Muis is doodmoe en het is doodstil in het bos.',
    'Wees lief voor elkaar.', 'De beer leert graven in het zand.', 'Hij verloor zijn rode sok.', 'De ster is van goud.', 'Het toeval helpt.', 'een verloren schat', 'De sterren staan aan de hemel.', 'De maan is hoog in de hemel.', 'Egel is in de zevende hemel.', 'De ballon gaat naar de hemel.', 'een hemelse taart', 'Er leeft een muis in de muur.', 'De vos is niet meer bang.', 'Er is geen taart meer.', 'Hij verloor opa’s hoed.',
  ],
  German: [
    'Der Fuchs war müde. Dies ist ein lustiges Buch, das die Kinder lieben.', 'Dies war der schönste Tag.', 'Der Bär ist todmüde und schläft.', 'Der kleine Krebs wohnt am Strand.', 'Es war einmal ein Igel.', 'Er verliert seine Mütze.', 'Ein Totem aus Holz', 'Sie studiert die Sterne.',
    'Der Maulwurf gräbt.', 'Ein starker Bär', 'Das ist leicht.', 'Die Sterne sind am Himmel.', 'Der Mond ist hoch im Himmel.', 'Ein Stern fällt vom Himmel.', 'Der Turm wächst in den Himmel.', 'ein himmlischer Kuchen', 'Er hat keine Angst mehr.', 'Der Bär lebt im Wald.', 'Er friert nicht mehr.', 'Sein Leben ist schön.',
  ],
  'two languages': [
    'Dies ist ein Buch. De vos speelt tot de avond.', 'Der Fuchs ist da. Tot morgen!', 'A Dutch classic: De muis danst tot het licht is. A happy story.', 'Das Buch ist nun auch in het Nederlands, van twee tot zes jaar.', 'Tot de avond is Beer op reis. Ein Buch, das lustig ist.',
  ],
}

describe('sad words in a description', () => {
  describe.each(Object.entries(SAD))('%s, sad', (_, lines) => it.each(lines)('%s', (line) => expect(sadWords(line)).toBe(true)))
  describe.each(Object.entries(HARMLESS))('%s, harmless', (_, lines) => it.each(lines)('%s', (line) => expect(sadWords(line)).toBe(false)))
  it('in capitals, over a line break, after a quote and in the middle of another language', () => {
    for (const t of ['OMA IST TOT!', 'She lost\r\n\r\nher   old\tdog', '“Dead,” said Owl.', 'De vos speelt tot de avond, want zijn vader stierf.', 'Een klassieker: „Der Vater ist tot.“', 'Then he dies…', 'she dies—alone']) expect(sadWords(t), t).toBe(true)
  })
  it('is quick on a very long description', () => {
    for (const near of [
      'She lost her very very small red round old mitten and her bucket verliest een ', 'de zon en de maan is nu hoog in de lucht ', 'kijkt heel lang en heel ver uit de boom ', 'sie leben nun dort nicht allein im hohen himmel ', 'opa im wald, seine mutter im haus ', 'abcdefghij'.repeat(8),
    ]) {
      const long = near.repeat(Math.ceil(40_000 / near.length))
      const from = performance.now()
      expect(sadWords(long), near).toBe(false)
      expect(performance.now() - from, near).toBeLessThan(500)
    }
  })
})
