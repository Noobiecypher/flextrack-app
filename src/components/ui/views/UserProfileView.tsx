import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

interface UserProfileViewProps {
  generateHeatmapMatrix: () => Array<{ dateStr: string; intensity: number }>
  distinctWeightedExercises: string[]
  selectedChartExercise: string
  setSelectedChartExercise: (name: string) => void
  chartData: Array<{ dateLabel: string; rawDate: number; weight: number }>
  isDarkMode: boolean
  userWorkoutStreak: number
}

interface ProfileBioData {
  fullName: string
  bodyWeight: string
  trainingStyle: string
  weeklyTarget: string
}

export default function UserProfileView({
  generateHeatmapMatrix,
  distinctWeightedExercises,
  selectedChartExercise,
  setSelectedChartExercise,
  chartData,
  userWorkoutStreak
}: UserProfileViewProps) {
  // Local persistent state for user profile metrics
  const [bio, setBio] = useState<ProfileBioData>(() => {
    const saved = localStorage.getItem("flextrack_profile_bio")
    return saved ? JSON.parse(saved) : {
      fullName: "OPERATIVE ARCHITECT",
      bodyWeight: "82.5",
      trainingStyle: "Hypertrophy / Strength",
      weeklyTarget: "4"
    }
  })

  const [isEditing, setIsEditing] = useState(false)
  const [editedBio, setEditedBio] = useState<ProfileBioData>({ ...bio })

  const handleSaveProfile = () => {
    setBio(editedBio)
    localStorage.setItem("flextrack_profile_bio", JSON.stringify(editedBio))
    setIsEditing(false)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn items-start">
      
      {/* LEFT COLUMN: BIOMETRIC BIO CONTROL & METRICS STACK */}
      <div className="space-y-6 lg:col-span-1">
        
        {/* CARD 1: BIO FILE MANAGER */}
        <Card className="bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-900 shadow-sm rounded-xl overflow-hidden backdrop-blur-md">
          <CardHeader className="bg-zinc-50 dark:bg-zinc-950/80 border-b border-zinc-200 dark:border-zinc-900/80 py-4 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-xs font-mono font-black uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                👤 ATHLETE IDENTIFIER NODE
              </CardTitle>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="text-[11px] font-mono h-7 text-yellow-500 hover:text-yellow-600 dark:hover:bg-yellow-500/5 uppercase font-bold"
              onClick={() => {
                if (isEditing) handleSaveProfile()
                else { setEditedBio({ ...bio }); setIsEditing(true) }
              }}
            >
              {isEditing ? "💾 Save" : "⚙️ Edit Parameters"}
            </Button>
          </CardHeader>
          <CardContent className="p-5 space-y-4 font-mono">
            {!isEditing ? (
              <div className="space-y-3.5">
                <div>
                  <label className="text-[10px] text-zinc-400 dark:text-zinc-600 uppercase font-bold block tracking-wider">Codename / Full Name</label>
                  <span className="text-sm font-black text-zinc-800 dark:text-zinc-200 uppercase">{bio.fullName}</span>
                </div>
                <div className="grid grid-cols-2 gap-4 border-t border-zinc-100 dark:border-zinc-900 pt-3">
                  <div>
                    <label className="text-[10px] text-zinc-400 dark:text-zinc-600 uppercase font-bold block tracking-wider">Mass Index</label>
                    <span className="text-sm font-bold text-zinc-700 dark:text-zinc-300">{bio.bodyWeight} kg</span>
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 dark:text-zinc-600 uppercase font-bold block tracking-wider">Target Cycles</label>
                    <span className="text-sm font-bold text-zinc-700 dark:text-zinc-300">{bio.weeklyTarget} Sessions / Wk</span>
                  </div>
                </div>
                <div className="border-t border-zinc-100 dark:border-zinc-900 pt-3">
                  <label className="text-[10px] text-zinc-400 dark:text-zinc-600 uppercase font-bold block tracking-wider">Training Specialization Focus</label>
                  <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wide">{bio.trainingStyle}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="text-[10px] text-zinc-500 uppercase font-bold">Codename</label>
                  <Input 
                    value={editedBio.fullName} 
                    onChange={e => setEditedBio({ ...editedBio, fullName: e.target.value })}
                    className="h-8 text-xs bg-zinc-50 dark:bg-zinc-950 font-mono border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 uppercase font-bold"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-500 uppercase font-bold">Mass (kg)</label>
                    <Input 
                      type="number"
                      value={editedBio.bodyWeight} 
                      onChange={e => setEditedBio({ ...editedBio, bodyWeight: e.target.value })}
                      className="h-8 text-xs bg-zinc-50 dark:bg-zinc-950 font-mono border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-500 uppercase font-bold">Sessions / Wk</label>
                    <Input 
                      type="number"
                      value={editedBio.weeklyTarget} 
                      onChange={e => setEditedBio({ ...editedBio, weeklyTarget: e.target.value })}
                      className="h-8 text-xs bg-zinc-50 dark:bg-zinc-950 font-mono border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-zinc-500 uppercase font-bold">Training Style Strategy</label>
                  <Input 
                    value={editedBio.trainingStyle} 
                    onChange={e => setEditedBio({ ...editedBio, trainingStyle: e.target.value })}
                    className="h-8 text-xs bg-zinc-50 dark:bg-zinc-950 font-mono border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 uppercase"
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* CARD 2: REAL-TIME STREAK METRIC HUD */}
        <Card className="bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-900 shadow-sm rounded-xl overflow-hidden backdrop-blur-md">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="font-mono">
              <span className="text-[10px] text-zinc-400 dark:text-zinc-600 uppercase block tracking-wider font-black">STABILITY TIMELINE EDGE</span>
              <span className="text-2xl font-black text-zinc-800 dark:text-zinc-100 tracking-tight">{userWorkoutStreak} UNIT STREAK</span>
            </div>
            <div className={`p-3 rounded-xl border transition-all duration-300 ${
              userWorkoutStreak > 0 
                ? "bg-orange-500/10 border-orange-500/20 text-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.15)]" 
                : "bg-zinc-50 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-900 text-zinc-400 dark:text-zinc-600"
            }`}>
              <svg xmlns="http://www.w3.org/2000/svg" fill={userWorkoutStreak > 0 ? "currentColor" : "none"} viewBox="0 0 24 24" strokeWidth="2.25" stroke="currentColor" className={`w-7 h-7 ${userWorkoutStreak > 0 ? "animate-pulse" : ""}`}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z" />
              </svg>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* RIGHT COLUMN: VISUAL ENGINE MAPS (2/3 SPAN) */}
      <div className="space-y-6 lg:col-span-2">
        
        {/* CARD 3: THE HEATMAP VISUALIZER CONTAINER (Exact Match to Screenshot 2026-06-12 at 3.48.30 PM.png) */}
        <Card className="bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-900 shadow-sm rounded-xl overflow-hidden backdrop-blur-md">
          <CardHeader className="bg-zinc-50 dark:bg-zinc-950/80 border-b border-zinc-200 dark:border-zinc-900/80 py-3.5 px-5">
            <CardTitle className="text-xs font-mono font-black uppercase tracking-wider text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
              ⚡ CONSISTENCY RADAR MATRIX
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 overflow-x-auto">
            <div className="min-w-[580px] p-1">
              <div className="grid grid-flow-col grid-rows-7 gap-1 justify-start">
                {generateHeatmapMatrix().map((block, idx) => {
                  let colorClass = "bg-zinc-100 border border-zinc-200/40 dark:bg-zinc-950/60 dark:border-zinc-900"
                  if (block.intensity === 1) colorClass = "bg-yellow-500/20 dark:bg-yellow-500/10 border-yellow-500/30"
                  if (block.intensity === 2) colorClass = "bg-yellow-500/50 dark:bg-yellow-500/40 border-yellow-500/40"
                  if (block.intensity >= 3) colorClass = "bg-yellow-500 border-yellow-400 text-black shadow-[0_0_10px_rgba(234,179,8,0.2)] animate-pulse"
                  return (
                    <div 
                      key={idx} 
                      className={`w-[14px] h-[14px] rounded-[2px] transition-all duration-200 hover:scale-110 ${colorClass}`} 
                      title={`${block.dateStr} [Sessions: ${block.intensity}]`} 
                    />
                  )
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* CARD 4: THE PROGRESSIVE VELOCITY CHANNELS (CHART NODE - Exact Match to Screenshot 2026-06-12 at 3.48.30 PM.png) */}
        <Card className="bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-900 shadow-sm rounded-xl overflow-hidden backdrop-blur-md">
          <CardHeader className="bg-zinc-50 dark:bg-zinc-950/80 border-b border-zinc-200 dark:border-zinc-900/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 py-3 px-5">
            <div>
              <CardTitle className="text-xs font-mono font-black uppercase tracking-wider text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
                📈 ESTIMATED PR VELOCITY CHANNELS
              </CardTitle>
            </div>
            {distinctWeightedExercises.length > 0 && (
              <select 
                value={selectedChartExercise} 
                onChange={(e) => setSelectedChartExercise(e.target.value)} 
                className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-yellow-500 font-mono text-[11px] font-bold rounded px-2.5 h-8 focus:outline-none focus:ring-1 focus:ring-yellow-500/30"
              >
                {distinctWeightedExercises.map(exName => (
                  <option key={exName} value={exName}>{exName.toUpperCase()}</option>
                ))}
              </select>
            )}
          </CardHeader>
          <CardContent className="p-6">
            {chartData.length < 2 ? (
              <div className="text-center py-12 border border-dashed border-zinc-200 dark:border-zinc-900/60 rounded-xl bg-zinc-50/50 dark:bg-zinc-950/20 font-mono text-xs text-zinc-400 dark:text-zinc-500 flex flex-col items-center justify-center gap-2">
                <span>⚠️ Insufficient chronological metrics. Need 2 distinct points to render projection paths.</span>
              </div>
            ) : (() => {
                const weights = chartData.map(d => d.weight)
                const maxW = Math.max(...weights), minW = Math.min(...weights)
                const padY = maxW === minW ? 10 : (maxW - minW) * 0.2
                const topBound = maxW + padY, bottomBound = Math.max(0, minW - padY)
                
                const svgW = 600, svgH = 180
                const svgPoints = chartData.map((pt, idx) => ({
                  x: (idx / (chartData.length - 1)) * (svgW - 80) + 40,
                  y: svgH - ((pt.weight - bottomBound) / (topBound - bottomBound)) * (svgH - 50) - 25,
                  raw: pt
                }))
                
                const linePath = svgPoints.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
                // Build gradient close bounding region
                const areaPath = `${linePath} L ${svgPoints[svgPoints.length - 1].x} ${svgH - 25} L ${svgPoints[0].x} ${svgH - 25} Z`
                
                return (
                  <div className="space-y-4">
                    <div className="w-full overflow-visible">
                      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto overflow-visible">
                        <defs>
                          <linearGradient id="chartAreaGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#eab308" stopOpacity="0.12" />
                            <stop offset="100%" stopColor="#eab308" stopOpacity="0.00" />
                          </linearGradient>
                        </defs>
                        {/* Area glow shape under vector line */}
                        <path d={areaPath} fill="url(#chartAreaGradient)" />
                        
                        {/* Core vector connection pathway */}
                        <path d={linePath} fill="none" stroke="#eab308" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                        
                        {/* Interactive Data Target Coordinates */}
                        {svgPoints.map((pt, idx) => (
                          <g key={idx} className="group/node cursor-pointer">
                            <circle cx={pt.x} cy={pt.y} r="4" className="fill-white dark:fill-zinc-950 stroke-yellow-500 stroke-[2.5px] transition-all duration-150 group-hover/node:r-5 group-hover/node:stroke-yellow-400" />
                            <text x={pt.x} y={pt.y - 12} textAnchor="middle" className="fill-zinc-500 dark:fill-zinc-400 font-mono text-[9px] font-black opacity-0 group-hover/node:opacity-100 transition-opacity duration-150">
                              {pt.raw.weight}kg
                            </text>
                          </g>
                        ))}
                      </svg>
                    </div>
                    
                    {/* CURRENT TRACKED RECORD SUMMARY ELEMENT */}
                    <div className="bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-900 rounded-lg p-3 flex justify-between items-center font-mono text-xs">
                      <span className="text-zinc-400 dark:text-zinc-500 uppercase text-[10px] font-bold tracking-wider">CURRENT EXERCISE PEAK DEFLECTION</span>
                      <span className="font-black text-yellow-500 tracking-tight">{maxW} KG ALL-TIME TOP</span>
                    </div>
                  </div>
                )
              })()}
          </CardContent>
        </Card>

      </div>
    </div>
  )
}