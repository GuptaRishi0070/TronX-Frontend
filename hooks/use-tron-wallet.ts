"use client"

import { useState, useEffect, useCallback } from "react"

declare global {
  interface Window {
    tronWeb?: any
    tronLink?: any
  }
}

interface TronWalletState {
  isConnected: boolean
  address: string | null
  isLoading: boolean
  error: string | null
}

export function useTronWallet() {
  const [walletState, setWalletState] = useState<TronWalletState>({
    isConnected: false,
    address: null,
    isLoading: true,
    error: null,
  })

  // Check if TronLink is installed and connected
  const checkTronLink = useCallback(async () => {
    try {
      if (typeof window === "undefined") return

      // Wait for TronLink to load
      let attempts = 0
      while (!window.tronWeb && attempts < 50) {
        await new Promise((resolve) => setTimeout(resolve, 100))
        attempts++
      }

      if (!window.tronWeb) {
        setWalletState((prev) => ({
          ...prev,
          isLoading: false,
          error: "TronLink not detected. Please install TronLink Pro.",
        }))
        return
      }

      // Check if wallet is connected
      if (window.tronWeb.defaultAddress.base58) {
        setWalletState({
          isConnected: true,
          address: window.tronWeb.defaultAddress.base58,
          isLoading: false,
          error: null,
        })
      } else {
        setWalletState((prev) => ({
          ...prev,
          isLoading: false,
          error: null,
        }))
      }
    } catch (error) {
      console.error("Error checking TronLink:", error)
      setWalletState((prev) => ({
        ...prev,
        isLoading: false,
        error: "Failed to connect to TronLink",
      }))
    }
  }, [])

  // Connect wallet
  const connectWallet = useCallback(async () => {
    try {
      if (!window.tronWeb) {
        throw new Error("TronLink not detected")
      }

      setWalletState((prev) => ({ ...prev, isLoading: true, error: null }))

      // Request account access
      const accounts = await window.tronWeb.request({
        method: "tron_requestAccounts",
      })

      if (accounts && accounts.length > 0) {
        setWalletState({
          isConnected: true,
          address: accounts[0],
          isLoading: false,
          error: null,
        })
      }
    } catch (error: any) {
      console.error("Error connecting wallet:", error)
      setWalletState((prev) => ({
        ...prev,
        isLoading: false,
        error: error.message || "Failed to connect wallet",
      }))
    }
  }, [])

  // Disconnect wallet
  const disconnectWallet = useCallback(() => {
    setWalletState({
      isConnected: false,
      address: null,
      isLoading: false,
      error: null,
    })
  }, [])

  // Test contract call
  const testContractCall = useCallback(async () => {
    try {
      if (!window.tronWeb || !walletState.isConnected) {
        throw new Error("Wallet not connected")
      }

      // Placeholder contract address (TRC20 USDT contract on Tron mainnet)
      const contractAddress = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t"

      // Get contract instance
      const contract = await window.tronWeb.contract().at(contractAddress)

      // Call a read-only function (e.g., name() for TRC20 tokens)
      const result = await contract.name().call()

      console.log("[v0] Contract call result:", result)
      return result
    } catch (error: any) {
      console.error("Error calling contract:", error)
      throw error
    }
  }, [walletState.isConnected])

  useEffect(() => {
    checkTronLink()

    // Listen for account changes
    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length > 0) {
        setWalletState((prev) => ({
          ...prev,
          isConnected: true,
          address: accounts[0],
        }))
      } else {
        setWalletState((prev) => ({
          ...prev,
          isConnected: false,
          address: null,
        }))
      }
    }

    // Define the message event listener
    // const messageEventListener = (event: MessageEvent<any>) => {
    //   if (event.data.message && event.data.message.action === "accountsChanged") {
    //     handleAccountsChanged(event.data.message.data)
    //   }
    // }

    // Listen for TronLink events
     if (window.tronWeb) {
      window.addEventListener("message", (event) => {
        if (event.data.message && event.data.message.action === "accountsChanged") {
          handleAccountsChanged(event.data.message.data)
        }
      })
    }

    return () => {
      window.removeEventListener("message", (event) => {
        if (event.data.message && event.data.message.action === "accountsChanged") {
          handleAccountsChanged(event.data.message.data)
        }
      })
    }
  }, [checkTronLink])

  return {
    ...walletState,
    connectWallet,
    disconnectWallet,
    testContractCall,
  }
}
// "use client"

// import { useState, useEffect, useCallback, useRef } from "react"

// declare global {
//   interface Window {
//     tronWeb?: any
//     tronLink?: { request?: (opts: { method: string }) => Promise<any> } & any
//   }
// }

// interface TronWalletState {
//   isConnected: boolean
//   address: string | null
//   isLoading: boolean
//   error: string | null
// }

// type VerifyResponse = {
//   status: boolean
//   token?: string
//   user?: { _id: string; username?: string; address: string }
//   message?: string
// }

// export function useTronWallet() {
//   const [walletState, setWalletState] = useState<TronWalletState>({
//     isConnected: false,
//     address: null,
//     isLoading: true,
//     error: null,
//   })
//   const messageHandlerRef = useRef<(ev: MessageEvent) => void>(null)

//   const getActiveAddress = useCallback((): string | null => {
//     const addr = window.tronWeb?.defaultAddress?.base58
//     return addr || null
//   }, [])

//   const setConnectedFromNode = useCallback(() => {
//     const addr = getActiveAddress()
//     setWalletState((prev) => ({
//       ...prev,
//       isConnected: Boolean(addr),
//       address: addr,
//       isLoading: false,
//       error: null,
//     }))
//   }, [getActiveAddress])

//   const checkTronLink = useCallback(async () => {
//     try {
//       if (typeof window === "undefined") return
//       let attempts = 0
//       while (!window.tronWeb && attempts < 80) {
//         await new Promise((r) => setTimeout(r, 100))
//         attempts++
//       }
//       if (!window.tronWeb) {
//         setWalletState((prev) => ({
//           ...prev,
//           isLoading: false,
//           error: "TronLink not detected. Please install TronLink Pro.",
//         }))
//         return
//       }
//       setConnectedFromNode()
//     } catch {
//       setWalletState((prev) => ({
//         ...prev,
//         isLoading: false,
//         error: "Failed to connect to TronLink",
//       }))
//     }
//   }, [setConnectedFromNode])

//   const connectWallet = useCallback(async () => {
//     try {
//       setWalletState((p) => ({ ...p, isLoading: true, error: null }))
//       if (window.tronLink?.request) {
//         await window.tronLink.request({ method: "tron_requestAccounts" })
//       }
//       await new Promise((r) => setTimeout(r, 150))
//       const addr = getActiveAddress()
//       if (!addr) throw new Error("No address returned from wallet")
//       setWalletState({ isConnected: true, address: addr, isLoading: false, error: null })
//       return addr
//     } catch (e: any) {
//       setWalletState((p) => ({ ...p, isLoading: false, error: e?.message || "Failed to connect wallet" }))
//       throw e
//     }
//   }, [getActiveAddress])

//   const signMessage = useCallback(async (message: string) => {
//     const tw = window.tronWeb || window.tronLink?.tronWeb
//     if (!tw?.trx?.sign && !tw?.trx?.signMessageV2) throw new Error("No signing method available")
//     if (tw.trx.signMessageV2) return tw.trx.signMessageV2(message)
//     return tw.trx.sign(message)
//   }, [])

//   // Full nonce → sign → verify → token flow (calls our Next API)
//   const loginWithTron = useCallback(async () => {
//     const addr = walletState.address || (await connectWallet())
//     if (!addr) throw new Error("Wallet not connected.")

//     const nonceRes = await fetch(`/api/auth/nonce?address=${addr}`)
//     const { nonce, status: nonceOk, message: nonceErr } = await nonceRes.json().catch(() => ({ status: false }))
//     if (!nonceRes.ok || !nonceOk || !nonce) throw new Error(nonceErr || "Could not get login nonce.")

//     const message = [
//       "RainBNB Login",
//       `Address: ${addr}`,
//       `Nonce: ${nonce}`,
//       `Timestamp: ${Date.now()}`,
//       "Only sign this message on rainbnb.app",
//     ].join("\n")

//     const signature = await signMessage(message)
//     if (!signature) throw new Error("Signature was not created.")

//     const verifyRes = await fetch(`/api/auth/verify`, {
//       method: "POST",
//       headers: { "Content-Type": "application/json", Accept: "application/json" },
//       body: JSON.stringify({ address: addr, message, signature }),
//     })
//     const data: VerifyResponse = await verifyRes.json().catch(() => ({ status: false }))
//     if (!verifyRes.ok || !data?.status) throw new Error(data?.message || "Wallet verify failed.")

//     return data // { token, user }
//   }, [connectWallet, signMessage, walletState.address])

//   useEffect(() => {
//     checkTronLink()

//     const onMessage = (event: MessageEvent<any>) => {
//       const msg = event?.data?.message
//       if (!msg?.action) return

//       if (msg.action === "accountsChanged") {
//         const next = (msg.data || [])[0] || getActiveAddress()
//         setWalletState((prev) => ({ ...prev, isConnected: Boolean(next), address: next || null }))
//       }
//       if (msg.action === "setNode" || msg.action === "setChain") {
//         setConnectedFromNode()
//       }
//     }

//     messageHandlerRef.current = onMessage
//     window.addEventListener("message", onMessage)

//     const poll = setInterval(() => {
//       const addr = getActiveAddress()
//       setWalletState((prev) =>
//         prev.address === addr ? prev : { ...prev, isConnected: Boolean(addr), address: addr || null }
//       )
//     }, 2000)

//     return () => {
//       if (messageHandlerRef.current) window.removeEventListener("message", messageHandlerRef.current)
//       clearInterval(poll)
//     }
//   }, [checkTronLink, getActiveAddress, setConnectedFromNode])

//   return {
//     ...walletState,
//     tronWeb: (typeof window !== "undefined" && (window.tronWeb || window.tronLink?.tronWeb)) || null,
//     connectWallet,
//     loginWithTron,
//   }
// }
