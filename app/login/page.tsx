"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

type AuthMode = "login" | "register"

// (Optional) Same password rule as backend for instant feedback:
const PWD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/
const PWD_HINT =
  "Password must be at least 8 characters long and include at least one uppercase letter, one lowercase letter, one number, and one special character"

function extractMsg(data: any, fallback: string) {
  return (
    data?.message ||
    data?.error ||
    data?.msg ||
    (Array.isArray(data?.errors) && (data.errors[0]?.message || data.errors[0]?.msg)) ||
    fallback
  )
}

export default function HomeDetails() {
  const router = useRouter()

  const [showAuthModal, setShowAuthModal] = useState(false)
  const [mode, setMode] = useState<AuthMode>("login")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [repeatPassword, setRepeatPassword] = useState("")
  const [isApiLoading, setIsApiLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  useEffect(() => {
    const authed = typeof window !== "undefined" ? localStorage.getItem("rainbnb-auth") : null
    if (authed) router.replace("/dashboard")
  }, [router])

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
      const token: string | undefined = data?.token
       const userId: string | undefined = data?.user?._id
      if (token) localStorage.setItem("rainbnb-token", token)
        if (userId) localStorage.setItem("rainbnb-user-id", userId)
      localStorage.setItem("rainbnb-auth", "true")
      setSuccessMsg("Login successful! Redirecting…")
      setTimeout(() => router.replace("/dashboard"), 1200)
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

  const onEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !isApiLoading) {
      mode === "login" ? handleApiLogin() : handleApiRegister()
    }
  }

  const canLogin = username.trim().length > 0 && password.length > 0
  const pwdInvalid = mode === "register" && password.length > 0 && !PWD_RULE.test(password)
  const pwdMismatch = mode === "register" && repeatPassword.length > 0 && repeatPassword !== password
  const canRegister = username.trim().length > 0 && password && repeatPassword && !pwdInvalid && !pwdMismatch

  return (
    <main className="min-h-screen w-full">
      {/* Header */}
      <header className="container-safe pt-5 pb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg gradient-cyan shadow-md" aria-hidden />
            <div className="flex flex-col">
              <h2 className="text-xl font-semibold text-pretty">Help2trade</h2>
              <p className="text-xs text-muted-foreground">Descentralized Poll & Ai Trading Bot</p>
            </div>
          </div>

          {/* RIGHT: Register + Login */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => openModal("register")}
              className="rounded-full px-4 py-2 text-sm font-medium bg-card hover:bg-card/90 transition"
            >
              Register
            </button>
            <button
              onClick={() => openModal("login")}
              className="rounded-full px-4 py-2 text-sm font-medium text-background bg-primary hover:opacity-90 transition"
            >
              Login
            </button>
          </div>
        </div>
      </header>

      {/* (Your details / how-it-works sections can stay the same) */}

      {/* AUTH MODAL */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-black/60" onClick={closeModal} />
          <div className="relative z-10 w-full sm:max-w-md sm:rounded-xl rounded-top-2xl bg-white dark:bg-neutral-900 shadow-2xl p-6">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-semibold">
                {mode === "login" ? "Login" : "Register"}
              </h3>
              <button onClick={closeModal} className="rounded-md px-2 py-1 text-xs bg-neutral-200 dark:bg-neutral-800 hover:opacity-90">✕</button>
            </div>

            {error && <div className="mt-3 rounded-md border border-red-300/60 bg-red-50 dark:bg-red-950/30 p-3 text-sm text-red-700 dark:text-red-200">{error}</div>}
            {successMsg && <div className="mt-3 rounded-md border border-green-300/60 bg-green-50 dark:bg-green-950/30 p-3 text-sm text-green-700 dark:text-green-200">{successMsg}</div>}

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-medium">Username</label>
                <input className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm" placeholder="Enter username" value={username} onChange={(e) => setUsername(e.target.value)} onKeyDown={onEnter} autoComplete="username" />
              </div>
              <div>
                <label className="text-xs font-medium">Password</label>
                <input
                  className={`mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm ${mode === "register" && password && !PWD_RULE.test(password) ? "border-red-400" : ""}`}
                  placeholder="Enter password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={onEnter} autoComplete={mode === "register" ? "new-password" : "current-password"} />
                {mode === "register" && password && !PWD_RULE.test(password) && <p className="mt-1 text-[11px] text-red-500">{PWD_HINT}</p>}
              </div>

              {mode === "register" && (
                <div>
                  <label className="text-xs font-medium">Repeat Password</label>
                  <input className={`mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm ${repeatPassword && repeatPassword !== password ? "border-red-400" : ""}`} placeholder="Repeat password" type="password" value={repeatPassword} onChange={(e) => setRepeatPassword(e.target.value)} onKeyDown={onEnter} autoComplete="new-password" />
                  {repeatPassword && repeatPassword !== password && <p className="mt-1 text-[11px] text-red-500">Passwords do not match.</p>}
                </div>
              )}

              <button onClick={mode === "login" ? handleApiLogin : handleApiRegister} disabled={isApiLoading || (mode === "login" ? !canLogin : !canRegister)} className="w-full rounded-lg px-4 py-2 text-sm font-medium text-background gradient-purple shadow-lg disabled:opacity-50">
                {isApiLoading ? "Please wait…" : mode === "login" ? "Login" : "Register"}
              </button>
              <button onClick={() => setMode(mode === "login" ? "register" : "login")} disabled={isApiLoading} className="w-full rounded-lg px-4 py-2 text-xs font-medium bg-card hover:bg-card/90 transition">
                {mode === "login" ? "Need an account? Register" : "Have an account? Login"}
              </button>
              <button onClick={closeModal} disabled={isApiLoading} className="w-full rounded-lg px-4 py-2 text-sm font-medium bg-card/70 hover:bg-card transition">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
