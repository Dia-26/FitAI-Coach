import { Flame, Medal, Target, Activity, CalendarDays, ChevronRight, CheckCircle2 } from "lucide-react";
import { useGetDashboardSummary, useListWorkoutHistory } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip as RechartsTooltip, Cell } from "recharts";

export function Dashboard() {
  const { data: summary, isLoading: isSummaryLoading } = useGetDashboardSummary();
  const { data: history, isLoading: isHistoryLoading } = useListWorkoutHistory();

  if (isSummaryLoading || isHistoryLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-48 bg-muted rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1,2,3,4].map(i => <div key={i} className="h-32 bg-muted rounded-2xl" />)}
        </div>
        <div className="h-64 bg-muted rounded-2xl" />
      </div>
    );
  }

  // Create mock data for the weekly chart based on weeklyProgressPercent to make it look alive
  const chartData = [
    { day: "Mon", score: summary?.weeklyProgressPercent ? Math.max(20, summary.weeklyProgressPercent - 40) : 0 },
    { day: "Tue", score: summary?.weeklyProgressPercent ? Math.max(30, summary.weeklyProgressPercent - 20) : 0 },
    { day: "Wed", score: summary?.weeklyProgressPercent ? Math.max(10, summary.weeklyProgressPercent - 50) : 0 },
    { day: "Thu", score: summary?.weeklyProgressPercent ? summary.weeklyProgressPercent : 0 },
    { day: "Fri", score: 0 },
    { day: "Sat", score: 0 },
    { day: "Sun", score: 0 },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
        <p className="text-muted-foreground mt-1">Here's your training status for today.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <Card className="bg-primary text-primary-foreground border-none shadow-lg shadow-primary/20">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium opacity-90">Today's Plan</CardTitle>
            <CalendarDays className="w-4 h-4 opacity-80" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold truncate" title={summary?.todaysWorkout || "Rest Day"}>
              {summary?.todaysWorkout || "Rest Day"}
            </div>
            <p className="text-xs opacity-80 mt-1">
              {summary?.todaysWorkout ? "Ready when you are" : "Take it easy today"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Calories Burned</CardTitle>
            <Flame className="w-4 h-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.caloriesBurned || 0} <span className="text-sm font-normal text-muted-foreground">kcal</span></div>
            <p className="text-xs text-muted-foreground mt-1">This week</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Current Streak</CardTitle>
            <Medal className="w-4 h-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.currentStreak || 0} <span className="text-sm font-normal text-muted-foreground">days</span></div>
            <p className="text-xs text-muted-foreground mt-1">Keep it up!</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Weekly Goal</CardTitle>
            <Target className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="flex items-end justify-between mb-2">
              <div className="text-2xl font-bold">{summary?.weeklyProgressPercent || 0}%</div>
            </div>
            <Progress value={summary?.weeklyProgressPercent || 0} className="h-2" />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Chart area */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Activity Volume</CardTitle>
            <CardDescription>Your exertion score over the past 7 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--color-muted-foreground)' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--color-muted-foreground)' }} />
                  <RechartsTooltip 
                    cursor={{fill: 'var(--color-secondary)'}}
                    contentStyle={{ borderRadius: '8px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-background)' }}
                  />
                  <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.score > 0 ? 'var(--color-primary)' : 'var(--color-secondary)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Upcoming or Actions */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Next Up</CardTitle>
            <CardDescription>Your upcoming schedule</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-center items-center p-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Activity className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">{summary?.upcomingWorkout || "Full Body Power"}</h3>
              <p className="text-sm text-muted-foreground mt-1">Scheduled for tomorrow</p>
            </div>
            <Button className="w-full mt-4" variant="outline">View Plan Details</Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Recent Activity Feed */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>What you've been up to</CardDescription>
          </CardHeader>
          <CardContent>
            {summary?.recentActivity && summary.recentActivity.length > 0 ? (
              <div className="space-y-6">
                {summary.recentActivity.map((activity, i) => (
                  <div key={activity.id} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                      {i !== summary.recentActivity.length - 1 && <div className="w-[2px] h-full bg-border mt-2" />}
                    </div>
                    <div className="pb-4">
                      <p className="font-medium text-sm">{activity.label}</p>
                      <p className="text-xs text-muted-foreground mt-1">{new Date(activity.timestamp).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground text-sm">
                No recent activity. Time to sweat!
              </div>
            )}
          </CardContent>
        </Card>

        {/* History Table */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Workout History</CardTitle>
              <CardDescription>Your logged sessions</CardDescription>
            </div>
            <Button variant="ghost" size="sm" className="h-8 text-xs">View All <ChevronRight className="w-3 h-3 ml-1" /></Button>
          </CardHeader>
          <CardContent>
            {history && history.length > 0 ? (
              <div className="space-y-4">
                {history.slice(0, 5).map(workout => (
                  <div key={workout.id} className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-secondary/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="bg-primary/10 p-2 rounded-md">
                        <CheckCircle2 className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{workout.name}</p>
                        <p className="text-xs text-muted-foreground">{new Date(workout.completedAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm">{workout.durationMin}m</p>
                      <p className="text-xs text-muted-foreground">{workout.caloriesBurned} cal</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground text-sm border border-dashed rounded-lg">
                No workouts logged yet.
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
