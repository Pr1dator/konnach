import { Suspense, lazy } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { Loading } from '@/components/ui/States'
import { useSession } from '@/lib/session'
import Landing from '@/pages/Landing'
import Login from '@/pages/Login'
import NotFound from '@/pages/NotFound'

// The app itself loads only after signing in, so the public page stays light.
const AppLayout = lazy(() => import('@/components/app/AppLayout'))
const Dashboard = lazy(() => import('@/pages/app/Dashboard'))
const Orders = lazy(() => import('@/pages/app/Orders'))
const OrderDetail = lazy(() => import('@/pages/app/OrderDetail'))
const Clients = lazy(() => import('@/pages/app/Clients'))
const ClientDetail = lazy(() => import('@/pages/app/ClientDetail'))
const ActivityLog = lazy(() => import('@/pages/app/ActivityLog'))
const Team = lazy(() => import('@/pages/app/Team'))

function Private() {
  const { user } = useSession()
  if (user === undefined) return <Loading />
  if (user === null) return <Navigate to="/connexion" replace />
  return (
    <Suspense fallback={<Loading />}>
      <AppLayout />
    </Suspense>
  )
}

/** The server refuses employees anyway; this only avoids showing them an error. */
function AdminOnly() {
  const { user } = useSession()
  return user?.role === 'admin' ? <Outlet /> : <Navigate to="/app" replace />
}

export default function App() {
  return (
    <Routes>
      <Route index element={<Landing />} />
      <Route path="connexion" element={<Login />} />
      <Route path="app" element={<Private />}>
        <Route index element={<Dashboard />} />
        <Route path="commandes" element={<Orders />} />
        <Route path="commandes/:id" element={<OrderDetail />} />
        <Route path="clients" element={<Clients />} />
        <Route path="clients/:id" element={<ClientDetail />} />
        <Route element={<AdminOnly />}>
          <Route path="journal" element={<ActivityLog />} />
          <Route path="equipe" element={<Team />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
