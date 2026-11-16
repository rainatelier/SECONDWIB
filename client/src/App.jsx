import PublicNavbar from './components/layout/PublicNavbar'
import Hero from './components/landing/Hero'
import BarangayMarquee from './components/landing/BarangayMarquee'
import HowItWorks from './components/landing/HowItWorks'
import WaysToHelp from './components/landing/WaysToHelp'
import Faq from './components/landing/Faq'
import Cta from './components/landing/Cta'
import Footer from './components/layout/Footer'

function App() {
  return (
    <>
      <PublicNavbar />
      <Hero />
      <BarangayMarquee />
      <HowItWorks />
      <WaysToHelp />
      <Faq />
      <Cta />
      <Footer />
    </>
  )
}

export default App