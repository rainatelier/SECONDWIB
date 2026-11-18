import { useJoin } from '../../hooks/useJoin'
import './Hero.css'

function makeWave(amp, height) {
  const points = []
  for (let x = 0; x <= 3072; x += 6) {
    const y = amp - amp * Math.cos((2 * Math.PI * (x - 96)) / 384)
    points.push(`${x} ${y.toFixed(1)}`)
  }
  return `M${points.join(' L')} L3076 ${height} L0 ${height} Z`
}

const PINK_WAVE = makeWave(46, 102)
const RED_WAVE = makeWave(30, 64)

function Hero() {
  const { start } = useJoin()
  return (
    <section className="hero" id="home">
      <div>
        <h1>
          Recovery doesn’t
          <br />
          end when the
          <br />
          <em>emergency</em> does
        </h1>
        <p>
          Second Wave is a Post-disaster Community Recovery and Resource
          Coordination System.
        </p>
        <button className="btn pill" onClick={start}>
          Get Started →
        </button>
      </div>

      <div className="hero-mark">
        <svg
          viewBox="28 90 296 158"
          role="img"
          aria-label="Second Wave logo mark"
        >
          <path
            d="M42 230C75 230 82 178 112 178C142 178 150 230 170 232"
            fill="none"
            stroke="#F2A5A1"
            strokeWidth="23"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M168 232C205 232 222 150 238 105C254 150 272 232 308 230"
            fill="none"
            stroke="#D92B2B"
            strokeWidth="23"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            className="hero-dot"
            cx="237"
            cy="197"
            r="13"
            fill="#3A0A0E"
          />
        </svg>
      </div>

      <div className="hero-waves" aria-hidden="true">
        <svg viewBox="0 0 3076 102" preserveAspectRatio="none">
          <path d={PINK_WAVE} fill="#F2A5A1" />
        </svg>
        <svg viewBox="0 0 3076 64" preserveAspectRatio="none">
          <path d={RED_WAVE} fill="#D92B2B" />
        </svg>
      </div>
    </section>
  )
}

export default Hero