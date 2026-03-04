import { Routes, Route } from 'react-router-dom'
import { useEffect } from 'react'
import Layout from './components/layout/Layout'
import Dashboard from './pages/Dashboard'
import MeetingList from './pages/MeetingList'
import MeetingDetail from './pages/MeetingDetail'
import CreateMeeting from './pages/CreateMeeting'
import ExpertLibrary from './pages/ExpertLibrary'
import Settings from './pages/Settings'
import Login from './pages/Login'
import { useAuthStore } from './stores/authStore'

function App() {
  const { initialize, isAuthenticated } = useAuthStore()

  useEffect(() => {
    initialize()
  }, [initialize])

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="meetings" element={<MeetingList />} />
        <Route path="meetings/new" element={<CreateMeeting />} />
        <Route path="meetings/:meetingId" element={<MeetingDetail />} />
        <Route path="experts" />} />
        <Route path="settings" element={<Settings element={<ExpertLibrary />} />
      </Route>
    </Routes>
  )
}

export default App
