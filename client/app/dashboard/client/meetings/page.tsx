"use client"

import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Calendar, Clock, Users } from "lucide-react"
import Link from "next/link"
import { useState, useEffect } from "react"

interface Meeting {
  id: number;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  project: string;
}

export default function ClientMeetingsPage() {
  const { user, isLoggedIn } = useAuth()
  const router = useRouter()
  const [currentPath] = useState("/dashboard/client/meetings")

  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isLoggedIn || user?.role !== "client") {
      router.push("/")
      return
    }

    const fetchMeetings = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/client-meetings?userId=${user?.id}`)
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }
        const data = await response.json()
        const mappedMeetings = data.map((m: any) => ({
            ...m,
            startTime: m.starttime,
            endTime: m.endtime,
        }))
        setMeetings(mappedMeetings)
      } catch (err) {
        console.error("Failed to fetch client meetings:", err)
        setError("Failed to load meetings.")
      } finally {
        setLoading(false)
      }
    }

    if (user?.id) {
      fetchMeetings()
    }
  }, [isLoggedIn, user?.role, user?.id, router])

  if (!isLoggedIn || user?.role !== "client") {
    return null
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-foreground">Loading meetings...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-destructive">{error}</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-full">
      <div className="flex-1 min-w-0">
        {/* Top Bar */}
        <div className="bg-card border-b border-border sticky top-0 z-10">
          <div className="px-4 md:px-8 py-3 md:py-4 flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-foreground">My Meetings</h1>
              <p className="text-sm text-muted-foreground">Upcoming meetings you are invited to</p>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="p-4 md:p-8">
          <div className="space-y-4">
            {meetings.length === 0 ? (
              <p className="text-muted-foreground">No upcoming meetings found.</p>
            ) : (
              meetings.map((meeting) => (
                <Card key={meeting.id} className="bg-card border border-border">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                                meeting.status === 'scheduled' ? 'bg-primary/20 text-primary' : 
                                meeting.status === 'completed' ? 'bg-chart-3/20 text-chart-3' : 'bg-muted text-muted-foreground'
                            }`}>
                                {meeting.status}
                            </span>
                        </div>
                        <h3 className="font-bold text-foreground text-lg">{meeting.title}</h3>
                        
                        <div className="flex flex-wrap gap-4 mt-4 text-sm">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Calendar size={16} />
                            {meeting.date}
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Clock size={16} />
                            {meeting.startTime} - {meeting.endTime}
                          </div>
                          {/* Project Name */}
                          {meeting.project && (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                  <Users size={16} />
                                  <span className="font-semibold">Project:</span> {meeting.project}
                              </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          <Link href="/dashboard/client">
            <Button variant="outline" className="mt-8 bg-secondary border-border">
              ← Back
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
