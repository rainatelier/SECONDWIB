import PublicNavbar from './components/layout/PublicNavbar'

function App() {
  return (
    <>
      <PublicNavbar />
      <div style={{ padding: '60px' }}>
        <h1 className="display">
          Recovery doesn’t end when the <em>emergency</em> does
        </h1>
        <p className="lead">
          Second Wave is a Post-disaster Community Recovery and Resource
          Coordination System.
        </p>
        <button className="btn pill">Get Started →</button>
      </div>
    </>
  )
}

export default App