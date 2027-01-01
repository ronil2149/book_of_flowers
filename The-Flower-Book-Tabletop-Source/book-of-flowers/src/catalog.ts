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
  meaning: string
  verse: string
  form: FlowerForm
  color: string
  shadow: string
  light: string
  center: string
  petals: number
  layers: number
  width: number
}

// The four inks are the petal's body, shaded fold, lit edge, and flower center.
// The petal count describes the outer ring. Width is measured relative to petal length.
function plate(
  name: string, latin: string, meaning: string, verse: string,
  form: FlowerForm, petals: number, layers: number, width: number,
  color: string, shadow: string, light: string, center: string,
): Flower {
  const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return {id, name, latin, meaning, verse, form, color, shadow, light, center, petals, layers, width}
}

export const flowers: Flower[] = [
  plate('Red Rose', 'Rosa', 'Devotion',
    'I knew it was love when I began saving you the first strawberry.',
    'rose', 8, 5, 1.10, '#bf153c', '#59081e', '#ff7281', '#f9b856'),

  plate('Peony', 'Paeonia lactiflora', 'Tenderness',
    'You fell asleep against my arm. I let the kettle cool.',
    'peony', 10, 5, 0.90, '#f6adc3', '#b84070', '#fff1ec', '#f3b84b'),

  plate('Sunflower', 'Helianthus annuus', 'Adoration',
    'Even across a crowded room, I know the exact gold of your laugh.',
    'sunflower', 28, 2, 0.22, '#ffbb13', '#ce5809', '#fff187', '#532410'),

  plate('Lavender', 'Lavandula angustifolia', 'Stillness',
    'Come sit beside me. The last bees are stitching up the evening.',
    'lavender', 5, 9, 0.51, '#9a7ad6', '#4e327c', '#ddc5ff', '#65479a'),

  plate('Tulip', 'Tulipa gesneriana', 'A promise',
    'In November we buried a little red April beneath your window.',
    'tulip', 3, 2, 1.03, '#fa5a50', '#aa1937', '#ffb888', '#46233d'),

  plate('Daisy', 'Bellis perennis', 'Simplicity',
    'Give me the grass, your old coat, and an hour before the train.',
    'daisy', 22, 2, 0.20, '#fffaf0', '#dbaeb0', '#ffffff', '#f3ac19'),

  plate('Iris', 'Iris germanica', 'Courage',
    'Your hand found mine just as the curtain lifted on the empty stage.',
    'iris', 3, 2, 0.81, '#664bc9', '#2c206b', '#c8b4ff', '#ffbb21'),

  plate('Poppy', 'Papaver rhoeas', 'Remembrance',
    'My atlas still opens to the field where you taught me to whistle.',
    'poppy', 4, 1, 1.28, '#ed432d', '#8e1025', '#ff996d', '#2d192b'),

  plate('Hydrangea', 'Hydrangea macrophylla', 'Gratitude',
    'For every small kindness you forgot, a blue flower in my keeping.',
    'hydrangea', 4, 3, 0.95, '#77adf5', '#384fa6', '#e0edff', '#5c75c3'),

  plate('Magnolia', 'Magnolia grandiflora', 'Grace',
    'You step over the fallen petals as carefully as a sleeping cat.',
    'magnolia', 5, 2, 0.84, '#fff0dc', '#d29792', '#fffff8', '#e7a548'),

  plate('Dahlia', 'Dahlia pinnata', 'Constancy',
    'Your coffee goes cold in the same place every morning. I warm it.',
    'dahlia', 15, 6, 0.40, '#a91650', '#4b0827', '#f96b91', '#ff9c62'),

  plate('Daffodil', 'Narcissus pseudonarcissus', 'Renewal',
    'Let us open every window, even the one painted shut last summer.',
    'daffodil', 6, 1, 0.63, '#ffe24c', '#d89120', '#fff8c0', '#f48a16'),

  plate('Orchid', 'Phalaenopsis', 'Fascination',
    'I could spend a winter learning the little turns of your handwriting.',
    'orchid', 5, 1, 1.08, '#d56ac1', '#881964', '#ffe5ff', '#ffc653'),

  plate('Cosmos', 'Cosmos bipinnatus', 'Harmony',
    'Somewhere along the river path our footsteps settled into the same easy rhythm.',
    'cosmos', 8, 1, 0.71, '#ed619a', '#a91857', '#ffcedd', '#ecaa26'),

  plate('Lily', 'Lilium candidum', 'Honesty',
    'Tell me the part you crossed out. I have all afternoon.',
    'lily', 6, 1, 0.52, '#fff9e9', '#d2b985', '#ffffff', '#ad581e'),

  plate('Foxglove', 'Digitalis purpurea', 'Wonder',
    'You showed me how a bumblebee can vanish into a single blossom.',
    'spike', 5, 7, 0.62, '#e475ac', '#862051', '#ffe3ef', '#982663'),

  plate('Lotus', 'Nelumbo nucifera', 'Serenity',
    'Out here on the lake, even your reflection seems to breathe more slowly.',
    'lotus', 9, 3, 0.59, '#f99ebb', '#c33174', '#fff6f0', '#f3bd41'),

  plate('Marigold', 'Tagetes erecta', 'Warmth',
    'You peeled an orange in the kitchen and winter briefly lost its hold.',
    'carnation', 13, 5, 0.64, '#ffa413', '#bd4b04', '#ffe972', '#cf630c'),

  plate('Anemone', 'Anemone coronaria', 'Anticipation',
    'Your key turns downstairs and my book goes quiet in my hands.',
    'anemone', 8, 1, 0.84, '#8c60c9', '#40236b', '#e1bfff', '#251936'),

  plate('Sweet William', 'Dianthus barbatus', 'Affection',
    'At dinner I caught you drawing tiny portraits of us on the napkin.',
    'carnation', 5, 2, 0.96, '#c92350', '#79082e', '#ffd5da', '#fff3e0'),

  plate('Bluebell', 'Hyacinthoides non-scripta', 'Loyalty',
    'You can take the winding path. I will meet you by the oak.',
    'bell', 6, 5, 0.49, '#6881d9', '#363372', '#bdbaff', '#ead8b1'),

  plate('Zinnia', 'Zinnia elegans', 'Friendship',
    'All these years, and one raised eyebrow from you can ruin my composure.',
    'dahlia', 12, 3, 0.48, '#fb6743', '#bd233e', '#ffbea2', '#eba618'),

  plate('Jasmine', 'Jasminum officinale', 'Intimacy',
    'The streetlights flickered on. You leaned closer to finish your story.',
    'star', 5, 1, 0.56, '#fff7e6', '#dfbd9e', '#ffffff', '#efca69'),

  plate('Hibiscus', 'Hibiscus rosa-sinensis', 'Passion',
    'One kiss by the garden gate and I forgot the way home.',
    'hibiscus', 5, 1, 1.15, '#fc4965', '#971136', '#ffb180', '#ffcb45'),

  plate('Forget-me-not', 'Myosotis sylvatica', 'Keepsake',
    'I pressed a speck of sky between these pages for your journey.',
    'star', 5, 1, 0.93, '#73baf6', '#3260ac', '#e1f6ff', '#ffcf4e'),

  plate('Camellia', 'Camellia japonica', 'Admiration',
    'I love the little frown you wear when threading a needle.',
    'rose', 9, 4, 0.89, '#ee4a78', '#9f1245', '#ffaec4', '#f6c051'),

  plate('Delphinium', 'Delphinium elatum', 'Aspiration',
    'You held the ladder steady while I hung our stars a little higher.',
    'spike', 5, 9, 0.73, '#3569cf', '#1c2868', '#a8caff', '#e6defa'),

  plate('Cherry Blossom', 'Prunus serrulata', 'Fleeting joy',
    'A whole spring rode home with us in the folds of your scarf.',
    'cosmos', 5, 1, 1.00, '#ffc8d5', '#cd658b', '#fff9f4', '#dc9d47'),

  plate('Black-eyed Susan', 'Rudbeckia hirta', 'Encouragement',
    'I saved a seat in the front row to watch you begin.',
    'sunflower', 13, 1, 0.38, '#f7a21b', '#af440f', '#ffe478', '#3d1822'),

  plate('Harebell', 'Campanula rotundifolia', 'Listening',
    'I like the long pauses you leave for the wind to join in.',
    'bell', 5, 3, 0.59, '#9d9fee', '#52599f', '#e4e7ff', '#f5d6a1'),

  plate('Carnation', 'Dianthus caryophyllus', 'Fondness',
    'I still order the cake you liked so we can share the corner.',
    'carnation', 9, 4, 0.95, '#ff8f9c', '#ba3155', '#ffe5d4', '#e3a075'),

  plate('Clematis', 'Clematis viticella', 'Curiosity',
    'Every gate you nudged open led us to another secret garden.',
    'star', 6, 1, 0.66, '#8654b8', '#431b75', '#e9baf6', '#f1db9c'),

  plate('Water Lily', 'Nymphaea', 'Reflection',
    'Your oar rests across my knees while the pond puts itself back together.',
    'lotus', 13, 3, 0.39, '#ffbb8d', '#d96e65', '#fff6db', '#ffb634'),

  plate('California Poppy', 'Eschscholzia californica', 'Freedom',
    'You took off your shoes and the whole hillside seemed to follow.',
    'poppy', 4, 1, 1.03, '#ff921a', '#c45009', '#ffe361', '#ea7214'),

  plate('Lilac', 'Syringa vulgaris', 'First love',
    'That first May, I walked six extra streets to pass your door.',
    'hydrangea', 4, 4, 0.72, '#b082d6', '#683787', '#ebd4ff', '#eed3d4'),

  plate('Gardenia', 'Gardenia jasminoides', 'Quiet love',
    'You left the porch light burning and a clean towel by the stove.',
    'rose', 6, 3, 1.03, '#fff4d2', '#ccaa7e', '#fffffc', '#edc573'),

  plate('Lupine', 'Lupinus polyphyllus', 'Imagination',
    'We named the islands in the clouds on the long drive north.',
    'spike', 4, 11, 0.81, '#754dc5', '#37266b', '#dfbaff', '#f4dedf'),

  plate('Aster', 'Aster amellus', 'Patience',
    'I kept the last warm patch of sun for you all afternoon.',
    'daisy', 26, 2, 0.17, '#a08ee8', '#5d439c', '#e8d5ff', '#e9a226'),

  plate('Plumeria', 'Plumeria rubra', 'Welcome',
    'There is a hook beside my coat that has been yours for months.',
    'star', 5, 1, 0.88, '#ff9d91', '#dc5a54', '#fff8d5', '#ffd354'),

  plate('Ranunculus', 'Ranunculus asiaticus', 'Enchantment',
    'I missed the fireworks entirely. I was watching them reflected in your glasses.',
    'peony', 12, 6, 0.68, '#ff996b', '#c34840', '#ffe1ae', '#f5b248'),

  plate('Crocus', 'Crocus vernus', 'Hope',
    'Look beneath the snow by your step. A little purple is insisting.',
    'tulip', 3, 2, 0.61, '#a45cc5', '#552374', '#f1c8fc', '#ffa524'),

  plate('Cornflower', 'Centaurea cyanus', 'Trust',
    'You steadied the back of my bicycle until the road belonged to me.',
    'carnation', 12, 2, 0.37, '#4c86ee', '#203786', '#b7d9ff', '#2a2264'),

  plate('Iceland Poppy', 'Papaver nudicaule', 'Delicacy',
    'I can still feel your thumb brushing an eyelash from my cheek.',
    'poppy', 4, 1, 1.24, '#ffd9ac', '#e48262', '#fffbed', '#e7a427'),

  plate('Daylily', 'Hemerocallis fulva', 'Presence',
    'Leave the dishes for tomorrow. The whole western sky is turning apricot.',
    'lily', 6, 1, 0.53, '#f88332', '#ad3416', '#ffdc73', '#723a1a'),

  plate('Hyacinth', 'Hyacinthus orientalis', 'Playfulness',
    'Your cold toes found mine beneath the table and nearly cost me the game.',
    'spike', 6, 6, 0.47, '#d99fd8', '#943d90', '#fff0ff', '#8f5ba9'),

  plate('Evening Primrose', 'Oenothera biennis', 'Companionship',
    'After the guests have gone, come dance with me between the empty chairs.',
    'poppy', 4, 1, 1.15, '#ffeb83', '#d99624', '#ffffe0', '#e3a82b'),

  plate('Strawflower', 'Xerochrysum bracteatum', 'Endurance',
    'The flowers you hung upside down in July still rustle when I pass.',
    'dahlia', 17, 4, 0.32, '#f26661', '#b11c4f', '#ffcf82', '#eca62c'),

  plate('Chocolate Cosmos', 'Cosmos atrosanguineus', 'Longing',
    'Tonight your side of the bed is as wide as the Atlantic.',
    'cosmos', 8, 1, 0.65, '#8a2539', '#340d20', '#d5746c', '#451328'),

  plate('Azalea', 'Rhododendron', 'Delight',
    'You shook the rain from your hair and scattered diamonds across the floor.',
    'hibiscus', 5, 1, 0.95, '#f14a95', '#9b1457', '#ffc5dd', '#863051'),

  plate('Moonflower', 'Ipomoea alba', 'Always',
    'When you reach the last page, leave it open. I will bring the moon.',
    'star', 5, 1, 1.29, '#fffdf5', '#b6b2c0', '#ffffff', '#ddc974'),
]
