import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { createAssistantResponse } from './api/assistant.js'

function gardenAssistant(apiKey, model) {
  return {
    name: 'growmyfood-ai-endpoint',
    configureServer(server) {
      server.middlewares.use('/api/assistant', async (request, response) => {
        if (request.method !== 'POST') {
          response.statusCode = 405
          response.setHeader('Allow', 'POST')
          response.end(JSON.stringify({ error: 'Method not allowed.' }))
          return
        }

        let body = ''
        request.on('data', (chunk) => {
          body += chunk
          if (body.length > 20_000) {
            response.statusCode = 413
            response.end(JSON.stringify({ error: 'Request is too large.' }))
            request.destroy()
          }
        })
        request.on('end', async () => {
          if (response.writableEnded) return
          let payload
          try {
            payload = JSON.parse(body)
          } catch {
            response.statusCode = 400
            response.end(JSON.stringify({ error: 'Request must contain valid JSON.' }))
            return
          }
          const result = await createAssistantResponse(payload, apiKey, request.socket.remoteAddress || 'unknown', model)
          response.statusCode = result.status
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          response.end(JSON.stringify(result.body))
        })
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), gardenAssistant(env.AI_API_KEY, env.AI_MODEL)],
  }
})
