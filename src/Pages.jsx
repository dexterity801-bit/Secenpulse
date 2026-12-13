import { Link } from 'react-router-dom'
import { Logo } from './shared.jsx'
import './scene.css'
import './site.css'

// Add your real details here. Empty ones stay hidden.
const CONTACT_EMAIL = ''
const SOCIALS = [
  // { name: 'Instagram', url: 'https://instagram.com/yourname' },
]

export function Footer() {
  return (
    <footer className="sp-footer">
      <div className="sp-wrap st-footer">
        <div>
          <Logo />
          <p>Music, movies, celebrity, lifestyle and internet culture from Nigeria, Africa and the world.</p>
        </div>
        <nav aria-label="Footer">
          <h3>Explore</h3>
          <Link to="/">Home</Link>
          <Link to="/about">About us</Link>
          <Link to="/about#privacy">Privacy</Link>
        </nav>
        {(CONTACT_EMAIL || SOCIALS.length > 0) && (
          <nav aria-label="Contact">
            <h3>Connect</h3>
            {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>}
            {SOCIALS.map((s) => <a key={s.name} href={s.url} target="_blank" rel="noreferrer">{s.name}</a>)}
          </nav>
        )}
        <small>© 2026 ScenePulse. All rights reserved.</small>
      </div>
    </footer>
  )
}

export function About() {
  return (
    <div className="sp">
      <header className="sp-header">
        <div className="sp-wrap sp-bar">
          <Logo />
          <Link to="/" className="sp-item">Home</Link>
        </div>
      </header>
      <main className="sp-wrap st-about">
        <h1>About ScenePulse</h1>
        <p>ScenePulse is an entertainment and culture publication covering music, movies, celebrity, lifestyle and internet culture from Nigeria, Africa and the world.</p>
        <h2>What we cover</h2>
        <p>We follow the artists, filmmakers, creators and moments that people are talking about, and the stories behind them.</p>
        {CONTACT_EMAIL && (
          <>
            <h2>Contact us</h2>
            <p>For story tips, corrections or partnerships, email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
          </>
        )}
        <h2 id="privacy">Privacy</h2>
        <p>If you subscribe, we store your email address to send you ScenePulse updates. We don’t sell it. You can ask us to delete it at any time.</p>
      </main>
      <Footer />
    </div>
  )
}
