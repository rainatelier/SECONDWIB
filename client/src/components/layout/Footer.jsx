
import Logo from '../Logo'
import './Footer.css'

function Footer({ onAboutNavigate }) {
  const navigateAbout = (section) => {
    onAboutNavigate?.(section)
  }

  return (
    <footer className="footer">
      <div className="footer-top">
        <div className="footer-col footer-about">
          <div className="footer-brand">
            <b>
              SECOND <i>WAVE</i>
            </b>
          </div>
          <p>
            A post-disaster community recovery and response coordination
            system for Batangas City.
          </p>
        </div>

        <div className="footer-col">
          <h4>Explore</h4>
          <a href="#home">Home</a>
          <a href="#how">How it works</a>
          <a href="#ways">Ways to help</a>
          <a href="#faq">FAQ</a>
        </div>

        <div className="footer-col">
          <h4>About us</h4>
          <button type="button" onClick={() => navigateAbout('why')}>
            Why we exist
          </button>
          <button type="button" onClick={() => navigateAbout('what')}>
            What we do
          </button>
          <button type="button" onClick={() => navigateAbout('team')}>
            Who we are
          </button>
        </div>

        <div className="footer-col">
          <h4>Contact</h4>
          <span>Batangas City, Philippines</span>
          <span>+63 9785550100</span>
          <span>secondwave.batangas@gmail.com</span>
        </div>
      </div>

      <div className="footer-bottom">
        <span>
          © {new Date().getFullYear()} SECOND WAVE · BatStateU Alangilan
        </span>
        <span>
          Not an emergency alert or dispatch system. In an emergency, call 911.
        </span>
      </div>
    </footer>
  )
}

export default Footer
