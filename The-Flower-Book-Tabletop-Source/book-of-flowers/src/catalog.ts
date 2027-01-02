// A flower's form determines its construction. Related species can share a form.
export type FlowerForm =
  | 'rose' | 'peony' | 'daisy' | 'sunflower' | 'lavender' | 'tulip'
  | 'lily' | 'poppy' | 'dahlia' | 'cosmos' | 'magnolia' | 'carnation'
  | 'hydrangea' | 'hibiscus' | 'lotus' | 'orchid' | 'daffodil' | 'iris'
  | 'bell' | 'spike' | 'star' | 'anemone'

export type Flower = {
  id: string
  name: string
  latin: string
  dari: string
  meaning: string
  verse: string // The flower’s symbolism in this edition of the book.
  form: FlowerForm
  color: string
  shadow: string
  light: string
  center: string
  petals: number
  layers: number
  width: number
}

// Match Persian and Arabic keyboard forms, optional marks and half-spaces.
// Printed names retain their original spelling and joining.
export function searchKey(value: string) {
  return value.normalize('NFKD').toLowerCase()
    .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/ۀ|ە/g, 'ه')
    .replace(/[\p{M}\u0640\u200c-\u200f\s]+/gu, '')
}

// The four inks are the petal's body, shaded fold, lit edge, and flower center.
// The petal count describes the outer ring. Width is measured relative to petal length.
function plate(
  name: string, latin: string, dari: string, meaning: string, verse: string,
  form: FlowerForm, petals: number, layers: number, width: number,
  color: string, shadow: string, light: string, center: string,
): Flower {
  const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return {id, name, latin, dari, meaning, verse, form, color, shadow, light, center, petals, layers, width}
}

export const flowers: Flower[] = [
  plate('Red Rose', 'Rosa', 'گل مرسل سرخ', 'Devotion',
    'A red rose declares deep love and lasting devotion.',
    'rose', 8, 5, 1.10, '#bf153c', '#59081e', '#ff7281', '#f9b856'),

  plate('Peony', 'Paeonia lactiflora', 'گل صدتومانی', 'Tenderness',
    'Soft folds of pink express the tenderness of new love.',
    'peony', 10, 5, 0.90, '#f6adc3', '#b84070', '#fff1ec', '#f3b84b'),

  plate('Sunflower', 'Helianthus annuus', 'گل آفتاب‌پرست', 'Adoration',
    'The golden sunflower speaks of steadfast adoration.',
    'sunflower', 28, 2, 0.22, '#ffbb13', '#ce5809', '#fff187', '#532410'),

  plate('Lavender', 'Lavandula angustifolia', 'اسطوخودوس', 'Stillness',
    'Lavender evokes a quiet mind and a heart at peace.',
    'lavender', 5, 9, 0.51, '#9a7ad6', '#4e327c', '#ddc5ff', '#65479a'),

  plate('Chamomile', 'Matricaria chamomilla', 'بابونه', 'Rest',
    'A gift of chamomile is a wish for comfort and rest.',
    'daisy', 14, 1, 0.236, '#fffdf1', '#c5b782', '#ffffff', '#f4ac12'),

  plate('Tulip', 'Tulipa gesneriana', 'لاله', 'A promise',
    'The red tulip carries a promise of faithful love.',
    'tulip', 3, 2, 1.03, '#fa5a50', '#aa1937', '#ffb888', '#46233d'),

  plate('Daisy', 'Bellis perennis', 'مینای چمنی', 'Simplicity',
    'White daisies stand for innocence and simple joys.',
    'daisy', 22, 2, 0.20, '#fffaf0', '#dbaeb0', '#ffffff', '#f3ac19'),

  plate('Iris', 'Iris germanica', 'زنبق', 'Courage',
    'A violet iris stands for courage and faith in the future.',
    'iris', 3, 2, 0.81, '#664bc9', '#2c206b', '#c8b4ff', '#ffbb21'),

  plate('Poppy', 'Papaver rhoeas', 'شقایق', 'Remembrance',
    'Red poppies honour those who live on in memory.',
    'poppy', 4, 1, 1.28, '#ed432d', '#8e1025', '#ff996d', '#2d192b'),

  plate('Hydrangea', 'Hydrangea macrophylla', 'گل ادریسی', 'Gratitude',
    'Each tiny bloom gives thanks for a kindness received.',
    'hydrangea', 4, 3, 0.95, '#77adf5', '#384fa6', '#e0edff', '#5c75c3'),

  plate('Magnolia', 'Magnolia grandiflora', 'ماگنولیا', 'Grace',
    'The magnolia embodies grace and quiet dignity.',
    'magnolia', 5, 2, 0.84, '#fff0dc', '#d29792', '#fffff8', '#e7a548'),

  plate('Dahlia', 'Dahlia pinnata', 'دالیا', 'Constancy',
    'The dahlia honours love that holds steady through change.',
    'dahlia', 15, 6, 0.40, '#a91650', '#4b0827', '#f96b91', '#ff9c62'),

  plate('Daffodil', 'Narcissus pseudonarcissus', 'نرگس', 'Renewal',
    'A daffodil heralds the hope of a fresh start.',
    'daffodil', 6, 1, 0.63, '#ffe24c', '#d89120', '#fff8c0', '#f48a16'),

  plate('Orchid', 'Phalaenopsis', 'ارکیده', 'Fascination',
    'An orchid expresses fascination with a rare beauty.',
    'orchid', 5, 1, 1.08, '#d56ac1', '#881964', '#ffe5ff', '#ffc653'),

  plate('Cosmos', 'Cosmos bipinnatus', 'شاه‌اشرفی', 'Harmony',
    'The even petals of cosmos symbolise a life in balance.',
    'cosmos', 8, 1, 0.71, '#ed619a', '#a91857', '#ffcedd', '#ecaa26'),

  plate('Lily', 'Lilium candidum', 'سوسن سفید', 'Honesty',
    'The white lily stands for pure intentions and honest love.',
    'lily', 6, 1, 0.52, '#fff9e9', '#d2b985', '#ffffff', '#ad581e'),

  plate('Foxglove', 'Digitalis purpurea', 'گل انگشتانه', 'Wonder',
    'The speckled bells of foxglove evoke a sense of wonder.',
    'spike', 5, 7, 0.62, '#e475ac', '#862051', '#ffe3ef', '#982663'),

  plate('Lotus', 'Nelumbo nucifera', 'نیلوفر مقدس', 'Serenity',
    'The lotus rising from mud symbolises peace amid turmoil.',
    'lotus', 9, 3, 0.59, '#f99ebb', '#c33174', '#fff6f0', '#f3bd41'),

  plate('Marigold', 'Tagetes erecta', 'گل جعفری', 'Warmth',
    'A marigold’s bright gold conveys warmth and good cheer.',
    'carnation', 13, 5, 0.64, '#ffa413', '#bd4b04', '#ffe972', '#cf630c'),

  plate('Anemone', 'Anemone coronaria', 'شقایق نعمانی', 'Anticipation',
    'Anemones capture the thrill of waiting for love to bloom.',
    'anemone', 8, 1, 0.84, '#8c60c9', '#40236b', '#e1bfff', '#251936'),

  plate('Sweet William', 'Dianthus barbatus', 'قرنفل', 'Affection',
    'Sweet William expresses affection through small gestures.',
    'carnation', 5, 1, 0.96, '#c92350', '#79082e', '#ffd5da', '#fff3e0'),

  plate('Bluebell', 'Hyacinthoides non-scripta', 'زنگولهٔ آبی', 'Loyalty',
    'The nodding bluebell is a quiet pledge of loyalty.',
    'bell', 6, 5, 0.49, '#6881d9', '#363372', '#bdbaff', '#ead8b1'),

  plate('Zinnia', 'Zinnia elegans', 'گل آهار', 'Friendship',
    'Zinnias honour friendships that endure time apart.',
    'dahlia', 12, 3, 0.48, '#fb6743', '#bd233e', '#ffbea2', '#eba618'),

  plate('Jasmine', 'Jasminum officinale', 'یاسمن', 'Intimacy',
    'Jasmine’s sweet scent evokes the closeness of two lovers.',
    'star', 5, 1, 0.56, '#fff7e6', '#dfbd9e', '#ffffff', '#efca69'),

  plate('Hibiscus', 'Hibiscus rosa-sinensis', 'ختمی چینی', 'Passion',
    'A scarlet hibiscus conveys the heat of sudden passion.',
    'hibiscus', 5, 1, 1.15, '#fc4965', '#971136', '#ffb180', '#ffcb45'),

  plate('Forget-me-not', 'Myosotis sylvatica', 'فراموشم مکن', 'Keepsake',
    'Forget-me-nots signify love remembered across the miles.',
    'star', 5, 1, 0.93, '#73baf6', '#3260ac', '#e1f6ff', '#ffcf4e'),

  plate('Camellia', 'Camellia japonica', 'کاملیا', 'Admiration',
    'A pink camellia expresses admiration for a loved one.',
    'rose', 9, 4, 0.89, '#ee4a78', '#9f1245', '#ffaec4', '#f6c051'),

  plate('Delphinium', 'Delphinium elatum', 'زبان در قفا', 'Aspiration',
    'Tall spires of blue stand for the pursuit of a dream.',
    'spike', 5, 9, 0.73, '#3569cf', '#1c2868', '#a8caff', '#e6defa'),

  plate('Cherry Blossom', 'Prunus serrulata', 'شکوفهٔ گیلاس', 'Fleeting joy',
    'Brief spring blooms embody the joy of a passing moment.',
    'cosmos', 5, 1, 1.00, '#ffc8d5', '#cd658b', '#fff9f4', '#dc9d47'),

  plate('Black-eyed Susan', 'Rudbeckia hirta', 'کوکب کوهی', 'Encouragement',
    'A black-eyed Susan offers courage for a new venture.',
    'sunflower', 13, 1, 0.38, '#f7a21b', '#af440f', '#ffe478', '#3d1822'),

  plate('Harebell', 'Campanula rotundifolia', 'گل استکانی گردبرگ', 'Listening',
    'The bowed harebell suggests the care of a patient listener.',
    'bell', 5, 3, 0.59, '#9d9fee', '#52599f', '#e4e7ff', '#f5d6a1'),

  plate('Carnation', 'Dianthus caryophyllus', 'گل میخک', 'Fondness',
    'Pink carnations express fondness and a grateful heart.',
    'carnation', 9, 4, 0.95, '#ff8f9c', '#ba3155', '#ffe5d4', '#e3a075'),

  plate('Clematis', 'Clematis viticella', 'کلماتیس ارغوانی', 'Curiosity',
    'The climbing clematis evokes a mind eager to explore.',
    'star', 6, 1, 0.66, '#8654b8', '#431b75', '#e9baf6', '#f1db9c'),

  plate('Water Lily', 'Nymphaea', 'نیلوفر آبی', 'Reflection',
    'A water lily on a still pond symbolises quiet reflection.',
    'lotus', 13, 3, 0.39, '#ffbb8d', '#d96e65', '#fff6db', '#ffb634'),

  plate('California Poppy', 'Eschscholzia californica', 'شقایق کالیفرنیا', 'Freedom',
    'Golden poppies evoke the freedom of open hillsides.',
    'poppy', 4, 1, 1.03, '#ff921a', '#c45009', '#ffe361', '#ea7214'),

  plate('Lilac', 'Syringa vulgaris', 'یاس بنفش', 'First love',
    'Purple lilacs recall the first stirrings of love.',
    'hydrangea', 4, 4, 0.72, '#b082d6', '#683787', '#ebd4ff', '#eed3d4'),

  plate('Gardenia', 'Gardenia jasminoides', 'گاردنیا', 'Quiet love',
    'A white gardenia hints at love held quietly in the heart.',
    'rose', 6, 3, 1.03, '#fff4d2', '#ccaa7e', '#fffffc', '#edc573'),

  plate('Lupine', 'Lupinus polyphyllus', 'گل ترمس', 'Imagination',
    'The lupine’s vivid spires stand for a lively imagination.',
    'spike', 4, 11, 0.81, '#754dc5', '#37266b', '#dfbaff', '#f4dedf'),

  plate('Aster', 'Aster amellus', 'مینای ستاره‌ای', 'Patience',
    'The late bloom of the aster honours the art of waiting.',
    'daisy', 26, 2, 0.17, '#a08ee8', '#5d439c', '#e8d5ff', '#e9a226'),

  plate('Plumeria', 'Plumeria rubra', 'پلومریا', 'Welcome',
    'Fragrant plumeria blossoms offer a warm welcome.',
    'star', 5, 1, 0.88, '#ff9d91', '#dc5a54', '#fff8d5', '#ffd354'),

  plate('Ranunculus', 'Ranunculus asiaticus', 'آلاله', 'Enchantment',
    'A gift of ranunculus expresses delight in another’s charm.',
    'peony', 12, 6, 0.68, '#ff996b', '#c34840', '#ffe1ae', '#f5b248'),

  plate('Crocus', 'Crocus vernus', 'زعفران بهاری', 'Hope',
    'The first crocus is a sign of hope after a long winter.',
    'tulip', 3, 2, 0.61, '#a45cc5', '#552374', '#f1c8fc', '#ffa524'),

  plate('Cornflower', 'Centaurea cyanus', 'گل گندم', 'Trust',
    'The clear blue cornflower is a pledge of trust.',
    'carnation', 12, 2, 0.37, '#4c86ee', '#203786', '#b7d9ff', '#2a2264'),

  plate('Iceland Poppy', 'Papaver nudicaule', 'شقایق ایسلندی', 'Delicacy',
    'Paper-thin petals stand for beauty that needs gentle care.',
    'poppy', 4, 1, 1.24, '#ffd9ac', '#e48262', '#fffbed', '#e7a427'),

  plate('Daylily', 'Hemerocallis fulva', 'سوسن یک‌روزه', 'Presence',
    'A bloom that lasts a day honours the present moment.',
    'lily', 6, 1, 0.53, '#f88332', '#ad3416', '#ffdc73', '#723a1a'),

  plate('Hyacinth', 'Hyacinthus orientalis', 'سنبل', 'Playfulness',
    'The hyacinth celebrates the playful side of affection.',
    'spike', 6, 6, 0.47, '#d99fd8', '#943d90', '#fff0ff', '#8f5ba9'),

  plate('Evening Primrose', 'Oenothera biennis', 'گل مغربی', 'Companionship',
    'Buds opening at dusk evoke the comfort of good company.',
    'poppy', 4, 1, 1.15, '#ffeb83', '#d99624', '#ffffe0', '#e3a82b'),

  plate('Strawflower', 'Xerochrysum bracteatum', 'گل جاوید', 'Endurance',
    'Petals that keep their colour stand for enduring strength.',
    'dahlia', 17, 4, 0.32, '#f26661', '#b11c4f', '#ffcf82', '#eca62c'),

  plate('Chocolate Cosmos', 'Cosmos atrosanguineus', 'شاه‌اشرفی چاکلیتی', 'Longing',
    'Deep burgundy blooms express longing for an absent love.',
    'cosmos', 8, 1, 0.65, '#8a2539', '#340d20', '#d5746c', '#451328'),

  plate('Azalea', 'Rhododendron', 'آزالیا', 'Delight',
    'Bright azaleas embody the delight of falling in love.',
    'hibiscus', 5, 1, 0.95, '#f14a95', '#9b1457', '#ffc5dd', '#863051'),

  plate('Moonflower', 'Ipomoea alba', 'نیلوفر پیچ سفید', 'Always',
    'The moonflower stands for love that outlasts the night.',
    'star', 5, 1, 1.29, '#fffdf5', '#b6b2c0', '#ffffff', '#ddc974'),
]
