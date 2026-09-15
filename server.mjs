import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import YTDlpWrapModule from 'yt-dlp-wrap'

const YTDlpWrap = YTDlpWrapModule.default || YTDlpWrapModule

const port = Number(process.env.PORT || 8787)
const root = path.dirname(fileURLToPath(import.meta.url))
const binaryPath = process.env.YTDLP_BINARY || path.join(root, '.bin', process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp')
const configuredCookiesFile = process.env.TIKTOK_COOKIES_FILE
const defaultCookiesFile = path.join(root, 'cookies.txt')
const cookiesFile = configuredCookiesFile || (fs.existsSync(defaultCookiesFile) ? defaultCookiesFile : undefined)
const allowedHosts = new Set(['tiktok.com', 'www.tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com'])
let downloaderPromise

function isTikTokUrl(value) {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' && (allowedHosts.has(parsed.hostname) || parsed.hostname.endsWith('.tiktok.com'))
  } catch {
    return false
  }
}

function getTikTokFileName(value) {
  const videoId = value.match(/\/video\/(\d+)/i)?.[1]
  return videoId ? `tiktok-${videoId}.mp4` : 'tiktok-video.mp4'
}

function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(body))
}

async function getDownloader() {
  if (!downloaderPromise) {
    downloaderPromise = (async () => {
      if (!fs.existsSync(binaryPath)) {
        fs.mkdirSync(path.dirname(binaryPath), { recursive: true })
        console.log('Downloading yt-dlp for first use...')
        await YTDlpWrap.downloadFromGithub(binaryPath)
      }
      return new YTDlpWrap(binaryPath)
    })().catch((error) => {
      downloaderPromise = undefined
      throw error
    })
  }
  return downloaderPromise
}

async function handleDownload(request, response) {
  let body = ''
  for await (const chunk of request) body += chunk

  let payload
  try {
    payload = JSON.parse(body)
  } catch {
    return sendJson(response, 400, { message: 'Request body must be valid JSON.' })
  }

  if (typeof payload.url !== 'string' || !isTikTokUrl(payload.url)) {
    return sendJson(response, 400, { message: 'Please provide a valid HTTPS TikTok URL.' })
  }

  try {
    const downloader = await getDownloader()
    const downloaderArgs = [payload.url, '--no-playlist', '--no-part', '--js-runtimes', 'node', '-f', 'best[ext=mp4]/best', '-o', '-']
    if (cookiesFile) downloaderArgs.push('--cookies', cookiesFile)
    const stream = downloader.execStream(downloaderArgs)
    let started = false
    stream.once('data', () => {
      started = true
      response.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Disposition': `attachment; filename="${getTikTokFileName(payload.url)}"`, 'Cache-Control': 'no-store' })
    })
    stream.on('error', (error) => {
      if (response.headersSent || started) return response.destroy()
      const message = error.message.includes('403')
        ? 'TikTok blocked this request. Export your TikTok cookies to cookies.txt and set TIKTOK_COOKIES_FILE=cookies.txt, then restart the server.'
        : `Could not download this video: ${error.message}`
      sendJson(response, 502, { message })
    })
    stream.pipe(response)
  } catch (error) {
    sendJson(response, 502, { message: `Could not start the downloader: ${error.message}` })
  }
}

const server = http.createServer((request, response) => {
  if (request.method === 'POST' && request.url === '/api/download') return void handleDownload(request, response)
  if (request.method === 'OPTIONS') {
    response.writeHead(204, { Allow: 'POST, OPTIONS' })
    return response.end()
  }
  sendJson(response, 404, { message: 'Not found.' })
})

server.listen(port, () => console.log(`Download API listening on http://localhost:${port}`))
