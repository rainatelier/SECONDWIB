import { useState } from 'react'
import { BARANGAYS } from '../../data/barangays'
import './BarangayMarquee.css'

function BarangayMarquee() {
  const [paused, setPaused] = useState(false)

  return (
    <div
      className={paused ? 'marquee paused' : 'marquee'}
      aria-label="Barangays of Batangas City"
      title="Click to pause or resume"
      onClick={() => setPaused(!paused)}
    >
      <div className="marquee-track">
        {BARANGAYS.map((name) => (
          <span key={name}>● {name}</span>
        ))}
      </div>
    </div>
  )
}

export default BarangayMarquee