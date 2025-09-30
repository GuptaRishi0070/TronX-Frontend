"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import {
  Copy,
  Users,
  TrendingUp,
  DollarSign,
  Activity,
  Bell,
  Share2,
  ExternalLink,
  ArrowUp,
  Wallet,
} from "lucide-react"
import { useRouter } from "next/navigation"
import BottomNavigation from "@/components/bottom-navigation"
import { TronWalletConnect } from "@/components/tron-wallet-connect"

export default function DashboardPage() {
  const [currentPool, setCurrentPool] = useState(1)
  const [showUpdateDialog, setShowUpdateDialog] = useState(false)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [selectedPool, setSelectedPool] = useState<number | null>(null)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    const isAuth = localStorage.getItem("rainbnb-auth")
    const tronAddr =
      typeof window !== "undefined" && (window as any).tronWeb?.defaultAddress?.base58
        ? (window as any).tronWeb.defaultAddress.base58
        : null

    const userData = localStorage.getItem("rainbnb-user")

    if (!isAuth && !tronAddr) {
      router.push("/")
      return
    }

    if (userData) {
      setUser(JSON.parse(userData))
    } else {
      setUser({
        id: "1330986",
        rank: "$Pool-1",
        activationDate: "2024-11-06 06:54:38",
        referredBy: "1297078",
      })
    }
  }, [router])

  const handleLogout = () => {
    localStorage.removeItem("rainbnb-auth")
    localStorage.removeItem("rainbnb-user")
    router.push("/")
  }

  const handlePoolClick = (poolNumber: number) => {
    if (poolNumber === 1) {
      setSelectedPool(poolNumber)
      setShowHistoryModal(true)
    } else if (poolNumber >= 2) {
      setSelectedPool(poolNumber)
      setShowUpdateDialog(true)
    }
  }

  const nextPool = () => {
    setCurrentPool((prev) => (prev < 10 ? prev + 1 : 1))
  }

  const prevPool = () => {
    setCurrentPool((prev) => (prev > 1 ? prev - 1 : 10))
  }

  const poolData = [
    {
      id: 1,
      amount: "$2",
      name: "Pool-1",
      color: "from-blue-500 to-cyan-500",
      active: true,
      legs: [
        { level: "L1", team: 2, earning: "$4" },
        { level: "L2", team: 4, earning: "$8" },
        { level: "L3", team: 8, earning: "$16" },
      ],
      totalDonation: "$28",
      nextUpgrade: "$20",
      withdraw: "$8",
    },
    {
      id: 2,
      amount: "$20",
      name: "Pool-2",
      color: "from-purple-500 to-pink-500",
      active: false,
      legs: [
        { level: "L1", team: 2, earning: "$40" },
        { level: "L2", team: 4, earning: "$80" },
        { level: "L3", team: 8, earning: "$160" },
      ],
      totalDonation: "$280",
      nextUpgrade: "$80",
      withdraw: "$200",
    },
    {
      id: 3,
      amount: "$80",
      name: "Pool-3",
      color: "from-green-500 to-emerald-500",
      active: false,
      legs: [
        { level: "L1", team: 2, earning: "$160" },
        { level: "L2", team: 4, earning: "$320" },
        { level: "L3", team: 8, earning: "$640" },
      ],
      totalDonation: "$1120",
      nextUpgrade: "$120",
      withdraw: "$1000",
    },
    {
      id: 4,
      amount: "$120",
      name: "Pool-4",
      color: "from-orange-500 to-red-500",
      active: false,
      legs: [
        { level: "L1", team: 2, earning: "$240" },
        { level: "L2", team: 4, earning: "$480" },
        { level: "L3", team: 8, earning: "$960" },
      ],
      totalDonation: "$1680",
      nextUpgrade: "$680",
      withdraw: "$1000",
    },
    {
      id: 5,
      amount: "$680",
      name: "Pool-5",
      color: "from-yellow-500 to-orange-500",
      active: false,
      legs: [
        { level: "L1", team: 2, earning: "$1360" },
        { level: "L2", team: 4, earning: "$2720" },
        { level: "L3", team: 8, earning: "$5440" },
      ],
      totalDonation: "$9520",
      nextUpgrade: "$1520",
      withdraw: "$8000",
    },
    {
      id: 6,
      amount: "$1520",
      name: "Pool-6",
      color: "from-red-500 to-pink-500",
      active: false,
      legs: [
        { level: "L1", team: 2, earning: "$3040" },
        { level: "L2", team: 4, earning: "$6080" },
        { level: "L3", team: 8, earning: "$12160" },
      ],
      totalDonation: "$21280",
      nextUpgrade: "$6280",
      withdraw: "$15000",
    },
    {
      id: 7,
      amount: "$6280",
      name: "Pool-7",
      color: "from-purple-500 to-violet-500",
      active: false,
      legs: [
        { level: "L1", team: 2, earning: "$12560" },
        { level: "L2", team: 4, earning: "$25120" },
        { level: "L3", team: 8, earning: "$50240" },
      ],
      totalDonation: "$87920",
      nextUpgrade: "$17920",
      withdraw: "$70000",
    },
    {
      id: 8,
      amount: "$17920",
      name: "Pool-8",
      color: "from-teal-500 to-cyan-500",
      active: false,
      legs: [
        { level: "L1", team: 2, earning: "$35840" },
        { level: "L2", team: 4, earning: "$71680" },
        { level: "L3", team: 8, earning: "$143360" },
      ],
      totalDonation: "$250880",
      nextUpgrade: "$25880",
      withdraw: "$225000",
    },
    {
      id: 9,
      amount: "$25880",
      name: "Pool-9",
      color: "from-blue-500 to-purple-500",
      active: false,
      legs: [
        { level: "L1", team: 2, earning: "$51760" },
        { level: "L2", team: 4, earning: "$103520" },
        { level: "L3", team: 8, earning: "$207040" },
      ],
      totalDonation: "$362320",
      nextUpgrade: "$62320",
      withdraw: "$300000",
    },
    {
      id: 10,
      amount: "$62320",
      name: "Pool-10",
      color: "from-slate-600 to-slate-800",
      active: false,
      legs: [
        { level: "L1", team: 2, earning: "$124640" },
        { level: "L2", team: 4, earning: "$249280" },
        { level: "L3", team: 8, earning: "$498560" },
      ],
      totalDonation: "$872480",
      nextUpgrade: "Max Pool",
      withdraw: "$750000",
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
      <div className="bg-slate-800/50 backdrop-blur-sm">
        {/* <div className="container-safe flex justify-between items-center py-4"> */}
        <div className="container-safe flex flex-wrap items-center justify-between gap-2 md:flex-nowrap py-4">

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">RB</span>
            </div>
            <span className="text-cyan-400 font-semibold">RainBNB</span>
          </div>
          <div className="flex items-center gap-3">
            <TronWalletConnect />
            <Button
              onClick={handleLogout}
              variant="outline"
              className="border-red-500 text-red-400 hover:bg-red-500 hover:text-white px-4 py-2 rounded-full bg-transparent"
            >
              Logout
            </Button>
          </div>
        </div>
      </div>

      <div className="container-safe py-4 space-y-6">
        {/* Wallet Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-br from-purple-600 to-pink-600 border-0 shadow-xl">
            <CardContent className="p-4">
              <div className="text-white">
                <div className="text-2xl font-bold">$ 0.00</div>
                <div className="text-purple-100 text-sm">Total Deposit</div>
                <Button size="sm" className="mt-2 bg-white/20 hover:bg-white/30 text-white border-0">
                  Deposit
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-pink-500 to-rose-500 border-0 shadow-xl">
            <CardContent className="p-4">
              <div className="text-white">
                <div className="text-2xl font-bold">$ 28.00</div>
                <div className="text-pink-100 text-sm">Pool Earning</div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-cyan-500 to-blue-500 border-0 shadow-xl">
            <CardContent className="p-4">
              <div className="text-white">
                <div className="text-2xl font-bold">$ 240.00</div>
                <div className="text-cyan-100 text-sm">Income Wallet</div>
                <Button size="sm" className="mt-2 bg-white/20 hover:bg-white/30 text-white border-0">
                  Withdraw
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Social Icons */}
        <div className="flex justify-center gap-3 flex-wrap">
          {[
            {
              name: "Telegram",
              icon: () => (
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C5.374 0 0 5.373 0 12s5.374 12 12 12 12-5.373 12-12S18.626 0 12 0zm5.568 8.16c-.169 1.858-.896 6.728-.896 6.728-.896 6.728-1.292 8.323-1.292 8.323-.302 1.39-1.207 1.627-2.07 1.016l-3.337-2.606-1.605-1.544c-.896-.85-.302-1.39.603-2.07l6.728-6.728c.603-.603.402-1.207-.302-.603l-8.323 5.568c-1.39.603-1.39 1.39 0 1.858l3.337 1.207 8.323-5.568c1.207-.603 2.07.302 1.39 1.39z" />
                </svg>
              ),
              color: "bg-blue-500 hover:bg-blue-600",
              url: "#",
            },
            {
              name: "Facebook",
              icon: () => (
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              ),
              color: "bg-blue-600 hover:bg-blue-700",
              url: "#",
            },
            {
              name: "WhatsApp",
              icon: () => (
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.89 3.386" />
                </svg>
              ),
              color: "bg-green-500 hover:bg-green-600",
              url: "#",
            },
            {
              name: "Twitter",
              icon: () => (
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
                </svg>
              ),
              color: "bg-sky-500 hover:bg-sky-600",
              url: "#",
            },
            {
              name: "Instagram",
              icon: () => (
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.668-.07 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6-1.79-6-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              ),
              color: "bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600",
              url: "#",
            },
            {
              name: "YouTube",
              icon: () => (
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              ),
              color: "bg-red-500 hover:bg-red-600",
              url: "#",
            },
          ].map((social, index) => {
            const IconComponent = social.icon
            return (
              <button
                key={index}
                className={`w-16 h-16 ${social.color} rounded-full flex items-center justify-center text-white shadow-lg hover:scale-110 transition-all duration-200 hover:shadow-xl`}
              >
                <IconComponent />
              </button>
            )
          })}
        </div>

        {/* Status Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card className="bg-slate-800/80 border-slate-700 shadow-xl">
            <CardContent className="p-4 text-center">
              <div className="text-green-400 font-bold text-lg">Ai Active</div>
              <div className="text-2xl font-bold text-white">$1000</div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 border-slate-700 shadow-xl">
            <CardContent className="p-4 text-center">
              <div className="text-blue-400 font-bold text-lg">My Referral</div>
              <div className="text-2xl font-bold text-white">1000</div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 border-slate-700 shadow-xl">
            <CardContent className="p-4 text-center">
              <div className="text-purple-400 font-bold text-lg">Ai Income</div>
              <div className="text-2xl font-bold text-white">$100</div>
            </CardContent>
          </Card>
        </div>

        {/* Wallet Address */}
        <Card className="bg-slate-800/80 border-slate-700 shadow-xl">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-slate-300 font-mono text-sm">0xb73C1a9...151EA5</span>
              <Button
                size="sm"
                variant="outline"
                className="border-slate-600 text-slate-300 hover:bg-slate-700 bg-transparent"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Wallet Fund */}
        <Card className="bg-slate-800/80 border-slate-700 shadow-xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <span className="text-blue-400 font-semibold">My Wallet Fund:</span>
              <div className="flex-1 bg-slate-700 rounded-full h-3">
                <div
                  className="bg-gradient-to-r from-cyan-500 to-blue-500 h-3 rounded-full"
                  style={{ width: "65%" }}
                ></div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* User Info */}
        <div className="space-y-3">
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
        </div>

        {/* Enhanced Pool Section */}
        <div className="space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent mb-2">
              🟢 Start Now – Just with $2!
            </h2>
            <p className="text-slate-300 text-sm">📊 Pool & Leg Structure</p>
          </div>

          {/* Pool Slider */}
          <div>
            {/* Mobile: horizontal scroll */}
            <div className="md:hidden overflow-hidden">     
            <div className="-mx-4 px-4 md:mx-0 md:px-0 overflow-x-auto scrollbar-hide snap-x-mandatory flex gap-4 md:hidden">
              {poolData.map((pool) => (
                <div
                  key={pool.id}
                  className="shrink-0 w-[250px] h-[180px] snap-start"
                  onClick={() => handlePoolClick(pool.id)}
                >
                  <Card className="h-full border-0 shadow-2xl">
                    <CardContent className="h-full p-4 bg-gradient-to-br from-cyan-600 to-blue-700 text-white rounded-xl relative overflow-hidden">
                      {pool.active && (
                        <div className="absolute top-2 right-2">
                          <Badge className="bg-green-500/20 text-green-300 border-green-500/30 text-xs">Active</Badge>
                        </div>
                      )}
                      <div className="text-3xl font-bold">{pool.amount}</div>
                      <div className="text-xs opacity-90 mb-2">{pool.name}</div>
                      <div className="space-y-1 text-xs opacity-90">
                        <div className="flex justify-between">
                          <span>Total</span>
                          <span className="font-semibold">{pool.totalDonation}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Withdraw</span>
                          <span className="font-semibold text-green-300">{pool.withdraw}</span>
                        </div>
                        {pool.nextUpgrade !== "Max Pool" && (
                          <div className="flex justify-between">
                            <span>Next</span>
                            <span className="font-semibold text-yellow-300">{pool.nextUpgrade}</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
            </div>

            {/* Desktop/Tablet: grid */}
            <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {poolData.map((pool) => (
                <Card
                  key={pool.id}
                  className="border-0 shadow-2xl cursor-pointer"
                  onClick={() => handlePoolClick(pool.id)}
                >
                  <CardContent className="p-5 bg-gradient-to-br from-cyan-600 to-blue-700 text-white rounded-xl h-[180px] relative overflow-hidden">
                    {pool.active && (
                      <div className="absolute top-2 right-2">
                        <Badge className="bg-green-500/20 text-green-300 border-green-500/30 text-xs">Active</Badge>
                      </div>
                    )}
                    <div className="text-3xl font-bold">{pool.amount}</div>
                    <div className="text-xs opacity-90 mb-2">{pool.name}</div>
                    <div className="grid grid-cols-3 gap-2 text-xs opacity-90">
                      <div>
                        <div className="opacity-75">Total</div>
                        <div className="font-semibold">{pool.totalDonation}</div>
                      </div>
                      <div>
                        <div className="opacity-75">Withdraw</div>
                        <div className="font-semibold text-green-300">{pool.withdraw}</div>
                      </div>
                      <div>
                        <div className="opacity-75">Next</div>
                        <div className="font-semibold text-yellow-300">
                          {pool.nextUpgrade === "Max Pool" ? "-" : pool.nextUpgrade}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>

        {/* Enhanced Referral Link Section */}
        <div className="space-y-4">
          <Card className="bg-slate-800/80 border-slate-700 shadow-xl overflow-hidden">
            <CardContent className="p-0">
              <div className="bg-blue-600 p-4 rounded-lg mt-4 mx-4 md:mx-6">
                <div className="flex items-center justify-between">
                  <span className="text-white font-mono text-sm">https://rainbnb.live/dashboard?ref=1330986</span>
                  <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white ml-2">
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <div className="p-4">
                <Button className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white">
                  <Share2 className="w-4 h-4 mr-2" />
                  Share Link
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced News Update Section */}
        <Card className="bg-gradient-to-br from-green-500 via-blue-600 to-purple-600 border-0 shadow-xl overflow-hidden">
          <CardContent className="p-0">
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center">
                    <Bell className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">News Update</h3>
                </div>
                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
              </div>

              <div className="space-y-4">
                <div className="bg-white/10 rounded-lg p-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-white">New Pool Launch</h4>
                    <Badge className="bg-green-500/20 text-green-300 border-green-500/30 text-xs">announcement</Badge>
                  </div>
                  <p className="text-white/80 text-sm mb-2">$500 Pool now available with 15% APY</p>
                  <p className="text-white/60 text-xs">2 hours ago</p>
                </div>

                <div className="bg-white/10 rounded-lg p-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-white">System Maintenance</h4>
                    <Badge className="bg-orange-500/20 text-orange-300 border-orange-500/30 text-xs">maintenance</Badge>
                  </div>
                  <p className="text-white/80 text-sm mb-2">Scheduled maintenance on Dec 1st, 2:00 AM UTC</p>
                  <p className="text-white/60 text-xs">1 day ago</p>
                </div>

                <Button
                  className="w-full bg-white/20 hover:bg-white/30 text-white border-0 backdrop-blur-sm"
                  onClick={() => router.push("/news")}
                >
                  View All Updates
                  <ExternalLink className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Navigation */}
      <BottomNavigation />

      {/* Enhanced Update Dialog */}
      <Dialog open={showUpdateDialog} onOpenChange={setShowUpdateDialog}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <ArrowUp className="w-5 h-5 text-cyan-400" />
              Pool Upgrade Required
            </DialogTitle>
            <DialogDescription className="text-slate-300">
              {selectedPool && `Upgrade to ${poolData[selectedPool - 1]?.name} (${poolData[selectedPool - 1]?.amount})`}
            </DialogDescription>
          </DialogHeader>

          {selectedPool && (
            <div className="space-y-4 mt-4">
              <Card className="bg-slate-700/50 border-slate-600">
                <CardContent className="p-4">
                  <div className="text-center mb-4">
                    <div className="text-2xl font-bold text-cyan-400 mb-1">{poolData[selectedPool - 1]?.amount}</div>
                    <div className="text-sm text-slate-300">{poolData[selectedPool - 1]?.name}</div>
                  </div>

                  <div className="space-y-3">
                    <div className="text-sm">
                      <div className="font-semibold text-white mb-2">Leg Structure:</div>
                      {poolData[selectedPool - 1]?.legs.map((leg, idx) => (
                        <div key={idx} className="flex justify-between text-xs text-slate-300">
                          <span>
                            {leg.level}: {leg.team} team
                          </span>
                          <span className="text-green-400">{leg.earning}</span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-slate-600 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Total Donation:</span>
                        <span className="text-white font-semibold">{poolData[selectedPool - 1]?.totalDonation}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Withdraw Amount:</span>
                        <span className="text-green-400 font-semibold">{poolData[selectedPool - 1]?.withdraw}</span>
                      </div>
                      {poolData[selectedPool - 1]?.nextUpgrade !== "Max Pool" && (
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-400">Next Pool:</span>
                          <span className="text-yellow-400 font-semibold">
                            {poolData[selectedPool - 1]?.nextUpgrade}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="flex gap-3 mt-6">
            <Button
              onClick={() => setShowUpdateDialog(false)}
              className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700"
            >
              <Wallet className="w-4 h-4 mr-2" />
              Upgrade Pool
            </Button>
            <Button
              onClick={() => setShowUpdateDialog(false)}
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Pool History Modal */}
      <Dialog open={showHistoryModal} onOpenChange={setShowHistoryModal}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-cyan-400" />
              Pool-1 History
            </DialogTitle>
            <DialogDescription className="text-slate-300">
              Detailed statistics and activity for Pool-1
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <Card className="bg-slate-700/50 border-slate-600">
                <CardContent className="p-3 text-center">
                  <Users className="w-5 h-5 text-blue-400 mx-auto mb-1" />
                  <div className="text-lg font-bold text-white">156</div>
                  <div className="text-xs text-slate-400">Connected Users</div>
                </CardContent>
              </Card>

              <Card className="bg-slate-700/50 border-slate-600">
                <CardContent className="p-3 text-center">
                  <TrendingUp className="w-5 h-5 text-green-400 mx-auto mb-1" />
                  <div className="text-lg font-bold text-white">$312</div>
                  <div className="text-xs text-slate-400">Total Earnings</div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                Recent Activity
              </h4>

              <div className="space-y-2 max-h-40 overflow-y-auto">
                {[
                  { user: "User #1297078", action: "joined via referral", time: "2 hours ago", amount: "+$2" },
                  { user: "User #1298123", action: "completed cycle", time: "5 hours ago", amount: "+$4" },
                  { user: "User #1299456", action: "joined via referral", time: "1 day ago", amount: "+$2" },
                  { user: "User #1300789", action: "completed cycle", time: "2 days ago", amount: "+$4" },
                ].map((activity, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-slate-700/30 rounded-lg">
                    <div className="flex-1">
                      <div className="text-sm text-white">{activity.user}</div>
                      <div className="text-xs text-slate-400">
                        {activity.action} • {activity.time}
                      </div>
                    </div>
                    <div className="text-sm font-semibold text-green-400">{activity.amount}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-600">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Pool Status:</span>
                <Badge className="bg-green-500/20 text-green-400 border-green-500/30">Active</Badge>
              </div>
              <div className="flex items-center justify-between text-sm mt-2">
                <span className="text-slate-400">Next Payout:</span>
                <span className="text-white">In 6 hours</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <Button
              onClick={() => setShowHistoryModal(false)}
              className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
