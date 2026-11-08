"use client"

import { StatusBadge } from "@/components/status-badge"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useState, useEffect, use } from "react" // Import useEffect
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus } from "lucide-react"
import Link from "next/link"
import { ProjectLifecycle } from "@/components/project-lifecycle"
import { notify } from "@/lib/notify"

interface ProjectDetails {
  id: string;
  name: string;
  client: string;
  description: string;
  status: string;
  progress: number;
  deadline: string;
  budget: number;
  spent: number;
}

interface TeamMember {
  id: number;
  name: string;
  role: string;
}

interface Milestone {
  id: number;
  name: string;
  status: string;
  dueDate: string;
  owner: string;
}

interface Developer {
  id: number;
  name: string;
  email: string;
}

export default function ProjectDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, isLoggedIn } = useAuth()
  const router = useRouter()
  const { id: projectId } = use(params);
  const [currentPath] = useState(`/dashboard/admin/projects/${projectId}`)

  const [projectDetails, setProjectDetails] = useState<ProjectDetails | null>(null)
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [showAssignDeveloperDialog, setShowAssignDeveloperDialog] = useState(false)
  const [availableDevelopers, setAvailableDevelopers] = useState<Developer[]>([])
  const [selectedDeveloper, setSelectedDeveloper] = useState<string>("")

  useEffect(() => {
    if (!isLoggedIn || user?.role !== "admin") {
      router.push("/")
      return
    }

    const fetchProjectData = async () => {
      try {
        setLoading(true)
        const [projectRes, teamRes, milestonesRes] = await Promise.all([
          fetch(`/api/project-details/${projectId}`),
          fetch(`/api/project-team/${projectId}`),
          fetch(`/api/project-milestones/${projectId}`),
        ])

        if (!projectRes.ok) throw new Error(`HTTP error! Project details: ${projectRes.status}`)
        if (!teamRes.ok) throw new Error(`HTTP error! Team members: ${teamRes.status}`)
        if (!milestonesRes.ok) throw new Error(`HTTP error! Milestones: ${milestonesRes.status}`)

        const projectData = await projectRes.json()
        const teamData = await teamRes.json()
        const milestonesData = await milestonesRes.json()

        setProjectDetails(projectData)
        setTeamMembers(teamData)
        setMilestones(milestonesData)
      } catch (err) {
        console.error("Failed to fetch project data:", err)
        setError("Failed to load project details.")
      } finally {
        setLoading(false)
      }
    }

    fetchProjectData()
  }, [isLoggedIn, user?.role, router, projectId])

  useEffect(() => {
    if (showAssignDeveloperDialog) {
      const fetchDevelopers = async () => {
        try {
          const response = await fetch("/api/developers")
          if (!response.ok) {
            throw new Error("Failed to fetch developers")
          }
          const data = await response.json()
          setAvailableDevelopers(data)
        } catch (err) {
          console.error("Error fetching developers:", err)
          // Handle error, maybe set an error state for the dialog
        }
      }
      fetchDevelopers()
    }
  }, [showAssignDeveloperDialog])

  const handleAssignDeveloper = async () => {
    if (!selectedDeveloper || !projectDetails?.id) return

    try {
      const res = await fetch(`/api/projects/${projectDetails.id}/assign-developer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ developerId: selectedDeveloper })
      })

      if (res.ok) {
        notify("Developer assigned successfully to unassigned tasks.")
        setShowAssignDeveloperDialog(false)
        setSelectedDeveloper("")
        // Re-fetch project team members and milestones to update the list
        const [teamRes, milestonesRes] = await Promise.all([
          fetch(`/api/project-team/${projectId}`),
          fetch(`/api/project-milestones/${projectId}`),
        ])
        if (teamRes.ok) {
          const teamData = await teamRes.json()
          setTeamMembers(teamData)
        }
        if (milestonesRes.ok) {
          const milestonesData = await milestonesRes.json()
          setMilestones(milestonesData)
        }
      } else {
        notify("Failed to assign developer.")
      }
    } catch (err) {
      console.error("Error assigning developer:", err)
      notify("Error assigning developer.")
    }
  }

  if (!isLoggedIn || user?.role !== "admin") {
    return null
  }




  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-foreground">Loading project details...</p>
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

  if (!projectDetails) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-muted-foreground">Project not found.</p>
      </div>
    )
  }

  const project = projectDetails; // Use fetched data

  return (
    <div className="flex min-h-full">
      <div className="flex-1 min-w-0">
        {/* Top Bar */}
        <div className="bg-card border-b border-border sticky top-0 z-10">
          <div className="px-4 md:px-8 py-3 md:py-4 flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-foreground">{project.name}</h1>
              <p className="text-sm text-muted-foreground">{project.client}</p>
            </div>
            <Link href="/dashboard/admin/projects">
              <Button variant="outline" className="bg-secondary border-border">
                ← Back to Projects
              </Button>
            </Link>
          </div>
        </div>

        {/* Main Content */}
        <div className="p-4 md:p-8">
          <div className="mb-8">
            <ProjectLifecycle projectId={projectId} />
          </div>
          {/* Project Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            <div className="lg:col-span-2">
              <Card className="bg-card border border-border">
                <CardHeader>
                  <CardTitle className="text-foreground">Project Overview</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Description</p>
                    <p className="text-foreground">{project.description}</p>
                  </div>

                  {/* Progress */}
                  <div>
                    <div className="flex justify-between mb-2">
                      <p className="text-sm text-muted-foreground">Progress</p>
                      <p className="text-sm font-bold text-foreground">{project.progress}%</p>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-3">
                      <div
                        className="bg-primary h-3 rounded-full transition-all"
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Meta */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Deadline</p>
                      <p className="font-medium text-foreground">{project.deadline}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Status</p>
                      <StatusBadge status={project.status} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Budget Card */}
            <Card className="bg-card border border-border">
              <CardHeader>
                <CardTitle className="text-foreground">Budget</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Total Budget</p>
                  <p className="text-2xl font-bold text-foreground">${(project.budget / 1000).toFixed(0)}K</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Spent</p>
                  <p className="text-xl font-bold text-foreground">${(project.spent / 1000).toFixed(0)}K</p>
                </div>
                <div>
                  <div className="flex justify-between mb-2">
                    <p className="text-xs text-muted-foreground">Utilization</p>
                    <p className="text-xs font-bold text-foreground">
                      {project.budget > 0 ? Math.round((project.spent / project.budget) * 100) : 0}%
                    </p>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2">
                    <div
                      className="bg-chart-3 h-2 rounded-full transition-all"
                      style={{ width: `${project.budget > 0 ? (project.spent / project.budget) * 100 : 0}%` }}
                    />
                  </div>
                </div>
                <p className="text-xs text-chart-3 mt-2">
                  Remaining: ${((project.budget - project.spent) / 1000).toFixed(0)}K
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Team & Milestones */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Team */}
            <Card className="bg-card border border-border">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-foreground">Assigned Team</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {teamMembers.length === 0 ? (
                    <p className="text-muted-foreground">No team members assigned to this project.</p>
                  ) : (
                    teamMembers.map((member) => (
                      <div
                        key={member.id}
                        className="p-3 bg-secondary rounded-lg border border-border flex justify-between items-center"
                      >
                        <div>
                          <p className="font-medium text-foreground">{member.name}</p>
                          <p className="text-xs text-muted-foreground">{member.role}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Milestones */}
            <Card className="bg-card border border-border">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-foreground">Milestones</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {milestones.length === 0 ? (
                    <p className="text-muted-foreground">No milestones found for this project.</p>
                  ) : (
                    milestones.map((milestone) => (
                      <div key={milestone.id} className="p-3 bg-secondary rounded-lg border border-border">
                        <div className="flex justify-between items-start mb-2">
                          <p className="font-medium text-foreground">{milestone.name}</p>
                          <StatusBadge status={milestone.status} />
                        </div>
                        <p className="text-xs text-muted-foreground">Due: {milestone.dueDate}</p>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
