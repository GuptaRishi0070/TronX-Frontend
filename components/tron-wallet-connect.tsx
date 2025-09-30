"use client"

import { Button } from "@/components/ui/button"
import { useTronWallet } from "@/hooks/use-tron-wallet"
import { Wallet, ExternalLink, Loader2 } from "lucide-react"
import { useState } from "react"

export function TronWalletConnect() {
  const { isConnected, address, isLoading, error, connectWallet, disconnectWallet, testContractCall } = useTronWallet()
  const [isTestingContract, setIsTestingContract] = useState(false)
  const [contractResult, setContractResult] = useState<string | null>(null)

  const handleTestContract = async () => {
    setIsTestingContract(true)
    setContractResult(null)

    try {
      const result = await testContractCall()
      setContractResult(result || "Contract call successful")
    } catch (error: any) {
      setContractResult(`Error: ${error.message}`)
    } finally {
      setIsTestingContract(false)
    }
  }

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Checking TronLink...</span>
      </div>
    )
  }

  if (error && !isConnected) {
    return (
      
      <div className="flex flex-col gap-2">
  
        <Button
        
          onClick={connectWallet}
          variant="outline"
          size="sm"
          className="bg-gradient-to-r from-red-500 to-orange-500 text-white border-none hover:from-red-600 hover:to-orange-600"
        >
          <Wallet className="w-4 h-4 mr-2" />
          Connect Wallet
        </Button>
        {/* <br /> */}
        <p className="text-xs text-red-400">{error}</p>
      </div>
    )
  }

  if (!isConnected) {
    return (
      <Button
        onClick={connectWallet}
        variant="outline"
        size="sm"
        className="bg-gradient-to-r from-red-500 to-orange-500 text-white border-none hover:from-red-600 hover:to-orange-600"
      >
        <Wallet className="w-4 h-4 mr-2" />
        Connect Wallet
      </Button>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-3 py-1 rounded-lg text-sm">
          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
          <span>{formatAddress(address!)}</span>
        </div>
        <Button
          onClick={disconnectWallet}
          variant="ghost"
          size="sm"
          className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
        >
          Disconnect
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <Button
          onClick={handleTestContract}
          disabled={isTestingContract}
          size="sm"
          className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-none hover:from-purple-600 hover:to-pink-600"
        >
          {isTestingContract ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Testing Contract...
            </>
          ) : (
            <>
              <ExternalLink className="w-4 h-4 mr-2" />
              Test Contract Call
            </>
          )}
        </Button>

       {contractResult && (
  <div className="text-xs p-2 bg-card rounded border">
    <strong>Result:</strong> {contractResult === "Tether USD" ? "USDT TRC20" : contractResult}
  </div>
)}

      </div>
    </div>
  )
}
