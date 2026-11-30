
import { useState } from 'react'
import './LandingPage.css'
import PublicNavbar from '../../components/layout/PublicNavbar'
import Footer from '../../components/layout/Footer'
import Hero from '../../components/landing/Hero'
import BarangayMarquee from '../../components/landing/BarangayMarquee'
import HowItWorks from '../../components/landing/HowItWorks'
import WaysToHelp from '../../components/landing/WaysToHelp'
import Faq from '../../components/landing/Faq'
import Cta from '../../components/landing/Cta'
import AboutPortfolio from '../../components/landing/AboutPortfolio'

function LandingPage() {
  const [aboutOpen, setAboutOpen] = useState(false)
  const [aboutTarget, setAboutTarget] = useState('story')

  const openAbout = (section = 'story') => {
    setAboutTarget(section)
    setAboutOpen(true)
  }

  return (
    <div id="pub">
      <PublicNavbar onAboutClick={() => openAbout('story')} />

      <Hero />
      <BarangayMarquee />
      <HowItWorks />
      <WaysToHelp />
      <Faq />
      <Cta />

      <Footer onAboutNavigate={openAbout} />

      <AboutPortfolio
        open={aboutOpen}
        target={aboutTarget}
        onClose={() => setAboutOpen(false)}
      />
    </div>
  )
}

export default LandingPage
