import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { dirname, resolve } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (env.GITHUB_TOKEN && !process.env.GITHUB_TOKEN) {
    process.env.GITHUB_TOKEN = env.GITHUB_TOKEN
  }

  const apiRoutes = {
    '/api/visit': resolve(__dirname, 'api/visit.js'),
    '/api/contributions': resolve(__dirname, 'api/contributions.js')
  }

  return {
    plugins: [
      vue(),
      {
        name: 'api-server-middleware',
        configureServer(server) {
          // Handle /api/* backend endpoints in development
          server.middlewares.use(async (req, res, next) => {
            const path = req.url ? req.url.split('?')[0] : ''
            const handlerPath = apiRoutes[path]
            if (handlerPath) {
              try {
                const mod = await import(`${pathToFileURL(handlerPath).href}?t=${Date.now()}`)
                const handler = mod.default
                // Polyfill Express/Vercel res helpers
                res.status = function(code) {
                  this.statusCode = code
                  return this
                }
                res.json = function(data) {
                  this.setHeader('Content-Type', 'application/json')
                  this.end(JSON.stringify(data))
                  return this
                }
                await handler(req, res)
              } catch (err) {
                console.error(`[api-middleware] ${path} failed:`, err.message)
                res.statusCode = 500
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: err.message }))
              }
              return
            }
            next()
          })
        }
      }
    ],
    build: {
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          homeIntro: resolve(__dirname, 'home-intro.html')
        }
      }
    }
  }
})
