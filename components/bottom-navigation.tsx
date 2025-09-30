"use client"

import { useRouter, usePathname } from "next/navigation"
import { Home, DollarSign, Users, User, Bell } from "lucide-react"

export default function BottomNavigation() {
  const router = useRouter()
  const pathname = usePathname()

  const navItems = [
    { name: "Dashboard", icon: Home, path: "/dashboard" },
    { name: "Pools", icon: DollarSign, path: "/pools" },
    { name: "Referrals", icon: Users, path: "/referrals" },
    { name: "Profile", icon: User, path: "/profile" },
    { name: "News", icon: Bell, path: "/news" },
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-slate-800/95 backdrop-blur-sm border-t border-slate-700 z-50">
      <div className="flex items-center justify-around py-2">
        {navItems.map((item) => {
          const IconComponent = item.icon
          const isActive = pathname === item.path

          return (
            <button
              key={item.name}
              onClick={() => router.push(item.path)}
              className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${
                isActive ? "text-cyan-400" : "text-slate-400 hover:text-slate-300"
              }`}
            >
              <IconComponent className="w-5 h-5" />
              <span className="text-xs font-medium">{item.name}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
