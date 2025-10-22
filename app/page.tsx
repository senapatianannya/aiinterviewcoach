"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import SplashScreen from "@/components/splash-screen"
import LandingPage from "@/components/landing-page"

export default function Home() {
  const [isLoading, setIsLoading] = useState(true)
  const [showSplash, setShowSplash] = useState(true)
  const [user, setUser] = useState(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const checkAuth = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      setUser(session?.user || null)
      setIsLoading(false)
    }

    checkAuth()
  }, [supabase])

  useEffect(() => {
    if (showSplash) {
      const timer = setTimeout(() => {
        setShowSplash(false)
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [showSplash])

  if (isLoading || showSplash) {
    return <SplashScreen />
  }

  if (user) {
    router.push("/dashboard")
    return null
  }

  return <LandingPage />
}
