"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, User, Settings, Shield, Bell, LogOut } from "lucide-react"
import { useRouter } from "next/navigation"

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    const isAuth = localStorage.getItem("rainbnb-auth")
    const userData = localStorage.getItem("rainbnb-user")

    if (!isAuth) {
      router.push("/login")
      return
    }

    if (userData) {
      setUser(JSON.parse(userData))
    }
  }, [router])

  const handleLogout = () => {
    localStorage.removeItem("rainbnb-auth")
    localStorage.removeItem("rainbnb-user")
    router.push("/login")
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white pb-20">
      {/* Header */}
      <div className="flex items-center gap-4 p-4 bg-slate-800/50 backdrop-blur-sm">
        <Button
          onClick={() => router.back()}
          size="sm"
          variant="outline"
          className="border-slate-600 text-slate-300 hover:bg-slate-700 bg-transparent"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h1 className="text-xl font-bold">Profile</h1>
      </div>

      <div className="p-4 space-y-6">
        {/* Profile Card */}
        <Card className="bg-gradient-to-br from-cyan-600 to-blue-600 border-0 shadow-xl">
          <CardContent className="p-6 text-center text-white">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-10 h-10" />
            </div>
            <h2 className="text-xl font-bold mb-2">{user.email}</h2>
            <Badge className="bg-white/20 text-white border-0">Premium Member</Badge>
          </CardContent>
        </Card>

        {/* User Info */}
        <Card className="bg-slate-800/80 border-slate-700 shadow-xl">
          <CardContent className="p-4 space-y-4">
            <h3 className="text-lg font-semibold text-white mb-4">Account Information</h3>

            <div className="flex items-center justify-between">
              <span className="text-slate-300">User ID</span>
              <Badge variant="secondary" className="bg-slate-700 text-white">
                {user.id}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-300">Rank</span>
              <Badge variant="secondary" className="bg-slate-700 text-white">
                {user.rank}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-300">Activation Date</span>
              <Badge variant="secondary" className="bg-slate-700 text-white text-xs">
                {user.activationDate}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-300">Referred By</span>
              <Badge variant="secondary" className="bg-slate-700 text-white">
                {user.referredBy}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Settings Options */}
        <div className="space-y-3">
          <Card className="bg-slate-800/80 border-slate-700 shadow-xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Settings className="w-5 h-5 text-slate-400" />
                <span className="text-white">Account Settings</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 border-slate-700 shadow-xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-slate-400" />
                <span className="text-white">Security</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 border-slate-700 shadow-xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-slate-400" />
                <span className="text-white">Notifications</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 border-slate-700 shadow-xl cursor-pointer" onClick={handleLogout}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <LogOut className="w-5 h-5 text-red-400" />
                <span className="text-red-400">Logout</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
