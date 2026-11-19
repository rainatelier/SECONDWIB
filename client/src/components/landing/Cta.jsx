import { useAuth } from '../../hooks/useAuth'
import './Cta.css'

function Cta() {
  const { user, openLogin, openSignup } = useAuth()

  return (
    <section className="cta">
      <h2>Every need seen. Every donation traced.</h2>
      <p>Join the second wave of recovery.</p>

      {!user && (
        <div className="cta-buttons">
          <button className="btn pill cta-signup" onClick={openSignup}>
            Sign Up
          </button>
          <button className="btn pill cta-login" onClick={openLogin}>
            Log in
          </button>
        </div>
      )}
    </section>
  )
}

export default Cta