"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, TrendingUp, Users } from "lucide-react"
import { useRouter } from "next/navigation"

export default function PoolsPage() {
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

  const poolData = [
    { id: 1, amount: "$2", name: "Pool-1", color: "from-blue-500 to-cyan-500", active: true, apy: "12%", members: 156 },
    {
      id: 2,
      amount: "$20",
      name: "Pool-2",
      color: "from-purple-500 to-pink-500",
      active: false,
      apy: "15%",
      members: 89,
    },
    {
      id: 3,
      amount: "$50",
      name: "Pool-3",
      color: "from-green-500 to-emerald-500",
      active: false,
      apy: "18%",
      members: 67,
    },
    {
      id: 4,
      amount: "$100",
      name: "Pool-4",
      color: "from-orange-500 to-red-500",
      active: false,
      apy: "20%",
      members: 45,
    },
    {
      id: 5,
      amount: "$200",
      name: "Pool-5",
      color: "from-indigo-500 to-purple-500",
      active: false,
      apy: "22%",
      members: 34,
    },
    {
      id: 6,
      amount: "$500",
      name: "Pool-6",
      color: "from-pink-500 to-rose-500",
      active: false,
      apy: "25%",
      members: 23,
    },
    {
      id: 7,
      amount: "$1000",
      name: "Pool-7",
      color: "from-yellow-500 to-orange-500",
      active: false,
      apy: "28%",
      members: 12,
    },
    {
      id: 8,
      amount: "$2000",
      name: "Pool-8",
      color: "from-teal-500 to-cyan-500",
      active: false,
      apy: "30%",
      members: 8,
    },
    {
      id: 9,
      amount: "$5000",
      name: "Pool-9",
      color: "from-violet-500 to-purple-500",
      active: false,
      apy: "32%",
      members: 5,
    },
    {
      id: 10,
      amount: "$10000",
      name: "Pool-10",
      color: "from-emerald-500 to-teal-500",
      active: false,
      apy: "35%",
      members: 3,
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
        <h1 className="text-xl font-bold">All Pools</h1>
      </div>

      <div className="p-4 space-y-4">
        {poolData.map((pool) => (
          <Card key={pool.id} className="bg-slate-800/80 border-slate-700 shadow-xl">
            <CardContent className="p-0">
              <div className={`bg-gradient-to-r ${pool.color} p-4 rounded-t-lg`}>
                <div className="flex items-center justify-between text-white">
                  <div>
                    <div className="text-3xl font-bold">{pool.amount}</div>
                    <div className="text-sm opacity-90">{pool.name}</div>
                  </div>
                  {pool.active && <Badge className="bg-white/20 text-white border-0">Active</Badge>}
                </div>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-green-400" />
                    <span className="text-sm text-slate-300">APY</span>
                  </div>
                  <span className="text-green-400 font-semibold">{pool.apy}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-400" />
                    <span className="text-sm text-slate-300">Members</span>
                  </div>
                  <span className="text-blue-400 font-semibold">{pool.members}</span>
                </div>
                <Button
                  className={`w-full ${pool.active ? "bg-green-600 hover:bg-green-700" : "bg-slate-600 hover:bg-slate-700"}`}
                  disabled={!pool.active}
                >
                  {pool.active ? "View Details" : "Upgrade Required"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
