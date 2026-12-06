export const vegetables = [
  {
    id: 'tomato', name: 'Tomato', emoji: '🍅', category: 'Fruit', days: 80,
    sunlight: '6–8 hours of direct sun', watering: 'Water deeply 2–3 times a week; keep soil evenly moist.',
    soil: 'Rich, well-draining loam with compost; pH 6.0–6.8.', spacing: '45–60 cm between plants',
    guide: ['Start seeds in a warm spot or plant a healthy seedling.', 'Choose a sunny container at least 30 cm deep with drainage.', 'Bury the stem deeply and add a stake or cage for support.', 'Water at the base, feed every few weeks, and harvest when ripe.'],
    problems: 'Blossom-end rot, early blight, and tomato hornworms. Avoid wetting leaves and keep watering consistent.',
    harvest: 'Pick when evenly coloured and slightly soft; twist gently or snip the stem.',
  },
  {
    id: 'spinach', name: 'Spinach', emoji: '🥬', category: 'Leafy greens', days: 40,
    sunlight: '4–6 hours of sun; afternoon shade in warm weather', watering: 'Keep soil consistently moist without waterlogging.',
    soil: 'Cool, fertile, moisture-retentive soil with compost; pH 6.5–7.5.', spacing: '10–15 cm between plants',
    guide: ['Sow seeds about 1 cm deep in loose, fertile soil.', 'Keep the pot in a cool, bright place with good drainage.', 'Thin seedlings so leaves have room to grow.', 'Pick outer leaves regularly, leaving the center to regrow.'],
    problems: 'Bolting in hot weather, leaf miners, and downy mildew. Sow in cool conditions and provide airflow.',
    harvest: 'Harvest outer leaves once they are large enough, or cut the whole plant above the crown.',
  },
  {
    id: 'green-chilli', name: 'Green chilli', emoji: '🌶️', category: 'Fruit', days: 90,
    sunlight: '6–8 hours of direct sun', watering: 'Water when the top 2–3 cm of soil feels dry.',
    soil: 'Warm, fertile, free-draining soil enriched with compost; pH 6.0–6.8.', spacing: '30–45 cm between plants',
    guide: ['Start seeds in a warm place and transplant after they have several leaves.', 'Use a sunny spot and a container at least 25 cm deep.', 'Water consistently and add a small stake if the plant needs support.', 'Harvest green chillies when firm, using clean scissors.'],
    problems: 'Aphids, blossom drop, and leaf curl. Avoid water stress and inspect leaf undersides regularly.',
    harvest: 'Snip firm green or fully coloured fruits with clean scissors; wear gloves if sensitive.',
  },
  {
    id: 'coriander', name: 'Coriander', emoji: '🌿', category: 'Herbs', days: 35,
    sunlight: '4–6 hours of sun; light shade helps in hot weather', watering: 'Water lightly when the soil surface begins to dry.',
    soil: 'Loose, well-draining soil with a little compost; pH 6.2–6.8.', spacing: '10–15 cm between plants',
    guide: ['Crush seeds gently and sow them about 1 cm deep.', 'Choose a wide pot so roots can grow without disturbance.', 'Keep the soil lightly moist and avoid moving the plant.', 'Snip outer stems once the plant is established; sow again for a steady supply.'],
    problems: 'Premature flowering in heat and aphids. Keep roots cool and sow small batches regularly.',
    harvest: 'Snip outer leaves above the crown; collect seed heads after they turn brown and dry.',
  },
  {
    id: 'brinjal', name: 'Brinjal', emoji: '🍆', category: 'Fruit', days: 100,
    sunlight: '6–8 hours of direct sun', watering: 'Water deeply when the top 2–3 cm of soil feels dry.',
    soil: 'Warm, fertile, well-draining soil with plenty of organic matter; pH 5.5–6.5.', spacing: '45–60 cm between plants',
    guide: ['Start seeds somewhere warm and transplant after the weather settles.', 'Plant in a sturdy container at least 30 cm deep.', 'Keep the plant warm, feed regularly, and support heavy branches.', 'Pick glossy fruits while they are firm and before seeds become hard.'],
    problems: 'Aphids, flea beetles, and poor fruit set in cool weather. Keep plants warm and check leaves often.',
    harvest: 'Cut glossy, firm fruits with a short stem attached; use pruners rather than pulling.',
  },
  {
    id: 'cucumber', name: 'Cucumber', emoji: '🥒', category: 'Fruit', days: 60,
    sunlight: '6–8 hours of direct sun', watering: 'Keep soil evenly moist; water at the base in the morning.',
    soil: 'Warm, rich, well-draining soil amended with compost; pH 6.0–6.8.', spacing: '30–45 cm on a trellis',
    guide: ['Sow after frost in a sunny bed or a deep container.', 'Provide a trellis or give vines room to spread.', 'Mulch to hold moisture and water the soil, not the leaves.', 'Pick regularly while fruits are firm and before seeds enlarge.'],
    problems: 'Powdery mildew, cucumber beetles, and misshapen fruit. Improve airflow and keep moisture steady.',
    harvest: 'Cut from the vine when fruits reach the size listed for the variety; frequent picking encourages more.',
  },
  {
    id: 'carrot', name: 'Carrot', emoji: '🥕', category: 'Root vegetables', days: 75,
    sunlight: '6+ hours of sun', watering: 'Water gently and consistently, especially while seeds germinate.',
    soil: 'Stone-free, loose, deep soil; avoid fresh manure; pH 6.0–6.8.', spacing: 'Thin to 5–8 cm apart',
    guide: ['Sow seeds directly in loose soil; carrots dislike transplanting.', 'Keep the surface damp until seedlings emerge.', 'Thin carefully and keep the bed weed-free.', 'Loosen soil beside the root before pulling.'],
    problems: 'Forked roots in compact soil and carrot rust fly. Remove stones and use a fine insect mesh if needed.',
    harvest: 'Harvest when shoulders reach the expected size; water first and lift gently with a fork.',
  },
  {
    id: 'potato', name: 'Potato', emoji: '🥔', category: 'Root vegetables', days: 100,
    sunlight: '6+ hours of sun', watering: 'Keep soil evenly moist, especially during flowering and tuber growth.',
    soil: 'Loose, fertile, well-drained soil; pH 5.0–6.0.', spacing: '30 cm between plants; 60 cm between rows',
    guide: ['Plant certified seed potatoes in loose soil or a large grow bag.', 'Add soil around stems as they grow to cover developing tubers.', 'Water consistently and avoid exposing tubers to light.', 'Wait for foliage to yellow before lifting storage potatoes.'],
    problems: 'Late blight, scab, and green tubers. Rotate crops and keep tubers covered by soil.',
    harvest: 'For new potatoes, gently feel below the soil after flowering; for storage, wait for foliage to die back.',
  },
  {
    id: 'onion', name: 'Onion', emoji: '🧅', category: 'Root vegetables', days: 110,
    sunlight: '6–8 hours of direct sun', watering: 'Water regularly while bulbs swell; reduce as tops begin to fall.',
    soil: 'Fertile, friable, well-draining soil; pH 6.0–7.0.', spacing: '10 cm between plants',
    guide: ['Choose a variety suited to your day length and growing season.', 'Plant sets or seedlings in a sunny, weed-free bed.', 'Feed lightly while growing and keep the bed evenly moist.', 'Stop watering as bulbs mature and tops begin to flop.'],
    problems: 'Onion fly, downy mildew, and bolting. Rotate alliums and avoid waterlogged soil.',
    harvest: 'Lift when most tops have fallen; cure bulbs in a dry, airy, shaded place before storing.',
  },
  {
    id: 'okra', name: 'Okra', emoji: '🌱', category: 'Fruit', days: 60,
    sunlight: '6–8 hours of direct sun; thrives in warmth', watering: 'Water deeply when the soil begins to dry.',
    soil: 'Warm, fertile, well-draining soil with compost; pH 6.0–7.0.', spacing: '30–45 cm between plants',
    guide: ['Soak seeds overnight and sow when the soil is warm.', 'Give plants a sunny, sheltered place and room to grow.', 'Mulch and water during dry spells.', 'Pick pods young and regularly before they become tough.'],
    problems: 'Aphids, stink bugs, and slow growth in cool weather. Plant after temperatures are reliably warm.',
    harvest: 'Cut tender pods when 5–8 cm long, every day or two; wear gloves if the plant irritates your skin.',
  },
  {
    id: 'beans', name: 'Beans', emoji: '🫛', category: 'Legumes', days: 55,
    sunlight: '6–8 hours of sun', watering: 'Keep soil moist during flowering and pod formation.',
    soil: 'Well-draining soil with moderate compost; pH 6.0–7.0.', spacing: '10–15 cm; provide support for pole varieties',
    guide: ['Sow directly after frost in warm, workable soil.', 'Add a trellis for climbing varieties before vines get large.', 'Water at the base and avoid handling wet plants.', 'Pick pods often to encourage continued production.'],
    problems: 'Bean rust, aphids, and poor pod set in heat. Rotate crops and maintain airflow.',
    harvest: 'Pick pods while smooth and tender, before seeds bulge; use two hands to avoid damaging vines.',
  },
  {
    id: 'radish', name: 'Radish', emoji: '🔴', category: 'Root vegetables', days: 30,
    sunlight: '4–6 hours of sun', watering: 'Keep soil evenly moist for mild, crisp roots.',
    soil: 'Loose, stone-free soil with modest fertility; pH 6.0–7.0.', spacing: '4–6 cm between plants',
    guide: ['Sow seeds directly in short rows every couple of weeks.', 'Thin seedlings early so roots can develop.', 'Keep soil moist and remove weeds gently.', 'Check roots regularly; many varieties mature quickly.'],
    problems: 'Pithy roots, flea beetles, and bolting. Avoid dry spells and sow in cool weather.',
    harvest: 'Pull when roots are about the expected size; harvest promptly before they become woody.',
  },
  {
    id: 'lettuce', name: 'Lettuce', emoji: '🥗', category: 'Leafy greens', days: 45,
    sunlight: '4–6 hours of sun; afternoon shade in warm weather', watering: 'Keep soil consistently moist; avoid waterlogging.',
    soil: 'Cool, fertile, moisture-retentive soil with compost; pH 6.0–7.0.', spacing: '20–30 cm depending on variety',
    guide: ['Sow shallowly in cool weather or start in seed trays.', 'Thin or transplant to suit leaf or head varieties.', 'Water at the base and shade during hot spells.', 'Harvest outer leaves or cut the head before it bolts.'],
    problems: 'Slugs, aphids, and bolting. Use a barrier for slugs and sow heat-tolerant varieties in summer.',
    harvest: 'Pick outer leaves as needed or cut the whole head at the base while crisp.',
  },
  {
    id: 'capsicum', name: 'Capsicum', emoji: '🫑', category: 'Fruit', days: 85,
    sunlight: '6–8 hours of direct sun', watering: 'Water consistently; let the surface dry slightly between watering.',
    soil: 'Warm, rich, well-draining soil with compost; pH 6.0–6.8.', spacing: '40–50 cm between plants',
    guide: ['Start seeds in warmth and transplant after nights are mild.', 'Choose a sunny, sheltered spot and support heavy branches.', 'Keep moisture steady and feed when flowers begin.', 'Harvest green or wait for fruits to colour fully.'],
    problems: 'Blossom drop, aphids, and sunscald. Keep watering even and provide light afternoon shade in extreme heat.',
    harvest: 'Snip fruits with a short stem attached; avoid pulling as branches can break.',
  },
  {
    id: 'cauliflower', name: 'Cauliflower', emoji: '🥦', category: 'Brassicas', days: 85,
    sunlight: '6+ hours of sun', watering: 'Water regularly; brassicas need consistent moisture.',
    soil: 'Firm, fertile, moisture-retentive soil with compost; pH 6.5–7.0.', spacing: '45–60 cm between plants',
    guide: ['Choose a variety that suits your season and local climate.', 'Transplant sturdy seedlings into fertile, firm soil.', 'Protect young plants from pests and water evenly.', 'Tie outer leaves over the head if the variety needs blanching.'],
    problems: 'Cabbage caterpillars, clubroot, and buttoning. Use insect mesh and rotate brassicas between beds.',
    harvest: 'Cut the compact head while the curds are tight and white, leaving some leaves attached.',
  },
]

export const reminderTitles = ['Check soil moisture', 'Inspect leaves for pests', 'Check sunlight and growth', 'Check whether compost is needed']
export const vegetableById = Object.fromEntries(vegetables.map((vegetable) => [vegetable.id, vegetable]))

export function parseLocalDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return date
}

export function toLocalDateString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDays(dateString, days) {
  const date = parseLocalDate(dateString)
  if (!date) return ''
  date.setDate(date.getDate() + days)
  return toLocalDateString(date)
}

export function formatDate(dateString) {
  const date = parseLocalDate(dateString)
  if (!date) return 'Date unavailable'
  return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(date)
}

export function createId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID()
  const bytes = new Uint8Array(16)
  if (typeof globalThis.crypto?.getRandomValues === 'function') globalThis.crypto.getRandomValues(bytes)
  else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function readStoredArray(key, validate = () => true) {
  try {
    const stored = localStorage.getItem(key)
    if (stored === null) return { items: [], error: '' }
    const parsed = JSON.parse(stored)
    if (!Array.isArray(parsed)) return { items: [], error: `Saved ${key} data was invalid and has been reset.` }
    const items = parsed.filter(validate)
    return { items, error: items.length === parsed.length ? '' : `Some saved ${key} data was invalid and has been skipped.` }
  } catch (error) {
    console.error(`Unable to read ${key} from local storage.`, error)
    return { items: [], error: 'Browser storage could not be read. Changes may not persist.' }
  }
}

export function getPlantProgress(plant, today = toLocalDateString(new Date())) {
  const start = parseLocalDate(plant.plantingDate)
  const end = parseLocalDate(plant.harvestDate)
  const now = parseLocalDate(today)
  if (!start || !end || !now) return 0
  const span = Math.max(1, end - start)
  return Math.max(0, Math.min(100, Math.round(((now - start) / span) * 100)))
}
