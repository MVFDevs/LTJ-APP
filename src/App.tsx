import { lazy, Suspense } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router'
import { Toaster } from 'sonner'
import { AppShell } from '@/components/layout/AppShell'
import { FullScreenLoader } from '@/components/layout/FullScreenLoader'
import { useAuth } from '@/lib/use-auth'
import { LoginPage } from '@/pages/LoginPage'

const HomePage = lazy(() => import('@/pages/HomePage').then((module) => ({ default: module.HomePage })))
const ReportsPage = lazy(() =>
  import('@/pages/ReportsPage').then((module) => ({ default: module.ReportsPage })),
)
const AlertsPage = lazy(() =>
  import('@/pages/AlertsPage').then((module) => ({ default: module.AlertsPage })),
)
const AuditPage = lazy(() =>
  import('@/pages/AuditPage').then((module) => ({ default: module.AuditPage })),
)
const NewReportPage = lazy(() =>
  import('@/pages/NewReportPage').then((module) => ({ default: module.NewReportPage })),
)
const EditReportPage = lazy(() =>
  import('@/pages/EditReportPage').then((module) => ({ default: module.EditReportPage })),
)
const PaymentsPage = lazy(() =>
  import('@/pages/PaymentsPage').then((module) => ({ default: module.PaymentsPage })),
)
const ManagementPage = lazy(() =>
  import('@/pages/ManagementPage').then((module) => ({ default: module.ManagementPage })),
)
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })),
)

function RequireAuth() {
  const { session, loading } = useAuth()

  if (loading) return <FullScreenLoader />
  if (!session) return <Navigate to="/login" replace />
  return <Outlet />
}

function LoginRoute() {
  const { session, loading } = useAuth()

  if (loading) return <FullScreenLoader />
  if (session) return <Navigate to="/" replace />
  return <LoginPage />
}

export default function App() {
  return (
    <>
      <Suspense fallback={<FullScreenLoader />}>
        <Routes>
          <Route path="/login" element={<LoginRoute />} />
          <Route element={<RequireAuth />}>
            <Route element={<AppShell />}>
              <Route index element={<HomePage />} />
              <Route path="alertas" element={<AlertsPage />} />
              <Route path="auditoria" element={<AuditPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="reports/nuevo" element={<NewReportPage />} />
              <Route path="reports/:id/editar" element={<EditReportPage />} />
              <Route path="pagos" element={<PaymentsPage />} />
              <Route path="gestion" element={<ManagementPage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      <Toaster theme="dark" position="top-center" />
    </>
  )
}
