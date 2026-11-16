import PublicNavbar from './components/layout/PublicNavbar'
import Hero from './components/landing/Hero'
import BarangayMarquee from './components/landing/BarangayMarquee'
import HowItWorks from './components/landing/HowItWorks'
import WaysToHelp from './components/landing/WaysToHelp'
import Faq from './components/landing/Faq'

function App() {
  return (
    <>
      <PublicNavbar />
      <Hero />
      <BarangayMarquee />
      <HowItWorks />
      <WaysToHelp />
      <Faq />
    </>
  )
}

export default App