"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, TrendingUp, AlertTriangle, Info } from "lucide-react"
import { useRouter } from "next/navigation"

export default function NewsPage() {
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

  const newsData = [
    {
      id: 1,
      title: "New Pool Launch",
      description: "$500 Pool now available with 15% APY",
      time: "2 hours ago",
      type: "announcement",
      icon: TrendingUp,
      color: "from-green-500 to-emerald-500",
    },
    {
      id: 2,
      title: "System Maintenance",
      description: "Scheduled maintenance on Dec 1st, 2:00 AM UTC",
      time: "1 day ago",
      type: "maintenance",
      icon: AlertTriangle,
      color: "from-orange-500 to-red-500",
    },
    {
      id: 3,
      title: "Platform Update",
      description: "New features and improvements released",
      time: "3 days ago",
      type: "update",
      icon: Info,
      color: "from-blue-500 to-cyan-500",
    },
    {
      id: 4,
      title: "Referral Bonus",
      description: "Double referral rewards for this week",
      time: "1 week ago",
      type: "announcement",
      icon: TrendingUp,
      color: "from-purple-500 to-pink-500",
    },
  ]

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
        <h1 className="text-xl font-bold">News & Updates</h1>
      </div>

      <div className="p-4 space-y-4">
        {newsData.map((news) => {
          const IconComponent = news.icon
          return (
            <Card key={news.id} className="bg-slate-800/80 border-slate-700 shadow-xl overflow-hidden">
              <CardContent className="p-0">
                <div className={`bg-gradient-to-r ${news.color} p-4`}>
                  <div className="flex items-center gap-3 text-white">
                    <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold">{news.title}</h3>
                      <Badge className="bg-white/20 text-white border-0 text-xs mt-1">{news.type}</Badge>
                    </div>
                    {news.type === "announcement" && <div className="w-2 h-2 bg-red-500 rounded-full"></div>}
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-slate-300 mb-2">{news.description}</p>
                  <p className="text-slate-500 text-sm">{news.time}</p>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
