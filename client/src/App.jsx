import { Navigate, Route, Routes } from 'react-router-dom'
import LandingPage from './pages/public/LandingPage'
import PlaceholderPage from './pages/PlaceholderPage'
import CommunityHome from './pages/community/CommunityHome'
import ReportNeed from './pages/community/ReportNeed'
import MyReports from './pages/community/MyReports'
import OfferGoods from './pages/community/OfferGoods'
import VolunteerHome from './pages/volunteer/VolunteerHome'
import OfferTabs from './pages/volunteer/OfferTabs'
import Dashboard from './pages/admin/Dashboard'
import MapTracker from './pages/admin/MapTracker'
import NeedsList from './pages/admin/NeedsList'
import RecentOffer from './pages/admin/RecentOffer'
import MoneyDonation from './pages/admin/MoneyDonation'
import Coordination from './pages/admin/Coordination'
import Announcement from './pages/admin/Announcement'
import Inventory from './pages/admin/Inventory'
import Users from './pages/admin/Users'
import Profile from './pages/Profile'
import ProtectedRoute from './routes/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'
import LoginModal from './components/auth/LoginModal'
import SignUpModal from './components/auth/SignUpModal'
import VerifyModal from './components/auth/VerifyModal'
import ForgotModal from './components/auth/ForgotModal'
import CommunityMap from './pages/community/CommunityMap'
import CommunityHelp from './pages/community/CommunityHelp'
import CommunityAnnouncements from './pages/community/CommunityAnnouncements'
import MyActivities from './pages/volunteer/MyActivities'
import Programs from './pages/community/Programs'
import Messages from './pages/admin/Messages'
import { NAV } from './config/navigation'
import { HOME_PATH } from './config/roles'

const KINDS = ['admin', 'volunteer', 'community']

const HOME_PAGES = {
  admin: <Dashboard />,
  volunteer: <VolunteerHome />,
  community: <CommunityHome />,
}

const PAGES = {
  '/admin/map': <MapTracker />,
  '/admin/needs': <NeedsList />,
  '/admin/offers': <RecentOffer />,
  '/admin/money': <MoneyDonation />,
  '/admin/coordination': <Coordination />,
  '/admin/announcements': <Announcement />,
  '/admin/users': <Users />,
  '/volunteer/offer-items': <OfferTabs />,
  '/community/report-need': <ReportNeed />,
  '/community/my-reports': <MyReports />,
  '/community/offer-goods': <OfferGoods />,
  '/volunteer/activities': <MyActivities />,
  '/community/programs': <Programs />,
  '/admin/messages': <Messages />,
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
        <Route
          element={
            <ProtectedRoute kind="volunteer">
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/volunteer/profile" element={<Profile />} />
        </Route>
        <Route
          element={
            <ProtectedRoute kind="community">
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/community/profile" element={<Profile />} />
          <Route path="/community/announcements" element={<CommunityAnnouncements />} />
          <Route path="/community/map" element={<CommunityMap />} />
          <Route path="/community/help" element={<CommunityHelp />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <LoginModal />
      <SignUpModal />
      <VerifyModal />
      <ForgotModal />
    </>
  )
}

export default App