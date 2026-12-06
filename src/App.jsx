import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import {
  addDays,
  createId,
  formatDate,
  getPlantProgress,
  parseLocalDate,
  readStoredArray,
  reminderTitles,
  toLocalDateString,
  vegetableById,
  vegetables,
} from './gardenData'
import {
  deletePostLike,
  deletePrivateRecord,
  deletePublicRecord,
  loadHealthRecords,
  loadPrivateRecords,
  loadPublicRecords,
  recoverPassword,
  refreshSession,
  saveContentReport,
  savePostComment,
  savePostLike,
  saveProfile,
  savePublicRecord,
  signIn,
  signOut,
  signUp,
  supabaseConfigured,
  upsertHealthRecords,
  upsertPrivateRecords,
  updatePassword,
} from './backend'

const navigation = [
  ['home', 'Home', '⌂'], ['garden', 'My Garden', '♧'], ['library', 'Vegetable Library', '▤'],
  ['assistant', 'AI Assistant', '✳'], ['weather', 'Weather', '☼'], ['health', 'Plant Health', '♡'],
  ['reminders', 'Reminders', '✓'], ['harvest', 'Harvest', '▧'], ['marketplace', 'Marketplace', '♧'],
  ['community', 'Community', '◎'], ['profile', 'Profile', '◉'], ['settings', 'Settings', '⚙'],
]

const categories = ['All', ...new Set(vegetables.map((item) => item.category))]
const today = () => toLocalDateString(new Date())
const isPlant = (item) => item && typeof item.id === 'string' && vegetableById[item.vegetableId] && parseLocalDate(item.plantingDate) && parseLocalDate(item.harvestDate)
const isTask = (item) => item && typeof item.id === 'string' && typeof item.title === 'string' && parseLocalDate(item.date) && typeof item.completed === 'boolean'
const isHarvest = (item) => item && typeof item.id === 'string' && typeof item.plantName === 'string' && parseLocalDate(item.date) && Number.isFinite(Number(item.kg)) && Number(item.kg) > 0
const readStoredValue = (key, fallback) => {
  try {
    const value = localStorage.getItem(key)
    return value === null ? fallback : JSON.parse(value)
  } catch (error) {
    console.error(`Unable to read ${key} from browser storage.`, error)
    return fallback
  }
}

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-heading"><h2 id="modal-title">{title}</h2><button className="icon-button" type="button" onClick={onClose} aria-label="Close dialog">×</button></div>
        {children}
      </section>
    </div>
  )
}

function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>
}

function VegetableTile({ vegetable, onClick }) {
  return (
    <button className="vegetable-tile" type="button" onClick={() => onClick(vegetable)}>
      <span className={`veg-art art-${vegetable.id}`} aria-hidden="true">{vegetable.emoji}</span>
      <span className="tile-copy"><strong>{vegetable.name}</strong><small>{vegetable.days} days · {vegetable.category}</small></span>
      <span className="tile-arrow" aria-hidden="true">↗</span>
    </button>
  )
}

function App() {
  const [activeView, setActiveView] = useState('home')
  const storedPlants = useState(() => readStoredArray('myPlants', isPlant))[0]
  const storedTasks = useState(() => readStoredArray('tasks', isTask))[0]
  const storedHarvests = useState(() => readStoredArray('harvests', isHarvest))[0]
  const [plants, setPlants] = useState(storedPlants.items)
  const [tasks, setTasks] = useState(storedTasks.items.filter((task) => task.plantId === 'custom' || storedPlants.items.some((plant) => plant.id === task.plantId)))
  const [harvests, setHarvests] = useState(storedHarvests.items.map((item) => ({ ...item, kg: Number(item.kg) })))
  const [healthChecks, setHealthChecks] = useState(() => readStoredArray('healthChecks').items)
  const [posts, setPosts] = useState(() => readStoredArray('communityPosts').items)
  const [listings, setListings] = useState(() => readStoredArray('marketListings').items)
  const [profile, setProfile] = useState(() => ({ name: '', email: '', city: '', ...(readStoredValue('gardenProfile', {}) || {}) }))
  const [theme, setTheme] = useState(() => readStoredValue('gardenTheme', 'light'))
  const [inAppNotifications, setInAppNotifications] = useState(() => readStoredValue('inAppNotifications', true))
  const [localUserId] = useState(() => {
    const saved = readStoredValue('growmyfood_demo_user', null)
    if (saved) return saved
    const id = createId()
    try { localStorage.setItem('growmyfood_demo_user', JSON.stringify(id)) } catch (error) {
      console.error('Unable to persist the local demo gardener ID.', error)
    }
    return id
  })
  const [storageError, setStorageError] = useState([storedPlants.error, storedTasks.error, storedHarvests.error].filter(Boolean).join(' '))
  const [remoteError, setRemoteError] = useState('')
  const [session, setSession] = useState(() => readStoredValue('growmyfood_session', null))
  const [recoveryToken, setRecoveryToken] = useState('')
  const [modal, setModal] = useState(null)
  const [plantChoice, setPlantChoice] = useState(vegetables[0].id)
  const [plantingDate, setPlantingDate] = useState(today())
  const [plantLocation, setPlantLocation] = useState('')
  const [plantNotes, setPlantNotes] = useState('')
  const [editingPlant, setEditingPlant] = useState(null)
  const [plantSearch, setPlantSearch] = useState('')
  const [plantFilter, setPlantFilter] = useState('All')
  const [librarySearch, setLibrarySearch] = useState('')
  const [libraryCategory, setLibraryCategory] = useState('All')
  const [formError, setFormError] = useState('')
  const [harvestDraft, setHarvestDraft] = useState({ plantName: '', kg: '', date: today() })
  const [editingHarvest, setEditingHarvest] = useState(null)
  const [taskDraft, setTaskDraft] = useState({ title: '', date: today(), type: 'watering', plantId: '' })
  const [assistantQuestion, setAssistantQuestion] = useState('')
  const [chat, setChat] = useState([{ role: 'assistant', text: 'Hi! I’m your garden helper. Ask about planting, watering, soil, pests, seasons, or harvesting.' }])
  const [assistantBusy, setAssistantBusy] = useState(false)
  const [assistantMode, setAssistantMode] = useState('demo')
  const [weatherCity, setWeatherCity] = useState('')
  const [weather, setWeather] = useState(null)
  const [weatherLoading, setWeatherLoading] = useState(false)
  const [weatherError, setWeatherError] = useState('')
  const [healthDraft, setHealthDraft] = useState({ vegetableId: vegetables[0].id, symptoms: '', image: '' })
  const [healthBusy, setHealthBusy] = useState(false)
  const [postDraft, setPostDraft] = useState({ text: '', image: '' })
  const [listingDraft, setListingDraft] = useState({ id: '', name: '', description: '', quantity: '', price: '', contact: '', image: '' })
  const [marketSearch, setMarketSearch] = useState('')
  const [marketFilter, setMarketFilter] = useState('All')
  const [authDraft, setAuthDraft] = useState({ name: '', email: '', password: '' })
  const [authMode, setAuthMode] = useState('login')
  const [authMessage, setAuthMessage] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [commentDraft, setCommentDraft] = useState({})
  const [reportMessage, setReportMessage] = useState('')
  const [communityLoading, setCommunityLoading] = useState(false)

  const pendingCount = tasks.filter((task) => !task.completed).length
  const completedCount = tasks.filter((task) => task.completed).length
  const activePlants = plants.filter((plant) => getPlantProgress(plant) < 100).length
  const totalHarvestKg = harvests.reduce((sum, item) => sum + Number(item.kg), 0)
  const userId = session?.user?.id || localUserId
  const displayName = profile.name || session?.user?.user_metadata?.full_name || session?.user?.email?.split('@')[0] || 'Gardener'
  const ownsRecord = (record) => record.userId === userId || (Boolean(session) && record.userId === localUserId)
  const gardenDataRef = useRef(null)
  gardenDataRef.current = { plants, tasks, harvests, healthChecks }
  const sharedContentRef = useRef(null)
  sharedContentRef.current = { posts, listings, localUserId, displayName }

  const persist = useCallback((key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch (error) {
      console.error(`Unable to save ${key} to browser storage.`, error)
      setStorageError('Your changes could not be saved in this browser. Check available storage and try again.')
    }
  }, [])

  function persistGardenData(nextPlants, nextTasks, nextHarvests) {
    persist('myPlants', nextPlants)
    persist('tasks', nextTasks)
    persist('harvests', nextHarvests)
    if (session && supabaseConfigured) {
      upsertPrivateRecords(session, nextPlants, nextTasks, nextHarvests).catch((error) => {
        console.error('Garden records could not be synced to Supabase.', error)
        setRemoteError(`Saved on this device, but cloud sync failed: ${error.message}`)
      })
    }
  }

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    persist('gardenTheme', theme)
  }, [theme, persist])

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1))
    const accessToken = hash.get('access_token')
    if (hash.get('type') === 'recovery' && accessToken) {
      setRecoveryToken(accessToken)
      setAuthMode('reset')
      setAuthMessage('Set a new password to complete recovery.')
      setActiveView('profile')
      window.history.replaceState(null, document.title, `${window.location.pathname}${window.location.search}`)
    }
  }, [])

  useEffect(() => {
    if (!session || !supabaseConfigured) return
    let active = true
    const sync = async () => {
      try {
        const initial = gardenDataRef.current
        await upsertPrivateRecords(session, initial.plants, initial.tasks, initial.harvests)
        await upsertHealthRecords(session, initial.healthChecks)
        const [remote, remoteHealth] = await Promise.all([loadPrivateRecords(session), loadHealthRecords(session)])
        if (!active) return
        const merge = (local, cloud) => [...new Map([...cloud, ...local].map((item) => [item.id, item])).values()]
        const current = gardenDataRef.current
        const nextPlants = merge(current.plants, remote.plants)
        const nextTasks = merge(current.tasks, remote.tasks)
        const nextHarvests = merge(current.harvests, remote.harvests)
        setPlants(nextPlants)
        setTasks(nextTasks)
        setHarvests(nextHarvests)
        const nextHealthChecks = merge(current.healthChecks, remoteHealth)
        setHealthChecks(nextHealthChecks)
        persist('myPlants', nextPlants)
        persist('tasks', nextTasks)
        persist('harvests', nextHarvests)
        persist('healthChecks', nextHealthChecks)
        await upsertPrivateRecords(session, nextPlants, nextTasks, nextHarvests)
        await upsertHealthRecords(session, nextHealthChecks)
        setRemoteError('')
      } catch (error) {
        if (active) {
          console.error('Unable to synchronize garden data.', error)
          setRemoteError(`Cloud sync is unavailable; your garden remains saved locally. ${error.message}`)
        }
      }
    }
    sync()
    return () => { active = false }
  }, [session, persist])

  useEffect(() => {
    if (!session || !supabaseConfigured) return
    let active = true
    async function migrateSharedDemoContent() {
      try {
        const current = sharedContentRef.current
        const demoPosts = current.posts.filter((post) => post.userId === current.localUserId)
        const demoListings = current.listings.filter((listing) => listing.userId === current.localUserId)
        for (const post of demoPosts) {
          await savePublicRecord('community_posts', {
            id: post.id, user_id: session.user.id, author_name: current.displayName,
            content: post.text, image_url: post.image || '', created_at: post.createdAt,
          }, session)
        }
        for (const listing of demoListings) {
          await savePublicRecord('marketplace_listings', {
            id: listing.id, user_id: session.user.id, seller_name: current.displayName,
            seller_email: listing.contact || '', name: listing.name, description: listing.description,
            quantity: listing.quantity, price: listing.price || 0, image_url: listing.image || '',
            created_at: listing.createdAt,
          }, session)
        }
        if (!active) return
        if (demoPosts.length) {
          const latest = sharedContentRef.current
          const nextPosts = latest.posts.map((post) => post.userId === latest.localUserId ? { ...post, userId: session.user.id, author: latest.displayName } : post)
          setPosts(nextPosts)
          persist('communityPosts', nextPosts)
        }
        if (demoListings.length) {
          const latest = sharedContentRef.current
          const nextListings = latest.listings.map((listing) => listing.userId === latest.localUserId ? { ...listing, userId: session.user.id, seller: latest.displayName } : listing)
          setListings(nextListings)
          persist('marketListings', nextListings)
        }
      } catch (error) {
        if (active) {
          console.error('Local shared content migration failed.', error)
          setRemoteError(`Local posts or listings were not fully synced. They remain on this device. ${error.message}`)
        }
      }
    }
    migrateSharedDemoContent()
    return () => { active = false }
  }, [session, persist])

  useEffect(() => {
    if (!session?.expires_at || !supabaseConfigured) return undefined
    const delay = Math.max(1000, session.expires_at * 1000 - Date.now() - 60000)
    const timer = window.setTimeout(async () => {
      try {
        const updated = await refreshSession(session)
        if (updated) setSession(updated)
      } catch (error) {
        console.error('Supabase session refresh failed.', error)
        setRemoteError(`Your sign-in session could not be refreshed. Please sign in again. ${error.message}`)
      }
    }, delay)
    return () => window.clearTimeout(timer)
  }, [session])

  useEffect(() => {
    if (!supabaseConfigured || !['community', 'marketplace'].includes(activeView)) return
    let active = true
    const table = activeView === 'community' ? 'community_posts' : 'marketplace_listings'
    setCommunityLoading(true)
    const sharedData = activeView === 'community'
      ? Promise.all([loadPublicRecords(table), loadPublicRecords('post_comments'), loadPublicRecords('post_likes')])
      : loadPublicRecords(table).then((rows) => [rows, [], []])
    sharedData.then(([rows, comments, likes]) => {
      if (!active) return
      if (activeView === 'community') {
        const sharedPosts = rows.map((row) => ({
          id: row.id, userId: row.user_id, author: row.author_name || 'Gardener',
          text: row.content || '', image: row.image_url || '', createdAt: row.created_at,
          likes: likes.filter((like) => like.post_id === row.id).map((like) => like.user_id),
          comments: comments.filter((comment) => comment.post_id === row.id).map((comment) => ({
            id: comment.id, userId: comment.user_id, author: comment.author_name, text: comment.content, createdAt: comment.created_at,
          })),
        }))
        const sharedIds = new Set(sharedPosts.map((item) => item.id))
        setPosts((current) => [...sharedPosts, ...current.filter((item) => !sharedIds.has(item.id))])
      } else {
        const sharedListings = rows.map((row) => ({ id: row.id, userId: row.user_id, seller: row.seller_name || 'Gardener', contact: row.seller_email || '', name: row.name, description: row.description || '', quantity: row.quantity || '', price: row.price || '', image: row.image_url || '', createdAt: row.created_at }))
        const sharedIds = new Set(sharedListings.map((item) => item.id))
        setListings((current) => [...sharedListings, ...current.filter((item) => !sharedIds.has(item.id))])
      }
      setRemoteError('')
    }).catch((error) => {
      if (active) {
        console.error(`Unable to load ${table}.`, error)
        setRemoteError(`Unable to load shared ${activeView} content. ${error.message}`)
      }
    }).finally(() => { if (active) setCommunityLoading(false) })
    return () => { active = false }
  }, [activeView, session, persist])

  function openGuide(vegetable) { setModal({ type: 'guide', vegetable }) }

  function savePlant(event) {
    event.preventDefault()
    const vegetable = vegetableById[plantChoice]
    if (!vegetable || !parseLocalDate(plantingDate)) {
      setFormError('Choose a vegetable and a valid planting date.')
      return
    }
    const plant = {
      id: editingPlant?.id || createId(), vegetableId: vegetable.id, plantingDate,
      harvestDate: addDays(plantingDate, vegetable.days),
      location: plantLocation.trim(), notes: plantNotes.trim(),
    }
    if (editingPlant) {
      const nextPlants = plants.map((item) => item.id === plant.id ? plant : item)
      const nextTasks = tasks.map((item) => {
        if (item.plantId !== plant.id) return item
        const reminderIndex = reminderTitles.indexOf(item.title)
        const date = reminderIndex < 0
          ? item.date
          : addDays(plantingDate, Math.max(1, Math.round((vegetable.days * (reminderIndex + 1)) / 5)))
        return { ...item, plantName: vegetable.name, date }
      })
      setPlants(nextPlants)
      setTasks(nextTasks)
      persistGardenData(nextPlants, nextTasks, harvests)
    } else {
      const newTasks = reminderTitles.map((title, index) => ({
        id: createId(), plantId: plant.id, plantName: vegetable.name, title,
        type: ['watering', 'inspection', 'care', 'fertilizing'][index],
        date: addDays(plantingDate, Math.max(1, Math.round((vegetable.days * (index + 1)) / 5))),
        completed: false,
      }))
      const nextPlants = [...plants, plant]
      const nextTasks = [...tasks, ...newTasks]
      setPlants(nextPlants)
      setTasks(nextTasks)
      persistGardenData(nextPlants, nextTasks, harvests)
    }
    setPlantChoice(vegetables[0].id)
    setPlantingDate(today())
    setPlantLocation('')
    setPlantNotes('')
    setEditingPlant(null)
    setFormError('')
  }

  function editPlant(plant) {
    setEditingPlant(plant)
    setPlantChoice(plant.vegetableId)
    setPlantingDate(plant.plantingDate)
    setPlantLocation(plant.location || '')
    setPlantNotes(plant.notes || '')
    setFormError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function removePlant(plant) {
    const vegetable = vegetableById[plant.vegetableId]
    if (!window.confirm(`Remove ${vegetable.name} and its reminders from your garden?`)) return
    const nextPlants = plants.filter((item) => item.id !== plant.id)
    const nextTasks = tasks.filter((item) => item.plantId !== plant.id)
    setPlants(nextPlants)
    setTasks(nextTasks)
    persistGardenData(nextPlants, nextTasks, harvests)
    if (session && supabaseConfigured) {
      deletePrivateRecord('plants', plant.id, session).catch((error) => {
        console.error('Plant removal cloud sync failed.', error)
        setRemoteError(`Plant removed locally but not from the cloud: ${error.message}`)
      })
    }
    if (editingPlant?.id === plant.id) setEditingPlant(null)
  }

  function toggleTask(taskId) {
    const nextTasks = tasks.map((task) => task.id === taskId ? { ...task, completed: !task.completed } : task)
    setTasks(nextTasks)
    persistGardenData(plants, nextTasks, harvests)
  }

  function removeTask(task) {
    if (!window.confirm(`Remove the “${task.title}” reminder?`)) return
    const nextTasks = tasks.filter((item) => item.id !== task.id)
    setTasks(nextTasks)
    persistGardenData(plants, nextTasks, harvests)
    if (session && supabaseConfigured) {
      deletePrivateRecord('tasks', task.id, session).catch((error) => {
        console.error('Task removal cloud sync failed.', error)
        setRemoteError(`Reminder removed locally but not from the cloud: ${error.message}`)
      })
    }
  }

  function saveTask(event) {
    event.preventDefault()
    if (!taskDraft.title.trim() || !parseLocalDate(taskDraft.date)) {
      setFormError('Enter a task and a valid due date.')
      return
    }
    const plant = plants.find((item) => item.id === taskDraft.plantId)
    const task = { id: createId(), plantId: plant?.id || 'custom', plantName: plant ? vegetableById[plant.vegetableId].name : 'Garden', title: taskDraft.title.trim(), date: taskDraft.date, type: taskDraft.type, completed: false }
    const nextTasks = [...tasks, task]
    setTasks(nextTasks)
    persistGardenData(plants, nextTasks, harvests)
    setTaskDraft({ title: '', date: today(), type: 'watering', plantId: '' })
    setFormError('')
  }

  function saveHarvest(event) {
    event.preventDefault()
    const amount = Number(harvestDraft.kg)
    if (!harvestDraft.plantName.trim() || !parseLocalDate(harvestDraft.date) || !Number.isFinite(amount) || amount <= 0) {
      setFormError('Enter a vegetable, valid harvest date, and quantity greater than 0 kg.')
      return
    }
    const record = { id: editingHarvest?.id || createId(), plantName: harvestDraft.plantName.trim(), date: harvestDraft.date, kg: Math.round(amount * 100) / 100 }
    const nextHarvests = editingHarvest ? harvests.map((item) => item.id === record.id ? record : item) : [record, ...harvests]
    setHarvests(nextHarvests)
    persistGardenData(plants, tasks, nextHarvests)
    setHarvestDraft({ plantName: '', kg: '', date: today() })
    setEditingHarvest(null)
    setFormError('')
  }

  function editHarvest(item) {
    setEditingHarvest(item)
    setHarvestDraft({ plantName: item.plantName, kg: String(item.kg), date: item.date })
  }

  function removeHarvest(item) {
    if (!window.confirm(`Delete the ${item.kg} kg ${item.plantName} harvest record?`)) return
    const nextHarvests = harvests.filter((entry) => entry.id !== item.id)
    setHarvests(nextHarvests)
    persistGardenData(plants, tasks, nextHarvests)
    if (session && supabaseConfigured) {
      deletePrivateRecord('harvests', item.id, session).catch((error) => {
        console.error('Harvest removal cloud sync failed.', error)
        setRemoteError(`Harvest removed locally but not from the cloud: ${error.message}`)
      })
    }
  }

  const fetchWeather = useCallback(async (city = weatherCity) => {
    const query = city.trim()
    if (!query) {
      setWeatherError('Enter a city name to look up live weather.')
      setWeather(null)
      return
    }
    setWeatherLoading(true)
    setWeatherError('')
    try {
      const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`)
      if (!geoResponse.ok) throw new Error(`Location search failed (${geoResponse.status}).`)
      const geo = await geoResponse.json()
      const place = geo.results?.[0]
      if (!place) throw new Error(`No location matched “${query}”. Try a nearby city or a more specific name.`)
      const params = new URLSearchParams({
        latitude: place.latitude, longitude: place.longitude,
        current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m',
        hourly: 'precipitation_probability', daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
        timezone: 'auto', forecast_days: '5',
      })
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)
      if (!response.ok) throw new Error(`Weather service returned ${response.status}.`)
      const data = await response.json()
      setWeather({ ...data, place })
      setWeatherCity(place.name)
      setProfile((current) => ({ ...current, city: place.name }))
      persist('gardenProfile', { ...profile, city: place.name })
    } catch (error) {
      console.error('Weather lookup failed.', error)
      setWeather(null)
      setWeatherError(error.message || 'Weather is temporarily unavailable.')
    } finally {
      setWeatherLoading(false)
    }
  }, [weatherCity, profile, persist])

  useEffect(() => {
    if (activeView === 'weather' && profile.city && !weather && !weatherLoading && !weatherError) {
      setWeatherCity(profile.city)
      fetchWeather(profile.city)
    }
  }, [activeView, profile.city, weather, weatherLoading, weatherError, fetchWeather])

  function weatherDescription(code) {
    if (code === 0) return 'Clear sky'
    if ([1, 2].includes(code)) return 'Partly cloudy'
    if (code === 3) return 'Overcast'
    if ([45, 48].includes(code)) return 'Fog'
    if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle'
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Rain'
    if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow'
    if ([95, 96, 99].includes(code)) return 'Thunderstorm'
    return 'Current conditions'
  }

  async function askAssistant(event) {
    event.preventDefault()
    const question = assistantQuestion.trim()
    if (!question || assistantBusy) return
    setChat((messages) => [...messages, { role: 'user', text: question }])
    setAssistantQuestion('')
    setAssistantBusy(true)
    try {
      if (import.meta.env.VITE_AI_ENABLED === 'true') {
        const response = await fetch('/api/assistant', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question, history: chat.slice(-8).map(({ role, text }) => ({ role, content: text })) }),
        })
        const result = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(result.error || `Assistant request failed (${response.status}).`)
        setAssistantMode('connected')
        setChat((messages) => [...messages, { role: 'assistant', text: result.answer }])
      } else {
        setChat((messages) => [...messages, { role: 'assistant', text: demoAnswer(question) }])
      }
    } catch (error) {
      console.error('Assistant request failed.', error)
      setAssistantMode('demo')
      setChat((messages) => [...messages, { role: 'assistant', text: `The configured assistant service is unavailable (${error.message}). Here is a general offline tip instead: ${demoAnswer(question)}` }])
    } finally {
      setAssistantBusy(false)
    }
  }

  async function readImageFile(file) {
    if (!file) return ''
    if (!file.type.startsWith('image/')) throw new Error('Choose an image file.')
    if (file.size > 8 * 1024 * 1024) throw new Error('Choose an image under 8 MB.')
    const source = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error('The image could not be read. Please try another file.'))
      reader.readAsDataURL(file)
    })
    const image = new Image()
    await new Promise((resolve, reject) => {
      image.onload = resolve
      image.onerror = () => reject(new Error('This image could not be decoded. Please try another file.'))
      image.src = source
    })
    const scale = Math.min(1, 1000 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Image compression is unavailable in this browser.')
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const compressed = canvas.toDataURL('image/jpeg', 0.72)
    if (compressed.length > 700_000) throw new Error('This image is still too large after compression. Choose a smaller photo.')
    return compressed
  }

  async function setImageFromInput(event, setter, field = 'image') {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const image = await readImageFile(file)
      setter((current) => ({ ...current, [field]: image }))
      setFormError('')
    } catch (error) {
      setFormError(error.message)
    }
  }

  function manualHealthGuide(symptoms) {
    const text = symptoms.toLowerCase()
    if (/yellow|pale|yellowing/.test(text)) return 'Yellowing can be related to watering, nutrient availability, natural leaf ageing, or disease. Check soil moisture and inspect whether new or old leaves are affected before changing care.'
    if (/spot|stain|black|brown/.test(text)) return 'Leaf spots have several possible causes. Remove badly affected fallen leaves, avoid overhead watering, improve airflow, and monitor new growth. Avoid applying treatments until the cause is clearer.'
    if (/curl|wilt|droop/.test(text)) return 'Curling or wilting can result from heat, inconsistent water, pests, or other stress. Check moisture at root depth, shade during extreme heat, and inspect leaf undersides for insects.'
    if (/white|powder|mildew/.test(text)) return 'A white coating may have multiple causes, including powdery mildew. Improve airflow, keep foliage dry, and remove heavily affected leaves; confirm the issue locally before treatment.'
    return 'Start by checking soil moisture, drainage, light, and the undersides of leaves. Photograph new changes over several days and compare affected leaves with healthy growth.'
  }

  function saveHealthCheck(event) {
    event.preventDefault()
    if (!healthDraft.symptoms.trim()) {
      setFormError('Describe the symptoms you can see before saving a check.')
      return
    }
    setHealthBusy(true)
    const check = {
      id: createId(), vegetableId: healthDraft.vegetableId, symptoms: healthDraft.symptoms.trim(),
      image: healthDraft.image, createdAt: new Date().toISOString(), diagnosis: manualHealthGuide(healthDraft.symptoms),
    }
    const nextChecks = [check, ...healthChecks]
    setHealthChecks(nextChecks)
    persist('healthChecks', nextChecks)
    if (session && supabaseConfigured) {
      upsertHealthRecords(session, [check]).catch((error) => {
        console.error('Plant health check cloud sync failed.', error)
        setRemoteError(`Health check saved locally but cloud sync failed: ${error.message}`)
      })
    }
    setHealthDraft({ vegetableId: vegetables[0].id, symptoms: '', image: '' })
    setFormError('')
    setHealthBusy(false)
  }

  function removeHealthCheck(check) {
    const nextChecks = healthChecks.filter((item) => item.id !== check.id)
    setHealthChecks(nextChecks)
    persist('healthChecks', nextChecks)
    if (session && supabaseConfigured) {
      deletePrivateRecord('plant_health_checks', check.id, session).catch((error) => {
        console.error('Plant health check removal failed.', error)
        setRemoteError(`Health check removed locally but not from the cloud: ${error.message}`)
      })
    }
  }

  async function createPost(event) {
    event.preventDefault()
    const text = postDraft.text.trim()
    if (!text) {
      setFormError('Add a few words about your garden before sharing.')
      return
    }
    if (/(buy\s+followers|guaranteed\s+cure|send\s+password)/i.test(text)) {
      setFormError('This post was blocked by the basic community safety filter.')
      return
    }
    const post = { id: createId(), userId, author: displayName, text, image: postDraft.image, createdAt: new Date().toISOString(), likes: [], comments: [], reports: 0 }
    setPosts((items) => [post, ...items])
    persist('communityPosts', [post, ...posts])
    setPostDraft({ text: '', image: '' })
    setFormError('')
    if (session && supabaseConfigured) {
      try {
        await savePublicRecord('community_posts', { id: post.id, user_id: userId, author_name: displayName, content: text, image_url: post.image, created_at: post.createdAt }, session)
      } catch (error) {
        console.error('Community post cloud save failed.', error)
        setRemoteError(`Post saved locally but not shared online: ${error.message}`)
      }
    }
  }

  async function toggleLike(post) {
    const likes = post.likes || []
    const liked = likes.includes(userId)
    const nextLikes = liked ? likes.filter((id) => id !== userId) : [...likes, userId]
    const updated = { ...post, likes: nextLikes }
    const nextPosts = posts.map((item) => item.id === post.id ? updated : item)
    setPosts(nextPosts)
    persist('communityPosts', nextPosts)
    if (session && supabaseConfigured) {
      try {
        if (liked) await deletePostLike(post.id, userId, session)
        else await savePostLike(post.id, userId, session)
      } catch (error) {
        console.error('Community like could not be synced.', error)
        setRemoteError(`Like saved locally but not shared online: ${error.message}`)
      }
    }
  }

  async function addComment(post) {
    const text = (commentDraft[post.id] || '').trim()
    if (!text) return
    const comment = { id: createId(), userId, author: displayName, text, createdAt: new Date().toISOString() }
    const nextPosts = posts.map((item) => item.id === post.id ? { ...item, comments: [...(item.comments || []), comment] } : item)
    setPosts(nextPosts)
    persist('communityPosts', nextPosts)
    setCommentDraft((current) => ({ ...current, [post.id]: '' }))
    if (session && supabaseConfigured) {
      try { await savePostComment(comment.id, post.id, userId, displayName, text, session) } catch (error) {
        console.error('Community comment could not be synced.', error)
        setRemoteError(`Comment saved locally but not shared online: ${error.message}`)
      }
    }
  }

  async function deletePost(post) {
    if (!ownsRecord(post) || !window.confirm('Delete this garden post?')) return
    const nextPosts = posts.filter((item) => item.id !== post.id)
    setPosts(nextPosts)
    persist('communityPosts', nextPosts)
    if (session && supabaseConfigured && post.userId === session.user.id) {
      try { await deletePublicRecord('community_posts', post.id, session) } catch (error) {
        console.error('Community post delete failed.', error)
        setRemoteError(`Post was removed locally but not online: ${error.message}`)
      }
    }
  }

  async function reportPost(post) {
    const reports = readStoredArray('communityReports').items
    if (reports.some((item) => item.postId === post.id && item.userId === userId)) {
      setReportMessage('You have already reported this post.')
      return
    }
    persist('communityReports', [...reports, { id: createId(), postId: post.id, userId, createdAt: new Date().toISOString() }])
    setReportMessage('Thanks. Your report was saved for review.')
    if (session && supabaseConfigured) {
      try { await saveContentReport(post.id, userId, 'user_report', session) } catch (error) {
        console.error('Community report could not be submitted.', error)
        setRemoteError(`Report saved locally but not submitted online: ${error.message}`)
      }
    }
  }

  async function saveListing(event) {
    event.preventDefault()
    const quantity = Number(listingDraft.quantity)
    const price = listingDraft.price === '' ? 0 : Number(listingDraft.price)
    if (!listingDraft.name.trim() || !listingDraft.description.trim() || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(price) || price < 0) {
      setFormError('Enter a vegetable, description, positive quantity, and valid non-negative price.')
      return
    }
    if (listingDraft.contact && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(listingDraft.contact)) {
      setFormError('Enter a valid contact email or leave it blank.')
      return
    }
    const listing = { ...listingDraft, id: listingDraft.id || createId(), userId, seller: displayName, name: listingDraft.name.trim(), description: listingDraft.description.trim(), quantity: String(quantity), price: String(price), createdAt: new Date().toISOString() }
    const nextListings = listingDraft.id ? listings.map((item) => item.id === listing.id ? listing : item) : [listing, ...listings]
    setListings(nextListings)
    persist('marketListings', nextListings)
    setListingDraft({ id: '', name: '', description: '', quantity: '', price: '', contact: '', image: '' })
    setFormError('')
    if (session && supabaseConfigured) {
      try {
        await savePublicRecord('marketplace_listings', { id: listing.id, user_id: userId, seller_name: displayName, seller_email: listing.contact, name: listing.name, description: listing.description, quantity: listing.quantity, price: listing.price, image_url: listing.image, created_at: listing.createdAt }, session)
      } catch (error) {
        console.error('Marketplace cloud save failed.', error)
        setRemoteError(`Listing saved locally but not shared online: ${error.message}`)
      }
    }
  }

  async function deleteListing(listing) {
    if (!ownsRecord(listing) || !window.confirm(`Delete your ${listing.name} listing?`)) return
    const nextListings = listings.filter((item) => item.id !== listing.id)
    setListings(nextListings)
    persist('marketListings', nextListings)
    if (session && supabaseConfigured && listing.userId === session.user.id) {
      try { await deletePublicRecord('marketplace_listings', listing.id, session) } catch (error) {
        console.error('Marketplace delete failed.', error)
        setRemoteError(`Listing was removed locally but not online: ${error.message}`)
      }
    }
  }

  async function handleAuth(event) {
    event.preventDefault()
    setAuthBusy(true)
    setAuthMessage('')
    try {
      if (!supabaseConfigured) throw new Error('Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable account services.')
      if (authMode === 'recover') {
        await recoverPassword(authDraft.email)
        setAuthMessage('If that email belongs to an account, password recovery instructions have been sent.')
      } else if (authMode === 'reset') {
        await updatePassword(recoveryToken, authDraft.password)
        setRecoveryToken('')
        setAuthMode('login')
        setAuthMessage('Your password has been updated. Sign in with your new password.')
      } else if (authMode === 'register') {
        const created = await signUp(authDraft.email, authDraft.password, authDraft.name)
        if (created) setSession(created)
        setProfile((current) => ({ ...current, name: authDraft.name, email: authDraft.email }))
        setAuthMessage(created ? 'Account created and signed in.' : 'Account created. Confirm your email, then sign in.')
        persist('gardenProfile', { ...profile, name: authDraft.name, email: authDraft.email })
      } else {
        const signedIn = await signIn(authDraft.email, authDraft.password)
        setSession(signedIn)
        setProfile((current) => ({ ...current, email: authDraft.email, name: current.name || signedIn.user?.user_metadata?.full_name || '' }))
        setAuthMessage('You are signed in. Your garden is syncing.')
      }
      if (authMode !== 'recover') {
        const demoId = readStoredValue('growmyfood_demo_user', null)
        if (!demoId) persist('growmyfood_demo_user', createId())
      }
    } catch (error) {
      console.error('Account action failed.', error)
      setAuthMessage(error.message || 'Account action failed. Check your details and try again.')
    } finally {
      setAuthBusy(false)
    }
  }

  async function logOut() {
    try {
      await signOut(session)
      setSession(null)
      localStorage.removeItem('growmyfood_session')
      setAuthMessage('Signed out. Your local demo garden is still available on this device.')
    } catch (error) {
      console.error('Sign-out failed.', error)
      setAuthMessage(`Could not complete sign-out: ${error.message}`)
    }
  }

  useEffect(() => {
    if (session) persist('growmyfood_session', session)
    else {
      try { localStorage.removeItem('growmyfood_session') } catch (error) { console.error('Unable to clear the local session.', error) }
    }
  }, [session, persist])

  async function saveProfileSettings(event) {
    event.preventDefault()
    persist('gardenProfile', profile)
    setWeatherCity(profile.city || '')
    if (session && supabaseConfigured) {
      try {
        await saveProfile(session, profile)
        setRemoteError('')
      } catch (error) {
        console.error('Profile sync failed.', error)
        setRemoteError(`Profile saved locally but cloud sync failed: ${error.message}`)
      }
    }
    setAuthMessage('Profile preferences saved.')
  }

  const filteredPlants = useMemo(() => plants.filter((plant) => {
    const vegetable = vegetableById[plant.vegetableId]
    const matchesQuery = `${vegetable.name} ${plant.location || ''}`.toLowerCase().includes(plantSearch.toLowerCase())
    const progress = getPlantProgress(plant)
    return matchesQuery && (plantFilter === 'All' || (plantFilter === 'Growing' ? progress < 100 : progress >= 100))
  }), [plants, plantSearch, plantFilter])

  const filteredVegetables = vegetables.filter((item) => `${item.name} ${item.category}`.toLowerCase().includes(librarySearch.toLowerCase()) && (libraryCategory === 'All' || item.category === libraryCategory))
  const filteredListings = listings.filter((item) => `${item.name} ${item.description}`.toLowerCase().includes(marketSearch.toLowerCase()) && (marketFilter === 'All' || item.name.toLowerCase() === marketFilter.toLowerCase()))
  const upcomingHarvests = plants.filter((plant) => plant.harvestDate >= today()).sort((a, b) => a.harvestDate.localeCompare(b.harvestDate)).slice(0, 3)
  const activities = [
    ...plants.map((item) => ({ title: `${vegetableById[item.vegetableId].name} added to your garden`, date: item.plantingDate, icon: '🌱' })),
    ...tasks.filter((item) => item.completed).map((item) => ({ title: `${item.title} completed`, date: item.date, icon: '✓' })),
    ...harvests.map((item) => ({ title: `${item.kg} kg ${item.plantName} harvested`, date: item.date, icon: '🧺' })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)
  const monthlyTotals = Array.from({ length: 6 }, (_, index) => {
    const month = new Date()
    month.setDate(1)
    month.setMonth(month.getMonth() - (5 - index))
    const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`
    return { key, label: new Intl.DateTimeFormat(undefined, { month: 'short' }).format(month), kg: harvests.filter((item) => item.date.startsWith(key)).reduce((sum, item) => sum + Number(item.kg), 0) }
  })
  const maxMonth = Math.max(1, ...monthlyTotals.map((item) => item.kg))

  function renderHome() {
    return (
      <>
        <section className="hero-banner">
          <div className="hero-copy"><span className="eyebrow">YOUR GARDEN, GROWING DAILY</span><h1>A little more green in every day, {displayName}.</h1><p>Keep your plants thriving with thoughtful reminders, practical guides, and a place to celebrate every harvest.</p><button className="button button-light" onClick={() => setActiveView('garden')}>Explore your garden <span aria-hidden="true">→</span></button></div>
          <div className="hero-illustration" aria-hidden="true"><span>☀️</span><strong>🪴</strong><i>🌱</i><b>✳</b></div>
        </section>
        <section className="stats-grid" aria-label="Garden overview">
          <StatCard icon="🪴" value={plants.length} label="Total plants" tone="sage" />
          <StatCard icon="🌿" value={activePlants} label="Growing now" tone="mint" />
          <StatCard icon="☑" value={pendingCount} label="Tasks to do" tone="peach" onClick={() => setActiveView('reminders')} />
          <StatCard icon="✓" value={completedCount} label="Tasks done" tone="blue" />
          <StatCard icon="🧺" value={`${totalHarvestKg.toFixed(1)} kg`} label="Total harvest" tone="yellow" onClick={() => setActiveView('harvest')} />
        </section>
        <section className="panel growth-panel">
          <SectionHeading eyebrow="ESTIMATED GROWING TIMELINE" title="Plant progress" action="My garden" onAction={() => setActiveView('garden')} />
          {plants.length ? <div className="growth-bars">{plants.slice(0, 5).map((plant) => {
            const vegetable = vegetableById[plant.vegetableId]
            const progress = getPlantProgress(plant)
            return <div className="growth-row" key={plant.id}><span>{vegetable.emoji} {vegetable.name}</span><div className="progress-track" role="progressbar" aria-label={`${vegetable.name} estimated growing timeline`} aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${progress}%` }} /></div><strong>{progress}%</strong></div>
          })}</div> : <p className="chart-caption">Add a plant to see its estimated growing timeline. This is based on the variety’s typical harvest duration.</p>}
        </section>
        <div className="dashboard-grid">
          <section className="panel upcoming-panel">
            <SectionHeading eyebrow="ON THE HORIZON" title="Upcoming harvests" action="My garden" onAction={() => setActiveView('garden')} />
            {upcomingHarvests.length ? <div className="upcoming-list">{upcomingHarvests.map((plant) => {
              const vegetable = vegetableById[plant.vegetableId]
              return <div className="upcoming-row" key={plant.id}><span className="mini-veg">{vegetable.emoji}</span><div><strong>{vegetable.name}</strong><small>{plant.location || 'Garden'} · {getPlantProgress(plant)}% grown</small></div><b>{formatDate(plant.harvestDate)}</b></div>
            })}</div> : <EmptyState icon="🌱" title="Your next harvest starts here" text="Add a plant to see its estimated harvest date and growing progress." action="Add a plant" onAction={() => setActiveView('garden')} />}
          </section>
          <section className="panel weather-teaser">
            <SectionHeading eyebrow="GARDEN CONDITIONS" title="Weather check" action="Open weather" onAction={() => setActiveView('weather')} />
            {weather ? <div className="weather-preview"><span className="weather-symbol">{weatherDescription(weather.current.weather_code) === 'Clear sky' ? '☀️' : '🌤️'}</span><div><strong>{Math.round(weather.current.temperature_2m)}°</strong><span>{weather.place.name} · {weatherDescription(weather.current.weather_code)}</span></div></div> : <div className="weather-empty"><span>☁️</span><p>{profile.city ? 'Weather has not been loaded yet.' : 'Add your city in Profile to see local weather.'}</p><button className="text-button" onClick={() => setActiveView(profile.city ? 'weather' : 'profile')}>{profile.city ? 'Check forecast →' : 'Set your location →'}</button></div>}
          </section>
          <section className="panel dashboard-wide">
            <SectionHeading eyebrow="A GENTLE NUDGE" title="Next garden tasks" action="All reminders" onAction={() => setActiveView('reminders')} />
            {tasks.filter((item) => !item.completed).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3).length ? <div className="task-list">{tasks.filter((item) => !item.completed).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3).map((task) => <TaskRow key={task.id} task={task} onToggle={toggleTask} onDelete={removeTask} />)}</div> : <EmptyState icon="☀️" title="All caught up" text="Add a plant or create a custom task to keep your garden on track." action="Manage reminders" onAction={() => setActiveView('reminders')} />}
          </section>
          <section className="panel">
            <SectionHeading eyebrow="YOUR GARDEN STORY" title="Recent activity" />
            {activities.length ? <div className="activity-list">{activities.map((item, index) => <div className="activity-row" key={`${item.title}-${index}`}><span>{item.icon}</span><div><strong>{item.title}</strong><small>{formatDate(item.date)}</small></div></div>)}</div> : <EmptyState icon="📝" title="Your story starts here" text="Your planting, completed tasks and harvests will show up here." />}
          </section>
          <section className="panel tip-panel"><span className="tip-icon">✳</span><div><span className="eyebrow">A GROWING TIP</span><h3>Water the soil, not the leaves</h3><p>Morning watering gives roots time to absorb moisture and helps foliage dry before evening.</p><button className="text-button" onClick={() => setActiveView('library')}>Explore growing guides →</button></div></section>
        </div>
      </>
    )
  }

  function renderGarden() {
    return (
      <>
        <PageIntro eyebrow="YOUR GROWING SPACE" title="My Garden" text="A little overview of everything you’re growing." />
        <section className="panel">
          <SectionHeading eyebrow={editingPlant ? 'UPDATE YOUR PLANT' : 'PLANT SOMETHING NEW'} title={editingPlant ? 'Edit plant details' : 'Add to your garden'} />
          <form className="form-grid plant-form" onSubmit={savePlant}>
            <Field label="Vegetable"><select value={plantChoice} onChange={(event) => setPlantChoice(event.target.value)}>{vegetables.map((item) => <option value={item.id} key={item.id}>{item.name} · about {item.days} days</option>)}</select></Field>
            <Field label="Planting date"><input type="date" value={plantingDate} onChange={(event) => setPlantingDate(event.target.value)} required /></Field>
            <Field label="Location"><input value={plantLocation} onChange={(event) => setPlantLocation(event.target.value)} placeholder="Balcony pot, raised bed…" maxLength="80" /></Field>
            <Field label="Notes"><input value={plantNotes} onChange={(event) => setPlantNotes(event.target.value)} placeholder="Optional notes" maxLength="240" /></Field>
            {formError && <p className="form-error" role="alert">{formError}</p>}
            <div className="form-actions"><button className="button button-primary">{editingPlant ? 'Save changes' : 'Add plant'} <span aria-hidden="true">＋</span></button>{editingPlant && <button className="button button-soft" type="button" onClick={() => { setEditingPlant(null); setFormError('') }}>Cancel edit</button>}</div>
          </form>
        </section>
        <section className="panel">
          <SectionHeading eyebrow={`${plants.length} ${plants.length === 1 ? 'PLANT' : 'PLANTS'} IN YOUR GARDEN`} title="Your growing space" />
          <div className="filter-row"><input className="search-input" aria-label="Search your garden" placeholder="Search plants or locations…" value={plantSearch} onChange={(event) => setPlantSearch(event.target.value)} /><select aria-label="Filter plants" value={plantFilter} onChange={(event) => setPlantFilter(event.target.value)}><option>All</option><option>Growing</option><option>Ready to harvest</option></select></div>
          {filteredPlants.length ? <div className="garden-grid">{filteredPlants.map((plant) => {
            const vegetable = vegetableById[plant.vegetableId]
            const progress = getPlantProgress(plant)
            return <article className="garden-card" key={plant.id}><div className="garden-card-head"><span className={`veg-art art-${vegetable.id}`}>{vegetable.emoji}</span><div><h3>{vegetable.name}</h3><p>{plant.location || 'Garden'} · planted {formatDate(plant.plantingDate)}</p></div><button className="icon-button" aria-label={`More actions for ${vegetable.name}`} onClick={() => setModal({ type: 'plant', plant })}>•••</button></div><div className="harvest-date"><span>🧺</span><span>Expected harvest <strong>{formatDate(plant.harvestDate)}</strong></span></div><div className="progress-caption"><span>Growing progress</span><strong>{progress}%</strong></div><div className="progress-track" role="progressbar" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${progress}%` }} /></div>{plant.notes && <p className="plant-notes">{plant.notes}</p>}<div className="garden-card-actions"><button className="button button-soft" onClick={() => openGuide(vegetable)}>Growing guide</button><button className="button button-primary" onClick={() => { setHarvestDraft({ plantName: vegetable.name, kg: '', date: today() }); setActiveView('harvest') }}>Record harvest</button></div></article>
          })}</div> : <EmptyState icon="🪴" title={plants.length ? 'No matching plants' : 'Your garden is ready for its first plant'} text={plants.length ? 'Try a different search or filter.' : 'Choose a vegetable above and we’ll calculate its expected harvest date.'} />}
        </section>
      </>
    )
  }

  function renderLibrary() {
    return <><PageIntro eyebrow="A POCKET-SIZED GROWING GUIDE" title="Vegetable Library" text="Practical, seasonal guidance for 15 vegetables—find a crop that suits your space." /><section className="panel"><div className="filter-row"><input className="search-input" placeholder="Search vegetables…" aria-label="Search vegetables" value={librarySearch} onChange={(event) => setLibrarySearch(event.target.value)} /><select aria-label="Filter vegetable category" value={libraryCategory} onChange={(event) => setLibraryCategory(event.target.value)}>{categories.map((category) => <option key={category}>{category}</option>)}</select></div>{filteredVegetables.length ? <div className="library-grid">{filteredVegetables.map((vegetable) => <VegetableTile key={vegetable.id} vegetable={vegetable} onClick={openGuide} />)}</div> : <EmptyState icon="🔎" title="No vegetables found" text="Try another search or category." />}</section></>
  }

  function renderReminders() {
    const sortedTasks = [...tasks].sort((a, b) => Number(a.completed) - Number(b.completed) || a.date.localeCompare(b.date))
    return <><PageIntro eyebrow="SMALL STEPS, STEADY GROWTH" title="Reminders" text="Watering, feeding, inspections and the other little jobs that keep a garden happy." /><section className="stats-grid reminder-stats"><StatCard icon="⏳" value={pendingCount} label="Pending" tone="peach" /><StatCard icon="✓" value={completedCount} label="Completed" tone="mint" /><StatCard icon="🔔" value={inAppNotifications ? 'On' : 'Off'} label="In-app alerts" tone="blue" /></section><section className="panel"><SectionHeading eyebrow="MAKE A PLAN" title="Add a garden task" /><form className="form-grid task-form" onSubmit={saveTask}><Field label="Task name"><input value={taskDraft.title} onChange={(event) => setTaskDraft({ ...taskDraft, title: event.target.value })} placeholder="Water the seedlings…" maxLength="100" required /></Field><Field label="Task type"><select value={taskDraft.type} onChange={(event) => setTaskDraft({ ...taskDraft, type: event.target.value })}>{['watering', 'fertilizing', 'inspection', 'harvest', 'custom'].map((item) => <option key={item} value={item}>{item[0].toUpperCase() + item.slice(1)}</option>)}</select></Field><Field label="Due date"><input type="date" value={taskDraft.date} onChange={(event) => setTaskDraft({ ...taskDraft, date: event.target.value })} required /></Field><Field label="For a plant (optional)"><select value={taskDraft.plantId} onChange={(event) => setTaskDraft({ ...taskDraft, plantId: event.target.value })}><option value="">Whole garden</option>{plants.map((item) => <option key={item.id} value={item.id}>{vegetableById[item.vegetableId].name}</option>)}</select></Field>{formError && <p className="form-error" role="alert">{formError}</p>}<button className="button button-primary">Add task</button></form></section><section className="panel"><SectionHeading eyebrow={`${pendingCount} TO DO`} title="Your checklist" />{sortedTasks.length ? <div className="task-list">{sortedTasks.map((task) => <TaskRow key={task.id} task={task} onToggle={toggleTask} onDelete={removeTask} />)}</div> : <EmptyState icon="📋" title="No reminders just yet" text="Add a plant to get care tasks, or create a custom reminder above." />}</section></>
  }

  function renderHarvest() {
    const plantNames = [...new Set([...plants.map((item) => vegetableById[item.vegetableId].name), ...harvests.map((item) => item.plantName)])]
    const vegetableTotals = Object.entries(harvests.reduce((totals, item) => ({ ...totals, [item.plantName]: (totals[item.plantName] || 0) + Number(item.kg) }), {}))
    const topCrop = vegetableTotals.sort((a, b) => b[1] - a[1])[0]
    return <><PageIntro eyebrow="GOOD THINGS TAKE GROWING" title="Harvest & analytics" text="Record what you pick and see your garden’s yield over time." /><section className="stats-grid harvest-summary"><StatCard icon="🧺" value={harvests.length} label="Harvest records" tone="sage" /><StatCard icon="⚖️" value={`${totalHarvestKg.toFixed(2)} kg`} label="Total harvested" tone="mint" /><StatCard icon="🥕" value={topCrop ? topCrop[0] : '—'} label="Top crop" tone="yellow" /></section><section className="panel"><SectionHeading eyebrow={editingHarvest ? 'UPDATE A RECORD' : 'FRESH FROM THE GARDEN'} title={editingHarvest ? 'Edit harvest' : 'Record a harvest'} /><form className="form-grid harvest-entry" onSubmit={saveHarvest}><Field label="Vegetable"><input list="harvest-vegetables" value={harvestDraft.plantName} onChange={(event) => setHarvestDraft({ ...harvestDraft, plantName: event.target.value })} placeholder="e.g. Tomatoes" required /><datalist id="harvest-vegetables">{plantNames.map((name) => <option key={name} value={name} />)}</datalist></Field><Field label="Quantity (kg)"><input type="number" min="0.01" step="0.01" value={harvestDraft.kg} onChange={(event) => setHarvestDraft({ ...harvestDraft, kg: event.target.value })} placeholder="0.50" required /></Field><Field label="Harvest date"><input type="date" value={harvestDraft.date} onChange={(event) => setHarvestDraft({ ...harvestDraft, date: event.target.value })} required /></Field>{formError && <p className="form-error" role="alert">{formError}</p>}<div className="form-actions"><button className="button button-primary">{editingHarvest ? 'Save changes' : 'Save harvest'}</button>{editingHarvest && <button className="button button-soft" type="button" onClick={() => { setEditingHarvest(null); setHarvestDraft({ plantName: '', kg: '', date: today() }) }}>Cancel</button>}</div></form></section><section className="analytics-grid"><section className="panel"><SectionHeading eyebrow="LAST SIX MONTHS" title="Harvest by month" /><div className="bar-chart" role="img" aria-label="Harvest quantity per month in kilograms">{monthlyTotals.map((month) => <div className="bar-column" key={month.key}><span>{month.kg ? `${month.kg.toFixed(1)} kg` : '—'}</span><div className="bar-track"><i style={{ height: `${Math.max(month.kg ? 8 : 2, (month.kg / maxMonth) * 100)}%` }} /></div><small>{month.label}</small></div>)}</div><p className="chart-caption">Quantities are calculated from your harvest records. Empty months show no recorded harvests.</p></section><section className="panel"><SectionHeading eyebrow="LIFETIME YIELD" title="By vegetable" />{vegetableTotals.length ? <div className="crop-totals">{vegetableTotals.map(([name, kg]) => <div className="crop-total" key={name}><span>{vegetables.find((item) => item.name.toLowerCase() === name.toLowerCase())?.emoji || '🌱'} {name}</span><strong>{kg.toFixed(2)} kg</strong><div className="progress-track"><span style={{ width: `${(kg / Math.max(...vegetableTotals.map((entry) => entry[1]))) * 100}%` }} /></div></div>)}</div> : <EmptyState icon="📈" title="Your chart is waiting" text="Save a harvest record to see vegetable-wise totals." />}</section></section><section className="panel"><SectionHeading eyebrow={`${harvests.length} RECORD${harvests.length === 1 ? '' : 'S'}`} title="Harvest history" />{harvests.length ? <div className="harvest-list">{[...harvests].sort((a, b) => b.date.localeCompare(a.date)).map((item) => <article className="harvest-row" key={item.id}><span className="mini-veg">{vegetables.find((vegetable) => vegetable.name.toLowerCase() === item.plantName.toLowerCase())?.emoji || '🧺'}</span><div className="harvest-copy"><strong>{item.plantName}</strong><small>{formatDate(item.date)}</small></div><strong className="harvest-amount">{Number(item.kg).toFixed(2)} kg</strong><button className="text-button" onClick={() => editHarvest(item)}>Edit</button><button className="icon-button danger" aria-label={`Delete ${item.plantName} harvest`} onClick={() => removeHarvest(item)}>×</button></article>)}</div> : <EmptyState icon="🧺" title="Your first harvest is waiting" text="Add a harvest above or record it directly from a plant in My Garden." />}</section></>
  }

  function renderAssistant() {
    const suggestions = ['When should I water tomatoes?', 'Why are my leaves turning yellow?', 'What soil works best for carrots?', 'How do I know when spinach is ready?']
    return <><PageIntro eyebrow="ASK, LEARN, GROW" title="Garden assistant" text="Get practical guidance for everyday gardening questions." /><div className="assistant-layout"><section className="panel chat-panel"><div className="assistant-status"><span className="assistant-orb">✳</span><div><strong>GrowMyFood garden helper</strong><small>{assistantMode === 'connected' ? 'Connected AI service' : 'Demo assistant · general guidance only'}</small></div><span className={`mode-badge ${assistantMode}`}>{assistantMode === 'connected' ? 'AI connected' : 'DEMO MODE'}</span></div><div className="chat-log" aria-live="polite">{chat.map((message, index) => <div className={`chat-message ${message.role}`} key={`${message.role}-${index}`}><span className="chat-avatar">{message.role === 'assistant' ? '🌱' : '☺'}</span><p>{message.text}</p></div>)}{assistantBusy && <div className="chat-message assistant"><span className="chat-avatar">🌱</span><p className="typing">Thinking…</p></div>}</div><form className="chat-form" onSubmit={askAssistant}><label className="sr-only" htmlFor="assistant-question">Ask a gardening question</label><input id="assistant-question" value={assistantQuestion} onChange={(event) => setAssistantQuestion(event.target.value)} placeholder="Ask a gardening question…" maxLength="1000" /><button className="button button-primary" disabled={assistantBusy || !assistantQuestion.trim()}>Ask <span aria-hidden="true">↑</span></button></form><p className="fine-print">Gardening guidance is general, not a diagnosis. Confirm advice for your local conditions.</p></section><aside className="panel suggestion-panel"><span className="eyebrow">NOT SURE WHERE TO START?</span><h2>Try asking…</h2>{suggestions.map((question) => <button key={question} className="suggestion" onClick={() => setAssistantQuestion(question)}>{question}<span>↗</span></button>)}<div className="demo-explainer"><strong>About demo mode</strong><p>When no server AI provider is configured, answers come from an on-device gardening guide—not a live AI service.</p></div></aside></div></>
  }

  function renderWeather() {
    const current = weather?.current
    const daily = weather?.daily
    const currentHourIndex = weather?.hourly?.time?.findIndex((time) => time >= current?.time) ?? -1
    const rainProbability = currentHourIndex >= 0 ? weather.hourly.precipitation_probability[currentHourIndex] : undefined
    let recommendation = 'Weather-based care tips appear when a live forecast is available.'
    if (current && current.precipitation > 0.1) recommendation = 'Rain is currently reported. Check soil moisture before watering to avoid overwatering.'
    else if (current && current.temperature_2m >= 32) recommendation = 'It is hot right now. Check containers more often and consider temporary afternoon shade.'
    else if (current && current.wind_speed_10m >= 30) recommendation = 'Strong wind is reported. Secure tall plants and check containers for drying.'
    else if (current && rainProbability >= 60) recommendation = 'Rain is likely in the current forecast period. Delay watering if the soil is already moist.'
    else if (current) recommendation = 'Use the forecast as a guide, then check soil moisture before watering.'
    return <><PageIntro eyebrow="LOCAL CONDITIONS, LIVE FORECAST" title="Weather for your garden" text="Live conditions from Open-Meteo. Search for a city to see its forecast." /><section className="panel weather-search-panel"><form className="weather-search" onSubmit={(event) => { event.preventDefault(); fetchWeather() }}><label className="sr-only" htmlFor="weather-city">City</label><input id="weather-city" value={weatherCity} onChange={(event) => setWeatherCity(event.target.value)} placeholder="Search a city…" maxLength="100" /><button className="button button-primary" disabled={weatherLoading}>{weatherLoading ? 'Searching…' : 'Get weather'} <span aria-hidden="true">⌕</span></button></form>{weatherError && <p className="form-error" role="alert">{weatherError}</p>}{weatherLoading && <div className="loading-state" role="status">Looking up live weather…</div>}</section>{weather && current && <><section className="weather-hero panel"><div><span className="eyebrow">{weather.place.name}{weather.place.country ? `, ${weather.place.country}` : ''} · LIVE OBSERVATION</span><div className="weather-current"><span>{weatherDescription(current.weather_code) === 'Clear sky' ? '☀️' : '🌤️'}</span><strong>{Math.round(current.temperature_2m)}°</strong><div><b>{weatherDescription(current.weather_code)}</b><small>Feels like {Math.round(current.apparent_temperature)}°</small></div></div><small className="weather-time">Observed {new Date(current.time).toLocaleString()}</small></div><div className="weather-metrics"><Metric label="Rain probability" value={rainProbability === undefined ? '—' : `${rainProbability}%`} icon="🌧️" /><Metric label="Humidity" value={`${current.relative_humidity_2m}%`} icon="💧" /><Metric label="Wind" value={`${Math.round(current.wind_speed_10m)} km/h`} icon="〰️" /></div></section><section className="panel"><SectionHeading eyebrow="NEXT FIVE DAYS" title="Forecast" /><div className="forecast-grid">{daily.time.map((date, index) => <article className="forecast-day" key={date}><strong>{index === 0 ? 'Today' : new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(new Date(`${date}T12:00:00`))}</strong><span>{weatherDescription(daily.weather_code[index]) === 'Clear sky' ? '☀️' : '🌤️'}</span><b>{Math.round(daily.temperature_2m_max[index])}°</b><small>{Math.round(daily.temperature_2m_min[index])}° low</small><small>🌧️ {daily.precipitation_probability_max[index] ?? '—'}%</small></article>)}</div></section><section className="weather-advice"><span>🌿</span><div><strong>Garden note</strong><p>{recommendation}</p><small>Recommendations are based on the reported forecast and are not a substitute for checking your soil.</small></div></section></>}</>
  }

  function renderHealth() {
    return (
      <>
        <PageIntro eyebrow="OBSERVE BEFORE YOU TREAT" title="Plant health check" text="Save a photo and symptoms to keep track of changes. This tool does not diagnose plant disease." />
        <section className="notice-card"><span>ⓘ</span><p><strong>Manual guide only.</strong> Image analysis is not configured. This app will not guess a diagnosis; use the symptom guide below and consult a local extension or gardening expert for serious concerns.</p></section>
        <section className="panel">
          <SectionHeading eyebrow="NOTE WHAT YOU SEE" title="Start a plant check" />
          <form className="health-form" onSubmit={saveHealthCheck}>
            <Field label="Vegetable"><select value={healthDraft.vegetableId} onChange={(event) => setHealthDraft({ ...healthDraft, vegetableId: event.target.value })}>{vegetables.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></Field>
            <Field label="Describe visible symptoms"><textarea rows="4" maxLength="1000" value={healthDraft.symptoms} onChange={(event) => setHealthDraft({ ...healthDraft, symptoms: event.target.value })} placeholder="Which leaves are affected? When did you first notice it? What has changed recently?" required /></Field>
            <Field label="Plant photo (optional)"><input type="file" accept="image/*" onChange={(event) => setImageFromInput(event, setHealthDraft)} /></Field>
            {healthDraft.image && <img className="preview-image" src={healthDraft.image} alt="Selected plant for the health check" />}
            {formError && <p className="form-error" role="alert">{formError}</p>}
            <button className="button button-primary" disabled={healthBusy}>{healthBusy ? 'Saving…' : 'Save health check'}</button>
          </form>
        </section>
        <section className="panel">
          <SectionHeading eyebrow="A FEW THINGS TO CHECK" title="Manual symptom guide" />
          <div className="symptom-grid">{[['Yellow leaves', 'Check moisture, drainage, leaf age, and nutrient history before adjusting feed.'], ['Spots or discolouration', 'Remove fallen leaves, water at soil level, and observe whether new spots appear.'], ['Wilting or curling', 'Check root-zone moisture and recent heat; inspect leaf undersides for pests.'], ['White coating', 'Improve airflow and avoid wetting foliage; confirm the cause before applying treatment.']].map(([title, text]) => <article className="symptom-card" key={title}><span>✳</span><div><strong>{title}</strong><p>{text}</p></div></article>)}</div>
        </section>
        <section className="panel">
          <SectionHeading eyebrow={`${healthChecks.length} SAVED`} title="Previous checks" />
          {healthChecks.length ? <div className="health-history">{healthChecks.map((check) => (
            <article className="health-record" key={check.id}>
              {check.image && <img src={check.image} alt={`Plant symptoms for ${vegetableById[check.vegetableId]?.name || 'plant'}`} />}
              <div><span className="eyebrow">{vegetableById[check.vegetableId]?.name || 'Plant'} · {new Date(check.createdAt).toLocaleDateString()}</span><p><strong>Symptoms:</strong> {check.symptoms}</p><p><strong>Possible next step:</strong> {check.diagnosis}</p><small>This is general guidance, not a confirmed diagnosis.</small></div>
              <button className="icon-button danger" aria-label="Delete saved plant check" onClick={() => removeHealthCheck(check)}>×</button>
            </article>
          ))}</div> : <EmptyState icon="🔎" title="No checks saved" text="Add a symptom note or photo to start a plant health history." />}
        </section>
      </>
    )
  }

  function renderMarketplace() {
    const listingCategories = ['All', ...new Set(listings.map((item) => item.name))]
    return (
      <>
        <PageIntro eyebrow="GROWN NEARBY" title="Vegetable marketplace" text="Browse local garden listings and connect with growers. Arrange collection and payment directly with the seller." />
        <section className="panel">
          <SectionHeading eyebrow={listingDraft.id ? 'UPDATE LISTING' : 'SHARE YOUR HARVEST'} title={listingDraft.id ? 'Edit your listing' : 'Add a listing'} />
          <form className="form-grid listing-form" onSubmit={saveListing}>
            <Field label="Vegetable"><input value={listingDraft.name} onChange={(event) => setListingDraft({ ...listingDraft, name: event.target.value })} placeholder="Fresh tomatoes" maxLength="80" required /></Field>
            <Field label="Quantity (kg)"><input type="number" min="0.01" step="0.01" value={listingDraft.quantity} onChange={(event) => setListingDraft({ ...listingDraft, quantity: event.target.value })} placeholder="2.00" required /></Field>
            <Field label="Price (optional, local currency)"><input type="number" min="0" step="0.01" value={listingDraft.price} onChange={(event) => setListingDraft({ ...listingDraft, price: event.target.value })} placeholder="0 for free" /></Field>
            <Field label="Description"><textarea rows="2" maxLength="500" value={listingDraft.description} onChange={(event) => setListingDraft({ ...listingDraft, description: event.target.value })} placeholder="Freshly picked today, organically grown…" required /></Field>
            <Field label="Contact email (optional and shared with buyers)"><input type="email" value={listingDraft.contact} onChange={(event) => setListingDraft({ ...listingDraft, contact: event.target.value })} placeholder="you@example.com" /></Field>
            <Field label="Photo (optional)"><input type="file" accept="image/*" onChange={(event) => setImageFromInput(event, setListingDraft)} /></Field>
            {listingDraft.image && <img className="preview-image" src={listingDraft.image} alt="Listing preview" />}
            {formError && <p className="form-error" role="alert">{formError}</p>}
            <div className="form-actions"><button className="button button-primary">{listingDraft.id ? 'Save listing' : 'Publish listing'}</button>{listingDraft.id && <button type="button" className="button button-soft" onClick={() => setListingDraft({ id: '', name: '', description: '', quantity: '', price: '', contact: '', image: '' })}>Cancel</button>}</div>
          </form>
        </section>
        <section className="panel">
          <SectionHeading eyebrow={`${listings.length} AVAILABLE`} title="Browse the harvest" />
          <div className="filter-row"><input className="search-input" placeholder="Search listings…" value={marketSearch} onChange={(event) => setMarketSearch(event.target.value)} aria-label="Search marketplace" /><select aria-label="Filter marketplace vegetables" value={marketFilter} onChange={(event) => setMarketFilter(event.target.value)}>{listingCategories.map((item) => <option key={item}>{item}</option>)}</select></div>
          {communityLoading && <div className="loading-state">Loading shared listings…</div>}
          {filteredListings.length ? <div className="listing-grid">{filteredListings.map((item) => (
            <article className="listing-card" key={item.id}>
              {item.image ? <img src={item.image} alt={`${item.name} listing`} /> : <div className="listing-art">{vegetables.find((vegetable) => vegetable.name.toLowerCase() === item.name.toLowerCase())?.emoji || '🧺'}</div>}
              <div className="listing-content"><div className="listing-title"><h3>{item.name}</h3><strong>{item.price ? item.price : 'Free'}</strong></div><p>{item.description}</p><small>{item.quantity} kg · offered by {item.seller || 'Local gardener'}</small>
                <div className="listing-actions">{ownsRecord(item) ? <><button className="text-button" onClick={() => setListingDraft(item)}>Edit</button><button className="text-button danger-text" onClick={() => deleteListing(item)}>Delete</button></> : item.contact ? <a className="button button-soft" href={`mailto:${item.contact}?subject=${encodeURIComponent(`GrowMyFood enquiry: ${item.name}`)}&body=${encodeURIComponent(`Hello ${item.seller || 'gardener'}, I’m interested in your ${item.name} listing.`)}`}>Contact seller</a> : <span className="fine-print">Seller has not shared a contact email.</span>}</div>
              </div>
            </article>
          ))}</div> : <EmptyState icon="🥕" title={listings.length ? 'No listings match' : 'Be the first to share'} text={listings.length ? 'Try another search or filter.' : 'Post a harvest above so nearby gardeners can find it.'} />}
        </section>
        <p className="fine-print">No payments are processed in GrowMyFood. Agree on price, pickup and payment directly, and use care when meeting someone new.</p>
      </>
    )
  }

  function renderCommunity() {
    return (
      <>
        <PageIntro eyebrow="GARDENING IS BETTER TOGETHER" title="Garden community" text="Share a small win, ask a question, and learn from other growers." />
        <section className="panel">
          <SectionHeading eyebrow="SHARE WITH YOUR GARDENERS" title="Create a post" />
          <form className="community-compose" onSubmit={createPost}>
            <label className="sr-only" htmlFor="community-text">Your garden post</label>
            <textarea id="community-text" rows="3" maxLength="1000" value={postDraft.text} onChange={(event) => setPostDraft({ ...postDraft, text: event.target.value })} placeholder="What’s growing in your garden today?" required />
            <div className="compose-actions"><label className="file-button">＋ Add photo<input type="file" accept="image/*" onChange={(event) => setImageFromInput(event, setPostDraft)} /></label><small>{postDraft.text.length}/1000</small><button className="button button-primary">Share post</button></div>
            {postDraft.image && <img className="preview-image" src={postDraft.image} alt="Post preview" />}
            {formError && <p className="form-error" role="alert">{formError}</p>}
          </form>
        </section>
        <section className="panel">
          <SectionHeading eyebrow={`${posts.length} POSTS`} title="From the community" />
          <div className="community-controls"><span className="mode-badge">{session ? 'SHARED FEED' : supabaseConfigured ? 'SHARED READ-ONLY' : 'LOCAL DEMO FEED'}</span><span className="fine-print">One like per gardener · Please keep it kind</span></div>
          {communityLoading && <div className="loading-state">Loading shared posts…</div>}
          {reportMessage && <p className="inline-success" role="status">{reportMessage}</p>}
          {posts.length ? <div className="post-list">{[...posts].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).map((post) => (
            <article className="community-post" key={post.id}>
              <div className="post-author">
                <span className="author-avatar">{(post.author || 'G').slice(0, 1).toUpperCase()}</span>
                <div><strong>{post.author || 'Gardener'}</strong><small>{post.createdAt ? new Date(post.createdAt).toLocaleString() : 'Recently shared'}</small></div>
                <button className="post-report" onClick={() => ownsRecord(post) ? deletePost(post) : reportPost(post)}>{ownsRecord(post) ? 'Delete' : 'Report'}</button>
              </div>
              <p className="post-text">{post.text}</p>
              {post.image && <img className="post-image" src={post.image} alt={`Photo shared by ${post.author || 'gardener'}`} />}
              <div className="post-actions"><button className={`like-button ${(post.likes || []).includes(userId) ? 'liked' : ''}`} onClick={() => toggleLike(post)} aria-pressed={(post.likes || []).includes(userId)}>♡ {(post.likes || []).length} Like</button><span>💬 {(post.comments || []).length} comments</span></div>
              {post.comments?.length > 0 && <div className="comment-list">{post.comments.map((comment) => <p key={comment.id}><strong>{comment.author}:</strong> {comment.text}</p>)}</div>}
              <form className="comment-form" onSubmit={(event) => { event.preventDefault(); addComment(post) }}>
                <label className="sr-only" htmlFor={`comment-${post.id}`}>Write a comment</label>
                <input id={`comment-${post.id}`} value={commentDraft[post.id] || ''} onChange={(event) => setCommentDraft((current) => ({ ...current, [post.id]: event.target.value }))} placeholder="Write a kind comment…" maxLength="300" />
                <button className="text-button">Comment</button>
              </form>
            </article>
          ))}</div> : <EmptyState icon="🌻" title="A fresh space to grow together" text="Your post will be the first in this garden community." />}
        </section>
      </>
    )
  }

  function renderProfile() {
    return (
      <>
        <PageIntro eyebrow="A LITTLE ABOUT YOUR GARDEN" title="Your profile" text="Personalize your experience and account." />
        <section className="panel">
          <SectionHeading eyebrow="YOUR DETAILS" title="Profile settings" />
          <form className="form-grid profile-form" onSubmit={saveProfileSettings}>
            <Field label="Display name"><input maxLength="80" value={profile.name || ''} onChange={(event) => setProfile({ ...profile, name: event.target.value })} placeholder="What should we call you?" /></Field>
            <Field label="Email"><input type="email" value={profile.email || session?.user?.email || ''} onChange={(event) => setProfile({ ...profile, email: event.target.value })} placeholder="you@example.com" /></Field>
            <Field label="City for weather"><input maxLength="100" value={profile.city || ''} onChange={(event) => setProfile({ ...profile, city: event.target.value })} placeholder="Search your city in Weather" /></Field>
            <button className="button button-primary">Save profile</button>
          </form>
        </section>
        <section className="panel">
          <SectionHeading eyebrow="ACCOUNT" title="Sign in or create an account" />
          {supabaseConfigured ? <>
            <p className="panel-description">{session ? `Signed in as ${session.user.email}. Your private garden data syncs to your Supabase account.` : 'Sign in to sync your private garden between devices. The local demo remains available without signing in.'}</p>
            {!session ? <form className="form-grid auth-form" onSubmit={handleAuth}>
              {authMode === 'register' && <Field label="Name"><input value={authDraft.name} onChange={(event) => setAuthDraft({ ...authDraft, name: event.target.value })} required /></Field>}
              {authMode !== 'reset' && <Field label="Email"><input type="email" value={authDraft.email} onChange={(event) => setAuthDraft({ ...authDraft, email: event.target.value })} required /></Field>}
              {authMode !== 'recover' && <Field label={authMode === 'reset' ? 'New password' : 'Password'}><input type="password" minLength="8" value={authDraft.password} onChange={(event) => setAuthDraft({ ...authDraft, password: event.target.value })} required /></Field>}
              <div className="auth-controls">
                <button className="button button-primary" disabled={authBusy}>{authBusy ? 'Please wait…' : authMode === 'register' ? 'Create account' : authMode === 'recover' ? 'Send recovery email' : authMode === 'reset' ? 'Save new password' : 'Sign in'}</button>
                {authMode !== 'reset' && <><button type="button" className="text-button" onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setAuthMessage('') }}>{authMode === 'login' ? 'Create account' : 'Back to sign in'}</button><button type="button" className="text-button" onClick={() => { setAuthMode(authMode === 'recover' ? 'login' : 'recover'); setAuthMessage('') }}>Forgot password?</button></>}
              </div>
            </form> : <button className="button button-soft" onClick={logOut}>Sign out</button>}
            {authMessage && <p className="inline-success" role="status">{authMessage}</p>}
          </> : <div className="notice-card"><span>ⓘ</span><p>Account services are not configured. Your garden remains available in local demo mode. Set the Supabase environment variables in the setup instructions to enable account registration and sync.</p></div>}
        </section>
      </>
    )
  }

  function renderSettings() {
    return <><PageIntro eyebrow="MAKE IT FEEL LIKE YOURS" title="Settings" text="Choose the way GrowMyFood looks and how in-app reminders appear." /><section className="panel settings-panel"><SectionHeading eyebrow="PREFERENCES" title="Your experience" /><label className="setting-row"><span><strong>Appearance</strong><small>Choose the look that feels right in your garden.</small></span><select value={theme} onChange={(event) => setTheme(event.target.value)}><option value="light">Light</option><option value="dark">Dark</option></select></label><label className="setting-row"><span><strong>In-app notifications</strong><small>Show pending task counts inside GrowMyFood. No background/browser alerts are sent.</small></span><input type="checkbox" checked={inAppNotifications} onChange={(event) => { setInAppNotifications(event.target.checked); persist('inAppNotifications', event.target.checked) }} /></label><div className="setting-row"><span><strong>Account</strong><small>{session ? `Connected: ${session.user.email}` : 'Use a Supabase account to sync garden data across devices.'}</small></span><button className="button button-soft" onClick={() => setActiveView('profile')}>{session ? 'Manage account' : 'Set up account'}</button></div><div className="notice-card"><span>🔒</span><p>Your existing local garden records stay on this device. Cloud sync only starts after you sign in and configure Supabase.</p></div>{session && <button className="button button-soft" onClick={logOut}>Sign out</button>}</section></>
  }

  const renderers = { home: renderHome, garden: renderGarden, library: renderLibrary, assistant: renderAssistant, weather: renderWeather, health: renderHealth, reminders: renderReminders, harvest: renderHarvest, marketplace: renderMarketplace, community: renderCommunity, profile: renderProfile, settings: renderSettings }
  const currentNav = navigation.find(([id]) => id === activeView)

  return (
    <div className="app-shell">
      <header className="topbar"><button className="brand" onClick={() => setActiveView('home')} aria-label="GrowMyFood home"><span className="brand-mark">🌱</span><span>GrowMyFood</span><span className="brand-version">GARDEN STUDIO</span></button><div className="topbar-actions"><span className={`mode-badge ${supabaseConfigured ? 'connected' : ''}`}>{session ? 'SYNC ON' : 'LOCAL GARDEN'}</span><button className="notification-button" onClick={() => setActiveView('reminders')} aria-label={`${pendingCount} pending gardening tasks`}><span>♧</span>{inAppNotifications && pendingCount > 0 && <i />}</button><button className="profile-chip" onClick={() => setActiveView('profile')} aria-label="Open profile"><span>{displayName.slice(0, 1).toUpperCase()}</span><small>{displayName}</small></button></div></header>
      <div className="app-body">
        <aside className="sidebar"><div className="sidebar-label">YOUR GARDEN</div><nav aria-label="Main navigation">{navigation.map(([id, label, icon]) => <button className={`nav-item${activeView === id ? ' active' : ''}`} key={id} onClick={() => { setActiveView(id); setFormError('') }} aria-current={activeView === id ? 'page' : undefined}><span className="nav-icon" aria-hidden="true">{icon}</span><span>{label}</span>{id === 'reminders' && inAppNotifications && pendingCount > 0 && <span className="nav-count">{pendingCount}</span>}</button>)}</nav><div className="sidebar-note"><span>✳</span><strong>Grow at your own pace.</strong><p>Every garden starts with one small step.</p></div></aside>
        <main className="main-content"><div className="mobile-current">{currentNav?.[1]}</div>{(storageError || remoteError) && <div className="storage-notice" role="status"><span>ⓘ</span><span>{[storageError, remoteError].filter(Boolean).join(' ')}</span><button className="icon-button" onClick={() => { setStorageError(''); setRemoteError('') }} aria-label="Dismiss notice">×</button></div>}{renderers[activeView]()}</main>
      </div>
      <footer className="app-footer"><span>Made for little patches of green.</span><span>{supabaseConfigured ? 'Supabase-ready' : 'Local demo mode'} · Weather by Open-Meteo</span></footer>

      {modal?.type === 'guide' && <Modal title={`${modal.vegetable.emoji} ${modal.vegetable.name} growing guide`} onClose={() => setModal(null)}><div className="guide-days">⏱️ About {modal.vegetable.days} days to harvest</div><div className="guide-facts"><p><strong>Sunlight</strong><span>{modal.vegetable.sunlight}</span></p><p><strong>Watering</strong><span>{modal.vegetable.watering}</span></p><p><strong>Soil</strong><span>{modal.vegetable.soil}</span></p><p><strong>Spacing</strong><span>{modal.vegetable.spacing}</span></p></div><div className="guide-steps"><h3>How to grow it</h3><ol>{modal.vegetable.guide.map((step) => <li key={step}>{step}</li>)}</ol><h3>Common problems</h3><p>{modal.vegetable.problems}</p><h3>Harvesting</h3><p>{modal.vegetable.harvest}</p><button className="button button-primary" onClick={() => { setPlantChoice(modal.vegetable.id); setModal(null); setActiveView('garden') }}>Add to my garden</button></div></Modal>}
      {modal?.type === 'plant' && <Modal title="Plant actions" onClose={() => setModal(null)}><p className="modal-description">{vegetableById[modal.plant.vegetableId].name} · {modal.plant.location || 'Garden'} · planted {formatDate(modal.plant.plantingDate)}</p><div className="modal-actions"><button className="button button-primary" onClick={() => { editPlant(modal.plant); setModal(null) }}>Edit plant</button><button className="button button-soft" onClick={() => { openGuide(vegetableById[modal.plant.vegetableId]) }}>View growing guide</button><button className="button button-danger" onClick={() => { removePlant(modal.plant); setModal(null) }}>Remove plant</button></div></Modal>}
    </div>
  )
}

function StatCard({ icon, value, label, tone, onClick }) {
  const content = <><span className={`stat-icon ${tone}`}>{icon}</span><strong className="stat-value">{value}</strong><span className="stat-label">{label}</span></>
  return onClick ? <button className="stat-card stat-action" onClick={onClick}>{content}<span className="stat-arrow">↗</span></button> : <article className="stat-card">{content}</article>
}

function SectionHeading({ eyebrow, title, action, onAction }) {
  return <div className="section-heading"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>{action && <button className="text-button" onClick={onAction}>{action} <span aria-hidden="true">→</span></button>}</div>
}

function PageIntro({ eyebrow, title, text }) {
  return <section className="page-intro"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{text}</p></section>
}

function EmptyState({ icon, title, text, action, onAction }) {
  return <div className="empty-state"><span aria-hidden="true">{icon}</span><h3>{title}</h3><p>{text}</p>{action && <button className="button button-primary" onClick={onAction}>{action}</button>}</div>
}

function TaskRow({ task, onToggle, onDelete }) {
  return <article className={`task${task.completed ? ' completed' : ''}`}><label className="task-check"><input type="checkbox" checked={task.completed} onChange={() => onToggle(task.id)} aria-label={`${task.completed ? 'Mark pending' : 'Complete'} ${task.title}`} /><span className="custom-checkbox">{task.completed ? '✓' : ''}</span></label><div className="task-copy"><strong>{task.title}</strong><small>{task.plantName} · {(task.type || 'care').replace(/^\w/, (letter) => letter.toUpperCase())}</small></div><span className="task-date">{formatDate(task.date)}</span><span className={`task-status ${task.completed ? 'status-done' : 'status-pending'}`}>{task.completed ? 'Done' : task.date < today() ? 'Overdue' : 'Pending'}</span>{onDelete && <button className="icon-button danger" type="button" onClick={() => onDelete(task)} aria-label={`Delete ${task.title} reminder`}>×</button>}</article>
}

function Metric({ label, value, icon }) {
  return <div className="weather-metric"><span>{icon}</span><small>{label}</small><strong>{value}</strong></div>
}

function demoAnswer(question) {
  const normalized = question.toLowerCase()
  if (/water|watering|thirst|dry/.test(normalized)) return 'Check the soil first: water when the top few centimetres feel dry, then water slowly at the base until the root zone is moist. Containers and hot or windy weather may need more frequent checks. Avoid watering by calendar alone.'
  if (/yellow|spot|pest|disease|curl|wilting|sick|problem|leaf/.test(normalized)) return 'Several things can cause leaf changes, including water stress, heat, pests, or disease. Check soil moisture and inspect both sides of leaves. Note which leaves are affected and when it started; avoid treating until you have a clearer cause.'
  if (/soil|compost|fertili[sz]/.test(normalized)) return 'Most vegetables do well in loose, well-draining soil enriched with mature compost. Match pH and feeding to the crop, and avoid over-fertilizing. The Vegetable Library has crop-specific soil and spacing notes.'
  if (/harvest|ready|pick/.test(normalized)) return 'Harvest timing varies by variety and growing conditions. Use the crop-specific guide as an estimate, then look for the maturity cues in the library. Picking regularly often helps many crops keep producing.'
  if (/season|when|plant/.test(normalized)) return 'Planting times depend on your local climate and the variety. Check your local frost dates and seasonal growing calendar, then start with the crop instructions in the Vegetable Library.'
  return 'Start with the crop’s sunlight, soil, spacing, and watering needs in the Vegetable Library. If you describe the vegetable, your local weather, and what you observe, I can suggest safe general checks. For diagnosis or treatment, ask a local gardening expert.'
}

export default App
