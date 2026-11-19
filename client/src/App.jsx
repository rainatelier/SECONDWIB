import { Navigate, Route, Routes } from 'react-router-dom'
import LandingPage from './pages/public/LandingPage'
import RoleHome from './pages/RoleHome'
import PlaceholderPage from './pages/PlaceholderPage'
import ReportNeed from './pages/community/ReportNeed'
import MyReports from './pages/community/MyReports'
import OfferItems from './pages/volunteer/OfferItems'
import Dashboard from './pages/admin/Dashboard'
import NeedsList from './pages/admin/NeedsList'
import RecentOffer from './pages/admin/RecentOffer'
import Inventory from './pages/admin/Inventory'
import Users from './pages/admin/Users'
import ProtectedRoute from './routes/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'
import LoginModal from './components/auth/LoginModal'
import SignUpModal from './components/auth/SignUpModal'
import VerifyModal from './components/auth/VerifyModal'
import { NAV } from './config/navigation'
import { HOME_PATH } from './config/roles'

const KINDS = ['admin', 'volunteer', 'community']

const HOME_PAGES = {
  admin: <Dashboard />,
  volunteer: <RoleHome />,
  community: <RoleHome />,
}

const PAGES = {
  '/admin/needs': <NeedsList />,
  '/admin/offers': <RecentOffer />,
  '/admin/users': <Users />,
  '/volunteer/offer-items': <OfferItems />,
  '/community/report-need': <ReportNeed />,
  '/community/my-reports': <MyReports />,
}

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        {KINDS.map((kind) => (
          <Route
            key={kind}
            element={
              <ProtectedRoute kind={kind}>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            {NAV[kind].map((item) => (
              <Route
                key={item.to}
                path={item.to}
                element={
                  item.to === HOME_PATH[kind]
                    ? HOME_PAGES[kind]
                    : (PAGES[item.to] ?? <PlaceholderPage title={item.label} />)
                }
              />
            ))}
          </Route>
        ))}
        <Route
          element={
            <ProtectedRoute kind="admin">
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/admin/inventory" element={<Inventory />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <LoginModal />
      <SignUpModal />
      <VerifyModal />
    </>
  )
}

export default App