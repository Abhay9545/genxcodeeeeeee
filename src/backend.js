import { createId } from './gardenData'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabaseConfigured = Boolean(supabaseUrl && supabaseKey)

async function request(path, { method = 'GET', body, token, prefer } = {}) {
  if (!supabaseConfigured) throw new Error('Supabase is not configured.')
  const response = await fetch(`${supabaseUrl}${path}`, {
    method,
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${token || supabaseKey}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(prefer ? { Prefer: prefer } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.msg || data?.message || data?.error_description || `Supabase request failed (${response.status}).`)
  return data
}

function sessionFrom(data) {
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: data.expires_at || Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
    user: data.user,
  }
}

export async function signIn(email, password) {
  const data = await request('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } })
  return sessionFrom(data)
}

export async function signUp(email, password, name) {
  const data = await request('/auth/v1/signup', { method: 'POST', body: { email, password, data: { full_name: name } } })
  return data.access_token ? sessionFrom(data) : null
}

export async function recoverPassword(email) {
  const redirectTo = typeof window === 'undefined' ? undefined : window.location.origin
  const params = redirectTo ? `?redirect_to=${encodeURIComponent(redirectTo)}` : ''
  return request(`/auth/v1/recover${params}`, { method: 'POST', body: { email } })
}

export async function updatePassword(accessToken, password) {
  return request('/auth/v1/user', { method: 'PUT', token: accessToken, body: { password } })
}

export async function refreshSession(session) {
  if (!session?.refresh_token) return null
  const data = await request('/auth/v1/token?grant_type=refresh_token', {
    method: 'POST',
    body: { refresh_token: session.refresh_token },
  })
  return sessionFrom(data)
}

export async function signOut(session) {
  if (session?.access_token) await request('/auth/v1/logout', { method: 'POST', token: session.access_token })
}

async function tableRequest(table, query, session, options = {}) {
  return request(`/rest/v1/${table}?${query}`, { ...options, token: session?.access_token })
}

export async function upsertPrivateRecords(session, plants, tasks, harvests) {
  const records = [
    ['plants', plants.map(({ id, vegetableId, plantingDate, harvestDate, location = '', notes = '' }) => ({
      id, user_id: session.user.id, vegetable_id: vegetableId, planting_date: plantingDate, harvest_date: harvestDate, location, notes,
    }))],
    ['tasks', tasks.map(({ id, plantId, plantName, title, date, completed, type = 'care' }) => ({
      id, user_id: session.user.id, plant_id: plantId === 'custom' ? null : plantId, plant_name: plantName, title, due_date: date, completed, task_type: type,
    }))],
    ['harvests', harvests.map(({ id, plantName, date, kg }) => ({ id, user_id: session.user.id, plant_name: plantName, harvest_date: date, quantity_kg: kg }))],
  ]
  for (const [table, body] of records) {
    if (body.length) await tableRequest(table, 'on_conflict=id', session, { method: 'POST', body, prefer: 'resolution=merge-duplicates,return=minimal' })
  }
}

export async function loadPrivateRecords(session) {
  const [plants, tasks, harvests] = await Promise.all([
    tableRequest('plants', 'select=id,vegetable_id,planting_date,harvest_date,location,notes', session),
    tableRequest('tasks', 'select=id,plant_id,plant_name,title,due_date,completed,task_type', session),
    tableRequest('harvests', 'select=id,plant_name,harvest_date,quantity_kg', session),
  ])
  return {
    plants: plants.map((item) => ({ id: item.id, vegetableId: item.vegetable_id, plantingDate: item.planting_date, harvestDate: item.harvest_date, location: item.location || '', notes: item.notes || '' })),
    tasks: tasks.map((item) => ({ id: item.id, plantId: item.plant_id || 'custom', plantName: item.plant_name, title: item.title, date: item.due_date, completed: item.completed, type: item.task_type })),
    harvests: harvests.map((item) => ({ id: item.id, plantName: item.plant_name, date: item.harvest_date, kg: Number(item.quantity_kg) })),
  }
}

export async function loadPublicRecords(table) {
  return request(`/rest/v1/${table}?select=*&order=created_at.desc&limit=100`)
}

export async function savePublicRecord(table, record, session) {
  if (!session) throw new Error('Sign in to share content with the community.')
  return tableRequest(table, 'on_conflict=id', session, {
    method: 'POST',
    body: record,
    prefer: 'resolution=merge-duplicates,return=representation',
  })
}

export async function deletePublicRecord(table, id, session) {
  return tableRequest(table, `id=eq.${encodeURIComponent(id)}`, session, { method: 'DELETE', prefer: 'return=minimal' })
}

export async function deletePrivateRecord(table, id, session) {
  return tableRequest(table, `id=eq.${encodeURIComponent(id)}`, session, { method: 'DELETE', prefer: 'return=minimal' })
}

export async function savePostLike(postId, userId, session) {
  return tableRequest('post_likes', 'on_conflict=post_id,user_id', session, {
    method: 'POST',
    body: { post_id: postId, user_id: userId },
    prefer: 'resolution=merge-duplicates,return=minimal',
  })
}

export async function deletePostLike(postId, userId, session) {
  return tableRequest('post_likes', `post_id=eq.${encodeURIComponent(postId)}&user_id=eq.${encodeURIComponent(userId)}`, session, { method: 'DELETE', prefer: 'return=minimal' })
}

export async function savePostComment(id, postId, userId, authorName, content, session) {
  return tableRequest('post_comments', '', session, {
    method: 'POST',
    body: { id, post_id: postId, user_id: userId, author_name: authorName, content },
    prefer: 'return=minimal',
  })
}

export async function saveContentReport(postId, userId, reason, session) {
  return tableRequest('content_reports', '', session, {
    method: 'POST',
    body: { id: createId(), post_id: postId, reporter_id: userId, reason },
    prefer: 'return=minimal',
  })
}

export async function saveProfile(session, profile) {
  return tableRequest('profiles', 'on_conflict=id', session, {
    method: 'POST',
    body: { id: session.user.id, display_name: profile.name, city: profile.city, updated_at: new Date().toISOString() },
    prefer: 'resolution=merge-duplicates,return=minimal',
  })
}

export async function upsertHealthRecords(session, checks) {
  if (!checks.length) return
  await tableRequest('plant_health_checks', 'on_conflict=id', session, {
    method: 'POST',
    body: checks.map((check) => ({
      id: check.id,
      user_id: session.user.id,
      vegetable_id: check.vegetableId,
      symptoms: check.symptoms,
      image_data: check.image || '',
      care_notes: check.diagnosis,
      created_at: check.createdAt,
    })),
    prefer: 'resolution=merge-duplicates,return=minimal',
  })
}

export async function loadHealthRecords(session) {
  const rows = await tableRequest('plant_health_checks', 'select=id,vegetable_id,symptoms,image_data,care_notes,created_at', session)
  return rows.map((row) => ({
    id: row.id,
    vegetableId: row.vegetable_id,
    symptoms: row.symptoms,
    image: row.image_data || '',
    diagnosis: row.care_notes || '',
    createdAt: row.created_at,
  }))
}
