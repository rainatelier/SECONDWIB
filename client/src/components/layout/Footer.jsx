import Logo from '../Logo'
import './Footer.css'

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-top">
        <div className="footer-col footer-about">
          <div className="footer-brand">
            <Logo />
            <b>
              SECOND <i>WAVE</i>
            </b>
          </div>
          <p>
            report. rebuild. recover.
            <br />
            A post-disaster community recovery and response coordination system for Batangas City.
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
          <a href="#about">Why we exist?</a>
          <a href="#about">What we do?</a>
          <a href="#about">Who we are?</a>
        </div>

        <div className="footer-col">
          <h4>Contact</h4>
          <span>Batangas City, Philippines</span>
          <span>+63 9785550100</span>
          <span>secondwave.batangas@gmail.com</span>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} SECOND WAVE · BatStateU Alangilan</span>
        <span>Not an emergency alert or dispatch system. In an emergency, call 911.</span>
      </div>
    </footer>
  )
}

export default Footer