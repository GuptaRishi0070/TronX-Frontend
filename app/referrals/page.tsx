"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Users, DollarSign, TrendingUp, Copy } from "lucide-react"
import { useRouter } from "next/navigation"

export default function ReferralsPage() {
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

  const referralData = [
    { id: "1297078", name: "John Doe", joined: "2 days ago", earnings: "$24", status: "Active" },
    { id: "1298123", name: "Jane Smith", joined: "5 days ago", earnings: "$18", status: "Active" },
    { id: "1299456", name: "Mike Johnson", joined: "1 week ago", earnings: "$32", status: "Active" },
    { id: "1300789", name: "Sarah Wilson", joined: "2 weeks ago", earnings: "$45", status: "Active" },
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
        <h1 className="text-xl font-bold">My Referrals</h1>
      </div>

      <div className="p-4 space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-br from-blue-600 to-cyan-600 border-0 shadow-xl">
            <CardContent className="p-4 text-center text-white">
              <Users className="w-8 h-8 mx-auto mb-2" />
              <div className="text-2xl font-bold">1000</div>
              <div className="text-blue-100 text-sm">Total Referrals</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-600 to-emerald-600 border-0 shadow-xl">
            <CardContent className="p-4 text-center text-white">
              <DollarSign className="w-8 h-8 mx-auto mb-2" />
              <div className="text-2xl font-bold">$2,450</div>
              <div className="text-green-100 text-sm">Total Earnings</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-600 to-pink-600 border-0 shadow-xl">
            <CardContent className="p-4 text-center text-white">
              <TrendingUp className="w-8 h-8 mx-auto mb-2" />
              <div className="text-2xl font-bold">15%</div>
              <div className="text-purple-100 text-sm">Commission Rate</div>
            </CardContent>
          </Card>
        </div>

        {/* Referral Link */}
        <Card className="bg-slate-800/80 border-slate-700 shadow-xl">
          <CardContent className="p-4">
            <h3 className="text-lg font-semibold mb-3 text-white">Your Referral Link</h3>
            <div className="flex items-center gap-3">
              <div className="flex-1 bg-blue-600 text-white p-3 rounded-lg font-mono text-sm">
                https://rainbnb.live/dashboard?ref=1330986
              </div>
              <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white">
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Recent Referrals */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">Recent Referrals</h3>
          {referralData.map((referral) => (
            <Card key={referral.id} className="bg-slate-800/80 border-slate-700 shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-white">{referral.name}</div>
                    <div className="text-sm text-slate-400">ID: {referral.id}</div>
                    <div className="text-xs text-slate-500">{referral.joined}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-green-400 font-semibold">{referral.earnings}</div>
                    <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-xs">
                      {referral.status}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
