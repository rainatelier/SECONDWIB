import './LandingPage.css'
import PublicNavbar from '../../components/layout/PublicNavbar'
import Footer from '../../components/layout/Footer'
import Hero from '../../components/landing/Hero'
import BarangayMarquee from '../../components/landing/BarangayMarquee'
import HowItWorks from '../../components/landing/HowItWorks'
import WaysToHelp from '../../components/landing/WaysToHelp'
import Faq from '../../components/landing/Faq'
import Cta from '../../components/landing/Cta'

function LandingPage() {
  return (
    <div id="pub">
      <PublicNavbar />
      <Hero />
      <BarangayMarquee />
      <HowItWorks />
      <WaysToHelp />
      <Faq />
      <Cta />
      <Footer />
    </div>
  )
}

export default LandingPage