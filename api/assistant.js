const recentRequests = new Map()
const requestWindow = 60_000
const requestLimit = 12

function isAllowed(ip) {
  const now = Date.now()
  const recent = (recentRequests.get(ip) || []).filter((time) => now - time < requestWindow)
  if (recent.length >= requestLimit) return false
  recent.push(now)
  recentRequests.set(ip, recent)
  return true
}

export async function createAssistantResponse(payload, apiKey, ip = 'unknown', model = process.env.AI_MODEL) {
  if (!apiKey) return { status: 503, body: { error: 'Garden AI is not configured on this server.' } }
  if (!isAllowed(ip)) return { status: 429, body: { error: 'Too many assistant requests. Please wait a minute and try again.' } }
  const question = typeof payload?.question === 'string' ? payload.question.trim() : ''
  if (!question || question.length > 1000) {
    return { status: 400, body: { error: 'Provide a question between 1 and 1000 characters.' } }
  }
  const history = Array.isArray(payload.history) ? payload.history.slice(-8).filter((item) => (
    item && ['assistant', 'user'].includes(item.role) && typeof item.content === 'string' && item.content.length <= 1200
  )) : []

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        model: model || 'gpt-4o-mini',
        temperature: 0.4,
        max_tokens: 500,
        messages: [
          {
            role: 'system',
            content: 'You are a careful home-gardening assistant. Give concise, practical, safe, general gardening guidance. Do not claim plant disease diagnoses are certain. Ask for location or symptoms when needed, note climate and variety differences, and recommend local extension guidance for serious plant-health or pesticide concerns.',
          },
          ...history,
          { role: 'user', content: question },
        ],
      }),
    })
    const data = await response.json().catch(() => null)
    if (!response.ok) {
      console.error('AI provider returned an error.', response.status)
      return { status: 502, body: { error: 'The configured AI provider could not answer right now.' } }
    }
    const answer = data?.choices?.[0]?.message?.content?.trim()
    if (!answer) return { status: 502, body: { error: 'The AI provider returned an empty answer.' } }
    return { status: 200, body: { answer } }
  } catch (error) {
    console.error('AI provider request failed.', error)
    return { status: 502, body: { error: 'The configured AI provider is temporarily unavailable.' } }
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed.' })
  }
  const result = await createAssistantResponse(req.body, process.env.AI_API_KEY, req.headers['x-forwarded-for'] || 'unknown')
  return res.status(result.status).json(result.body)
}
