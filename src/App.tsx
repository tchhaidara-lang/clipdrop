import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'

type DownloadedVideo = {
  id: number
  fileUrl: string
  fileName: string
  downloadedAt: string
}

function App() {
  const [url, setUrl] = useState('')
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [downloads, setDownloads] = useState<DownloadedVideo[]>([])
  const downloadsRef = useRef(downloads)

  useEffect(() => {
    downloadsRef.current = downloads
  }, [downloads])

  useEffect(() => () => downloadsRef.current.forEach((download) => URL.revokeObjectURL(download.fileUrl)), [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const isTikTokUrl = /(?:tiktok\.com|vm\.tiktok\.com|vt\.tiktok\.com)/i.test(url)
    if (!url.trim()) return setMessage('Paste a TikTok link to get started.')
    if (!isTikTokUrl) return setMessage('That does not look like a TikTok link yet.')

    setIsLoading(true)
    setMessage('Preparing your video...')
    try {
      const response = await fetch('/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })
      if (!response.ok) {
        const result = await response.json() as { message?: string }
        throw new Error(result.message || 'The video could not be prepared.')
      }
      const blob = await response.blob()
      const downloadUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = 'tiktok-video.mp4'
      link.click()
      setDownloads((currentDownloads) => [{
        id: Date.now(),
        fileUrl: downloadUrl,
        fileName: 'tiktok-video.mp4',
        downloadedAt: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      }, ...currentDownloads])
      setMessage('Download started.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The download failed. Try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="page-shell">
      <nav className="topbar" aria-label="Main navigation">
        <a className="brand" href="/" aria-label="Clipdrop home"><span className="brand-mark">C</span><span>clipdrop</span></a>
        <div className="nav-links"><a href="#how-it-works">How it works</a><a href="#recent">Recent downloads</a><a href="#about">About me</a><button className="icon-button" type="button" aria-label="Open settings">☼</button></div>
      </nav>
      <section className="hero-section">
        <div className="hero-copy"><p className="eyebrow"><span className="eyebrow-dot" /> VIDEO DOWNLOADER</p><h1>Save the moment.<br /><em>Keep it yours.</em></h1><p className="hero-description">Download your favorite TikTok videos in seconds. No watermark, no fuss, just the good stuff.</p></div>
        <div className="download-panel"><div className="panel-label"><span>01</span> PASTE A LINK</div><form onSubmit={handleSubmit}><div className="input-wrap"><span className="link-icon" aria-hidden="true">↗</span><input type="url" value={url} onChange={(event) => { setUrl(event.target.value); setMessage('') }} placeholder="Paste TikTok link here..." aria-label="TikTok video URL" />{url && <button className="clear-button" type="button" onClick={() => setUrl('')} aria-label="Clear URL">×</button>}</div><button className="download-button" type="submit" disabled={isLoading}>{isLoading ? 'Preparing...' : <>Get video <span>→</span></>}</button></form><div className={`form-message ${message ? 'is-visible' : ''}`} role="status">{message || ' '}</div><p className="privacy-note"><span>◉</span> We don&apos;t store your links or downloads.</p></div>
      </section>
      <section className="feature-strip" id="how-it-works"><div className="feature-intro"><span className="large-arrow">↘</span><p>BUILT FOR<br /><strong>THE KEEPERS</strong></p></div><div className="feature"><span className="feature-number">01</span><span className="feature-icon">⌁</span><h2>Clean downloads</h2><p>Enjoy your videos without a watermark getting in the way.</p></div><div className="feature"><span className="feature-number">02</span><span className="feature-icon">↯</span><h2>Quick as a snap</h2><p>Our streamlined process gets you from link to file fast.</p></div><div className="feature"><span className="feature-number">03</span><span className="feature-icon">⊙</span><h2>Private by default</h2><p>No accounts. No tracking. Your links stay yours.</p></div></section>
      <section className="recent-section" id="recent"><div className="section-heading"><div><p className="eyebrow">YOUR LIBRARY</p><h2>Recent downloads</h2></div><button type="button" className="text-button">View all <span>↗</span></button></div>{downloads.length === 0 ? <div className="empty-state"><div className="empty-symbol">✦</div><p>Your downloaded videos<br />will show up here.</p></div> : <div className="download-grid">{downloads.map((download) => <article className="download-card" key={download.id}><video className="download-preview" src={download.fileUrl} controls preload="metadata" /><div className="download-card-details"><div><h3>{download.fileName}</h3><p>Downloaded at {download.downloadedAt}</p></div><a href={download.fileUrl} download={download.fileName} aria-label={`Download ${download.fileName}`}>↓</a></div></article>)}</div>}</section>
      <section className="about-section" id="about"><div><p className="eyebrow">ABOUT ME</p><h2>Built with care<br /><em>by Chhaidara.</em></h2></div><div className="about-details"><p className="about-name">Thai Chhaidara</p><a href="tel:0315319988">0315319988 <span>↗</span></a><a href="mailto:tchhaidara@gmail.com">tchhaidara@gmail.com <span>↗</span></a></div></section>
      <footer><span>© 2024 CLIPDROP</span><span>MADE FOR THE MOMENTS THAT MATTER</span><a href="mailto:hello@clipdrop.example">SAY HELLO ↗</a></footer>
    </main>
  )
}

export default App
