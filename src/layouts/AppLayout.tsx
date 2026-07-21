import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--background)]">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <TopBar />
        <motion.main
          key={collapsed ? 'collapsed' : 'expanded'}
          className="flex-1 overflow-y-auto"
        >
          <div className=" max-w-[1400px] mx-auto">
            <Outlet />
          </div>
        </motion.main>
      </div>
    </div>
  )
}
