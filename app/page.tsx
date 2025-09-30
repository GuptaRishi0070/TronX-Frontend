"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useTronWallet } from "../hooks/use-tron-wallet"
import Image from "next/image"
type AuthMode = "login" | "register"

const PWD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/
const PWD_HINT =
  "Password must be at least 8 characters long and include uppercase, lowercase, number, and special character."

function extractMsg(data: any, fallback: string) {
  return (
    data?.message ||
    data?.error ||
    data?.msg ||
    (Array.isArray(data?.errors) && (data.errors[0]?.message || data.errors[0]?.msg)) ||
    fallback
  )
}

/** ---------- referral helpers ---------- */
function getReferrerId(): string | null {
  return typeof window !== "undefined" ? localStorage.getItem("rainbnb-referrer") : null
}
function setReferrerId(id: string | null) {
  if (typeof window === "undefined") return
  if (id) localStorage.setItem("rainbnb-referrer", id)
  else localStorage.removeItem("rainbnb-referrer")
}

/** ---------- token + wallet helpers (keep above component) ---------- */
function isTokenValid(token: string | null): boolean {
  if (!token) return false
  try {
    const [, payload] = token.split(".")
    const decoded = JSON.parse(atob(payload))
    return decoded?.exp ? decoded.exp * 1000 > Date.now() : true // if no exp, assume valid
  } catch {
    return false
  }
}

async function isWalletConnected(): Promise<boolean> {
  const tw = (window as any).tronWeb
  // wait a tick in case TronLink injects late
  if (!tw?.defaultAddress?.base58) {
    await new Promise((r) => setTimeout(r, 50))
  }
  return !!(window as any)?.tronWeb?.defaultAddress?.base58
}

export default function HomeDetails() {
  const router = useRouter()
  const { isConnected, isLoading, address } = useTronWallet()

  // ===== modal state for API-based auth =====
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [mode, setMode] = useState<AuthMode>("login")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [repeatPassword, setRepeatPassword] = useState("")
  const [isApiLoading, setIsApiLoading] = useState(false)
  const [isSmartLoading, setIsSmartLoading] = useState(false) // wallet check spinner
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const openModal = (targetMode: AuthMode) => {
    setMode(targetMode)
    setError(null)
    setSuccessMsg(null)
    setShowAuthModal(true)
  }
  const closeModal = () => {
    if (isApiLoading) return
    setShowAuthModal(false)
    setError(null)
    setSuccessMsg(null)
    setUsername("")
    setPassword("")
    setRepeatPassword("")
  }

  /** Capture ?ref=USER_ID once and persist */
  useEffect(() => {
    if (typeof window === "undefined") return
    const params = new URLSearchParams(window.location.search)
    const ref = params.get("ref")
    if (ref) setReferrerId(ref)
  }, [])

  // ===== auth storage =====
  const saveAuth = (token?: string, userId?: string) => {
    if (token) localStorage.setItem("rainbnb-token", token)
    if (userId) localStorage.setItem("rainbnb-user-id", userId)
  }

  // ===== traditional login/register =====
  const handleApiLogin = async () => {
    if (!username || !password) {
      setError("Enter username and password.")
      return
    }
    setError(null)
    setSuccessMsg(null)
    setIsApiLoading(true)
    try {
      const res = await fetch(`/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data?.status === false) {
        throw new Error(extractMsg(data, "Login failed"))
      }
      saveAuth(data?.token, data?.user?._id)
      setSuccessMsg("Login successful! Redirecting…")
       localStorage.removeItem("rainbnb-token")
      // setTimeout(() => router.replace("/dashboard"), 800)
    } catch (e: any) {
      setError(e?.message || "Network error. Try again.")
    } finally {
      setIsApiLoading(false)
    }
  }

  const handleApiRegister = async () => {
    if (!username || !password || !repeatPassword) {
      setError("Fill all fields.")
      return
    }
    if (!PWD_RULE.test(password)) {
      setError(PWD_HINT)
      return
    }
    if (password !== repeatPassword) {
      setError("Passwords do not match.")
      return
    }

    setError(null)
    setSuccessMsg(null)
    setIsApiLoading(true)
    try {
      const res = await fetch(`/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ username, password, repeatPassword }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data?.status === false) {
        throw new Error(extractMsg(data, "Registration failed"))
      }
      setMode("login")
      setSuccessMsg("Registration successful! Please log in.")
    } catch (e: any) {
      setError(e?.message || "Network error. Try again.")
    } finally {
      setIsApiLoading(false)
    }
  }

  const isTronLinkDiscover = () => {
    if (typeof navigator === "undefined") return false
    const ua = navigator.userAgent || ""
    return /tronlink|TronLink/i.test(ua)
  }

  // const navigateToDashboardWebviewSafe = () => {
  //   const target = "/dashboard"

  //   // Prefer SPA nav for normal browsers
  //   if (!isTronLinkDiscover()) {
  //     try { router.replace(target) } catch {}
  //     // Fallback in case SPA nav doesn't change path (rare)
  //     // setTimeout(() => {
  //     //   if (!window.location.pathname.startsWith("/dashboard")) {
  //     //     window.location.replace(target)
  //     //   }
  //     // }, 150)
  //     return
  //   }

  //   // TronLink Discover: hard navigation to ensure repaint
  //   window.location.replace(target)
  // }

  const navigateToDashboardWebviewSafe = () => {
    const target = "/dashboard"
    if (!isTronLinkDiscover()) {
      try { router.replace(target) } catch { }
      return
    }
    window.location.replace(target)
  }
  const tryWalletJwtLogin = async (): Promise<boolean> => {
    try {
      const provider = (window as any).tronLink
      const tw = (window as any).tronWeb || provider?.tronWeb
      if (!provider || !tw) return false

      // Ask wallet to connect
      await provider.request?.({ method: "tron_requestAccounts" })

      // Wait a bit for defaultAddress (mobile can inject late)
      if (!tw?.defaultAddress?.base58) {
        for (let i = 0; i < 20; i++) {
          await new Promise((r) => setTimeout(r, 50))
          if ((window as any)?.tronWeb?.defaultAddress?.base58) break
        }
      }
      const addr = (window as any)?.tronWeb?.defaultAddress?.base58
      if (!addr) return false

      const referrerId = getReferrerId()
      const base = window.location.origin

      // 1) Get nonce
      const nonceResp = await fetch(`${base}/api/auth/none`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        cache: "no-store",
        body: JSON.stringify({ address: addr, referrerId }),
      })
      if (!nonceResp.ok) return false
      const nonceJson = await nonceResp.json().catch(() => ({}))
      const nonce = nonceJson?.nonce ?? nonceJson?.data?.nonce
      if (!nonce) return false

      // 2) Sign
      const signature = await tw.trx.signMessageV2(nonce)

      // 3) Verify
      const verifyResp = await fetch(`${base}/api/auth/wallet/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        cache: "no-store",
        body: JSON.stringify({ address: addr, signature, nonce, referrerId }),
      })
      if (!verifyResp.ok) return false

      const data = await verifyResp.json().catch(() => ({}))
      const token =
        data?.token ?? data?.data?.token ?? data?.result?.token ?? null
      const userId =
        data?.user?._id ?? data?.data?.user?._id ?? data?.data?.userId ?? data?.result?.userId ?? undefined

      if (!token) return false

      // Save auth + clear referrer
      saveAuth(token, userId)
      setReferrerId(null)

      return true
    } catch {
      return false
    }
  }

  async function isWalletConnected(): Promise<boolean> {
    const tw = (window as any).tronWeb
    if (!tw?.defaultAddress?.base58) {
      for (let i = 0; i < 20; i++) { // wait up to ~1s
        await new Promise((r) => setTimeout(r, 50))
        if ((window as any)?.tronWeb?.defaultAddress?.base58) break
      }
    }
    return !!(window as any)?.tronWeb?.defaultAddress?.base58
  }

  const handleSmartLogin = async () => {
    setIsSmartLoading(true)
    const ok = await tryWalletJwtLogin()
    setIsSmartLoading(false)

    if (ok) {
      setShowAuthModal(false)
      navigateToDashboardWebviewSafe()
    } else {
      openModal("login")
    }
  }
  const onEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !isApiLoading) {
      mode === "login" ? handleApiLogin() : handleApiRegister()
    }
  }

  const canLogin = username.trim().length > 0 && password.length > 0
  const pwdInvalid = mode === "register" && password.length > 0 && !PWD_RULE.test(password)
  const pwdMismatch = mode === "register" && repeatPassword.length > 0 && repeatPassword !== password
  const canRegister = username.trim().length > 0 && password && repeatPassword && !pwdInvalid && !pwdMismatch

  // validate token + wallet before redirect to avoid loops
  useEffect(() => {
    let cancelled = false

    async function run() {
      // guard: only run on client
      if (typeof window === "undefined") return

      const token = localStorage.getItem("rainbnb-token")
      if (!token) return

      // 1) quick token check
      if (!isTokenValid(token)) {
        localStorage.removeItem("rainbnb-token")
        localStorage.removeItem("rainbnb-user-id")
        return
      }

      // 2) wallet connected?
      const connected = await isWalletConnected()
      if (cancelled) return

      if (!connected) {
        // wallet is not available -> drop stale token to stop redirect loop
        localStorage.removeItem("rainbnb-token")
        localStorage.removeItem("rainbnb-user-id")
        return
      }

      // 3) ask backend if token is still valid
      // try {
      //   console.log("[token-check] validating token with backend",token)
      //   const res = await fetch("/api/auth/validate", {
      //     method: "POST",
      //     headers: { "Content-Type": "application/json" },
      //     body: JSON.stringify({ token }),
      //   })
      //   const data = res.ok ? await res.json() : { valid: false }
      //   if (cancelled) return

      //   if (data?.valid) {
      //     router.replace("/dashboard")
      //   } else {
      //     localStorage.removeItem("rainbnb-token")
      //     localStorage.removeItem("rainbnb-user-id")
      //   }
      // } catch {
      //   // network/validate failed -> don't redirect with a possibly bad token
      //   localStorage.removeItem("rainbnb-token")
      //   localStorage.removeItem("rainbnb-user-id")
      // }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [router])

  return (
    <main className="min-h-screen w-full">
      {/* Header */}
      <header className="container-safe pt-5 pb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Help2trade Logo"
              className="h-32 w-32 object-contain rounded-2xl shadow-xl border border-gray-200 p-4 bg-black hover:scale-105 transition-transform duration-300"
            />

            <div className="flex flex-col">
              <h3 className="text-xl font-semibold text-pretty">Help2trade</h3>
              <p className="text-xs text-muted-foreground">Descentralized Poll & Ai Trading Bot</p>
            </div>
          </div>

          {/* RIGHT: single smart Login + Register */}
          <div className="flex items-center gap-2">
           
            <button
              onClick={handleSmartLogin}
              className="rounded-full px-4 py-2 text-sm font-medium text-background bg-primary hover:opacity-90 transition disabled:opacity-50"
              disabled={isApiLoading || isSmartLoading}
              aria-label="Login"
            >
              {isSmartLoading ? "Checking wallet..." : "Login"}
            </button>
          </div>
        </div>
      </header>

      {/* Details Section */}
      {/* <section className="container-safe py-6">
        <div className="grid gap-8 md:grid-cols-2 items-start">
          <div className="space-y-4">
            <h2 className="text-3xl md:text-4xl font-semibold text-pretty">
              Smart pool donation platform that connects to the Tron blockchain
            </h2>
            <p className="leading-relaxed text-zinc-100 dark:text-zinc-100">
              Help2Trade is a decentralized donation pool connecting 14 global members together. Each member contributes $2, forming a $28 payout for the topper. Transparent, peer-to-peer support encourages community growth. After receiving funds, members can upgrade to the next pool with $20, continuing progress and impact through simple, low-cost, worldwide giving. </p>
            Help2trade is a transparent, pool-based earning system built on the Tron blockchain. 
Join Pools & Ai Trading bot start from just $2 and scale across 10 levels. Withdraw to your income wallet, upgrade to higher pools, and grow your network via referrals.
            <ul className="list-disc pl-5 mt-3 space-y-2 text-zinc-200 dark:text-zinc-200 marker:text-zinc-400">
              <li>Start with Pool 1 for just $2, then upgrade as you earn.</li>
              <li>Connect your crypto wallet directly using TronLink Pro.</li>
              <li>Enjoy instant, on-chain transaction confirmations.</li>
              <li>Use a mobile-first, fully responsive Web3 dApp.</li>

            </ul>
            <div className="flex gap-3 pt-2">
              <button
                onClick={handleSmartLogin}
                className="rounded-lg px-4 py-2 text-sm font-medium text-background gradient-purple shadow-lg"
                disabled={isSmartLoading}
              >
                {isSmartLoading ? "Checking wallet..." : "Login & Connect Tron"}
              </button>
              <a
                href="#how-it-works"
                className="rounded-lg px-4 py-2 text-sm font-medium bg-card hover:bg-card/90 transition"
              >
                How it works
              </a>
            </div>
          </div>

          <div className="rounded-2xl p-5 bg-card shadow-lg">
            <div className="rounded-xl p-4 gradient-cyan shadow-inner">
              <p className="text-sm">Connection Status</p>
              <div className="mt-2 text-xs">
                {isConnected && address ? (
                  <div className="break-all">
                    Connected: <span className="font-mono">{address}</span>
                  </div>
                ) : (
                  <div>Wallet not connected. Use TronLink Pro to continue.</div>
                )}
              </div>
            </div>
            <div className="mt-4 rounded-xl p-4 gradient-pink">
              <p className="text-sm font-medium">AI Trading Pools Overview</p>
              <p className="text-xs mt-2 opacity-90">
                10 pools with predefined donation, withdraw, and next-upgrade targets.
              </p>
            </div>
          </div>
        </div>
      </section> */}
<section className="container-safe py-6">
  <div className="grid gap-8 md:grid-cols-2 items-start">
    {/* Left side content */}
    <div className="space-y-4">
      <h2 className="text-3xl md:text-4xl font-semibold text-pretty">
        Smart pool donation platform that connects to the Tron blockchain
      </h2>
      <p className="text-muted-foreground leading-relaxed">
        Help2trade is a transparent, pool-based earning system built on the Tron blockchain. 
        Join Pools & Ai Trading bot start from just $2 and scale across 10 levels. Withdraw to your income wallet, upgrade to higher pools, and grow your network via referrals.
      </p>
      <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
        <li>Start at Pool-1 ($2), upgrade as you earn</li>
        <li>Direct wallet connection via TronLink Pro</li>
        <li>Instant on-chain confirmations</li>
        <li>Fully responsive, mobile-first dApp</li>
      </ul>
      <div className="flex gap-3 pt-2">
        <button
          onClick={handleSmartLogin}
          className="rounded-lg px-4 py-2 text-sm font-medium text-background gradient-purple shadow-lg"
          disabled={isSmartLoading}
        >
          {isSmartLoading ? "Checking wallet..." : "Login & Connect Tron"}
        </button>
        <a
          href="#how-it-works"
          className="rounded-lg px-4 py-2 text-sm font-medium bg-card hover:bg-card/90 transition"
        >
          How it works
        </a>
      </div>
    </div>

    {/* Right side cards */}
    <div className="space-y-6">
      {/* Card 1 */}
      <div className="rounded-2xl p-5 bg-card shadow-lg">
        <div className="rounded-xl p-4 gradient-cyan shadow-inner">
          <p className="text-sm">Connection Status</p>
          <div className="mt-2 text-xs">
            <div className="break-all">
              {isConnected && address ? (
                <>Connected: <span className="font-mono">{address}</span></>
              ) : (
                <>Wallet not connected. Use TronLink Pro to continue.</>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Card 2 */}
      <div className="rounded-2xl p-5 bg-card shadow-lg">
        <div className="rounded-xl p-4 gradient-cyan shadow-inner">
          <p className="text-sm">Connection Status</p>
          <div className="mt-2 text-xs">
            Wallet not connected. Use TronLink Pro to continue.
          </div>
        </div>
      </div>

      {/* Card 3 */}
      <div className="rounded-2xl p-5 bg-card shadow-lg">
        <div className="rounded-xl p-4 gradient-cyan shadow-inner">
          <p className="text-sm">Connection Status</p>
          <div className="mt-2 text-xs">
            Another status card here...
          </div>
        </div>
      </div>

      {/* Extra Info Block */}
      <div className="mt-4 rounded-xl p-4 gradient-pink">
        <p className="text-sm font-medium">AI Trading Pools Overview</p>
        <p className="text-xs mt-2 opacity-90">
          10 pools with predefined donation, withdraw, and next-upgrade targets.
        </p>
      </div>
    </div>
  </div>
</section>

      {/* How it works */}
      {/* <section id="how-it-works" className="container-safe py-8">
        <h3 className="text-2xl font-semibold mb-3">How it works</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl p-4 bg-card">
            <h4 className="font-medium mb-1">1. Connect Wallet</h4>
            <p className="text-sm text-muted-foreground">Open with TronLink Pro and connect.</p>
          </div>
          <div className="rounded-xl p-4 bg-card">
            <h4 className="font-medium mb-1">2. Join Pool</h4>
            <p className="text-sm text-muted-foreground">Start from Pool-1 ($2) and level up.</p>
          </div>
          <div className="rounded-xl p-4 bg-card">
            <h4 className="font-medium mb-1">3. Earn</h4>
            <p className="text-sm text-muted-foreground">Earnings flow to your income wallet.</p>
          </div>
          <div className="rounded-xl p-4 bg-card">
            <h4 className="font-medium mb-1">4. Withdraw</h4>
            <p className="text-sm text-muted-foreground">Withdraw and upgrade when eligible.</p>
          </div>
        </div>
      </section> */}
      {/* How it works */}
      <section id="how-it-works" className="container-safe py-8">
        <h3 className="text-2xl font-semibold mb-3">How it works</h3>
        <div className="grid gap-4 sm:grid-cols-2">

          <div className="rounded-xl p-4 bg-card">
            <h4 className="font-medium mb-1">1. Download TronLink Pro</h4>
            <p className="text-sm text-muted-foreground">
              Download the TronLink Pro app from the Play Store.
            </p>
          </div>

          <div className="rounded-xl p-4 bg-card">
            <h4 className="font-medium mb-1">2. Create a Wallet</h4>
            <p className="text-sm text-muted-foreground">
              Create your wallet, then deposit USDT (TRC20).
            </p>
          </div>

          <div className="rounded-xl p-4 bg-card">
            <h4 className="font-medium mb-1">3. Connect Your Wallet</h4>
            <p className="text-sm text-muted-foreground">
              Open TronLink Pro, go to Discover, paste the referral link in the search box, and approve it.
            </p>
          </div>

          <div className="rounded-xl p-4 bg-card">
            <h4 className="font-medium mb-1">4. Join a Pool</h4>
            <p className="text-sm text-muted-foreground">
              Start with Pool-1 for $2 and level up as you progress.
            </p>
          </div>

          <div className="rounded-xl p-4 bg-card">
            <h4 className="font-medium mb-1">5. Withdraw Earnings</h4>
            <p className="text-sm text-muted-foreground">
              Your earnings are credited directly to your wallet, and you can withdraw anytime.
            </p>
          </div>

        </div>
      </section>



<section className="container-safe py-8">
  <h3 className="text-2xl font-semibold mb-4">See it in action</h3>

  <div className="grid gap-6 md:grid-cols-2">
    {/* Image 1 */}
    <figure className="rounded-2xl overflow-hidden bg-card ring-1 ring-white/10 shadow-lg">
      <Image
        src="/new.jpeg"                      // <-- your path
        alt="Help2Trade dashboard preview"
        width={1400}
        height={920}
        sizes="(max-width: 768px) 100vw, 50vw"
        className="w-full h-auto object-cover"
        priority
      />
      <figcaption className="text-xs md:text-sm text-zinc-300 px-4 py-3">
        Clean dark UI with wallet connection and pool overview.
      </figcaption>
    </figure>

    
  </div>
</section>
      {/* AUTH MODAL (Login/Register) */}
      {/* {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-black/60" onClick={closeModal} />
          <div className="relative z-10 w-full sm:max-w-md sm:rounded-xl rounded-top-2xl bg-slate-800 border border-slate-700 shadow-2xl p-6 text-white">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-semibold">{mode === "login" ? "Login" : "Register"}</h3>
              <button
                onClick={closeModal}
                className="rounded-md px-2 py-1 text-xs bg-neutral-200 dark:bg-neutral-800 hover:opacity-90"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mt-3 rounded-md border border-red-300/60 bg-red-50 dark:bg-red-950/30 p-3 text-sm text-red-700 dark:text-red-200">
                {error}
              </div>
            )}
            {successMsg && (
              <div className="mt-3 rounded-md border border-green-300/60 bg-green-50 dark:bg-green-950/30 p-3 text-sm text-green-700 dark:text-green-200">
                {successMsg}
              </div>
            )}

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-medium">Username</label>
                <input
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  onKeyDown={onEnter}
                  autoComplete="username"
                />
              </div>
              <div>
                <label className="text-xs font-medium">Password</label>
                <input
                  className={`mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm ${mode === "register" && password && !PWD_RULE.test(password) ? "border-red-400" : ""
                    }`}
                  placeholder="Enter password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={onEnter}
                  autoComplete={mode === "register" ? "new-password" : "current-password"}
                />
                {mode === "register" && password && !PWD_RULE.test(password) && (
                  <p className="mt-1 text-[11px] text-red-500">{PWD_HINT}</p>
                )}
              </div>

              {mode === "register" && (
                <div>
                  <label className="text-xs font-medium">Repeat Password</label>
                  <input
                    className={`mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm ${repeatPassword && repeatPassword !== password ? "border-red-400" : ""
                      }`}
                    placeholder="Repeat password"
                    type="password"
                    value={repeatPassword}
                    onChange={(e) => setRepeatPassword(e.target.value)}
                    onKeyDown={onEnter}
                    autoComplete="new-password"
                  />
                  {repeatPassword && repeatPassword !== password && (
                    <p className="mt-1 text-[11px] text-red-500">Passwords do not match.</p>
                  )}
                </div>
              )}

              <button
                onClick={mode === "login" ? handleApiLogin : handleApiRegister}
                disabled={isApiLoading || (mode === "login" ? !canLogin : !canRegister)}
                className="w-full rounded-lg px-4 py-2 text-sm font-medium text-background gradient-purple shadow-lg disabled:opacity-50"
              >
                {isApiLoading ? "Please wait…" : mode === "login" ? "Login" : "Register"}
              </button>
              <button
                onClick={() => setMode(mode === "login" ? "register" : "login")}
                disabled={isApiLoading}
                className="w-full rounded-lg px-4 py-2 text-xs font-medium bg-card hover:bg-card/90 transition"
              >
                {mode === "login" ? "Need an account? Register" : "Have an account? Login"}
              </button>
              <button
                onClick={closeModal}
                disabled={isApiLoading}
                className="w-full rounded-lg px-4 py-2 text-sm font-medium bg-card/70 hover:bg-card transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )} */}
    </main>
  )
}
