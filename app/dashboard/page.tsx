"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import {
  Copy,
  DollarSign,
  Bell,
  ExternalLink,
  ArrowUp,
  Wallet,
  GitBranch,
} from "lucide-react"
// import BottomNavigation from "@/components/bottom-navigation"
import { TronWalletConnect } from "@/components/tron-wallet-connect"

// =======================
// Types & helpers
// =======================
// type ApiPool = {
//   id: number
//   amount: string
//   name: string
//   color: string
//   totalDonation: string
//   nextUpgrade: string
//   withdraw: string
//   joined?: boolean
//   // role?: string | null
//   // slotIndex?: number | null
//   // level?: string | null
//   // joinedAt?: string | null
//   instanceId?: string | null
//   poolLeaderWallet?: string | null // 👈 NEW
// }

// type Leg = { level: "L1" | "L2" | "L3"; team: number; earning: string }

// type UiPool = {
//   id: number
//   amount: string
//   name: string
//   color: string
//   active: boolean
//   legs: Leg[]
//   totalDonation: string
//   nextUpgrade: string
//   withdraw: string
//   instanceId?: string | null
//   poolLeaderWallet?: string | null // 👈 NEW
// }
type ApiPool = {
  id: number
  name: string
  color?: string
  amount: number | string
  totalDonation?: number | string
  nextUpgrade?: number | string | null
  withdraw?: number | string
  joined?: boolean
  instanceId?: string | null
  poolLeaderWallet?: string | null
  // new/ignored fields are fine (e.g. poolLeaderId)
  [k: string]: any
}

type Leg = { level: "L1" | "L2" | "L3"; team: number; earning: string }

type UiPool = {
  id: number
  name: string
  color: string
  amount: string               // display-ready (“$20”)
  totalDonation: string        // display-ready
  nextUpgrade: string          // “Max Pool” or “$80”
  withdraw: string             // display-ready
  active: boolean
  legs: Leg[]
  instanceId?: string | null
  poolLeaderWallet?: string | null
}

type HierarchySlot = { user: string; joinedAt: string } | null
type OldHierarchyRes = {
  role: string
  tier: number
  instanceId: string
  slotIndex: number
  level: string
  closed: boolean
  matrix: {
    tierMeta: { name: string; entry: number; nextUpgrade: number; withdraw: number; totalDonation: number }
    _id: string
    tier: number
    slots: HierarchySlot[]
    open: boolean
    createdAt: string
    updatedAt: string
    __v: number
  }
}
type DashboardIndexRes = {
  totalIncome: number
  CurrentPoolIncome?: number
  CurrentPoolName: string
  user_id: string
  username: string
  wallteraddress: string
  activation_date: string
  message?: string
  ref_link?: string 
}
// NEW tree node types (for your latest response)
type TreeNode = {
  slotIndex: number
  userId: string
  username: string
  joinedAt: string
  children: TreeNode[]
}
type NewHierarchyRes = {
  instanceId: string
  tier: number
  open: boolean
  createdAt: string
  hierarchy: TreeNode
}

/* Removed duplicate parseUSD, formatUSD, and buildLegs definitions to fix redeclaration error */

// const mapApiPoolToUi = (p: ApiPool): UiPool => ({
//   id: p.id,
//   amount: p.amount,
//   name: p.name,
//   color: p.color,
//   totalDonation: p.totalDonation,
//   nextUpgrade: p.nextUpgrade,
//   withdraw: p.withdraw,
//   active: Boolean(p.joined)??false,
//   legs: buildLegs(p.amount),
 
//   poolLeaderWallet: p.poolLeaderWallet ?? null, // 👈 map it
// })
const parseUSD = (s: string | number | null | undefined) => {
  if (s == null) return 0
  if (typeof s === "number") return Number.isFinite(s) ? s : 0
  const n = Number(String(s).replace(/[^0-9.-]/g, ""))
  return Number.isFinite(n) ? n : 0
}
const formatUSD = (n: number) => `$${n}`
// put this near your helpers (with parseUSD/formatUSD)
const toTronUSDT = (usd: number) => Math.round(usd * 1_000_000) // 6 decimals

const buildLegs = (amountIn: string | number): Leg[] => {
  const amt = parseUSD(amountIn)
  const teams = [2, 4, 8]
  return teams.map((t, i) => ({
    level: (`L${i + 1}`) as Leg["level"],
    team: t,
    earning: formatUSD(amt * t),
  }))
}

const mapApiPoolToUi = (p: ApiPool): UiPool => {
  const amt = parseUSD(p.amount)
  const total = parseUSD(p.totalDonation)
  const next = p.nextUpgrade == null ? null : parseUSD(p.nextUpgrade) // if backend omits it at max
  const wd   = parseUSD(p.withdraw)

  return {
    id: p.id,
    name: p.name,
    color: p.color ?? "from-cyan-600 to-blue-700",
    amount: formatUSD(amt),
    totalDonation: formatUSD(total),
    nextUpgrade: next === null ? "Max Pool" : formatUSD(next),
    withdraw: formatUSD(wd),
    active: !!p.joined,                    // gracefully false if missing
    legs: buildLegs(amt),
    instanceId: p.instanceId ?? null,      // << you weren’t mapping this
    poolLeaderWallet: p.poolLeaderWallet ?? null,
  }
}

// check slot presence after join
const isUserInMatrix = (matrix: any, uid?: string | null) =>
  Array.isArray(matrix?.slots) && !!uid && matrix.slots.some((s: any) => s?.user === uid)

// -----------------------
// SVG Binary Tree (0..3 levels -> 15 slots)
// -----------------------
function HierarchyTreeSVG({ root, you }: { root: TreeNode; you?: string | null }) {
  // Build a complete array of 15 slots from the nested tree using slotIndex values
  const slots: (TreeNode | null)[] = Array(15).fill(null)
  const fill = (node: TreeNode | null) => {
    if (!node) return
    if (node.slotIndex >= 0 && node.slotIndex < 15) slots[node.slotIndex] = node
    node.children?.forEach(fill)
  }
  fill(root)

  const W = 1000
  const H = 560
  const top = 60
  const bottom = 60
  const levels = 4
  const vGap = (H - top - bottom) / (levels - 1)

  // Compute x/y positions for each index in a full binary tree
  const pos: { x: number; y: number }[] = Array(15)
    .fill(null)
    .map((_, idx) => {
      // level for index in complete binary tree
      let lvl = 0
      let count = 1
      let start = 0
      while (start + count <= idx) {
        start += count
        count *= 2
        lvl++
      }
      const offsetInLevel = idx - start
      const nodes = 2 ** lvl
      const x = ((offsetInLevel + 1) * W) / (nodes + 1)
      const y = top + lvl * vGap
      return { x, y }
    })

  const nodeRadius = 18

  return (
    <div className="w-full">
      <div className="flex items-center gap-3 mb-3 text-xs text-slate-300">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-full bg-emerald-400/80" /> You
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-full bg-blue-400/80" /> Member
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-full bg-white/20" /> Empty
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-lg bg-slate-800/40 ring-1 ring-slate-700">
        {/* connectors */}
        {Array.from({ length: 7 }).map((_, i) => {
          const p = pos[i]
          const li = 2 * i + 1
          const ri = 2 * i + 2
          const lp = pos[li]
          const rp = pos[ri]
          const lEmpty = !slots[li]
          const rEmpty = !slots[ri]
          return (
            <g key={`edges-${i}`} strokeLinecap="round">
              {/* left */}
              <line
                x1={p.x}
                y1={p.y + nodeRadius}
                x2={lp.x}
                y2={lp.y - nodeRadius}
                stroke={lEmpty ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.35)"}
                strokeWidth={lEmpty ? 1 : 1.5}
                strokeDasharray={lEmpty ? "6 6" : "0"}
              />
              {/* right */}
              <line
                x1={p.x}
                y1={p.y + nodeRadius}
                x2={rp.x}
                y2={rp.y - nodeRadius}
                stroke={rEmpty ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.35)"}
                strokeWidth={rEmpty ? 1 : 1.5}
                strokeDasharray={rEmpty ? "6 6" : "0"}
              />
            </g>
          )
        })}

        {/* nodes */}
        {slots.map((n, i) => {
          const { x, y } = pos[i]
          const isYou = !!(n && you && n.userId === you)
          const fill = n ? (isYou ? "rgba(16,185,129,0.9)" : "rgba(59,130,246,0.9)") : "rgba(255,255,255,0.15)"
          const stroke = n ? (isYou ? "rgba(16,185,129,1)" : "rgba(147,197,253,0.8)") : "rgba(255,255,255,0.25)"
          return (
            <g key={`n-${i}`} transform={`translate(${x},${y})`}>
              <circle r={nodeRadius} fill={fill} stroke={stroke} strokeWidth={2} />
              <text
                y={4}
                textAnchor="middle"
                fontSize="11"
                fill="white"
                style={{ pointerEvents: "none" }}
              >
                {n ? (n.username?.length > 6 ? n.username.slice(0, 6) + "…" : n.username) : "-"}
              </text>
              <text
                y={nodeRadius + 16}
                textAnchor="middle"
                fontSize="10"
                fill="rgba(255,255,255,0.7)"
                style={{ pointerEvents: "none" }}
              >
                #{i}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

// =======================
// Page
// =======================
export default function DashboardPage() {
  const router = useRouter()
// === Referral ===
const [referralUrl, setReferralUrl] = useState<string>("")


const flash = (t: string) => {
  setBanner({ type: "success", text: t })
  setTimeout(() => setBanner(null), 2000)
}
const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
const [joinMessage, setJoinMessage] = useState<string | null>(null);
const [serverError, setServerError] = useState<string | null>(null);

  // Auth / user
  const [user, setUser] = useState<any>(null)
  const [token, setToken] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)

  // UI + pools
  const [currentPool, setCurrentPool] = useState(1)
  const [showUpdateDialog, setShowUpdateDialog] = useState(false)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [selectedPool, setSelectedPool] = useState<number | null>(null)
  const [poolData, setPoolData] = useState<UiPool[]>([])
  const [joinedPools, setJoinedPools] = useState<number[]>([])
  const [joinLoadingId, setJoinLoadingId] = useState<number | null>(null)
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const joinInFlightRef = useRef<Set<number>>(new Set())

  // Hierarchy modal state
  const [hierarchyOpen, setHierarchyOpen] = useState(false)
  const [hierarchyLoading, setHierarchyLoading] = useState(false)
  const [hierarchyError, setHierarchyError] = useState<string | null>(null)

  // keep both shapes; prefer new tree response when available
  const [hierarchyV2, setHierarchyV2] = useState<NewHierarchyRes | null>(null)
  const [hierarchyOld, setHierarchyOld] = useState<OldHierarchyRes | null>(null)
  const [hierarchyPoolName, setHierarchyPoolName] = useState<string>("")

  // avoid duplicate fetch in dev Strict Mode
  const poolsFetchedRef = useRef(false)

  // ===== Join Dialog State =====
  const [joinOpen, setJoinOpen] = useState(false)
  const [joinPool, setJoinPool] = useState<UiPool | null>(null)
  const [joinTxid, setJoinTxid] = useState("")
  const [joinUserWallet, setJoinUserWallet] = useState("")
  const [joinSubmitting, setJoinSubmitting] = useState(false)


  // NEW STATE (top of component)
const [joinLog, setJoinLog] = useState<string[]>([]);

const pushLog = (line: string) =>
  setJoinLog((prev) => [...prev, line].slice(-5)); // keep last 5 lines

// ===== ROI CALCULATOR STATE =====
const [roiOpen, setRoiOpen] = useState(false)
const [roiPool, setRoiPool] = useState<UiPool | null>(null)
const [roiForm, setRoiForm] = useState({ amount: "", months: "", withdraw: "" })
const [roiResult, setRoiResult] = useState<null | {
  initial: number
  months: number
  minRoi: number
  maxRoi: number
  afterWithdraw?: number
}>(null)

function compound(amount: number, months: number, rate: number) {
  return amount * Math.pow(1 + rate, months)
}
// ---- Dashboard counts (Total income, Current pool) ----
const [counts, setCounts] = useState<{ totalIncome: number; currentPoolIncome: number } | null>(null)
const countsFetchedRef = useRef(false)

// const fetchCounts = useCallback(async () => {
//   try {
//     const authToken = token || localStorage.getItem("rainbnb-token")
//     const headers: HeadersInit = { Accept: "application/json" }
//     if (authToken) headers.Authorization = `Bearer ${authToken}`

//     const res = await fetch("/api/dashboard/index", {
//       method: "GET",
//       headers,
//       cache: "no-store",
//     })

//     const json = await res.json().catch(() => ({} as any))
//     if (!res.ok) throw new Error(json?.message || `HTTP ${res.status}`)

//     // API sometimes returns "CurrentPoolIncome" (capital C) — handle both
//     const totalIncome = Number(json?.totalIncome ?? 0) || 0
//     const currentPoolIncome = Number(json?.CurrentPoolIncome ?? json?.currentPoolIncome ?? 0) || 0

//     setCounts({ totalIncome, currentPoolIncome })
//   } catch (err) {
//     console.error("counts fetch failed:", err)
//     // fall back to zeros so the UI still renders
//     setCounts({ totalIncome: 0, currentPoolIncome: 0 })
//   }
// }, [token])
const [walletData, setWalletData] = useState<{
  fund: number
  currentPoolIncome: number
  rank: string
  userId: string
  username: string
  wallet: string
  activationDate: string
}>({
  fund: 0,
  currentPoolIncome: 0,
  rank: "",
  userId: "",
  username: "",
  wallet: "",
  activationDate: "",
})
// useEffect(() => {
//   if (countsFetchedRef.current) return
//   countsFetchedRef.current = true
//   fetchCounts()
// }, [fetchCounts])
// const fetchDashboard = useCallback(async () => {
//   try {
//     const authToken = token || localStorage.getItem("rainbnb-token")
//     const headers: HeadersInit = { Accept: "application/json" }
//     if (authToken) headers.Authorization = `Bearer ${authToken}`

//     const res = await fetch("/api/dashboard/index", { method: "GET", headers, cache: "no-store" })
//     const json: DashboardIndexRes = await res.json()
//     setReferralUrl(json.ref_link ?? "")
//     if (!res.ok) throw new Error((json as any)?.message || `HTTP ${res.status}`)

//     const fund = Number(json.totalIncome ?? 0) || 0
//     const cpi = Number(json.CurrentPoolIncome ?? 0) || 0

//     // keep your existing "counts" if you still use those cards
//     setCounts({ totalIncome: fund, currentPoolIncome: cpi })

//     // fill the dialog data
//     setWalletData({
//       fund,
//       currentPoolIncome: cpi,
//       rank: json.CurrentPoolName || "",
//       userId: json.user_id || "",
//       username: json.username || "",
//       wallet: json.wallteraddress || "",
//       activationDate: json.activation_date || "",
      
//     })
//   } catch (err) {
//     console.error("dashboard fetch failed:", err)
//     setCounts({ totalIncome: 0, currentPoolIncome: 0 })
//     setWalletData({
//       fund: 0,
//       currentPoolIncome: 0,
//       rank: "",
//       userId: "",
//       username: "",
//       wallet: "",
//       activationDate: "",
//     })
//   }
// }, [token])
// type DashboardData = {
//   totalIncome: number;
//   CurrentPoolIncome: number;
//   CurrentPoolName: string;
//   user_id: string;
//   username: string;
//   wallteraddress: string; // note: server spells it this way
//   activation_date: string;
//   ref_link?: string;
//   ref?: string;
// };


type ReferralItem = {
  user_id?: number | string
  username?: string
  [k: string]: any
}

const getUsername = (r: ReferralItem) => String(r.username ?? r.user_id ?? "")

const [referralOpen, setReferralOpen] = useState(false)
const [referralLoading, setReferralLoading] = useState(false)
const [referralError, setReferralError] = useState<string | null>(null)
const [referralHistory, setReferralHistory] = useState<ReferralItem[]>([])
// near your other state
const [refCount, setRefCount] = useState<number>(0)

type DashboardData = {
  totalIncome: number;
  CurrentPoolIncome: number;
  CurrentPoolName: string;
  user_id: string;
  username: string;
  wallteraddress: string; // note: server spells it this way
  activation_date: string;
  ref_link?: string;
  ref?: string;
};

// type DashboardIndexRes = {
//   status: boolean;
//   code: number;
//   message: string;
//   data?: DashboardData;
// };
type DashboardIndexRes = {
  status: boolean;
  code: number;
  message: string;
  data?: DashboardData;
};
const fetchReferralHistory = useCallback(async () => {
  setReferralLoading(true)
  setReferralError(null)

  try {
    const authToken = token || localStorage.getItem("rainbnb-token")
    if (!authToken) throw new Error("Please login to view referral history.")

    const res = await fetch("/api/user/history", {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      cache: "no-store",
    })

    const json = await res.json().catch(() => ({} as any))

    if (!res.ok) throw new Error(json?.message || `HTTP ${res.status}`)
    if (json?.status !== true || json?.code !== 200) {
      throw new Error(json?.message || "Failed to fetch referral history.")
    }

    const arr = Array.isArray(json?.data) ? (json.data as ReferralItem[]) : []
    setReferralHistory(arr)
  } catch (e: any) {
    setReferralError(e?.message || "Could not load referral history.")
    setReferralHistory([])
  } finally {
    setReferralLoading(false)
  }
}, [token])

const fetchDashboard = useCallback(async () => {
  try {
    const authToken = token || localStorage.getItem("rainbnb-token");
    const headers: HeadersInit = { Accept: "application/json" };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    const res = await fetch("/api/dashboard/index", {
      method: "GET",
      headers,
      cache: "no-store",
    });

    const json: DashboardIndexRes = await res.json();

    if (!res.ok) throw new Error(json?.message || `HTTP ${res.status}`);
    if (!json.status || json.code !== 200) throw new Error(json?.message || "Request failed");

    const d = json.data ?? ({} as DashboardData);

    const fund = Number(d.totalIncome ?? 0) || 0;
    const cpi = Number(d.CurrentPoolIncome ?? 0) || 0;
    const rawRefCount = (d as any).ref_count ?? (d as any)["ref_count "] ?? 0;
    setRefCount(Number(rawRefCount) || 0);
    // referral URL (now inside data)
    setReferralUrl(d.ref_link ?? "");

    // keep your existing "counts" if you still use those cards
    setCounts({ totalIncome: fund, currentPoolIncome: cpi });

    // fill the dialog data
    setWalletData({
      fund,
      currentPoolIncome: cpi,
      rank: d.CurrentPoolName || "",
      userId: d.user_id || "",
      username: d.username || "",
      wallet: d.wallteraddress || "",
      activationDate: d.activation_date || "",
    });
  } catch (err) {
    console.error("dashboard fetch failed:", err);
    setCounts({ totalIncome: 0, currentPoolIncome: 0 });
    setWalletData({
      fund: 0,
      currentPoolIncome: 0,
      rank: "",
      userId: "",
      username: "",
      wallet: "",
      activationDate: "",
    });
    setReferralUrl("");
  }
}, [token]);

useEffect(() => {
  if (countsFetchedRef.current) return
  countsFetchedRef.current = true
  fetchDashboard()
}, [fetchDashboard])

const handleRoiSubmit = (e: React.FormEvent) => {
  e.preventDefault()
  const amt = Number(roiForm.amount) || 0
  const m = Math.min(12, Math.max(1, Number(roiForm.months) || 1))
  const w = Number(roiForm.withdraw) || 0

  const minRoi = compound(amt, m, 0.04)
  const maxRoi = compound(amt, m, 0.10)

  setRoiResult({
    initial: amt,
    months: m,
    minRoi,
    maxRoi,
    afterWithdraw: Math.max(0, minRoi - w),
  })
}

  // Auth boot
  useEffect(() => {
    const isAuth = localStorage.getItem("rainbnb-auth")
    const tronAddr =
      typeof window !== "undefined" && (window as any).tronWeb?.defaultAddress?.base58
        ? (window as any).tronWeb.defaultAddress.base58
        : null

    const userData = localStorage.getItem("rainbnb-user")
    const storedToken = localStorage.getItem("rainbnb-token")
    const storedUserId = localStorage.getItem("rainbnb-user-id")

    if (storedToken) setToken(storedToken)
    if (storedUserId) setUserId(storedUserId)

    if (!isAuth && !tronAddr) {
      router.push("/")
      return
    }

    if (userData) {
      const parsed = JSON.parse(userData)
      setUser(parsed)
      if (!storedUserId && (parsed?._id || parsed?.id)) {
        const uid = parsed?._id || parsed?.id
        setUserId(uid)
        localStorage.setItem("rainbnb-user-id", uid)
      }
    } else {
      setUser({
        id: "1330986",
        rank: "$Pool-1",
        activationDate: "2024-11-06 06:54:38",
        referredBy: "1297078",
      })
    }
  }, [router])

  // Fetch pools
  // const fetchPools = useCallback(async () => {
  //   try {
  //     const authToken = token || localStorage.getItem("rainbnb-token")
  //     const headers: HeadersInit = { Accept: "application/json" }
  //     if (authToken) headers.Authorization = `Bearer ${authToken}`

  //     const res = await fetch("/api/pools/me/list", { headers, method: "GET", cache: "no-store" })
  //     if (!res.ok) throw new Error(`HTTP ${res.status}`)
  //     const data = (await res.json()) as ApiPool[]
  //     if (!Array.isArray(data)) throw new Error("Unexpected response")

  //     const uiPools = data.map(mapApiPoolToUi)
  //     setPoolData(uiPools)
  //     setJoinedPools(uiPools.filter((p) => p.active).map((p) => p.id))
  //   } catch (e) {
  //     console.error("Pool fetch failed:", e)
  //     setBanner({ type: "error", text: "Could not load pools. Please try again." })
  //     setTimeout(() => setBanner(null), 3000)

  //     // minimal fallback so UI isn't empty
  //     setPoolData([
  //       mapApiPoolToUi({
  //         id: 1,
  //         amount: "$2",
  //         name: "Pool-1",
  //         color: "from-blue-500 to-cyan-500",
  //         totalDonation: "$28",
  //         nextUpgrade: "$20",
  //         withdraw: "$8",
  //         joined: false,
  //         instanceId: null,
  //         poolLeaderWallet: null,
  //       }),
  //     ])
  //   }
  // }, [token])


  const fetchPools = useCallback(async () => {
  try {
    const authToken = token || localStorage.getItem("rainbnb-token")
    const headers: HeadersInit = { Accept: "application/json" }
    if (authToken) headers.Authorization = `Bearer ${authToken}`

    const res = await fetch("/api/pools/me/list", { headers, method: "GET", cache: "no-store" })
    const payload = await res.json()

    // accept either an array or { data: array }
    const raw: unknown =
      Array.isArray(payload) ? payload :
      (Array.isArray(payload?.data) ? payload.data : null)

    if (!Array.isArray(raw)) throw new Error("Unexpected response")

    const ui = (raw as ApiPool[]).map(mapApiPoolToUi)

    setPoolData(ui)
    setJoinedPools(ui.filter((p) => p.active).map((p) => p.id))
  } catch (e) {
    console.error("Pool fetch failed:", e)
    setBanner({ type: "error", text: "Could not load pools. Please try again." })
    setTimeout(() => setBanner(null), 3000)

    // minimal fallback so UI isn't empty
    setPoolData([
      mapApiPoolToUi({
        id: 1,
        amount: 2,
        name: "Pool-1",
        color: "from-blue-500 to-cyan-500",
        totalDonation: 28,
        nextUpgrade: 20,
        withdraw: 8,
        joined: false,
        instanceId: null,
        poolLeaderWallet: null,
      }),
    ])
  }
}, [token])

const [walletOpen, setWalletOpen] = useState(false)
const [walletAddr, setWalletAddr] = useState<string | null>(null)

useEffect(() => {
  const addr =
    typeof window !== "undefined" && (window as any).tronWeb?.defaultAddress?.base58
      ? (window as any).tronWeb.defaultAddress.base58
      : null
  setWalletAddr(addr)
}, [])

  useEffect(() => {
    if (poolsFetchedRef.current) return
    poolsFetchedRef.current = true
    fetchPools()
  }, [fetchPools])

  // Handlers
  // const handleLogout = () => {
  //   console.log("logout called")
  //   localStorage.removeItem("rainbnb-auth")
  //   localStorage.removeItem("rainbnb-user")
  //   localStorage.removeItem("rainbnb-token")
  //   localStorage.removeItem("rainbnb-user-id")
  //   router.push("/")
  //   window.location.href = "/"
  //   console.log("logout fired")
  //   window.location.reload()  // to reset any wallet state
  // }

const handleLogout = () => {
  try {
    console.log("logout called")

    // 1) Clear local/session storage
    ;["rainbnb-auth", "rainbnb-user", "rainbnb-token", "rainbnb-user-id"]
      .forEach((k) => localStorage.removeItem(k))
    sessionStorage.clear?.()

    // 2) Clear any auth cookies (if you set any)
    document.cookie.split(";").forEach((c) => {
      const [name] = c.split("=")
      if (!name) return
      // expire cookie at root; add domain=... if you set one
      document.cookie = `${name.trim()}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`
    })

    // 3) Use ONE navigation API. In webviews, window.location.replace is most reliable.
    window.location.replace("/")

    // DO NOT call router.push + location.href + reload all together.
    // If you *must* hard-reload after landing, set a flag and reload there.
    // sessionStorage.setItem("justLoggedOut", "1")
  } catch (e) {
    console.error("logout error", e)
    // As a last resort, force a full reload to root:
    window.location.assign("/")
  }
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

  const nextPool = () => setCurrentPool((prev) => (prev < 10 ? prev + 1 : 1))
  const prevPool = () => setCurrentPool((prev) => (prev > 1 ? prev - 1 : 10))

  // --- Original immediate-join (kept if you still want it somewhere) ---
  const handleJoinPool = async (poolId: number) => {
    if (!token) {
      setBanner({ type: "error", text: "Please login first to join a pool." })
      return
    }
    if (joinInFlightRef.current.has(poolId) || joinLoadingId === poolId) return

    joinInFlightRef.current.add(poolId)
    setJoinLoadingId(poolId)
    setBanner(null)

    try {
      const res = await fetch(`/api/pools/${poolId}/join`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await res.json().catch(() => ({} as any))
      if (!res.ok || data?.status === false) throw new Error(data?.message || "Join failed")

      const didJoin = isUserInMatrix(data?.matrix, userId)
      if (!didJoin) throw new Error("Join not confirmed by server yet. Please try again.")

      setJoinedPools((prev) => (prev.includes(poolId) ? prev : [...prev, poolId]))

      const tm = data?.matrix?.tierMeta
      const instId: string | undefined = data?.matrix?._id
      if (tm || instId) {
        setPoolData((prev) =>
          prev.map((p) =>
            p.id === poolId
              ? {
                  ...p,
                  totalDonation: tm ? `$${tm.totalDonation}` : p.totalDonation,
                  withdraw: tm ? `$${tm.withdraw}` : p.withdraw,
                  nextUpgrade: tm ? `$${tm.nextUpgrade}` : p.nextUpgrade,
                  active: true,
                  instanceId: instId ?? p.instanceId,
                }
              : p
          )
        )
      }

      setBanner({ type: "success", text: data?.message || "Joined the pool successfully!" })
      await fetchPools()
    } catch (e: any) {
      setBanner({ type: "error", text: e?.message || "Could not join the pool." })
    } finally {
      joinInFlightRef.current.delete(poolId)
      setJoinLoadingId(null)
      setTimeout(() => setBanner(null), 3000)
    }
  }

  // --- New join flow via dialog with txid ---
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setBanner({ type: "success", text: "Copied to clipboard" })
      setTimeout(() => setBanner(null), 2000)
    } catch {
      setBanner({ type: "error", text: "Copy failed" })
      setTimeout(() => setBanner(null), 2000)
    }
  }
const handleCopyReferral = async () => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(referralUrl)
    } else {
      const ta = document.createElement("textarea")
      ta.value = referralUrl
      ta.style.position = "fixed"
      ta.style.opacity = "0"
      document.body.appendChild(ta)
      ta.focus()
      ta.select()
      document.execCommand("copy")
      document.body.removeChild(ta)
    }
    flash("Link copied!")
  } catch {
    setBanner({ type: "error", text: "Copy failed" })
    setTimeout(() => setBanner(null), 2000)
  }
}

const handleShareReferral = async () => {
  try {
    if (navigator.share) {
      await navigator.share({
        title: "Referral Link",
        text: "Join with my referral link:",
        url: referralUrl,
      })
      return
    }
    // Fallback: copy + open quick share targets
    await handleCopyReferral()
    const text = encodeURIComponent(`Join with my referral link: ${referralUrl}`)
    window.open(`https://twitter.com/intent/tweet?text=${text}`, "_blank")
    window.open(`https://wa.me/?text=${text}`, "_blank")
    flash("Copied & opened share options")
  } catch {
    /* user may cancel share sheet; do nothing */
  }
}

  const openJoinDialog = (pool: UiPool) => {
    setJoinPool(pool)
    setJoinTxid("")
    setJoinUserWallet("")
    setJoinOpen(true)
  }

  // const handleSubmitJoin = async () => {
  //   if (!token) {
  //     setBanner({ type: "error", text: "Please login first to join a pool." })
  //     return
  //   }
  //   if (!joinPool) return
  //   if (!joinTxid.trim()) {
  //     setBanner({ type: "error", text: "Please enter the transaction ID." })
  //     return
  //   }

  //   setJoinSubmitting(true)
  //   setBanner(null)

  //   try {
  //     const body: Record<string, any> = {
  //       txid: joinTxid.trim(),
  //     }

  //     // include poolLeaderWallet only if present/non-empty
  //     const leader = (joinPool.poolLeaderWallet || "").trim()
  //     //if (leader) body.poolLeaderWallet = leader

  //     // optional: include user's wallet if provided
  //     //if (joinUserWallet.trim()) body.userWallet = joinUserWallet.trim()

  //     const res = await fetch(`/api/pools/${joinPool.id}/join`, {
  //       method: "POST",
  //       headers: {
  //         "Content-Type": "application/json",
  //         Accept: "application/json",
  //         Authorization: `Bearer ${token}`,
  //       },
  //       body: JSON.stringify(body),
  //     })

  //     const data = await res.json().catch(() => ({} as any))
  //     if (!res.ok || data?.status === false) {
  //       throw new Error(data?.message || `Join failed (HTTP ${res.status})`)
  //     }

  //     // Optional matrix confirmation if provided by backend
  //     if (data?.matrix) {
  //       const didJoin = isUserInMatrix(data?.matrix, userId)
  //       if (!didJoin) {
  //         throw new Error("Join not confirmed by server yet. Please try again.")
  //       }
  //     }

  //     setBanner({ type: "success", text: data?.message || "Joined the pool successfully!" })
  //     setJoinOpen(false)

  //     // refresh list
  //     await fetchPools()
  //   } catch (e: any) {
  //     setBanner({ type: "error", text: e?.message || "Could not join the pool." })
  //   } finally {
  //     setJoinSubmitting(false)
  //     setTimeout(() => setBanner(null), 3000)
  //   }
  // }
// NEW: decide whether to call API directly or show dialogs


// const handleSubmitJoin = async () => {
//   if (!token) {
//     setBanner({ type: "error", text: "Please login first to join a pool." })
//     return
//   }
//   if (!joinPool) return
//   if (!joinTxid.trim()) {
//     setBanner({ type: "error", text: "Please enter the transaction ID." })
//     return
//   }

//   // ✅ must have leader wallet from the pool; no fixed fallback
//   const poolLeaderWallet = (joinPool.poolLeaderWallet || "TMptWX8VHtfCnD8fACnphf24fgUWGD1nzW").trim()
//   if (!poolLeaderWallet) {
//     setBanner({
//       type: "error",
//       text: "Pool leader wallet is missing. Please try again later.",
//     })
//     return
//   }

//   setJoinSubmitting(true)
//   setBanner(null)

//   try {
//     const txid = joinTxid.trim()
//     const poolUsd = parseUSD(joinPool.amount)
//     const expectedAmount = toTronUSDT(poolUsd) // USDT-TRC20 has 6 decimals

//     // 1) Verify payment first
//     const verifyRes = await fetch("/api/pools/verify/payment", {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         Accept: "application/json",
//         Authorization: `Bearer ${token}`,
//       },
//       body: JSON.stringify({
//         txid,
//         'expectedTo':'TLmrfjXANu7f14P4qg9PuL2Q6p8v3aj62r',//??poolLeaderWallet??'TJU6fSZKa5AgWtyknNd8CLVPD26mbY5zPT',   // 👈 use this key instead of expectedTo
//         expectedAmount:'999',    // 👈 in USDT-TRC20 smallest unit (6 decimals)
//         // userWallet: joinUserWallet.trim() || undefined, // (optional)
//       }),
//     })

//     const verifyJson = await verifyRes.json().catch(() => ({} as any))
//     const verified =
//       verifyRes.ok &&
//       (verifyJson?.verified === true ||
//         verifyJson?.status === true ||
//         verifyJson?.ok === true)

//     if (!verified) {
//       const reason =
//         verifyJson?.message ||
//         verifyJson?.error ||
//         `Verification failed (HTTP ${verifyRes.status})`
//       throw new Error(reason)
//     }

//     // 2) Only if verified, call join API
//     const joinBody: Record<string, any> = { txid }
//     // If you also want to send these along to join endpoint, uncomment:
//     // joinBody.poolLeaderWallet = poolLeaderWallet
//     // if (joinUserWallet.trim()) joinBody.userWallet = joinUserWallet.trim()

//     const joinRes = await fetch(`/api/pools/${joinPool.id}/join`, {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         Accept: "application/json",
//         Authorization: `Bearer ${token}`,
//       },
//       body: JSON.stringify(joinBody),
//     })

//     const joinData = await joinRes.json().catch(() => ({} as any))
//     if (!joinRes.ok || joinData?.status === false) {
//       throw new Error(joinData?.message || `Join failed (HTTP ${joinRes.status})`)
//     }

//     // Optional matrix check
//     if (joinData?.matrix) {
//       const didJoin = isUserInMatrix(joinData?.matrix, userId)
//       if (!didJoin) throw new Error("Join not confirmed by server yet. Please try again.")
//     }

//     setBanner({ type: "success", text: joinData?.message || "Joined the pool successfully!" })
//     setJoinOpen(false)
//     await fetchPools()
//   } catch (e: any) {
//     setBanner({ type: "error", text: e?.message || "Could not verify payment / join the pool." })
//   } finally {
//     setJoinSubmitting(false)
//     setTimeout(() => setBanner(null), 3000)
//   }
// }

// const handleSubmitJoin = async () => {
//   if (!token) {
//     setBanner({ type: "error", text: "Please login first to join a pool." })
//     return
//   }
//   if (!joinPool) return
//   if (!joinTxid.trim()) {
//     setBanner({ type: "error", text: "Please enter the transaction ID." })
//     return
//   }

//   // ✅ must have leader wallet from the pool; no fixed fallback
//   const poolLeaderWallet = (joinPool.poolLeaderWallet || "").trim()
//   if (!poolLeaderWallet) {
//     setBanner({
//       type: "error",
//       text: "Pool leader wallet is missing. Please try again later.",
//     })
//     return
//   }

//   setJoinSubmitting(true)
//   setBanner(null)

//     setJoinLog([])   

//   pushLog("Submitting your transaction for verification...")
//   try {
//     const txid = joinTxid.trim()

//     // parseUSD should return a number like 999 (NOT smallest units)
//     const poolUsd = parseUSD(joinPool.amount) // e.g. 999

//     // 1) Verify payment first
//     const verifyRes = await fetch("/api/pools/verify/payment", {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         Accept: "application/json",
//         Authorization: `Bearer ${token}`,
//       },
//       body: JSON.stringify({
//         txid,
//         expectedTo: 'TLmrfjXANu7f14P4qg9PuL2Q6p8v3aj62r',//poolLeaderWallet,      // 👈 use leader wallet you already have
//         expectedAmount: '999'//String(poolUsd),   // 👈 expected amount in normal USDT units (e.g. "999")
//         // userWallet: joinUserWallet.trim() || undefined, // (optional)
//       }),
//     })

//     const verifyJson = await verifyRes.json().catch(() => ({} as any))
//     const verified =
//       verifyRes.ok &&
//       (verifyJson?.verified === true ||
//         verifyJson?.status === true ||
//         verifyJson?.ok === true)

//     if (!verified) {
//       const reason =
//         verifyJson?.message ||
//         verifyJson?.error ||
//         `Verification failed (HTTP ${verifyRes.status})`
//       throw new Error(reason)
//     }

//     // Prefer the server's confirmed display amount ("999"),
//     // then expectedAmount, then the pool's configured USD.
//     const amountForJoin = String(
//       verifyJson?.data?.displayAmount ??
//       verifyJson?.data?.expectedAmount ??
//       poolUsd
//     )

//     // 2) Only if verified, call join API with the required payload
//     const joinBody = {
//       pool_id: String(joinPool.id), // e.g. "1"
//       txid,                         // e.g. "877bb11f..."
//       amount: amountForJoin,        // e.g. "999"
//     }

//     const joinRes = await fetch(`/api/pools/${joinPool.id}/join`, {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         Accept: "application/json",
//         Authorization: `Bearer ${token}`,
//       },
//       body: JSON.stringify(joinBody),
//     })

//     const joinData = await joinRes.json().catch(() => ({} as any))
//     if (!joinRes.ok || joinData?.status === false) {
//       throw new Error(joinData?.message || `Join failed (HTTP ${joinRes.status})`)
//     }

//     // Optional matrix check
//     if (joinData?.matrix) {
//       const didJoin = isUserInMatrix(joinData?.matrix, userId)
//       if (!didJoin) throw new Error("Join not confirmed by server yet. Please try again.")
//     }

//     setBanner({ type: "success", text: joinData?.message || "Joined the pool successfully!" })
//     setJoinOpen(false)
//     await fetchPools()
//   } catch (e: any) {
//     setBanner({ type: "error", text: e?.message || "Could not verify payment / join the pool." })
    
//   } finally {
//     setJoinSubmitting(false)
//     setTimeout(() => setBanner(null), 3000)
//   }
// }
const handleSubmitJoin = async () => {
  // reset messages
  setVerifyMessage(null);
  setJoinMessage(null);
  setServerError(null);

  if (!token) {
    const msg = "Please login first to join a pool."
    setServerError(msg); setBanner({ type: "error", text: msg }); return
  }
  if (!joinPool) return

  const txid = (joinTxid || "").trim()
  if (!txid) {
    const msg = "Please enter the transaction ID."
    setServerError(msg); setBanner({ type: "error", text: msg }); return
  }

  const poolLeaderWallet = (joinPool.poolLeaderWallet || "").trim()
  if (!poolLeaderWallet) {
    const msg = "Pool leader wallet is missing. Please try again later."
    setServerError(msg); setBanner({ type: "error", text: msg }); return
  }

  setJoinSubmitting(true)
  setBanner(null)

  try {
    const poolUsd = parseUSD(joinPool.amount)

    // 1) VERIFY
    const verifyRes = await fetch("/api/pools/verify/payment", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        txid,
        expectedTo: poolLeaderWallet,
        expectedAmount: String(poolUsd),
        // userWallet: joinUserWallet.trim() || undefined,
      }),
    })

    const verifyJson = await verifyRes.json().catch(() => ({} as any))
    const verified =
      verifyRes.ok &&
      (verifyJson?.verified === true ||
        verifyJson?.status === true ||
        verifyJson?.ok === true)

    // show verification message
    setVerifyMessage(verifyJson?.message ?? `HTTP ${verifyRes.status}`)

    if (!verified) {
      const reason =
        verifyJson?.message ||
        verifyJson?.error ||
        `Verification failed (HTTP ${verifyRes.status})`
      throw new Error(reason)
    }

    const amountForJoin = String(
      verifyJson?.data?.displayAmount ??
      verifyJson?.data?.expectedAmount ??
      poolUsd
    )

    // 2) JOIN
    const joinRes = await fetch(`/api/pools/${joinPool.id}/join`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        pool_id: String(joinPool.id),
        txid,
        amount: amountForJoin,
      }),
    })

    const joinData = await joinRes.json().catch(() => ({} as any))

    // show join message
    setJoinMessage(joinData?.message ?? `HTTP ${joinRes.status}`)

    if (!joinRes.ok || joinData?.status === false) {
      throw new Error(joinData?.message || `Join failed (HTTP ${joinRes.status})`)
    }

    // optional matrix check
    if (joinData?.matrix) {
      const didJoin = isUserInMatrix(joinData?.matrix, userId)
      if (!didJoin) throw new Error("Join not confirmed by server yet. Please try again.")
    }

    setBanner({ type: "success", text: joinData?.message || "Joined the pool successfully!" })
    setJoinOpen(false)
    await fetchPools()
  } catch (e: any) {
    const msg = e?.message || "Could not verify payment / join the pool."
    setServerError(msg)
    setBanner({ type: "error", text: msg })
  } finally {
    setJoinSubmitting(false)
    setTimeout(() => setBanner(null), 3000)
  }
}


const joinOrUpgrade = (pool: UiPool) => {
  const isJoined = pool.active || joinedPools.includes(pool.id)

  if (isJoined) return

  // First-ever join → NO dialog, call API directly
  if (!hasAnyJoined) {
    handleJoinPool(pool.id)          // your existing POST /api/pools/${poolId}/join
    return
  }

  // Already in some pool → upgrade flow (then Join dialog for txid)
  setSelectedPool(pool.id)
  setShowUpdateDialog(true)
}

  // ========= Hierarchy fetch (rewrite only) =========
  // const openHierarchy = async (pool: UiPool) => {
  //   if (!token) {
  //     setBanner({ type: "error", text: "Please login first." })
  //     return
  //   }
  //   if (!pool.instanceId) {
  //     setBanner({ type: "error", text: "Hierarchy not available yet for this pool." })
  //     return
  //   }

  //   setHierarchyOpen(true)
  //   setHierarchyLoading(true)
  //   setHierarchyError(null)
  //   setHierarchyV2(null)
  //   setHierarchyOld(null)
  //   setHierarchyPoolName(`${pool.name} (${pool.amount})`)

  //   try {
  //     const headers: HeadersInit = {
  //       Accept: "application/json",
  //       Authorization: `Bearer ${token}`,
  //     }

  //     const res = await fetch(`/api/pools/${pool.id}/hierarchy`, {
  //       headers,
  //       method: "GET",
  //       cache: "no-store",
  //     })
  //     if (!res.ok) throw new Error(`HTTP ${res.status}`)
  //     const json: any = await res.json()

  //     if (json?.hierarchy?.slotIndex !== undefined) {
  //       // NEW response
  //       setHierarchyV2(json as NewHierarchyRes)
  //     } else if (json?.matrix?._id) {
  //       // OLD response (fallback)
  //       setHierarchyOld(json as OldHierarchyRes)
  //     } else {
  //       throw new Error("Unexpected response")
  //     }
  //   } catch (e: any) {
  //     setHierarchyError(e?.message || "Could not load hierarchy.")
  //   } finally {
  //     setHierarchyLoading(false)
  //   }
  // }
const openHierarchy = async (pool: UiPool) => {
  if (!token) {
    setBanner({ type: "error", text: "Please login first." })
    return
  }
  if (!pool?.id) {
    setBanner({ type: "error", text: "Hierarchy not available yet for this pool." })
    return
  }

  setHierarchyOpen(true)
  setHierarchyLoading(true)
  setHierarchyError(null)
  setHierarchyV2(null)
  setHierarchyOld(null)
  setHierarchyPoolName(`${pool.name} (${pool.amount})`)

  try {
    const headers: HeadersInit = {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    }

    const res = await fetch(`/api/pools/${pool.id}/hierarchy`, {
      headers,
      method: "GET",
      cache: "no-store",
    })
    if (!res.ok) {
      // surface server message if available
      let msg = `HTTP ${res.status}`
      try {
        const errJson = await res.json()
        if (errJson?.message) msg = errJson.message
      } catch {}
      throw new Error(msg)
    }

    const raw = await res.json()
    const body = raw?.data ?? raw

    // Your API shape → build a TreeNode root (+ default slotIndex=0)
    if (body && (body.children !== undefined || body.username !== undefined)) {
      const root: TreeNode = {
        slotIndex: 0, // root node
        userId: String(body.userId ?? ""),
        username: String(body.username ?? ""),
        joinedAt: String(body.joinedAt ?? ""),
        children: Array.isArray(body.children)
          ? body.children.map((c: any, idx: number): TreeNode => ({
              // if backend doesn’t provide slotIndex, derive a stable one.
              // For direct children of root, indices are 1 (left) and 2 (right) in a full binary tree.
              slotIndex: typeof c.slotIndex === "number" ? c.slotIndex : (idx === 0 ? 1 : 2),
              userId: String(c.userId ?? ""),
              username: String(c.username ?? ""),
              joinedAt: String(c.joinedAt ?? ""),
              children: Array.isArray(c.children)
                ? c.children.map((gc: any, j: number): TreeNode => ({
                    slotIndex: typeof gc.slotIndex === "number" ? gc.slotIndex : (idx === 0 ? 3 + j : 5 + j), // placeholder calc
                    userId: String(gc.userId ?? ""),
                    username: String(gc.username ?? ""),
                    joinedAt: String(gc.joinedAt ?? ""),
                    children: Array.isArray(gc.children) ? gc.children : [],
                  }))
                : [],
            }))
          : [],
      }

      // Build a minimal NewHierarchyRes so your existing UI renders
      const v2: NewHierarchyRes = {
        instanceId: pool.instanceId ?? "",      // if you have it
        tier: Number(pool.name?.match(/\d+/)?.[0] ?? 1), // best-effort tier from "Pool-1"
        open: true,                              // unknown → assume true
        createdAt: root.joinedAt || new Date().toISOString(),
        hierarchy: root,
      }

      setHierarchyV2(v2)
    }
    // Fallbacks that match your earlier logic (in case server changes)
    else if (body?.hierarchy?.slotIndex !== undefined) {
      setHierarchyV2(body as NewHierarchyRes)
    } else if (body?.matrix?._id) {
      setHierarchyOld(body as OldHierarchyRes)
    } else {
      console.error("Unexpected hierarchy response:", raw)
      throw new Error("Unexpected response")
    }
  } catch (e: any) {
    setHierarchyError(e?.message || "Could not load hierarchy.")
  } finally {
    setHierarchyLoading(false)
  }
} 
  // Render
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  const poolsLoading = poolData.length === 0
  const hasAnyJoined =
  poolData.some(p => p.active) || joinedPools.length > 0

  // simple grid (old fallback)
  const HierarchyGrid = ({ slots }: { slots: HierarchySlot[] }) => {
    const you = userId
    return (
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: 15 }).map((_, i) => {
          const s = slots?.[i] || null
          const isYou = s && you && s.user === you
          return (
            <div
              key={i}
              className={`h-10 rounded-md flex items-center justify-center text-xs
                ${s ? (isYou ? "bg-emerald-600/30 ring-2 ring-emerald-400 text-emerald-100" : "bg-white/10 text-white")
                    : "bg-white/5 text-white/50"}`}
              title={s ? (isYou ? "You" : s.user) : "Empty"}
            >
              {s ? (isYou ? "You" : s.user.slice(-4)) : "-"}
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white pb-20">
      {/* Header */}
      <div className="bg-slate-800/50 backdrop-blur-sm">
        <div className="container-safe flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="flex items-center gap-3">
                   <img
        src="/logo.png"
        alt="Help2trade Logo"
        className="h-12 w-12 rounded-lg shadow-md"
      />
            <span className="text-cyan-400 font-semibold">Help2trade</span>
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-end ml-auto">
            <TronWalletConnect />
            <Button
              onClick={handleLogout}
              variant="outline"
              className="border-red-500 text-red-400 hover:bg-red-500 hover:text-white px-4 py-2 rounded-full bg-transparent whitespace-nowrap"
            >
              Logout
            </Button>
          </div>
        </div>
      </div>

      <div className="container-safe py-4 space-y-6">
        {/* Banner */}
        {banner && (
          <div
            className={`rounded-lg px-4 py-2 text-sm ${
              banner.type === "success" ? "bg-emerald-600/20 text-emerald-200" : "bg-red-600/20 text-red-200"
            }`}
          >
            {banner.text}
          </div>
        )}

        {/* Wallet Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-br from-purple-600 to-pink-600 border-0 shadow-xl">
            <CardContent className="p-4">
              <div className="text-white">
                <div className="text-2xl font-bold">$ 0.00</div>
                <div className="text-purple-100 text-sm">Total Deposit</div>
              </div>
            </CardContent>
          </Card>

          {/* <Card className="bg-gradient-to-br from-cyan-500 to-blue-500 border-0 shadow-xl">
            <CardContent className="p-4">
              <div className="text-white">
                <div className="text-2xl font-bold">$ 240.00</div>
                <div className="text-cyan-100 text-sm">Total income</div>
              </div>
            </CardContent>
          </Card> */}
<Card className="bg-gradient-to-br from-cyan-500 to-blue-500 border-0 shadow-xl">
  <CardContent className="p-4">
    <div className="text-white">
      <div className="text-2xl font-bold">
        {`$ ${((counts?.totalIncome ?? 0).toFixed(2))}`}
      </div>
      <div className="text-cyan-100 text-sm">Total income</div>
    </div>
  </CardContent>
</Card>

          

          <Card className="bg-gradient-to-br from-pink-500 to-rose-500 border-0 shadow-xl">
  <CardContent className="p-4">
    <div className="text-white">
      <div className="text-2xl font-bold">
        {`$ ${((counts?.currentPoolIncome ?? 0).toFixed(2))}`}
      </div>
      <div className="text-pink-100 text-sm">Current pool</div>
    </div>
  </CardContent>
</Card>

{/* <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"> */}
     <Card
  className="bg-gradient-to-br from-purple-600 to-pink-600 border-0 shadow-xl cursor-pointer"
  onClick={() => { setReferralOpen(true); fetchReferralHistory(); }}
  role="button"
  tabIndex={0}
  onKeyDown={(e) => {
    if (e.key === "Enter" || e.key === " ") { setReferralOpen(true); fetchReferralHistory(); }
  }}
>
  <CardContent className="p-4">
    <div className="text-white">
      <div className="text-2xl font-bold">{refCount}</div>
      <div className="text-purple-100 text-sm">Referral{refCount === 1 ? "" : "s"}</div>
    </div>
  </CardContent>
</Card>





        </div>

        {/* Pools */}
        <div className="space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent mb-2">
              🟢 Start Now – Just with $2 and Earn by pool - $1.4million USDT!
            </h2>
            <p className="text-slate-300 text-sm">📊 Pool & Leg Structure</p>
          </div>

          <div>Pool Slider</div>

          {/* Loading state */}
          {poolsLoading && <div className="text-slate-300">Loading pools…</div>}

          {poolData.length > 0 && (
            <>
              {/* Mobile slider */}
              <div className="md:hidden -mx-4">
                <div className="px-4 overflow-x-auto snap-x snap-mandatory flex gap-4 scrollbar-hide">
                  {poolData.map((pool) => {
                   const isJoined = pool.active || joinedPools.includes(pool.id)
                    const canShowHierarchy = 
                    isJoined && 
                    !!pool.id
                    return (
                      <div
                        key={pool.id}
                        onClick={() => handlePoolClick(pool.id)}
                        className="shrink-0 w-[calc(100vw-2rem)] snap-start"
                      >
                        <div className="relative h-[200px] p-5 rounded-2xl text-white bg-gradient-to-br from-cyan-600 to-blue-700">
                          {pool.active && (
                            <span className="absolute top-2 right-2 px-3 py-1 rounded-full text-xs font-medium bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/30 backdrop-blur">
                              Active
                            </span>
                          )}

                          <div className="text-3xl font-bold">{pool.amount}</div>
                          <div className="text-xs opacity-90 mb-2">{pool.name}</div>

                          <div className="grid grid-cols-3 gap-2 text-xs opacity-90">
                            <div>
                              <div className="text-white/70">Total</div>
                              <div className="font-semibold">{pool.totalDonation}</div>
                            </div>
                            <div>
                              <div className="text-white/70">Withdraw</div>
                              <div className="font-semibold text-emerald-200">{pool.withdraw}</div>
                            </div>
                            <div>
                              <div className="text-white/70">Next</div>
                              <div className="font-semibold text-amber-200">
                                {pool.nextUpgrade === "Max Pool" ? "-" : pool.nextUpgrade}
                              </div>
                            </div>
                          </div>

                          {/* Hierarchy */}
                          {canShowHierarchy && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                openHierarchy(pool)
                              }}
                              className="absolute bottom-3 left-3 px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20 flex items-center gap-1"
                            >
                              <GitBranch className="w-3.5 h-3.5" />
                              Hierarchy
                            </button>
                          )}
{/* Actions (mobile): ROI + Join */}
{/* <div className="absolute bottom-3 right-3 flex items-center gap-2">
  <button
    type="button"
    onClick={(e) => {
      e.stopPropagation()
      setRoiPool(pool)
      setRoiForm({ amount: parseUSD(pool.amount).toString(), months: "1", withdraw: "" })
      setRoiResult(null)
      setRoiOpen(true)
    }}
    className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20"
  >
    Calculate ROI
  </button>

  <button
    type="button"
    onClick={(e) => {
      e.stopPropagation()
      if (!isJoined) openJoinDialog(pool)
    }}
    disabled={isJoined || joinLoadingId === pool.id}
    className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20 disabled:opacity-60"
  >
    {joinLoadingId === pool.id ? "Joining..." : isJoined ? "Joined" : "Join"}
  </button>
</div> */}


{/* Actions (mobile): ROI + Join/Upgrade */}
<div className="absolute bottom-3 right-3 flex items-center gap-2">
  {/* <button
    type="button"
    onClick={(e) => {
      e.stopPropagation()
      setRoiPool(pool)
      setRoiForm({ amount: parseUSD(pool.amount).toString(), months: "1", withdraw: "" })
      setRoiResult(null)
      setRoiOpen(true)
    }}
    className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20"
  >
    Calculate ROI
  </button> */}

  {(() => {
    const isJoined = pool.active || joinedPools.includes(pool.id)
    const showAsUpgrade = !isJoined && hasAnyJoined
    const label = isJoined ? "Joined" : showAsUpgrade ? "Upgrade to Pool" : "Join"

    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          if (isJoined) return
          if (showAsUpgrade) {
            setSelectedPool(pool.id)
            setShowUpdateDialog(true)
          } else {
            openJoinDialog(pool)
          }
        }}
        disabled={isJoined || joinLoadingId === pool.id}
        className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20 disabled:opacity-60"
      >
        {joinLoadingId === pool.id ? "Joining..." : label}
      </button>
    )
  })()}
</div>


                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Desktop / Tablet grid */}
              <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {poolData.map((pool) => {
                  const isJoined = pool.active || joinedPools.includes(pool.id)
                  const canShowHierarchy = isJoined && !!pool.id
                  return (
                    <div
                      key={pool.id}
                      onClick={() => handlePoolClick(pool.id)}
                      className="relative h-[220px] p-5 rounded-2xl text-white bg-gradient-to-br from-cyan-600 to-blue-700 cursor-pointer"
                    >
                      {pool.active && (
                        <span className="absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-medium bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/30 backdrop-blur">
                          Active
                        </span>
                      )}

                      <div className="text-4xl font-extrabold leading-none">{pool.amount}</div>
                      <div className="mt-1 text-sm text-white/90">{pool.name}</div>

                      <div className="mt-6 grid grid-cols-3 gap-3 text-sm">
                        <div>
                          <div className="text-white/70">Total</div>
                          <div className="font-semibold">{pool.totalDonation}</div>
                        </div>
                        <div>
                          <div className="text-white/70">Withdraw</div>
                          <div className="font-semibold text-emerald-200">{pool.withdraw}</div>
                        </div>
                        <div>
                          <div className="text-white/70">Next</div>
                          <div className="font-semibold text-amber-200">
                            {pool.nextUpgrade === "Max Pool" ? "-" : pool.nextUpgrade}
                          </div>
                        </div>
                      </div>

                      {/* Hierarchy */}
                      {canShowHierarchy && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            openHierarchy(pool)
                          }}
                          className="absolute bottom-4 left-4 px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20 flex items-center gap-1"
                        >
                          <GitBranch className="w-3.5 h-3.5" />
                          Hierarchy
                        </button>
                      )}
{/* Actions (mobile): ROI + Join */}
{/* <div className="absolute bottom-3 right-3 flex items-center gap-2">
  <button
    type="button"
    onClick={(e) => {
      e.stopPropagation()
      setRoiPool(pool)
      setRoiForm({ amount: parseUSD(pool.amount).toString(), months: "1", withdraw: "" })
      setRoiResult(null)
      setRoiOpen(true)
    }}
    className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20"
  >
    Calculate ROI
  </button>

  <button
    type="button"
    onClick={(e) => {
      e.stopPropagation()
      if (!isJoined) openJoinDialog(pool)
    }}
    disabled={isJoined || joinLoadingId === pool.id}
    className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20 disabled:opacity-60"
  >
    {joinLoadingId === pool.id ? "Joining..." : isJoined ? "Joined" : "Join"}
  </button>
</div> */}

{/* Actions (desktop): ROI + Join/Upgrade */}
<div className="absolute bottom-4 right-4 flex items-center gap-2">
  {/* <button
    type="button"
    onClick={(e) => {
      e.stopPropagation()
      setRoiPool(pool)
      setRoiForm({ amount: parseUSD(pool.amount).toString(), months: "1", withdraw: "" })
      setRoiResult(null)
      setRoiOpen(true)
    }}
    className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20"
  >
    Calculate ROI
  </button> */}

  {(() => {
    const isJoined = pool.active || joinedPools.includes(pool.id)
    const showAsUpgrade = !isJoined && hasAnyJoined
    const label = isJoined ? "Joined" : showAsUpgrade ? "Upgrade to Pool" : "Join"

    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          if (isJoined) return
          if (showAsUpgrade) {
            setSelectedPool(pool.id)
            setShowUpdateDialog(true)
          } else {
            openJoinDialog(pool)
          }
        }}
        disabled={isJoined || joinLoadingId === pool.id}
        className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20 disabled:opacity-60"
      >
        {joinLoadingId === pool.id ? "Joining..." : label}
      </button>
    )
  })()}
</div>


                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>

        {/* Referral Link */}
        {/* Referral Link (exact UI + mobile responsive) */}
<div className="space-y-4">
  <Card className="bg-slate-900/70 border-slate-800 shadow-2xl rounded-2xl">
    <CardContent className="p-4 md:p-6">
      {/* Title */}
      <div className="flex items-center gap-3 mb-4">
        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center">
          {/* Share glyph */}
          <svg viewBox="0 0 24 24" className="h-5 w-5 text-white">
            <path
              fill="currentColor"
              d="M18 16a3 3 0 0 0-2.816 1.987L8.91 14.94a3 3 0 0 0 0-1.88l6.274-3.046A3 3 0 1 0 14 7a2.98 2.98 0 0 0 .184 1.03L7.91 11.08A3 3 0 1 0 9 13c0-.35-.06-.686-.17-1l6.444 3.14A3 3 0 1 0 18 16Z"
            />
          </svg>
        </div>
        <span className="text-slate-200 text-lg font-semibold">Referral Link</span>
      </div>

      {/* Link pill + Copy
      <div className="flex items-center gap-2">
        <div className="flex-1 bg-blue-600 rounded-lg px-3 py-2.5 sm:px-4 sm:py-3">
          <span className="text-white font-mono text-xs sm:text-sm truncate block">
            {referralUrl}
          </span>
        </div>
        <Button
          size="icon"
          className="h-10 w-10 rounded-lg bg-green-600 hover:bg-green-700 text-white shrink-0"
          onClick={handleCopyReferral}
          aria-label="Copy referral link"
          title="Copy"
        >
          <Copy className="w-4 h-4" />
        </Button>
      </div> */}
{/* Link pill + Copy button */}
<div className="flex items-center gap-2">
  <div className="flex-1 bg-blue-600 rounded-lg px-3 py-2.5 sm:px-4 sm:py-3 overflow-hidden">
    <span className="text-white font-mono text-xs sm:text-sm truncate block">
      {referralUrl}
    </span>
  </div>
  <Button
    size="icon"
    className="h-10 w-10 rounded-lg bg-green-600 hover:bg-green-700 text-white flex-shrink-0"
    onClick={handleCopyReferral}
    aria-label="Copy referral link"
    title="Copy"
  >
    <Copy className="w-4 h-4" />
  </Button>
</div>

      {/* Share row */}
      <div className="mt-3 flex items-center gap-2">
        <Button
          className="flex-1 h-11 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
          onClick={handleShareReferral}
        >
          <span className="inline-flex items-center">
            <svg viewBox="0 0 24 24" className="w-4 h-4 mr-2">
              <path
                fill="currentColor"
                d="M18 16a3 3 0 0 0-2.816 1.987L8.91 14.94a3 3 0 0 0 0-1.88l6.274-3.046A3 3 0 1 0 14 7a2.98 2.98 0 0 0 .184 1.03L7.91 11.08A3 3 0 1 0 9 13c0-.35-.06-.686-.17-1l6.444 3.14A3 3 0 1 0 18 16Z"
              />
            </svg>
            Share Link
          </span>
        </Button>

        <Button
          size="icon"
          variant="ghost"
          className="h-11 w-11 rounded-lg bg-white/10 hover:bg-white/15 text-white border border-white/15 shrink-0"
          onClick={() => window.open(referralUrl, "_blank")}
          aria-label="Open link"
          title="Open link"
        >
          <ExternalLink className="w-4 h-4" />
        </Button>
      </div>
    </CardContent>
  </Card>
</div>

 
{/* ROI + Wallet buttons (full-width row, bigger rectangle style) */}
<div className="flex items-center justify-between gap-4 my-6">
  <button
    type="button"
    onClick={() => {
      setRoiPool(null)
      setRoiForm({ amount: "", months: "1", withdraw: "" })
      setRoiResult(null)
      setRoiOpen(true)
    }}
    className="flex-1 px-5 py-3 rounded-lg text-base font-medium bg-gradient-to-r from-purple-500 to-pink-500 
               hover:from-purple-600 hover:to-pink-600 text-white shadow-md transition"
  >
    Calculate ROI
  </button>

<button
  type="button"
  onClick={() => setWalletOpen(true)}
  className="flex-1 px-5 py-3 rounded-lg text-base font-medium bg-gradient-to-r from-cyan-500 to-blue-600 
             hover:from-cyan-600 hover:to-blue-700 text-white shadow-md transition"
>
  Wallet
</button>

</div>

        {/* News Update */}
        <Card className="bg-gradient-to-br from-green-500 via-blue-600 to-purple-600 border-0 shadow-xl overflow-hidden">
          <CardContent className="p-0">
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center">
                    <Bell className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text:white">News Update</h3>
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
      {/* <BottomNavigation /> */}
<Dialog open={walletOpen} onOpenChange={setWalletOpen}>
  <DialogContent
    className="
      bg-slate-800 border-slate-700 text-white
      w-[calc(100vw-2rem)] max-w-sm sm:max-w-md mx-2 sm:mx-auto
      p-4 sm:p-6 rounded-2xl
      max-h-[85vh] overflow-hidden
    "
  >
    <DialogHeader className="space-y-1">
      <DialogTitle className="text-lg sm:text-xl font-bold">Wallet</DialogTitle>
      <DialogDescription className="text-slate-300 text-sm">
        Your connected wallet and account details
      </DialogDescription>
    </DialogHeader>

    {/* Scrollable body */}
    <div className="mt-3 space-y-4 overflow-y-auto pr-1 max-h-[60vh] sm:max-h-[62vh]">

      {/* Address row with copy */}
      <div className="bg-slate-900/60 border border-slate-700 rounded-xl px-3 py-2.5 flex items-center justify-between gap-3">
        <span className="text-emerald-300 font-mono text-xs sm:text-sm truncate" title={walletAddr || ""}>
          {walletAddr ? `${walletAddr.slice(0, 10)}...${walletAddr.slice(-6)}` : "Wallet not connected"}
        </span>
        <button
          onClick={() => walletAddr && copy(walletAddr)}
          className="shrink-0 inline-flex items-center justify-center h-10 w-10 rounded-lg bg-white/5 hover:bg-white/10 ring-1 ring-white/10"
          title="Copy"
          aria-label="Copy wallet address"
        >
          <Copy className="w-4 h-4" />
        </button>
      </div>

      {/* Wallet fund + progress */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-4">
        <div className="text-sm font-medium">
          My Wallet Fund:
          <span className="ml-1 opacity-90">${walletData.fund.toFixed(2)}</span>
        </div>
        <div className="mt-3 h-3 sm:h-4 bg-white/25 rounded-full overflow-hidden">
          <div
            className="h-full bg-cyan-300/90"
            style={{ width: `${Math.min(100, Math.max(0, Math.round(walletData.fund % 100)))}%` }}
          />
        </div>
      </div>

      {/* Info rows */}
      <div className="space-y-3">

        {/* User ID */}
        <div className="bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-200">
            <span className="inline-flex w-5 h-5 items-center justify-center rounded bg-white/10">👤</span>
            <span className="text-sm">User ID</span>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-slate-700 text-white/90 text-xs sm:text-sm break-all max-w-[55%] text-right">
            {walletData.userId || userId || "—"}
          </span>
        </div>

        {/* Rank (badge — removed stray '$') */}
        <div className="bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-200">
            <span className="inline-flex w-5 h-5 items-center justify-center rounded bg-white/10">🏆</span>
            <span className="text-sm">Rank</span>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-100 border border-amber-400/30 text-xs sm:text-sm">
            {walletData.rank || "—"}
          </span>
        </div>

        {/* Activation Date */}
        <div className="bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-200">
            <span className="inline-flex w-5 h-5 items-center justify-center rounded bg-white/10">📅</span>
            <span className="text-sm">Activation Date</span>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-slate-700 text-white/90 text-xs sm:text-sm">
            {walletData.activationDate
              ? new Date(walletData.activationDate).toLocaleString()
              : "—"}
          </span>
        </div>

        {/* Username (optional) */}
        <div className="bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-200">
            <span className="inline-flex w-5 h-5 items-center justify-center rounded bg-white/10">🧾</span>
            <span className="text-sm">Username</span>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-slate-700 text-white/90 text-xs sm:text-sm truncate max-w-[55%] text-right">
            {walletData.username || "—"}
          </span>
        </div>
      </div>
    </div>

    {/* Sticky footer action */}
    <div className="pt-4 sticky bottom-0 bg-slate-800 -mx-4 px-4 sm:static sm:bg-transparent sm:mx-0">
      <Button
        onClick={() => setWalletOpen(false)}
        className="w-full h-11 bg-white/15 hover:bg-white/25 rounded-xl"
      >
        Close
      </Button>
      {/* Safe-area padding for iOS */}
      <div className="pb-[env(safe-area-inset-bottom)]" />
    </div>
  </DialogContent>
</Dialog>


      {/* Upgrade Dialog */}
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

          {selectedPool && poolData[selectedPool - 1] && (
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
            {/* <Button
              onClick={() => setShowUpdateDialog(false)}
              className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700"
            >
              <Wallet className="w-4 h-4 mr-2" />
              Upgrade Pool
            </Button> */}

            <Button
  onClick={() => {
    if (!selectedPool) return
    const pool = poolData.find(p => p.id === selectedPool)
    if (!pool) return
    setShowUpdateDialog(false)
    openJoinDialog(pool)
  }}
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

      {/* Pool-1 History Modal */}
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

          {/* (unchanged demo content) */}
        </DialogContent>
      </Dialog>

{/* 👉 Referral History Modal (ADD HERE) */}
<Dialog open={referralOpen} onOpenChange={setReferralOpen}>
  <DialogContent
    className="
      bg-slate-800 border-slate-700 text-white
      w-[calc(100vw-2rem)] max-w-md rounded-2xl
      max-h-[80vh] overflow-y-auto
      sm:max-h-[85vh]
    "
  >
    <DialogHeader>
      <DialogTitle className="text-xl font-bold">Referral History</DialogTitle>
      <DialogDescription className="text-slate-300">
        People who joined using your referral.
      </DialogDescription>
    </DialogHeader>
<div className="mt-2 space-y-3 pr-1">
  {referralLoading && <div className="text-slate-300">Loading…</div>}

  {!referralLoading && referralError && (
    <div className="text-red-300 text-sm bg-red-500/10 border border-red-500/30 p-3 rounded-lg">
      {referralError}
    </div>
  )}

  {!referralLoading && !referralError && (() => {
    const rows = (referralHistory as ReferralItem[])
      .map(getUsername)
      .filter(Boolean)

    if (rows.length === 0) {
      return <div className="text-slate-300 text-sm">No referrals yet.</div>
    }

    return (
      <div className="space-y-2">
        {rows.map((name, i) => (
          <div
            key={`${name}-${i}`}
            className="bg-slate-900/60 border border-slate-700 rounded-xl px-4 py-3 text-white font-medium"
          >
            {i + 1}) {name}
          </div>
        ))}
      </div>
    )
  })()}
</div>


    <div className="mt-4">
      <Button onClick={() => setReferralOpen(false)} className="w-full bg-white/15 hover:bg-white/25">
        Close
      </Button>
    </div>
  </DialogContent>
</Dialog>
      {/* Hierarchy Modal */}
      <Dialog open={hierarchyOpen} onOpenChange={setHierarchyOpen}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-cyan-400" />
              {hierarchyPoolName || "Hierarchy"}
            </DialogTitle>
            <DialogDescription className="text-slate-300">
              {hierarchyLoading
                ? "Loading hierarchy…"
                : hierarchyError
                ? hierarchyError
                : hierarchyV2
                ? `Tier ${hierarchyV2.tier} • ${hierarchyV2.open ? "Open" : "Closed"}`
                : hierarchyOld
                ? `Tier ${hierarchyOld.matrix.tier} • ${hierarchyOld.matrix.open ? "Open" : "Closed"}`
                : "—"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {hierarchyLoading && <div className="text-slate-300">Please wait…</div>}

            {/* NEW tree view */}
            {!hierarchyLoading && hierarchyV2 && (
              <HierarchyTreeSVG root={hierarchyV2.hierarchy} you={userId} />
            )}

            {/* OLD fallback grid */}
            {!hierarchyLoading && !hierarchyV2 && hierarchyOld && (
              <HierarchyGrid slots={hierarchyOld.matrix.slots} />
            )}
          </div>

          <div className="flex gap-3 mt-6">
            <Button onClick={() => setHierarchyOpen(false)} className="flex-1 bg-white/15 hover:bg-white/25">
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
{/* ROI Calculator Dialog */}
<Dialog open={roiOpen} onOpenChange={setRoiOpen}>
  <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-md">
    <DialogHeader>
      <DialogTitle className="text-xl font-bold">
        Hell2Trade AI Calculator {roiPool ? `- ${roiPool.name}` : ""}
      </DialogTitle>
      <DialogDescription className="text-slate-300">
        Enter investment details to project ROI.
      </DialogDescription>
    </DialogHeader>

    <form onSubmit={handleRoiSubmit} className="space-y-4">
      <div>
        <label className="text-sm text-slate-300">Investment Amount (USDT)</label>
        <input
          type="number"
          value={roiForm.amount}
          onChange={(e) => setRoiForm({ ...roiForm, amount: e.target.value })}
          placeholder="Min: 20 USDT"
          className="w-full bg-slate-700/50 rounded px-3 py-2 text-white"
          required
        />
      </div>
      <div>
        <label className="text-sm text-slate-300">Duration (Months)</label>
        <input
          type="number"
          min={1}
          max={12}
          value={roiForm.months}
          onChange={(e) => setRoiForm({ ...roiForm, months: e.target.value })}
          placeholder="1–12"
          className="w-full bg-slate-700/50 rounded px-3 py-2 text-white"
        />
      </div>
      <div>
        <label className="text-sm text-slate-300">Withdrawal Amount (Optional)</label>
        <input
          type="number"
          value={roiForm.withdraw}
          onChange={(e) => setRoiForm({ ...roiForm, withdraw: e.target.value })}
          placeholder="Amount to withdraw"
          className="w-full bg-slate-700/50 rounded px-3 py-2 text-white"
        />
      </div>
      <Button type="submit" className="w-full bg-gradient-to-r from-blue-500 to-fuchsia-500">
        Calculate Returns
      </Button>
    </form>

    {roiResult && (
      <div className="mt-6 space-y-2 text-sm">
        <h3 className="font-semibold">AI Trading Projection</h3>
        <p>Initial Investment: <span className="font-semibold">{roiResult.initial} USDT</span></p>
        <p>Duration: <span className="font-semibold">{roiResult.months} months</span></p>
        <p className="text-emerald-300">Minimum ROI (4%): {roiResult.minRoi.toFixed(2)} USDT</p>
        <p className="text-emerald-300">Maximum ROI (10%): {roiResult.maxRoi.toFixed(2)} USDT</p>
        {roiForm.withdraw && (
          <p className="text-amber-300">After Withdrawal: {roiResult.afterWithdraw?.toFixed(2)} USDT</p>
        )}
        <p className="text-xs text-slate-400 mt-2">
          💡 Txn fee deducted in BNB, final display in USDT
        </p>
      </div>
    )}
  </DialogContent>
</Dialog>

      {/* Join Dialog (NEW) */}
      {/* Join Dialog (NEW) */}
<Dialog open={joinOpen} onOpenChange={setJoinOpen}>
  <DialogContent
    className="
      bg-slate-800 border-slate-700 text-white max-w-md
      /* mobile: take full screen */
      w-screen h-[100dvh] !max-w-[100vw] p-0 rounded-none my-0
      flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]
      /* desktop/tablet: fall back to normal card */
      sm:h-auto sm:w-full sm:!max-w-md sm:rounded-xl sm:my-8 sm:p-6
    "
  >
    <DialogHeader>
      <DialogTitle className="text-xl font-bold flex items-center gap-2">
        <Wallet className="w-5 h-5 text-cyan-400" />
        {joinPool ? `Join ${joinPool.name} (${joinPool.amount} USDT)` : "Join Pool"}
      </DialogTitle>
      <DialogDescription className="text-slate-300">
        Send the entry amount to the pool leader wallet, then paste your transaction ID below.
      </DialogDescription>
    </DialogHeader>

    {/* make the middle content scroll on mobile, keep spacing */}
    <div className="space-y-4 mt-2 flex-1 overflow-y-auto px-4 sm:px-0">
      {/* Pool Leader Wallet (copyable) */}
      <div className="space-y-2">
        <div className="text-xs text-slate-400">Pool Leader Wallet</div>
        <div className="flex items-center gap-2">
          <input
            readOnly
            value={joinPool?.poolLeaderWallet || "TXYQpV2w4HUBVvZQW3eGNKyXfzScysvRjH"}
            className="flex-1 bg-slate-700/60 border border-slate-600 rounded px-3 py-2 text-sm text-white/90 break-all"
          />
          {joinPool?.poolLeaderWallet ? (
            <Button
              type="button"
              onClick={() => copy(joinPool.poolLeaderWallet!)}
              className="bg-white/15 hover:bg-white/25"
              title="Copy"
            >
              <Copy className="w-4 h-4" />
            </Button>
          ) : null}
        </div>
        {!joinPool?.poolLeaderWallet && (
          <p className="text-xs text-amber-300">
            Leader wallet not provided by the server — it won’t be sent in the request.
          </p>
        )}
      </div>

      {/* Your Wallet (optional) */}
      <div className="space-y-2">
        <label className="text-xs text-slate-400">Your Wallet (optional)</label>
        <input
          value={joinUserWallet}
          onChange={(e) => setJoinUserWallet(e.target.value)}
          placeholder="e.g. TXYQ... (TRON)"
          className="w-full bg-slate-700/60 border border-slate-600 rounded px-3 py-2 text-sm text-white"
        />
      </div>

      {/* Transaction ID (required) */}
      <div className="space-y-2">
        <label className="text-xs text-slate-400">Transaction ID (required)</label>
        <input
          value={joinTxid}
          onChange={(e) => setJoinTxid(e.target.value)}
          placeholder="Paste your txid (hash) here"
          className="w-full bg-slate-700/60 border border-slate-600 rounded px-3 py-2 text-sm text-white break-all"
        />
        <p className="text-xs text-slate-400">
          {/* Example: 8c52d9c7c5e6c4a1e3b55e7f3a1f0e4e6d2f5c4a3e9b1a7d6f2c3e1a4b7d8f9c */}
        </p>
      </div>
    </div>
{/* server messages */}
<div className="mt-2 mx-4 sm:mx-0">
  <div className="bg-slate-700/50 border border-slate-600 rounded p-3 text-sm">
    {/* <div className="text-xs font-medium text-slate-300 mb-2">Server responses</div> */}

    {!verifyMessage && !joinMessage && !serverError ? (
      <p className="text-xs text-slate-400">Messages will appear here after you submit.</p>
    ) : (
      <div className="space-y-2">
        {verifyMessage && (
          <div className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-cyan-400 shrink-0" />
            <p className="text-slate-200 break-words">
              <span className="text-slate-400">Verification:</span> {verifyMessage}
            </p>
          </div>
        )}

        {joinMessage && (
          <div className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
            <p className="text-slate-200 break-words">
              <span className="text-slate-400">Join:</span> {joinMessage}
            </p>
          </div>
        )}

        {serverError && (
          <div className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-rose-400 shrink-0" />
            <p className="text-rose-200 break-words">
              <span className="text-rose-300">Error:</span> {serverError}
            </p>
          </div>
        )}
      </div>
    )}
  </div>
</div>

    {/* footer stays visible; adds padding on mobile, normal on desktop */}
    <div className="flex gap-3 mt-6 px-4 pb-4 sm:px-0 sm:pb-0">
      <Button
        onClick={handleSubmitJoin}
        disabled={joinSubmitting || !joinTxid.trim()}
        className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 disabled:opacity-60"
      >
        {joinSubmitting ? "Submitting..." : "Submit & Join"}
      </Button>
      <Button
        onClick={() => setJoinOpen(false)}
        variant="outline"
        className="border-slate-600 text-slate-300 hover:bg-slate-700"
      >
        Cancel
      </Button>
    </div>
  </DialogContent>
</Dialog>

    </div>
  )
}


// -----------------------
// "use client"

// import { useEffect, useRef, useState, useCallback } from "react"
// import { useRouter } from "next/navigation"
// import { Button } from "@/components/ui/button"
// import { Card, CardContent } from "@/components/ui/card"
// import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
// import { Badge } from "@/components/ui/badge"
// import {
//   Copy,
//   DollarSign,
//   Bell,
//   ExternalLink,
//   ArrowUp,
//   Wallet,
//   GitBranch,
// } from "lucide-react"
// // import BottomNavigation from "@/components/bottom-navigation"
// import { TronWalletConnect } from "@/components/tron-wallet-connect"

// type ApiPool = {
//   id: number
//   name: string
//   color?: string
//   amount: number | string
//   totalDonation?: number | string
//   nextUpgrade?: number | string | null
//   withdraw?: number | string
//   joined?: boolean
//   instanceId?: string | null
//   poolLeaderWallet?: string | null
//   // new/ignored fields are fine (e.g. poolLeaderId)
//   [k: string]: any
// }

// type Leg = { level: "L1" | "L2" | "L3"; team: number; earning: string }

// type UiPool = {
//   id: number
//   name: string
//   color: string
//   amount: string               // display-ready (“$20”)
//   totalDonation: string        // display-ready
//   nextUpgrade: string          // “Max Pool” or “$80”
//   withdraw: string             // display-ready
//   active: boolean
//   legs: Leg[]
//   instanceId?: string | null
//   poolLeaderWallet?: string | null
// }

// type HierarchySlot = { user: string; joinedAt: string } | null
// type OldHierarchyRes = {
//   role: string
//   tier: number
//   instanceId: string
//   slotIndex: number
//   level: string
//   closed: boolean
//   matrix: {
//     tierMeta: { name: string; entry: number; nextUpgrade: number; withdraw: number; totalDonation: number }
//     _id: string
//     tier: number
//     slots: HierarchySlot[]
//     open: boolean
//     createdAt: string
//     updatedAt: string
//     __v: number
//   }
// }
// type DashboardIndexRes = {
//   totalIncome: number
//   CurrentPoolIncome?: number
//   CurrentPoolName: string
//   user_id: string
//   username: string
//   wallteraddress: string
//   activation_date: string
//   message?: string
//   ref_link?: string 
// }
// // NEW tree node types (for your latest response)
// type TreeNode = {
//   slotIndex: number
//   userId: string
//   username: string
//   joinedAt: string
//   children: TreeNode[]
// }
// type NewHierarchyRes = {
//   instanceId: string
//   tier: number
//   open: boolean
//   createdAt: string
//   hierarchy: TreeNode
// }


// const parseUSD = (s: string | number | null | undefined) => {
//   if (s == null) return 0
//   if (typeof s === "number") return Number.isFinite(s) ? s : 0
//   const n = Number(String(s).replace(/[^0-9.-]/g, ""))
//   return Number.isFinite(n) ? n : 0
// }
// const formatUSD = (n: number) => `$${n}`

// const buildLegs = (amountIn: string | number): Leg[] => {
//   const amt = parseUSD(amountIn)
//   const teams = [2, 4, 8]
//   return teams.map((t, i) => ({
//     level: (`L${i + 1}`) as Leg["level"],
//     team: t,
//     earning: formatUSD(amt * t),
//   }))
// }

// const mapApiPoolToUi = (p: ApiPool): UiPool => {
//   const amt = parseUSD(p.amount)
//   const total = parseUSD(p.totalDonation)
//   const next = p.nextUpgrade == null ? null : parseUSD(p.nextUpgrade) // if backend omits it at max
//   const wd   = parseUSD(p.withdraw)

//   return {
//     id: p.id,
//     name: p.name,
//     color: p.color ?? "from-cyan-600 to-blue-700",
//     amount: formatUSD(amt),
//     totalDonation: formatUSD(total),
//     nextUpgrade: next === null ? "Max Pool" : formatUSD(next),
//     withdraw: formatUSD(wd),
//     active: !!p.joined,                    // gracefully false if missing
//     legs: buildLegs(amt),
//     instanceId: p.instanceId ?? null,      // << you weren’t mapping this
//     poolLeaderWallet: p.poolLeaderWallet ?? null,
//   }
// }

// // check slot presence after join
// const isUserInMatrix = (matrix: any, uid?: string | null) =>
//   Array.isArray(matrix?.slots) && !!uid && matrix.slots.some((s: any) => s?.user === uid)

// // -----------------------
// // SVG Binary Tree (0..3 levels -> 15 slots)
// // -----------------------
// function HierarchyTreeSVG({ root, you }: { root: TreeNode; you?: string | null }) {
//   // Build a complete array of 15 slots from the nested tree using slotIndex values
//   const slots: (TreeNode | null)[] = Array(15).fill(null)
//   const fill = (node: TreeNode | null) => {
//     if (!node) return
//     if (node.slotIndex >= 0 && node.slotIndex < 15) slots[node.slotIndex] = node
//     node.children?.forEach(fill)
//   }
//   fill(root)

//   const W = 1000
//   const H = 560
//   const top = 60
//   const bottom = 60
//   const levels = 4
//   const vGap = (H - top - bottom) / (levels - 1)

//   // Compute x/y positions for each index in a full binary tree
//   const pos: { x: number; y: number }[] = Array(15)
//     .fill(null)
//     .map((_, idx) => {
//       // level for index in complete binary tree
//       let lvl = 0
//       let count = 1
//       let start = 0
//       while (start + count <= idx) {
//         start += count
//         count *= 2
//         lvl++
//       }
//       const offsetInLevel = idx - start
//       const nodes = 2 ** lvl
//       const x = ((offsetInLevel + 1) * W) / (nodes + 1)
//       const y = top + lvl * vGap
//       return { x, y }
//     })

//   const nodeRadius = 18

//   return (
//     <div className="w-full">
//       <div className="flex items-center gap-3 mb-3 text-xs text-slate-300">
//         <span className="inline-flex items-center gap-1">
//           <span className="inline-block w-3 h-3 rounded-full bg-emerald-400/80" /> You
//         </span>
//         <span className="inline-flex items-center gap-1">
//           <span className="inline-block w-3 h-3 rounded-full bg-blue-400/80" /> Member
//         </span>
//         <span className="inline-flex items-center gap-1">
//           <span className="inline-block w-3 h-3 rounded-full bg-white/20" /> Empty
//         </span>
//       </div>

//       <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-lg bg-slate-800/40 ring-1 ring-slate-700">
//         {/* connectors */}
//         {Array.from({ length: 7 }).map((_, i) => {
//           const p = pos[i]
//           const li = 2 * i + 1
//           const ri = 2 * i + 2
//           const lp = pos[li]
//           const rp = pos[ri]
//           const lEmpty = !slots[li]
//           const rEmpty = !slots[ri]
//           return (
//             <g key={`edges-${i}`} strokeLinecap="round">
//               {/* left */}
//               <line
//                 x1={p.x}
//                 y1={p.y + nodeRadius}
//                 x2={lp.x}
//                 y2={lp.y - nodeRadius}
//                 stroke={lEmpty ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.35)"}
//                 strokeWidth={lEmpty ? 1 : 1.5}
//                 strokeDasharray={lEmpty ? "6 6" : "0"}
//               />
//               {/* right */}
//               <line
//                 x1={p.x}
//                 y1={p.y + nodeRadius}
//                 x2={rp.x}
//                 y2={rp.y - nodeRadius}
//                 stroke={rEmpty ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.35)"}
//                 strokeWidth={rEmpty ? 1 : 1.5}
//                 strokeDasharray={rEmpty ? "6 6" : "0"}
//               />
//             </g>
//           )
//         })}

//         {/* nodes */}
//         {slots.map((n, i) => {
//           const { x, y } = pos[i]
//           const isYou = !!(n && you && n.userId === you)
//           const fill = n ? (isYou ? "rgba(16,185,129,0.9)" : "rgba(59,130,246,0.9)") : "rgba(255,255,255,0.15)"
//           const stroke = n ? (isYou ? "rgba(16,185,129,1)" : "rgba(147,197,253,0.8)") : "rgba(255,255,255,0.25)"
//           return (
//             <g key={`n-${i}`} transform={`translate(${x},${y})`}>
//               <circle r={nodeRadius} fill={fill} stroke={stroke} strokeWidth={2} />
//               <text
//                 y={4}
//                 textAnchor="middle"
//                 fontSize="11"
//                 fill="white"
//                 style={{ pointerEvents: "none" }}
//               >
//                 {n ? (n.username?.length > 6 ? n.username.slice(0, 6) + "…" : n.username) : "-"}
//               </text>
//               <text
//                 y={nodeRadius + 16}
//                 textAnchor="middle"
//                 fontSize="10"
//                 fill="rgba(255,255,255,0.7)"
//                 style={{ pointerEvents: "none" }}
//               >
//                 #{i}
//               </text>
//             </g>
//           )
//         })}
//       </svg>
//     </div>
//   )
// }

// // =======================
// // Page
// // =======================
// export default function DashboardPage() {
//   const router = useRouter()
// // === Referral ===
// const [referralUrl, setReferralUrl] = useState<string>("")


// const flash = (t: string) => {
//   setBanner({ type: "success", text: t })
//   setTimeout(() => setBanner(null), 2000)
// }

//   // Auth / user
//   const [user, setUser] = useState<any>(null)
//   const [token, setToken] = useState<string | null>(null)
//   const [userId, setUserId] = useState<string | null>(null)

//   // UI + pools
//   const [currentPool, setCurrentPool] = useState(1)
//   const [showUpdateDialog, setShowUpdateDialog] = useState(false)
//   const [showHistoryModal, setShowHistoryModal] = useState(false)
//   const [selectedPool, setSelectedPool] = useState<number | null>(null)
//   const [poolData, setPoolData] = useState<UiPool[]>([])
//   const [joinedPools, setJoinedPools] = useState<number[]>([])
//   const [joinLoadingId, setJoinLoadingId] = useState<number | null>(null)
//   const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null)
//   const joinInFlightRef = useRef<Set<number>>(new Set())

//   // Hierarchy modal state
//   const [hierarchyOpen, setHierarchyOpen] = useState(false)
//   const [hierarchyLoading, setHierarchyLoading] = useState(false)
//   const [hierarchyError, setHierarchyError] = useState<string | null>(null)

//   // keep both shapes; prefer new tree response when available
//   const [hierarchyV2, setHierarchyV2] = useState<NewHierarchyRes | null>(null)
//   const [hierarchyOld, setHierarchyOld] = useState<OldHierarchyRes | null>(null)
//   const [hierarchyPoolName, setHierarchyPoolName] = useState<string>("")

//   // avoid duplicate fetch in dev Strict Mode
//   const poolsFetchedRef = useRef(false)

//   // ===== Join Dialog State =====
//   const [joinOpen, setJoinOpen] = useState(false)
//   const [joinPool, setJoinPool] = useState<UiPool | null>(null)
//   const [joinTxid, setJoinTxid] = useState("")
//   const [joinUserWallet, setJoinUserWallet] = useState("")
//   const [joinSubmitting, setJoinSubmitting] = useState(false)
// // ===== ROI CALCULATOR STATE =====
// const [roiOpen, setRoiOpen] = useState(false)
// const [roiPool, setRoiPool] = useState<UiPool | null>(null)
// const [roiForm, setRoiForm] = useState({ amount: "", months: "", withdraw: "" })
// const [roiResult, setRoiResult] = useState<null | {
//   initial: number
//   months: number
//   minRoi: number
//   maxRoi: number
//   afterWithdraw?: number
// }>(null)

// function compound(amount: number, months: number, rate: number) {
//   return amount * Math.pow(1 + rate, months)
// }
// // ---- Dashboard counts (Total income, Current pool) ----
// const [counts, setCounts] = useState<{ totalIncome: number; currentPoolIncome: number } | null>(null)
// const countsFetchedRef = useRef(false)

// // const fetchCounts = useCallback(async () => {
// //   try {
// //     const authToken = token || localStorage.getItem("rainbnb-token")
// //     const headers: HeadersInit = { Accept: "application/json" }
// //     if (authToken) headers.Authorization = `Bearer ${authToken}`

// //     const res = await fetch("/api/dashboard/index", {
// //       method: "GET",
// //       headers,
// //       cache: "no-store",
// //     })

// //     const json = await res.json().catch(() => ({} as any))
// //     if (!res.ok) throw new Error(json?.message || `HTTP ${res.status}`)

// //     // API sometimes returns "CurrentPoolIncome" (capital C) — handle both
// //     const totalIncome = Number(json?.totalIncome ?? 0) || 0
// //     const currentPoolIncome = Number(json?.CurrentPoolIncome ?? json?.currentPoolIncome ?? 0) || 0

// //     setCounts({ totalIncome, currentPoolIncome })
// //   } catch (err) {
// //     console.error("counts fetch failed:", err)
// //     // fall back to zeros so the UI still renders
// //     setCounts({ totalIncome: 0, currentPoolIncome: 0 })
// //   }
// // }, [token])
// const [walletData, setWalletData] = useState<{
//   fund: number
//   currentPoolIncome: number
//   rank: string
//   userId: string
//   username: string
//   wallet: string
//   activationDate: string
// }>({
//   fund: 0,
//   currentPoolIncome: 0,
//   rank: "",
//   userId: "",
//   username: "",
//   wallet: "",
//   activationDate: "",
// })
// // useEffect(() => {
// //   if (countsFetchedRef.current) return
// //   countsFetchedRef.current = true
// //   fetchCounts()
// // }, [fetchCounts])
// // const fetchDashboard = useCallback(async () => {
// //   try {
// //     const authToken = token || localStorage.getItem("rainbnb-token")
// //     const headers: HeadersInit = { Accept: "application/json" }
// //     if (authToken) headers.Authorization = `Bearer ${authToken}`

// //     const res = await fetch("/api/dashboard/index", { method: "GET", headers, cache: "no-store" })
// //     const json: DashboardIndexRes = await res.json()
// //     setReferralUrl(json.ref_link ?? "")
// //     if (!res.ok) throw new Error((json as any)?.message || `HTTP ${res.status}`)

// //     const fund = Number(json.totalIncome ?? 0) || 0
// //     const cpi = Number(json.CurrentPoolIncome ?? 0) || 0

// //     // keep your existing "counts" if you still use those cards
// //     setCounts({ totalIncome: fund, currentPoolIncome: cpi })

// //     // fill the dialog data
// //     setWalletData({
// //       fund,
// //       currentPoolIncome: cpi,
// //       rank: json.CurrentPoolName || "",
// //       userId: json.user_id || "",
// //       username: json.username || "",
// //       wallet: json.wallteraddress || "",
// //       activationDate: json.activation_date || "",
      
// //     })
// //   } catch (err) {
// //     console.error("dashboard fetch failed:", err)
// //     setCounts({ totalIncome: 0, currentPoolIncome: 0 })
// //     setWalletData({
// //       fund: 0,
// //       currentPoolIncome: 0,
// //       rank: "",
// //       userId: "",
// //       username: "",
// //       wallet: "",
// //       activationDate: "",
// //     })
// //   }
// // }, [token])
// // type DashboardData = {
// //   totalIncome: number;
// //   CurrentPoolIncome: number;
// //   CurrentPoolName: string;
// //   user_id: string;
// //   username: string;
// //   wallteraddress: string; // note: server spells it this way
// //   activation_date: string;
// //   ref_link?: string;
// //   ref?: string;
// // };
// type DashboardData = {
//   totalIncome: number;
//   CurrentPoolIncome: number;
//   CurrentPoolName: string;
//   user_id: string;
//   username: string;
//   wallteraddress: string; // note: server spells it this way
//   activation_date: string;
//   ref_link?: string;
//   ref?: string;
// };

// // type DashboardIndexRes = {
// //   status: boolean;
// //   code: number;
// //   message: string;
// //   data?: DashboardData;
// // };
// type DashboardIndexRes = {
//   status: boolean;
//   code: number;
//   message: string;
//   data?: DashboardData;
// };

// const fetchDashboard = useCallback(async () => {
//   try {
//     const authToken = token || localStorage.getItem("rainbnb-token");
//     const headers: HeadersInit = { Accept: "application/json" };
//     if (authToken) headers.Authorization = `Bearer ${authToken}`;

//     const res = await fetch("/api/dashboard/index", {
//       method: "GET",
//       headers,
//       cache: "no-store",
//     });

//     const json: DashboardIndexRes = await res.json();

//     if (!res.ok) throw new Error(json?.message || `HTTP ${res.status}`);
//     if (!json.status || json.code !== 200) throw new Error(json?.message || "Request failed");

//     const d = json.data ?? ({} as DashboardData);

//     const fund = Number(d.totalIncome ?? 0) || 0;
//     const cpi = Number(d.CurrentPoolIncome ?? 0) || 0;

//     // referral URL (now inside data)
//     setReferralUrl(d.ref_link ?? "");

//     // keep your existing "counts" if you still use those cards
//     setCounts({ totalIncome: fund, currentPoolIncome: cpi });

//     // fill the dialog data
//     setWalletData({
//       fund,
//       currentPoolIncome: cpi,
//       rank: d.CurrentPoolName || "",
//       userId: d.user_id || "",
//       username: d.username || "",
//       wallet: d.wallteraddress || "",
//       activationDate: d.activation_date || "",
//     });
//   } catch (err) {
//     console.error("dashboard fetch failed:", err);
//     setCounts({ totalIncome: 0, currentPoolIncome: 0 });
//     setWalletData({
//       fund: 0,
//       currentPoolIncome: 0,
//       rank: "",
//       userId: "",
//       username: "",
//       wallet: "",
//       activationDate: "",
//     });
//     setReferralUrl("");
//   }
// }, [token]);

// useEffect(() => {
//   if (countsFetchedRef.current) return
//   countsFetchedRef.current = true
//   fetchDashboard()
// }, [fetchDashboard])

// const handleRoiSubmit = (e: React.FormEvent) => {
//   e.preventDefault()
//   const amt = Number(roiForm.amount) || 0
//   const m = Math.min(12, Math.max(1, Number(roiForm.months) || 1))
//   const w = Number(roiForm.withdraw) || 0

//   const minRoi = compound(amt, m, 0.04)
//   const maxRoi = compound(amt, m, 0.10)

//   setRoiResult({
//     initial: amt,
//     months: m,
//     minRoi,
//     maxRoi,
//     afterWithdraw: Math.max(0, minRoi - w),
//   })
// }

//   // Auth boot
//   useEffect(() => {
//     const isAuth = localStorage.getItem("rainbnb-auth")
//     const tronAddr =
//       typeof window !== "undefined" && (window as any).tronWeb?.defaultAddress?.base58
//         ? (window as any).tronWeb.defaultAddress.base58
//         : null

//     const userData = localStorage.getItem("rainbnb-user")
//     const storedToken = localStorage.getItem("rainbnb-token")
//     const storedUserId = localStorage.getItem("rainbnb-user-id")

//     if (storedToken) setToken(storedToken)
//     if (storedUserId) setUserId(storedUserId)

//     if (!isAuth && !tronAddr) {
//       router.push("/")
//       return
//     }

//     if (userData) {
//       const parsed = JSON.parse(userData)
//       setUser(parsed)
//       if (!storedUserId && (parsed?._id || parsed?.id)) {
//         const uid = parsed?._id || parsed?.id
//         setUserId(uid)
//         localStorage.setItem("rainbnb-user-id", uid)
//       }
//     } else {
//       setUser({
//         id: "1330986",
//         rank: "$Pool-1",
//         activationDate: "2024-11-06 06:54:38",
//         referredBy: "1297078",
//       })
//     }
//   }, [router])

//   // Fetch pools
//   // const fetchPools = useCallback(async () => {
//   //   try {
//   //     const authToken = token || localStorage.getItem("rainbnb-token")
//   //     const headers: HeadersInit = { Accept: "application/json" }
//   //     if (authToken) headers.Authorization = `Bearer ${authToken}`

//   //     const res = await fetch("/api/pools/me/list", { headers, method: "GET", cache: "no-store" })
//   //     if (!res.ok) throw new Error(`HTTP ${res.status}`)
//   //     const data = (await res.json()) as ApiPool[]
//   //     if (!Array.isArray(data)) throw new Error("Unexpected response")

//   //     const uiPools = data.map(mapApiPoolToUi)
//   //     setPoolData(uiPools)
//   //     setJoinedPools(uiPools.filter((p) => p.active).map((p) => p.id))
//   //   } catch (e) {
//   //     console.error("Pool fetch failed:", e)
//   //     setBanner({ type: "error", text: "Could not load pools. Please try again." })
//   //     setTimeout(() => setBanner(null), 3000)

//   //     // minimal fallback so UI isn't empty
//   //     setPoolData([
//   //       mapApiPoolToUi({
//   //         id: 1,
//   //         amount: "$2",
//   //         name: "Pool-1",
//   //         color: "from-blue-500 to-cyan-500",
//   //         totalDonation: "$28",
//   //         nextUpgrade: "$20",
//   //         withdraw: "$8",
//   //         joined: false,
//   //         instanceId: null,
//   //         poolLeaderWallet: null,
//   //       }),
//   //     ])
//   //   }
//   // }, [token])


//   const fetchPools = useCallback(async () => {
//   try {
//     const authToken = token || localStorage.getItem("rainbnb-token")
//     const headers: HeadersInit = { Accept: "application/json" }
//     if (authToken) headers.Authorization = `Bearer ${authToken}`

//     const res = await fetch("/api/pools/me/list", { headers, method: "GET", cache: "no-store" })
//     const payload = await res.json()

//     // accept either an array or { data: array }
//     const raw: unknown =
//       Array.isArray(payload) ? payload :
//       (Array.isArray(payload?.data) ? payload.data : null)

//     if (!Array.isArray(raw)) throw new Error("Unexpected response")

//     const ui = (raw as ApiPool[]).map(mapApiPoolToUi)

//     setPoolData(ui)
//     setJoinedPools(ui.filter((p) => p.active).map((p) => p.id))
//   } catch (e) {
//     console.error("Pool fetch failed:", e)
//     setBanner({ type: "error", text: "Could not load pools. Please try again." })
//     setTimeout(() => setBanner(null), 3000)

//     // minimal fallback so UI isn't empty
//     setPoolData([
//       mapApiPoolToUi({
//         id: 1,
//         amount: 2,
//         name: "Pool-1",
//         color: "from-blue-500 to-cyan-500",
//         totalDonation: 28,
//         nextUpgrade: 20,
//         withdraw: 8,
//         joined: false,
//         instanceId: null,
//         poolLeaderWallet: null,
//       }),
//     ])
//   }
// }, [token])

// const [walletOpen, setWalletOpen] = useState(false)
// const [walletAddr, setWalletAddr] = useState<string | null>(null)

// useEffect(() => {
//   const addr =
//     typeof window !== "undefined" && (window as any).tronWeb?.defaultAddress?.base58
//       ? (window as any).tronWeb.defaultAddress.base58
//       : null
//   setWalletAddr(addr)
// }, [])

//   useEffect(() => {
//     if (poolsFetchedRef.current) return
//     poolsFetchedRef.current = true
//     fetchPools()
//   }, [fetchPools])

  

// const handleLogout = () => {
//   try {
//     console.log("logout called")

//     // 1) Clear local/session storage
//     ;["rainbnb-auth", "rainbnb-user", "rainbnb-token", "rainbnb-user-id"]
//       .forEach((k) => localStorage.removeItem(k))
//     sessionStorage.clear?.()

//     // 2) Clear any auth cookies (if you set any)
//     document.cookie.split(";").forEach((c) => {
//       const [name] = c.split("=")
//       if (!name) return
//       // expire cookie at root; add domain=... if you set one
//       document.cookie = `${name.trim()}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`
//     })

//     // 3) Use ONE navigation API. In webviews, window.location.replace is most reliable.
//     window.location.replace("/")

//     // DO NOT call router.push + location.href + reload all together.
//     // If you *must* hard-reload after landing, set a flag and reload there.
//     // sessionStorage.setItem("justLoggedOut", "1")
//   } catch (e) {
//     console.error("logout error", e)
//     // As a last resort, force a full reload to root:
//     window.location.assign("/")
//   }
// }
//   const handlePoolClick = (poolNumber: number) => {
//     if (poolNumber === 1) {
//       setSelectedPool(poolNumber)
//       setShowHistoryModal(true)
//     } else if (poolNumber >= 2) {
//       setSelectedPool(poolNumber)
//       setShowUpdateDialog(true)
//     }
//   }

//   const nextPool = () => setCurrentPool((prev) => (prev < 10 ? prev + 1 : 1))
//   const prevPool = () => setCurrentPool((prev) => (prev > 1 ? prev - 1 : 10))

//   // --- Original immediate-join (kept if you still want it somewhere) ---
//   const handleJoinPool = async (poolId: number) => {
//     if (!token) {
//       setBanner({ type: "error", text: "Please login first to join a pool." })
//       return
//     }
//     if (joinInFlightRef.current.has(poolId) || joinLoadingId === poolId) return

//     joinInFlightRef.current.add(poolId)
//     setJoinLoadingId(poolId)
//     setBanner(null)

//     try {
//       const res = await fetch(`/api/pools/${poolId}/join`, {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//           Accept: "application/json",
//           Authorization: `Bearer ${token}`,
//         },
//       })

//       const data = await res.json().catch(() => ({} as any))
//       if (!res.ok || data?.status === false) throw new Error(data?.message || "Join failed")

//       const didJoin = isUserInMatrix(data?.matrix, userId)
//       if (!didJoin) throw new Error("Join not confirmed by server yet. Please try again.")

//       setJoinedPools((prev) => (prev.includes(poolId) ? prev : [...prev, poolId]))

//       const tm = data?.matrix?.tierMeta
//       const instId: string | undefined = data?.matrix?._id
//       if (tm || instId) {
//         setPoolData((prev) =>
//           prev.map((p) =>
//             p.id === poolId
//               ? {
//                   ...p,
//                   totalDonation: tm ? `$${tm.totalDonation}` : p.totalDonation,
//                   withdraw: tm ? `$${tm.withdraw}` : p.withdraw,
//                   nextUpgrade: tm ? `$${tm.nextUpgrade}` : p.nextUpgrade,
//                   active: true,
//                   instanceId: instId ?? p.instanceId,
//                 }
//               : p
//           )
//         )
//       }

//       setBanner({ type: "success", text: data?.message || "Joined the pool successfully!" })
//       await fetchPools()
//     } catch (e: any) {
//       setBanner({ type: "error", text: e?.message || "Could not join the pool." })
//     } finally {
//       joinInFlightRef.current.delete(poolId)
//       setJoinLoadingId(null)
//       setTimeout(() => setBanner(null), 3000)
//     }
//   }

//   // --- New join flow via dialog with txid ---
//   const copy = async (text: string) => {
//     try {
//       await navigator.clipboard.writeText(text)
//       setBanner({ type: "success", text: "Copied to clipboard" })
//       setTimeout(() => setBanner(null), 2000)
//     } catch {
//       setBanner({ type: "error", text: "Copy failed" })
//       setTimeout(() => setBanner(null), 2000)
//     }
//   }
// const handleCopyReferral = async () => {
//   try {
//     if (navigator.clipboard && window.isSecureContext) {
//       await navigator.clipboard.writeText(referralUrl)
//     } else {
//       const ta = document.createElement("textarea")
//       ta.value = referralUrl
//       ta.style.position = "fixed"
//       ta.style.opacity = "0"
//       document.body.appendChild(ta)
//       ta.focus()
//       ta.select()
//       document.execCommand("copy")
//       document.body.removeChild(ta)
//     }
//     flash("Link copied!")
//   } catch {
//     setBanner({ type: "error", text: "Copy failed" })
//     setTimeout(() => setBanner(null), 2000)
//   }
// }

// const handleShareReferral = async () => {
//   try {
//     if (navigator.share) {
//       await navigator.share({
//         title: "Referral Link",
//         text: "Join with my referral link:",
//         url: referralUrl,
//       })
//       return
//     }
//     // Fallback: copy + open quick share targets
//     await handleCopyReferral()
//     const text = encodeURIComponent(`Join with my referral link: ${referralUrl}`)
//     window.open(`https://twitter.com/intent/tweet?text=${text}`, "_blank")
//     window.open(`https://wa.me/?text=${text}`, "_blank")
//     flash("Copied & opened share options")
//   } catch {
//     /* user may cancel share sheet; do nothing */
//   }
// }

//   const openJoinDialog = (pool: UiPool) => {
//     setJoinPool(pool)
//     setJoinTxid("")
//     setJoinUserWallet("")
//     setJoinOpen(true)
//   }

//   const handleSubmitJoin = async () => {
//     if (!token) {
//       setBanner({ type: "error", text: "Please login first to join a pool." })
//       return
//     }
//     if (!joinPool) return
//     if (!joinTxid.trim()) {
//       setBanner({ type: "error", text: "Please enter the transaction ID." })
//       return
//     }

//     setJoinSubmitting(true)
//     setBanner(null)

//     try {
//       const body: Record<string, any> = {
//         txid: joinTxid.trim(),
//       }

//       // include poolLeaderWallet only if present/non-empty
//       const leader = (joinPool.poolLeaderWallet || "").trim()
//       //if (leader) body.poolLeaderWallet = leader

//       // optional: include user's wallet if provided
//       //if (joinUserWallet.trim()) body.userWallet = joinUserWallet.trim()

//       const res = await fetch(`/api/pools/${joinPool.id}/join`, {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//           Accept: "application/json",
//           Authorization: `Bearer ${token}`,
//         },
//         body: JSON.stringify(body),
//       })

//       const data = await res.json().catch(() => ({} as any))
//       if (!res.ok || data?.status === false) {
//         throw new Error(data?.message || `Join failed (HTTP ${res.status})`)
//       }

//       // Optional matrix confirmation if provided by backend
//       if (data?.matrix) {
//         const didJoin = isUserInMatrix(data?.matrix, userId)
//         if (!didJoin) {
//           throw new Error("Join not confirmed by server yet. Please try again.")
//         }
//       }


//       setBanner({ type: "success", text: data?.message || "Joined the pool successfully!" })
//       setJoinOpen(false)

//       // refresh list
//       await fetchPools()
//     } catch (e: any) {
//       setBanner({ type: "error", text: e?.message || "Could not join the pool." })
//     } finally {
//       setJoinSubmitting(false)
//       setTimeout(() => setBanner(null), 3000)
//     }
//   }
// // NEW: decide whether to call API directly or show dialogs
// const joinOrUpgrade = (pool: UiPool) => {
//   const isJoined = pool.active || joinedPools.includes(pool.id)

//   if (isJoined) return

//   // First-ever join → NO dialog, call API directly
//   if (!hasAnyJoined) {
//     handleJoinPool(pool.id)          // your existing POST /api/pools/${poolId}/join
//     return
//   }

//   // Already in some pool → upgrade flow (then Join dialog for txid)
//   setSelectedPool(pool.id)
//   setShowUpdateDialog(true)
// }

//   // ========= Hierarchy fetch (rewrite only) =========
//   // const openHierarchy = async (pool: UiPool) => {
//   //   if (!token) {
//   //     setBanner({ type: "error", text: "Please login first." })
//   //     return
//   //   }
//   //   if (!pool.id) {
//   //     setBanner({ type: "error", text: "Hierarchy not available yet for this pool." })
//   //     return
//   //   }

//   //   setHierarchyOpen(true)
//   //   setHierarchyLoading(true)
//   //   setHierarchyError(null)
//   //   setHierarchyV2(null)
//   //   setHierarchyOld(null)
//   //   setHierarchyPoolName(`${pool.name} (${pool.amount})`)

//   //   try {
//   //     const headers: HeadersInit = {
//   //       Accept: "application/json",
//   //       Authorization: `Bearer ${token}`,
//   //     }

//   //     const res = await fetch(`/api/pools/${pool.id}/hierarchy`, {
//   //       headers,
//   //       method: "GET",
//   //       cache: "no-store",
//   //     })
//   //     if (!res.ok) throw new Error(`HTTP ${res.status}`)
//   //     const json: any = await res.json()

//   //     if (json?.hierarchy?.slotIndex !== undefined) {
//   //       // NEW response
//   //       setHierarchyV2(json as NewHierarchyRes)
//   //     } else if (json?.matrix?._id) {
//   //       // OLD response (fallback)
//   //       setHierarchyOld(json as OldHierarchyRes)
//   //     } else {
//   //       throw new Error("Unexpected response")
//   //     }
//   //   } catch (e: any) {
//   //     setHierarchyError(e?.message || "Could not load hierarchy.")
//   //   } finally {
//   //     setHierarchyLoading(false)
//   //   }
//   // }
// const openHierarchy = async (pool: UiPool) => {
//   if (!token) {
//     setBanner({ type: "error", text: "Please login first." })
//     return
//   }
//   if (!pool?.id) {
//     setBanner({ type: "error", text: "Hierarchy not available yet for this pool." })
//     return
//   }

//   setHierarchyOpen(true)
//   setHierarchyLoading(true)
//   setHierarchyError(null)
//   setHierarchyV2(null)
//   setHierarchyOld(null)
//   setHierarchyPoolName(`${pool.name} (${pool.amount})`)

//   try {
//     const headers: HeadersInit = {
//       Accept: "application/json",
//       Authorization: `Bearer ${token}`,
//     }

//     const res = await fetch(`/api/pools/${pool.id}/hierarchy`, {
//       headers,
//       method: "GET",
//       cache: "no-store",
//     })
//     if (!res.ok) {
//       // surface server message if available
//       let msg = `HTTP ${res.status}`
//       try {
//         const errJson = await res.json()
//         if (errJson?.message) msg = errJson.message
//       } catch {}
//       throw new Error(msg)
//     }

//     const raw = await res.json()
//     const body = raw?.data ?? raw

//     // Your API shape → build a TreeNode root (+ default slotIndex=0)
//     if (body && (body.children !== undefined || body.username !== undefined)) {
//       const root: TreeNode = {
//         slotIndex: 0, // root node
//         userId: String(body.userId ?? ""),
//         username: String(body.username ?? ""),
//         joinedAt: String(body.joinedAt ?? ""),
//         children: Array.isArray(body.children)
//           ? body.children.map((c: any, idx: number): TreeNode => ({
//               // if backend doesn’t provide slotIndex, derive a stable one.
//               // For direct children of root, indices are 1 (left) and 2 (right) in a full binary tree.
//               slotIndex: typeof c.slotIndex === "number" ? c.slotIndex : (idx === 0 ? 1 : 2),
//               userId: String(c.userId ?? ""),
//               username: String(c.username ?? ""),
//               joinedAt: String(c.joinedAt ?? ""),
//               children: Array.isArray(c.children)
//                 ? c.children.map((gc: any, j: number): TreeNode => ({
//                     slotIndex: typeof gc.slotIndex === "number" ? gc.slotIndex : (idx === 0 ? 3 + j : 5 + j), // placeholder calc
//                     userId: String(gc.userId ?? ""),
//                     username: String(gc.username ?? ""),
//                     joinedAt: String(gc.joinedAt ?? ""),
//                     children: Array.isArray(gc.children) ? gc.children : [],
//                   }))
//                 : [],
//             }))
//           : [],
//       }

//       // Build a minimal NewHierarchyRes so your existing UI renders
//       const v2: NewHierarchyRes = {
//         instanceId: pool.instanceId ?? "",      // if you have it
//         tier: Number(pool.name?.match(/\d+/)?.[0] ?? 1), // best-effort tier from "Pool-1"
//         open: true,                              // unknown → assume true
//         createdAt: root.joinedAt || new Date().toISOString(),
//         hierarchy: root,
//       }

//       setHierarchyV2(v2)
//     }
//     // Fallbacks that match your earlier logic (in case server changes)
//     else if (body?.hierarchy?.slotIndex !== undefined) {
//       setHierarchyV2(body as NewHierarchyRes)
//     } else if (body?.matrix?._id) {
//       setHierarchyOld(body as OldHierarchyRes)
//     } else {
//       console.error("Unexpected hierarchy response:", raw)
//       throw new Error("Unexpected response")
//     }
//   } catch (e: any) {
//     setHierarchyError(e?.message || "Could not load hierarchy.")
//   } finally {
//     setHierarchyLoading(false)
//   }
// }

//   // Render
//   if (!user) {
//     return (
//       <div className="min-h-screen bg-slate-900 flex items-center justify-center">
//         <div className="text-white">Loading...</div>
//       </div>
//     )
//   }

//   const poolsLoading = poolData.length === 0
//   const hasAnyJoined =
//   poolData.some(p => p.active) || joinedPools.length > 0

//   // simple grid (old fallback)
//   const HierarchyGrid = ({ slots }: { slots: HierarchySlot[] }) => {
//     const you = userId
//     return (
//       <div className="grid grid-cols-5 gap-2">
//         {Array.from({ length: 15 }).map((_, i) => {
//           const s = slots?.[i] || null
//           const isYou = s && you && s.user === you
//           return (
//             <div
//               key={i}
//               className={`h-10 rounded-md flex items-center justify-center text-xs
//                 ${s ? (isYou ? "bg-emerald-600/30 ring-2 ring-emerald-400 text-emerald-100" : "bg-white/10 text-white")
//                     : "bg-white/5 text-white/50"}`}
//               title={s ? (isYou ? "You" : s.user) : "Empty"}
//             >
//               {s ? (isYou ? "You" : s.user.slice(-4)) : "-"}
//             </div>
//           )
//         })}
//       </div>
//     )
//   }

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white pb-20">
//       {/* Header */}
//       <div className="bg-slate-800/50 backdrop-blur-sm">
//         <div className="container-safe flex flex-wrap items-center justify-between gap-3 py-4">
//           <div className="flex items-center gap-3">
//                    <img
//         src="/logo.png"
//         alt="Help2trade Logo"
//         className="h-12 w-12 rounded-lg shadow-md"
//       />
//             <span className="text-cyan-400 font-semibold">Help2trade</span>
//           </div>

//           <div className="flex items-center gap-3 flex-wrap justify-end ml-auto">
//             <TronWalletConnect />
//             <Button
//               onClick={handleLogout}
//               variant="outline"
//               className="border-red-500 text-red-400 hover:bg-red-500 hover:text-white px-4 py-2 rounded-full bg-transparent whitespace-nowrap"
//             >
//               Logout
//             </Button>
//           </div>
//         </div>
//       </div>

//       <div className="container-safe py-4 space-y-6">
//         {/* Banner */}
//         {banner && (
//           <div
//             className={`rounded-lg px-4 py-2 text-sm ${
//               banner.type === "success" ? "bg-emerald-600/20 text-emerald-200" : "bg-red-600/20 text-red-200"
//             }`}
//           >
//             {banner.text}
//           </div>
//         )}

//         {/* Wallet Cards */}
//         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
//           <Card className="bg-gradient-to-br from-purple-600 to-pink-600 border-0 shadow-xl">
//             <CardContent className="p-4">
//               <div className="text-white">
//                 <div className="text-2xl font-bold">$ 0.00</div>
//                 <div className="text-purple-100 text-sm">Total Deposit</div>
//               </div>
//             </CardContent>
//           </Card>

//           {/* <Card className="bg-gradient-to-br from-cyan-500 to-blue-500 border-0 shadow-xl">
//             <CardContent className="p-4">
//               <div className="text-white">
//                 <div className="text-2xl font-bold">$ 240.00</div>
//                 <div className="text-cyan-100 text-sm">Total income</div>
//               </div>
//             </CardContent>
//           </Card> */}
// <Card className="bg-gradient-to-br from-cyan-500 to-blue-500 border-0 shadow-xl">
//   <CardContent className="p-4">
//     <div className="text-white">
//       <div className="text-2xl font-bold">
//         {`$ ${((counts?.totalIncome ?? 0).toFixed(2))}`}
//       </div>
//       <div className="text-cyan-100 text-sm">Total income</div>
//     </div>
//   </CardContent>
// </Card>

          

//           <Card className="bg-gradient-to-br from-pink-500 to-rose-500 border-0 shadow-xl">
//   <CardContent className="p-4">
//     <div className="text-white">
//       <div className="text-2xl font-bold">
//         {`$ ${((counts?.currentPoolIncome ?? 0).toFixed(2))}`}
//       </div>
//       <div className="text-pink-100 text-sm">Current pool</div>
//     </div>
//   </CardContent>
// </Card>

//         </div>

//         {/* Pools */}
//         <div className="space-y-6">
//           <div className="text-center">
//             <h2 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent mb-2">
//               🟢 Start Now – Just with $2 and Earn by pool - $1492000!
//             </h2>
//             <p className="text-slate-300 text-sm">📊 Pool & Leg Structure</p>
//           </div>

//           <div>Pool Slider</div>

//           {/* Loading state */}
//           {poolsLoading && <div className="text-slate-300">Loading pools…</div>}

//           {poolData.length > 0 && (
//             <>
//               {/* Mobile slider */}
//               <div className="md:hidden -mx-4">
//                 <div className="px-4 overflow-x-auto snap-x snap-mandatory flex gap-4 scrollbar-hide">
//                   {poolData.map((pool) => {
//                     const isJoined = pool.active || joinedPools.includes(pool.id)
//                     const canShowHierarchy = isJoined && !!pool.id
//                     return (
//                       <div
//                         key={pool.id}
//                         onClick={() => handlePoolClick(pool.id)}
//                         className="shrink-0 w-[calc(100vw-2rem)] snap-start"
//                       >
//                         <div className="relative h-[200px] p-5 rounded-2xl text-white bg-gradient-to-br from-cyan-600 to-blue-700">
//                           {pool.active && (
//                             <span className="absolute top-2 right-2 px-3 py-1 rounded-full text-xs font-medium bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/30 backdrop-blur">
//                               Active
//                             </span>
//                           )}

//                           <div className="text-3xl font-bold">{pool.amount}</div>
//                           <div className="text-xs opacity-90 mb-2">{pool.name}</div>

//                           <div className="grid grid-cols-3 gap-2 text-xs opacity-90">
//                             <div>
//                               <div className="text-white/70">Total</div>
//                               <div className="font-semibold">{pool.totalDonation}</div>
//                             </div>
//                             <div>
//                               <div className="text-white/70">Withdraw</div>
//                               <div className="font-semibold text-emerald-200">{pool.withdraw}</div>
//                             </div>
//                             <div>
//                               <div className="text-white/70">Next</div>
//                               <div className="font-semibold text-amber-200">
//                                 {pool.nextUpgrade === "Max Pool" ? "-" : pool.nextUpgrade}
//                               </div>
//                             </div>
//                           </div>

//                           {/* Hierarchy */}
//                           {canShowHierarchy && (
//                             <button
//                               type="button"
//                               onClick={(e) => {
//                                 e.stopPropagation()
//                                 openHierarchy(pool)
//                               }}
//                               className="absolute bottom-3 left-3 px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20 flex items-center gap-1"
//                             >
//                               <GitBranch className="w-3.5 h-3.5" />
//                               Hierarchy
//                             </button>
//                           )}
// {/* Actions (mobile): ROI + Join */}
// {/* <div className="absolute bottom-3 right-3 flex items-center gap-2">
//   <button
//     type="button"
//     onClick={(e) => {
//       e.stopPropagation()
//       setRoiPool(pool)
//       setRoiForm({ amount: parseUSD(pool.amount).toString(), months: "1", withdraw: "" })
//       setRoiResult(null)
//       setRoiOpen(true)
//     }}
//     className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20"
//   >
//     Calculate ROI
//   </button>

//   <button
//     type="button"
//     onClick={(e) => {
//       e.stopPropagation()
//       if (!isJoined) openJoinDialog(pool)
//     }}
//     disabled={isJoined || joinLoadingId === pool.id}
//     className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20 disabled:opacity-60"
//   >
//     {joinLoadingId === pool.id ? "Joining..." : isJoined ? "Joined" : "Join"}
//   </button>
// </div> */}


// {/* Actions (mobile): ROI + Join/Upgrade */}
// <div className="absolute bottom-3 right-3 flex items-center gap-2">
//   {/* <button
//     type="button"
//     onClick={(e) => {
//       e.stopPropagation()
//       setRoiPool(pool)
//       setRoiForm({ amount: parseUSD(pool.amount).toString(), months: "1", withdraw: "" })
//       setRoiResult(null)
//       setRoiOpen(true)
//     }}
//     className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20"
//   >
//     Calculate ROI
//   </button> */}

//   {(() => {
//     const isJoined = pool.active || joinedPools.includes(pool.id)
//     const showAsUpgrade = !isJoined && hasAnyJoined
//     const label = isJoined ? "Joined" : showAsUpgrade ? "Upgrade to Pool" : "Join"

//     // return (
//     //   <button
//     //     type="button"
//     //     onClick={(e) => {
//     //       e.stopPropagation()
//     //       if (isJoined) return
//     //       if (showAsUpgrade) {
//     //         setSelectedPool(pool.id)
//     //         setShowUpdateDialog(true)
//     //       } else {
//     //         openJoinDialog(pool)
//     //       }
//     //     }}
//     //     disabled={isJoined || joinLoadingId === pool.id}
//     //     className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20 disabled:opacity-60"
//     //   >
//     //     {joinLoadingId === pool.id ? "Joining..." : label}
//     //   </button>
//     // )
//     return (
//       <button
//         type="button"
//         onClick={(e) => {
//           e.stopPropagation()
//           joinOrUpgrade(pool)   // 👈 single decision point
//         }}
//         disabled={isJoined || joinLoadingId === pool.id}
//         className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20 disabled:opacity-60"
//       >
//         {joinLoadingId === pool.id ? "Joining..." : label}
//       </button>
//     )
//   })()}
// </div>


//                         </div>
//                       </div>
//                     )
//                   })}
//                 </div>
//               </div>

//               {/* Desktop / Tablet grid */}
//               <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-4">
//                 {poolData.map((pool) => {
//                   const isJoined = pool.active || joinedPools.includes(pool.id)
//                   const canShowHierarchy = isJoined && !!pool.id
//                   return (
//                     <div
//                       key={pool.id}
//                       onClick={() => handlePoolClick(pool.id)}
//                       className="relative h-[220px] p-5 rounded-2xl text-white bg-gradient-to-br from-cyan-600 to-blue-700 cursor-pointer"
//                     >
//                       {pool.active && (
//                         <span className="absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-medium bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/30 backdrop-blur">
//                           Active
//                         </span>
//                       )}

//                       <div className="text-4xl font-extrabold leading-none">{pool.amount}</div>
//                       <div className="mt-1 text-sm text-white/90">{pool.name}</div>

//                       <div className="mt-6 grid grid-cols-3 gap-3 text-sm">
//                         <div>
//                           <div className="text-white/70">Total</div>
//                           <div className="font-semibold">{pool.totalDonation}</div>
//                         </div>
//                         <div>
//                           <div className="text-white/70">Withdraw</div>
//                           <div className="font-semibold text-emerald-200">{pool.withdraw}</div>
//                         </div>
//                         <div>
//                           <div className="text-white/70">Next</div>
//                           <div className="font-semibold text-amber-200">
//                             {pool.nextUpgrade === "Max Pool" ? "-" : pool.nextUpgrade}
//                           </div>
//                         </div>
//                       </div>

//                       {/* Hierarchy */}
//                       {canShowHierarchy && (
//                         <button
//                           type="button"
//                           onClick={(e) => {
//                             e.stopPropagation()
//                             openHierarchy(pool)
//                           }}
//                           className="absolute bottom-4 left-4 px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20 flex items-center gap-1"
//                         >
//                           <GitBranch className="w-3.5 h-3.5" />
//                           Hierarchy
//                         </button>
//                       )}
// {/* Actions (mobile): ROI + Join */}
// {/* <div className="absolute bottom-3 right-3 flex items-center gap-2">
//   <button
//     type="button"
//     onClick={(e) => {
//       e.stopPropagation()
//       setRoiPool(pool)
//       setRoiForm({ amount: parseUSD(pool.amount).toString(), months: "1", withdraw: "" })
//       setRoiResult(null)
//       setRoiOpen(true)
//     }}
//     className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20"
//   >
//     Calculate ROI
//   </button>

//   <button
//     type="button"
//     onClick={(e) => {
//       e.stopPropagation()
//       if (!isJoined) openJoinDialog(pool)
//     }}
//     disabled={isJoined || joinLoadingId === pool.id}
//     className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20 disabled:opacity-60"
//   >
//     {joinLoadingId === pool.id ? "Joining..." : isJoined ? "Joined" : "Join"}
//   </button>
// </div> */}

// {/* Actions (desktop): ROI + Join/Upgrade */}
// <div className="absolute bottom-4 right-4 flex items-center gap-2">
//   {/* <button
//     type="button"
//     onClick={(e) => {
//       e.stopPropagation()
//       setRoiPool(pool)
//       setRoiForm({ amount: parseUSD(pool.amount).toString(), months: "1", withdraw: "" })
//       setRoiResult(null)
//       setRoiOpen(true)
//     }}
//     className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20"
//   >
//     Calculate ROI
//   </button> */}

//   {(() => {
//     const isJoined = pool.active || joinedPools.includes(pool.id)
//     const showAsUpgrade = !isJoined && hasAnyJoined
//     const label = isJoined ? "Joined" : showAsUpgrade ? "Upgrade to Pool" : "Join"

//     // return (
//     //   <button
//     //     type="button"
//     //     onClick={(e) => {
//     //       e.stopPropagation()
//     //       if (isJoined) return
//     //       if (showAsUpgrade) {
//     //         setSelectedPool(pool.id)
//     //         setShowUpdateDialog(true)
//     //       } else {
//     //         openJoinDialog(pool)
//     //       }
//     //     }}
//     //     disabled={isJoined || joinLoadingId === pool.id}
//     //     className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20 disabled:opacity-60"
//     //   >
//     //     {joinLoadingId === pool.id ? "Joining..." : label}
//     //   </button>
//     // )

//     return (
//       <button
//         type="button"
//         onClick={(e) => {
//           e.stopPropagation()
//           joinOrUpgrade(pool)   // 👈 one-liner
//         }}
//         disabled={isJoined || joinLoadingId === pool.id}
//         className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 backdrop-blur ring-1 ring-white/20 disabled:opacity-60"
//       >
//         {joinLoadingId === pool.id ? "Joining..." : label}
//       </button>
//     )
//   })()}
// </div>


//                     </div>
//                   )
//                 })}
//               </div>
//             </>
//           )}
//         </div>

//         {/* Referral Link */}
//         {/* Referral Link (exact UI + mobile responsive) */}
// <div className="space-y-4">
//   <Card className="bg-slate-900/70 border-slate-800 shadow-2xl rounded-2xl">
//     <CardContent className="p-4 md:p-6">
//       {/* Title */}
//       <div className="flex items-center gap-3 mb-4">
//         <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center">
//           {/* Share glyph */}
//           <svg viewBox="0 0 24 24" className="h-5 w-5 text-white">
//             <path
//               fill="currentColor"
//               d="M18 16a3 3 0 0 0-2.816 1.987L8.91 14.94a3 3 0 0 0 0-1.88l6.274-3.046A3 3 0 1 0 14 7a2.98 2.98 0 0 0 .184 1.03L7.91 11.08A3 3 0 1 0 9 13c0-.35-.06-.686-.17-1l6.444 3.14A3 3 0 1 0 18 16Z"
//             />
//           </svg>
//         </div>
//         <span className="text-slate-200 text-lg font-semibold">Referral Link</span>
//       </div>

//       {/* Link pill + Copy
//       <div className="flex items-center gap-2">
//         <div className="flex-1 bg-blue-600 rounded-lg px-3 py-2.5 sm:px-4 sm:py-3">
//           <span className="text-white font-mono text-xs sm:text-sm truncate block">
//             {referralUrl}
//           </span>
//         </div>
//         <Button
//           size="icon"
//           className="h-10 w-10 rounded-lg bg-green-600 hover:bg-green-700 text-white shrink-0"
//           onClick={handleCopyReferral}
//           aria-label="Copy referral link"
//           title="Copy"
//         >
//           <Copy className="w-4 h-4" />
//         </Button>
//       </div> */}
// {/* Link pill + Copy button */}
// <div className="flex items-center gap-2">
//   <div className="flex-1 bg-blue-600 rounded-lg px-3 py-2.5 sm:px-4 sm:py-3 overflow-hidden">
//     <span className="text-white font-mono text-xs sm:text-sm truncate block">
//       {referralUrl}
//     </span>
//   </div>
//   <Button
//     size="icon"
//     className="h-10 w-10 rounded-lg bg-green-600 hover:bg-green-700 text-white flex-shrink-0"
//     onClick={handleCopyReferral}
//     aria-label="Copy referral link"
//     title="Copy"
//   >
//     <Copy className="w-4 h-4" />
//   </Button>
// </div>

//       {/* Share row */}
//       <div className="mt-3 flex items-center gap-2">
//         <Button
//           className="flex-1 h-11 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
//           onClick={handleShareReferral}
//         >
//           <span className="inline-flex items-center">
//             <svg viewBox="0 0 24 24" className="w-4 h-4 mr-2">
//               <path
//                 fill="currentColor"
//                 d="M18 16a3 3 0 0 0-2.816 1.987L8.91 14.94a3 3 0 0 0 0-1.88l6.274-3.046A3 3 0 1 0 14 7a2.98 2.98 0 0 0 .184 1.03L7.91 11.08A3 3 0 1 0 9 13c0-.35-.06-.686-.17-1l6.444 3.14A3 3 0 1 0 18 16Z"
//               />
//             </svg>
//             Share Link
//           </span>
//         </Button>

//         <Button
//           size="icon"
//           variant="ghost"
//           className="h-11 w-11 rounded-lg bg-white/10 hover:bg-white/15 text-white border border-white/15 shrink-0"
//           onClick={() => window.open(referralUrl, "_blank")}
//           aria-label="Open link"
//           title="Open link"
//         >
//           <ExternalLink className="w-4 h-4" />
//         </Button>
//       </div>
//     </CardContent>
//   </Card>
// </div>

 
// {/* ROI + Wallet buttons (full-width row, bigger rectangle style) */}
// <div className="flex items-center justify-between gap-4 my-6">
//   <button
//     type="button"
//     onClick={() => {
//       setRoiPool(null)
//       setRoiForm({ amount: "", months: "1", withdraw: "" })
//       setRoiResult(null)
//       setRoiOpen(true)
//     }}
//     className="flex-1 px-5 py-3 rounded-lg text-base font-medium bg-gradient-to-r from-purple-500 to-pink-500 
//                hover:from-purple-600 hover:to-pink-600 text-white shadow-md transition"
//   >
//     Calculate ROI
//   </button>

// <button
//   type="button"
//   onClick={() => setWalletOpen(true)}
//   className="flex-1 px-5 py-3 rounded-lg text-base font-medium bg-gradient-to-r from-cyan-500 to-blue-600 
//              hover:from-cyan-600 hover:to-blue-700 text-white shadow-md transition"
// >
//   Wallet
// </button>

// </div>

//         {/* News Update */}
//         <Card className="bg-gradient-to-br from-green-500 via-blue-600 to-purple-600 border-0 shadow-xl overflow-hidden">
//           <CardContent className="p-0">
//             <div className="p-4">
//               <div className="flex items-center justify-between mb-4">
//                 <div className="flex items-center gap-3">
//                   <div className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center">
//                     <Bell className="w-5 h-5 text-white" />
//                   </div>
//                   <h3 className="text-lg font-semibold text:white">News Update</h3>
//                 </div>
//                 <div className="w-2 h-2 bg-red-500 rounded-full"></div>
//               </div>

//               <div className="space-y-4">
//                 <div className="bg-white/10 rounded-lg p-4 backdrop-blur-sm">
//                   <div className="flex items-center justify-between mb-2">
//                     <h4 className="font-semibold text-white">New Pool Launch</h4>
//                     <Badge className="bg-green-500/20 text-green-300 border-green-500/30 text-xs">announcement</Badge>
//                   </div>
//                   <p className="text-white/80 text-sm mb-2">$500 Pool now available with 15% APY</p>
//                   <p className="text-white/60 text-xs">2 hours ago</p>
//                 </div>

//                 <div className="bg-white/10 rounded-lg p-4 backdrop-blur-sm">
//                   <div className="flex items-center justify-between mb-2">
//                     <h4 className="font-semibold text-white">System Maintenance</h4>
//                     <Badge className="bg-orange-500/20 text-orange-300 border-orange-500/30 text-xs">maintenance</Badge>
//                   </div>
//                   <p className="text-white/80 text-sm mb-2">Scheduled maintenance on Dec 1st, 2:00 AM UTC</p>
//                   <p className="text-white/60 text-xs">1 day ago</p>
//                 </div>

//                 <Button
//                   className="w-full bg-white/20 hover:bg-white/30 text-white border-0 backdrop-blur-sm"
//                   onClick={() => router.push("/news")}
//                 >
//                   View All Updates
//                   <ExternalLink className="w-4 h-4 ml-2" />
//                 </Button>
//               </div>
//             </div>
//           </CardContent>
//         </Card>
//       </div>

//       {/* Bottom Navigation */}
//       {/* <BottomNavigation /> */}
// <Dialog open={walletOpen} onOpenChange={setWalletOpen}>
//   <DialogContent
//     className="
//       bg-slate-800 border-slate-700 text-white
//       w-[calc(100vw-2rem)] max-w-sm sm:max-w-md mx-2 sm:mx-auto
//       p-4 sm:p-6 rounded-2xl
//       max-h-[85vh] overflow-hidden
//     "
//   >
//     <DialogHeader className="space-y-1">
//       <DialogTitle className="text-lg sm:text-xl font-bold">Wallet</DialogTitle>
//       <DialogDescription className="text-slate-300 text-sm">
//         Your connected wallet and account details
//       </DialogDescription>
//     </DialogHeader>

//     {/* Scrollable body */}
//     <div className="mt-3 space-y-4 overflow-y-auto pr-1 max-h-[60vh] sm:max-h-[62vh]">

//       {/* Address row with copy */}
//       <div className="bg-slate-900/60 border border-slate-700 rounded-xl px-3 py-2.5 flex items-center justify-between gap-3">
//         <span className="text-emerald-300 font-mono text-xs sm:text-sm truncate" title={walletAddr || ""}>
//           {walletAddr ? `${walletAddr.slice(0, 10)}...${walletAddr.slice(-6)}` : "Wallet not connected"}
//         </span>
//         <button
//           onClick={() => walletAddr && copy(walletAddr)}
//           className="shrink-0 inline-flex items-center justify-center h-10 w-10 rounded-lg bg-white/5 hover:bg-white/10 ring-1 ring-white/10"
//           title="Copy"
//           aria-label="Copy wallet address"
//         >
//           <Copy className="w-4 h-4" />
//         </button>
//       </div>

//       {/* Wallet fund + progress */}
//       <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-4">
//         <div className="text-sm font-medium">
//           My Wallet Fund:
//           <span className="ml-1 opacity-90">${walletData.fund.toFixed(2)}</span>
//         </div>
//         <div className="mt-3 h-3 sm:h-4 bg-white/25 rounded-full overflow-hidden">
//           <div
//             className="h-full bg-cyan-300/90"
//             style={{ width: `${Math.min(100, Math.max(0, Math.round(walletData.fund % 100)))}%` }}
//           />
//         </div>
//       </div>

//       {/* Info rows */}
//       <div className="space-y-3">

//         {/* User ID */}
//         <div className="bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
//           <div className="flex items-center gap-2 text-slate-200">
//             <span className="inline-flex w-5 h-5 items-center justify-center rounded bg-white/10">👤</span>
//             <span className="text-sm">User ID</span>
//           </div>
//           <span className="px-2.5 py-1 rounded-lg bg-slate-700 text-white/90 text-xs sm:text-sm break-all max-w-[55%] text-right">
//             {walletData.userId || userId || "—"}
//           </span>
//         </div>

//         {/* Rank (badge — removed stray '$') */}
//         <div className="bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
//           <div className="flex items-center gap-2 text-slate-200">
//             <span className="inline-flex w-5 h-5 items-center justify-center rounded bg-white/10">🏆</span>
//             <span className="text-sm">Rank</span>
//           </div>
//           <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-100 border border-amber-400/30 text-xs sm:text-sm">
//             {walletData.rank || "—"}
//           </span>
//         </div>

//         {/* Activation Date */}
//         <div className="bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
//           <div className="flex items-center gap-2 text-slate-200">
//             <span className="inline-flex w-5 h-5 items-center justify-center rounded bg-white/10">📅</span>
//             <span className="text-sm">Activation Date</span>
//           </div>
//           <span className="px-2.5 py-1 rounded-lg bg-slate-700 text-white/90 text-xs sm:text-sm">
//             {walletData.activationDate
//               ? new Date(walletData.activationDate).toLocaleString()
//               : "—"}
//           </span>
//         </div>

//         {/* Username (optional) */}
//         <div className="bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
//           <div className="flex items-center gap-2 text-slate-200">
//             <span className="inline-flex w-5 h-5 items-center justify-center rounded bg-white/10">🧾</span>
//             <span className="text-sm">Username</span>
//           </div>
//           <span className="px-2.5 py-1 rounded-lg bg-slate-700 text-white/90 text-xs sm:text-sm truncate max-w-[55%] text-right">
//             {walletData.username || "—"}
//           </span>
//         </div>
//       </div>
//     </div>

//     {/* Sticky footer action */}
//     <div className="pt-4 sticky bottom-0 bg-slate-800 -mx-4 px-4 sm:static sm:bg-transparent sm:mx-0">
//       <Button
//         onClick={() => setWalletOpen(false)}
//         className="w-full h-11 bg-white/15 hover:bg-white/25 rounded-xl"
//       >
//         Close
//       </Button>
//       {/* Safe-area padding for iOS */}
//       <div className="pb-[env(safe-area-inset-bottom)]" />
//     </div>
//   </DialogContent>
// </Dialog>


//       {/* Upgrade Dialog */}
//       <Dialog open={showUpdateDialog} onOpenChange={setShowUpdateDialog}>
//         <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-md">
//           <DialogHeader>
//             <DialogTitle className="text-xl font-bold flex items-center gap-2">
//               <ArrowUp className="w-5 h-5 text-cyan-400" />
//               Pool Upgrade Required
//             </DialogTitle>
//             <DialogDescription className="text-slate-300">
//               {selectedPool && `Upgrade to ${poolData[selectedPool - 1]?.name} (${poolData[selectedPool - 1]?.amount})`}
//             </DialogDescription>
//           </DialogHeader>

//           {selectedPool && poolData[selectedPool - 1] && (
//             <div className="space-y-4 mt-4">
//               <Card className="bg-slate-700/50 border-slate-600">
//                 <CardContent className="p-4">
//                   <div className="text-center mb-4">
//                     <div className="text-2xl font-bold text-cyan-400 mb-1">{poolData[selectedPool - 1]?.amount}</div>
//                     <div className="text-sm text-slate-300">{poolData[selectedPool - 1]?.name}</div>
//                   </div>

//                   <div className="space-y-3">
//                     <div className="text-sm">
//                       <div className="font-semibold text-white mb-2">Leg Structure:</div>
//                       {poolData[selectedPool - 1]?.legs.map((leg, idx) => (
//                         <div key={idx} className="flex justify-between text-xs text-slate-300">
//                           <span>
//                             {leg.level}: {leg.team} team
//                           </span>
//                           <span className="text-green-400">{leg.earning}</span>
//                         </div>
//                       ))}
//                     </div>

//                     <div className="pt-3 border-t border-slate-600 space-y-2">
//                       <div className="flex justify-between text-sm">
//                         <span className="text-slate-400">Total Donation:</span>
//                         <span className="text-white font-semibold">{poolData[selectedPool - 1]?.totalDonation}</span>
//                       </div>
//                       <div className="flex justify-between text-sm">
//                         <span className="text-slate-400">Withdraw Amount:</span>
//                         <span className="text-green-400 font-semibold">{poolData[selectedPool - 1]?.withdraw}</span>
//                       </div>
//                       {poolData[selectedPool - 1]?.nextUpgrade !== "Max Pool" && (
//                         <div className="flex justify-between text-sm">
//                           <span className="text-slate-400">Next Pool:</span>
//                           <span className="text-yellow-400 font-semibold">
//                             {poolData[selectedPool - 1]?.nextUpgrade}
//                           </span>
//                         </div>
//                       )}
//                     </div>
//                   </div>
//                 </CardContent>
//               </Card>
//             </div>
//           )}

//           <div className="flex gap-3 mt-6">
//             {/* <Button
//               onClick={() => setShowUpdateDialog(false)}
//               className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700"
//             >
//               <Wallet className="w-4 h-4 mr-2" />
//               Upgrade Pool
//             </Button> */}

//             <Button
//   onClick={() => {
//     if (!selectedPool) return
//     const pool = poolData.find(p => p.id === selectedPool)
//     if (!pool) return
//     setShowUpdateDialog(false)
//     openJoinDialog(pool)
//   }}
//   className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700"
// >
//   <Wallet className="w-4 h-4 mr-2" />
//   Upgrade Pool
// </Button>

//             <Button
//               onClick={() => setShowUpdateDialog(false)}
//               variant="outline"
//               className="border-slate-600 text-slate-300 hover:bg-slate-700"
//             >
//               Cancel
//             </Button>
//           </div>
//         </DialogContent>
//       </Dialog>

//       {/* Pool-1 History Modal */}
//       <Dialog open={showHistoryModal} onOpenChange={setShowHistoryModal}>
//         <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-md">
//           <DialogHeader>
//             <DialogTitle className="text-xl font-bold flex items-center gap-2">
//               <DollarSign className="w-5 h-5 text-cyan-400" />
//               Pool-1 History
//             </DialogTitle>
//             <DialogDescription className="text-slate-300">
//               Detailed statistics and activity for Pool-1
//             </DialogDescription>
//           </DialogHeader>

//           {/* (unchanged demo content) */}
//         </DialogContent>
//       </Dialog>

//       {/* Hierarchy Modal */}
//       <Dialog open={hierarchyOpen} onOpenChange={setHierarchyOpen}>
//         <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-3xl">
//           <DialogHeader>
//             <DialogTitle className="text-xl font-bold flex items-center gap-2">
//               <GitBranch className="w-5 h-5 text-cyan-400" />
//               {hierarchyPoolName || "Hierarchy"}
//             </DialogTitle>
//             <DialogDescription className="text-slate-300">
//               {hierarchyLoading
//                 ? "Loading hierarchy…"
//                 : hierarchyError
//                 ? hierarchyError
//                 : hierarchyV2
//                 ? `Tier ${hierarchyV2.tier} • ${hierarchyV2.open ? "Open" : "Closed"}`
//                 : hierarchyOld
//                 ? `Tier ${hierarchyOld.matrix.tier} • ${hierarchyOld.matrix.open ? "Open" : "Closed"}`
//                 : "—"}
//             </DialogDescription>
//           </DialogHeader>

//           <div className="space-y-4">
//             {hierarchyLoading && <div className="text-slate-300">Please wait…</div>}

//             {/* NEW tree view */}
//             {!hierarchyLoading && hierarchyV2 && (
//               <HierarchyTreeSVG root={hierarchyV2.hierarchy} you={userId} />
//             )}

//             {/* OLD fallback grid */}
//             {!hierarchyLoading && !hierarchyV2 && hierarchyOld && (
//               <HierarchyGrid slots={hierarchyOld.matrix.slots} />
//             )}
//           </div>

//           <div className="flex gap-3 mt-6">
//             <Button onClick={() => setHierarchyOpen(false)} className="flex-1 bg-white/15 hover:bg-white/25">
//               Close
//             </Button>
//           </div>
//         </DialogContent>
//       </Dialog>
// {/* ROI Calculator Dialog */}
// <Dialog open={roiOpen} onOpenChange={setRoiOpen}>
//   <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-md">
//     <DialogHeader>
//       <DialogTitle className="text-xl font-bold">
//         Hell2Trade AI Calculator {roiPool ? `- ${roiPool.name}` : ""}
//       </DialogTitle>
//       <DialogDescription className="text-slate-300">
//         Enter investment details to project ROI.
//       </DialogDescription>
//     </DialogHeader>

//     <form onSubmit={handleRoiSubmit} className="space-y-4">
//       <div>
//         <label className="text-sm text-slate-300">Investment Amount (USDT)</label>
//         <input
//           type="number"
//           value={roiForm.amount}
//           onChange={(e) => setRoiForm({ ...roiForm, amount: e.target.value })}
//           placeholder="Min: 20 USDT"
//           className="w-full bg-slate-700/50 rounded px-3 py-2 text-white"
//           required
//         />
//       </div>
//       <div>
//         <label className="text-sm text-slate-300">Duration (Months)</label>
//         <input
//           type="number"
//           min={1}
//           max={12}
//           value={roiForm.months}
//           onChange={(e) => setRoiForm({ ...roiForm, months: e.target.value })}
//           placeholder="1–12"
//           className="w-full bg-slate-700/50 rounded px-3 py-2 text-white"
//         />
//       </div>
//       <div>
//         <label className="text-sm text-slate-300">Withdrawal Amount (Optional)</label>
//         <input
//           type="number"
//           value={roiForm.withdraw}
//           onChange={(e) => setRoiForm({ ...roiForm, withdraw: e.target.value })}
//           placeholder="Amount to withdraw"
//           className="w-full bg-slate-700/50 rounded px-3 py-2 text-white"
//         />
//       </div>
//       <Button type="submit" className="w-full bg-gradient-to-r from-blue-500 to-fuchsia-500">
//         Calculate Returns
//       </Button>
//     </form>

//     {roiResult && (
//       <div className="mt-6 space-y-2 text-sm">
//         <h3 className="font-semibold">AI Trading Projection</h3>
//         <p>Initial Investment: <span className="font-semibold">{roiResult.initial} USDT</span></p>
//         <p>Duration: <span className="font-semibold">{roiResult.months} months</span></p>
//         <p className="text-emerald-300">Minimum ROI (4%): {roiResult.minRoi.toFixed(2)} USDT</p>
//         <p className="text-emerald-300">Maximum ROI (10%): {roiResult.maxRoi.toFixed(2)} USDT</p>
//         {roiForm.withdraw && (
//           <p className="text-amber-300">After Withdrawal: {roiResult.afterWithdraw?.toFixed(2)} USDT</p>
//         )}
//         <p className="text-xs text-slate-400 mt-2">
//           💡 Txn fee deducted in BNB, final display in USDT
//         </p>
//       </div>
//     )}
//   </DialogContent>
// </Dialog>

//       {/* Join Dialog (NEW) */}
//       {/* Join Dialog (NEW) */}
// <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
//   <DialogContent
//     className="
//       bg-slate-800 border-slate-700 text-white max-w-md
//       /* mobile: take full screen */
//       w-screen h-[100dvh] !max-w-[100vw] p-0 rounded-none my-0
//       flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]
//       /* desktop/tablet: fall back to normal card */
//       sm:h-auto sm:w-full sm:!max-w-md sm:rounded-xl sm:my-8 sm:p-6
//     "
//   >
//     <DialogHeader>
//       <DialogTitle className="text-xl font-bold flex items-center gap-2">
//         <Wallet className="w-5 h-5 text-cyan-400" />
//         {joinPool ? `Join ${joinPool.name} (${joinPool.amount})` : "Join Pool"}
//       </DialogTitle>
//       <DialogDescription className="text-slate-300">
//         Send the entry amount to the pool leader wallet, then paste your transaction ID below.
//       </DialogDescription>
//     </DialogHeader>

//     {/* make the middle content scroll on mobile, keep spacing */}
//     <div className="space-y-4 mt-2 flex-1 overflow-y-auto px-4 sm:px-0">
//       {/* Pool Leader Wallet (copyable) */}
//       <div className="space-y-2">
//         <div className="text-xs text-slate-400">Pool Leader Wallet</div>
//         <div className="flex items-center gap-2">
//           <input
//             readOnly
//             value={joinPool?.poolLeaderWallet || "TXYQpV2w4HUBVvZQW3eGNKyXfzScysvRjH"}
//             className="flex-1 bg-slate-700/60 border border-slate-600 rounded px-3 py-2 text-sm text-white/90 break-all"
//           />
//           {joinPool?.poolLeaderWallet ? (
//             <Button
//               type="button"
//               onClick={() => copy(joinPool.poolLeaderWallet!)}
//               className="bg-white/15 hover:bg-white/25"
//               title="Copy"
//             >
//               <Copy className="w-4 h-4" />
//             </Button>
//           ) : null}
//         </div>
//         {!joinPool?.poolLeaderWallet && (
//           <p className="text-xs text-amber-300">
//             Leader wallet not provided by the server — it won’t be sent in the request.
//           </p>
//         )}
//       </div>

//       {/* Your Wallet (optional) */}
//       <div className="space-y-2">
//         <label className="text-xs text-slate-400">Your Wallet (optional)</label>
//         <input
//           value={joinUserWallet}
//           onChange={(e) => setJoinUserWallet(e.target.value)}
//           placeholder="e.g. TXYQ... (TRON)"
//           className="w-full bg-slate-700/60 border border-slate-600 rounded px-3 py-2 text-sm text-white"
//         />
//       </div>

//       {/* Transaction ID (required) */}
//       <div className="space-y-2">
//         <label className="text-xs text-slate-400">Transaction ID (required)</label>
//         <input
//           value={joinTxid}
//           onChange={(e) => setJoinTxid(e.target.value)}
//           placeholder="Paste your txid (hash) here"
//           className="w-full bg-slate-700/60 border border-slate-600 rounded px-3 py-2 text-sm text-white break-all"
//         />
//         <p className="text-xs text-slate-400">
//           {/* Example: 8c52d9c7c5e6c4a1e3b55e7f3a1f0e4e6d2f5c4a3e9b1a7d6f2c3e1a4b7d8f9c */}
//         </p>
//       </div>
//     </div>

//     {/* footer stays visible; adds padding on mobile, normal on desktop */}
//     <div className="flex gap-3 mt-6 px-4 pb-4 sm:px-0 sm:pb-0">
//       <Button
//         onClick={handleSubmitJoin}
//         disabled={joinSubmitting || !joinTxid.trim()}
//         className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 disabled:opacity-60"
//       >
//         {joinSubmitting ? "Submitting..." : "Submit & Join"}
//       </Button>
//       <Button
//         onClick={() => setJoinOpen(false)}
//         variant="outline"
//         className="border-slate-600 text-slate-300 hover:bg-slate-700"
//       >
//         Cancel
//       </Button>
//     </div>
//   </DialogContent>
// </Dialog>

//     </div>
//   )
// }
