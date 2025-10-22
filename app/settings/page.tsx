"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import Link from "next/link"
import Sidebar from "@/components/sidebar"
import MobileNav from "@/components/mobile-nav"
import { ArrowLeft, Bell, Lock, Palette, HelpCircle, LogOut, Moon, Sun } from "lucide-react"

export default function SettingsPage() {
  const [darkMode, setDarkMode] = useState(true)
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [feedbackAlerts, setFeedbackAlerts] = useState(true)
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast()

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut()
      toast({
        title: "Success",
        description: "Signed out successfully",
      })
      router.push("/")
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
    }
  }

  const handleDarkModeToggle = () => {
    setDarkMode(!darkMode)
    if (!darkMode) {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
    toast({
      title: "Success",
      description: `Dark mode ${!darkMode ? "enabled" : "disabled"}`,
    })
  }

  const handleEmailNotificationsToggle = () => {
    setEmailNotifications(!emailNotifications)
    toast({
      title: "Success",
      description: `Email notifications ${!emailNotifications ? "enabled" : "disabled"}`,
    })
  }

  const handleFeedbackAlertsToggle = () => {
    setFeedbackAlerts(!feedbackAlerts)
    toast({
      title: "Success",
      description: `Feedback alerts ${!feedbackAlerts ? "enabled" : "disabled"}`,
    })
  }

  return (
    <>
      <Sidebar />
      <div className="min-h-screen bg-background md:ml-64 pt-16 md:pt-0 pb-20 md:pb-0">
        {/* Header */}
        <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-16 md:top-0 z-40">
          <div className="px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
            <Link href="/dashboard">
              <Button variant="ghost" className="text-foreground hover:bg-card gap-2">
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Back</span>
              </Button>
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">Settings</h1>
            <div className="w-10"></div>
          </div>
        </header>

        {/* Main Content */}
        <main className="px-4 sm:px-6 lg:px-8 py-8">
          <div className="max-w-2xl mx-auto space-y-6">
            {/* Preferences */}
            <Card className="p-6 sm:p-8 border-border bg-card">
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Palette className="w-5 h-5 text-primary" />
                Preferences
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-card/50 border border-border/50 hover:border-primary/30 transition-colors">
                  <div className="flex items-center gap-3">
                    {darkMode ? <Moon className="w-5 h-5 text-primary" /> : <Sun className="w-5 h-5 text-primary" />}
                    <div>
                      <p className="font-medium text-foreground">Dark Mode</p>
                      <p className="text-sm text-muted-foreground">Currently {darkMode ? "enabled" : "disabled"}</p>
                    </div>
                  </div>
                  <button
                    onClick={handleDarkModeToggle}
                    className={`w-12 h-6 rounded-full transition-colors ${darkMode ? "bg-primary" : "bg-muted"}`}
                  />
                </div>
              </div>
            </Card>

            {/* Notifications */}
            <Card className="p-6 sm:p-8 border-border bg-card">
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Bell className="w-5 h-5 text-primary" />
                Notifications
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-card/50 border border-border/50 hover:border-primary/30 transition-colors">
                  <div>
                    <p className="font-medium text-foreground">Email Notifications</p>
                    <p className="text-sm text-muted-foreground">Get notified about your interviews</p>
                  </div>
                  <button
                    onClick={handleEmailNotificationsToggle}
                    className={`w-12 h-6 rounded-full transition-colors ${
                      emailNotifications ? "bg-primary" : "bg-muted"
                    }`}
                  />
                </div>
                <div className="flex items-center justify-between p-4 rounded-lg bg-card/50 border border-border/50 hover:border-primary/30 transition-colors">
                  <div>
                    <p className="font-medium text-foreground">Feedback Alerts</p>
                    <p className="text-sm text-muted-foreground">Get notified when feedback is ready</p>
                  </div>
                  <button
                    onClick={handleFeedbackAlertsToggle}
                    className={`w-12 h-6 rounded-full transition-colors ${feedbackAlerts ? "bg-primary" : "bg-muted"}`}
                  />
                </div>
              </div>
            </Card>

            {/* Privacy & Security */}
            <Card className="p-6 sm:p-8 border-border bg-card">
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Lock className="w-5 h-5 text-primary" />
                Privacy & Security
              </h3>
              <div className="space-y-4">
                <Button
                  variant="outline"
                  className="w-full justify-start border-border bg-transparent text-foreground hover:bg-card"
                >
                  Change Password
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start border-border bg-transparent text-foreground hover:bg-card"
                >
                  Two-Factor Authentication
                </Button>
              </div>
            </Card>

            {/* Help & Support */}
            <Card className="p-6 sm:p-8 border-border bg-card">
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-primary" />
                Help & Support
              </h3>
              <div className="space-y-4">
                <Button
                  variant="outline"
                  className="w-full justify-start border-border bg-transparent text-foreground hover:bg-card"
                >
                  Documentation
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start border-border bg-transparent text-foreground hover:bg-card"
                >
                  Contact Support
                </Button>
              </div>
            </Card>

            {/* Account */}
            <Card className="p-6 sm:p-8 border-border bg-card">
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <LogOut className="w-5 h-5 text-primary" />
                Account
              </h3>
              <Button onClick={handleSignOut} variant="destructive" className="w-full gap-2">
                <LogOut className="w-4 h-4" />
                Sign Out
              </Button>
            </Card>
          </div>
        </main>
      </div>
      <MobileNav />
    </>
  )
}
