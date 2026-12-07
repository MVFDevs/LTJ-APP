import { Outlet } from 'react-router'
import { IdleLogout } from '@/components/IdleLogout'
import { OutboxSync } from '@/components/OutboxSync'
import { BottomNav } from './BottomNav'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'

export function AppShell() {
  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <OutboxSync />
      <IdleLogout />
      <Sidebar />
      <div className="flex min-h-dvh flex-col">
        <TopBar />
        <main className="flex-1 px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-10">
          <div className="mx-auto w-full max-w-[1200px]">
            <Outlet />
          </div>
        </main>
        <BottomNav />
      </div>
    </div>
  )
}
