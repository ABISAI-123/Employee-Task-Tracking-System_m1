import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar  from "../components/Navbar";
import { STATUS_META, PRIORITY_META, daysLeft, fmtDate } from "../components/TaskCard";
import { useAuth } from "../App";
import "../styles/dashboard.css";

import { tasksAPI } from "../services/api";

export default function EmployeeDashboard() {
  const { user }   = useAuth();
  const navigate   = useNavigate();
  const location   = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [tasks,    setTasks]      = useState([]);
  const [loading,  setLoading]    = useState(true);
  
  const hash = location.hash.replace("#", "") || "dashboard";
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    if (hash === "inprogress") setFilter("In Progress");
    else setFilter("All");
  }, [hash]);

  useEffect(() => {
    async function fetchTasks() {
      try {
        const data = await tasksAPI.getAll();
        setTasks(data);
      } catch (err) {
        console.error("Failed to fetch tasks", err);
      } finally {
        setLoading(false);
      }
    }
    fetchTasks();
  }, []);

  const total    = tasks.length;
  const done     = tasks.filter(t=>t.status==="Done").length;
  const overdue  = tasks.filter(t=>t.status==="Overdue").length;
  const inprog   = tasks.filter(t=>t.status==="In Progress" || t.status==="In Review").length;
  const avgProg  = total ? Math.round(tasks.reduce((s,t)=>s+Number(t.progress||0),0)/total) : 0;

  const filtered = filter==="All" ? tasks : tasks.filter(t=>t.status===filter);

  const achieveStats = [
    { icon:"🎯", label:"Assigned",  value:total,              color:"var(--accent)" },
    { icon:"⚡", label:"Completed", value:done,               color:"var(--green)"  },
    { icon:"⏳", label:"In Prog",   value:inprog,             color:"var(--cyan)"   },
    { icon:"⚠", label:"Overdue",   value:overdue,            color:"var(--amber)"  },
  ];

  const recentEvents = [...tasks]
    .sort((a,b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
    .slice(0, 4)
    .map(t => ({
      text: `Task '${t.title}' is ${t.status}`,
      time: new Date(t.updatedAt || t.createdAt).toLocaleDateString(),
      dot: STATUS_META[t.status]?.color || "var(--accent)"
    }));

  const updateStatus = async (id, status) => {
    try {
      const updated = await tasksAPI.updateStatus(id, status);
      setTasks(ts=>ts.map(t=>t._id===id || t.id===id
        ? { ...t, status: updated.status, progress: updated.progress }
        : t
      ));
    } catch(err) {
      console.error(err);
    }
  };

  const STATUSES = ["All","Todo","In Progress","Done"];

  return (
    <div className="appShell">
      <Sidebar collapsed={collapsed} onToggle={()=>setCollapsed(c=>!c)} overdueCount={overdue} />

      <main className={`mainContent${collapsed?" collapsed":""}`}>
        <Navbar onToggleSidebar={()=>setCollapsed(c=>!c)} />

        <div className="pageBody">

          {hash === "dashboard" && (
            <>
              {/* ── Welcome banner ── */}
              <div className="welcomeBanner fadeUp">
                <div style={{ position:"absolute",top:-30,right:-30,width:160,height:160,background:"var(--accent)",filter:"blur(70px)",opacity:.1,pointerEvents:"none" }} />
                <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:16,position:"relative" }}>
                  <div>
                    <div style={{ fontSize:12,color:"var(--muted2)",marginBottom:6 }}>Welcome back 👋</div>
                    <h1 style={{ fontFamily:"var(--syne)",fontSize:22,fontWeight:800,marginBottom:6 }}>
                      {user?.name || "Employee"}
                    </h1>
                    <p style={{ fontSize:13,color:"var(--muted2)" }}>
                      <strong style={{ color:"var(--amber)" }}>{inprog}</strong> tasks in progress
                      {overdue>0 && <> · <strong style={{ color:"var(--red)" }}>{overdue}</strong> overdue</>}
                    </p>
                  </div>

                  {/* Circular SVG progress */}
                  <div style={{ position:"relative",width:76,height:76,flexShrink:0 }}>
                    <svg width="76" height="76" viewBox="0 0 76 76">
                      <circle cx="38" cy="38" r="30" fill="none" stroke="var(--border)" strokeWidth="6" />
                      <circle cx="38" cy="38" r="30" fill="none" stroke="var(--accent)" strokeWidth="6"
                        strokeDasharray={`${2*Math.PI*30}`}
                        strokeDashoffset={`${2*Math.PI*30*(1-avgProg/100)}`}
                        strokeLinecap="round" transform="rotate(-90 38 38)"
                        style={{ transition:"stroke-dashoffset .8s ease" }}
                      />
                    </svg>
                    <div style={{ position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center" }}>
                      <span style={{ fontFamily:"var(--syne)",fontSize:14,fontWeight:800 }}>{avgProg}%</span>
                      <span style={{ fontSize:8,color:"var(--muted)",textTransform:"uppercase",letterSpacing:".04em" }}>avg</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Achievement chips ── */}
              <div className="fadeUp" style={{ animationDelay:"80ms",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:14,marginBottom:28 }}>
                {achieveStats.map((a,i)=>(
                  <div key={i} className="achieveChip" style={{ transition:"border-color .2s" }}
                    onMouseEnter={e=>e.currentTarget.style.borderColor=a.color+"44"}
                    onMouseLeave={e=>e.currentTarget.style.borderColor="var(--border)"}
                  >
                    <span style={{ fontSize:22 }}>{a.icon}</span>
                    <div>
                      <div style={{ fontFamily:"var(--syne)",fontSize:18,fontWeight:800,color:a.color }}>{a.value}</div>
                      <div style={{ fontSize:10,color:"var(--muted)",textTransform:"uppercase",letterSpacing:".05em" }}>{a.label}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* ── Dashboard Stats & Timeline ── */}
              <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(300px,1fr))",gap:20 }}>
                {/* Progress summary */}
                <div className="chartCard fadeUp" style={{ animationDelay:"200ms" }}>
                  <h3>My Progress</h3>
                  {["Todo","In Progress","In Review","Done"].map(s=>{
                    const cnt=tasks.filter(t=>t.status===s).length;
                    return (
                      <div key={s} className="barRow">
                        <span className="barLabel" style={{ fontSize:10 }}>{s}</span>
                        <div className="barTrack">
                          <div className="barFill" style={{ width:total?`${(cnt/total)*100}%`:0,background:STATUS_META[s]?.color }} />
                        </div>
                        <span className="barCount">{cnt}</span>
                      </div>
                    );
                  })}
                  <div style={{ marginTop:14,paddingTop:12,borderTop:"1px solid var(--border)",display:"flex",justifyContent:"space-between",alignItems:"center" }}>
                    <span style={{ fontSize:12,color:"var(--muted2)" }}>Completion rate</span>
                    <span style={{ fontFamily:"var(--syne)",fontSize:18,fontWeight:800,color:"var(--green)" }}>
                      {total?Math.round(done/total*100):0}%
                    </span>
                  </div>
                </div>

                {/* Activity timeline */}
                <div className="chartCard fadeUp" style={{ animationDelay:"260ms" }}>
                  <h3>My Activity</h3>
                  {recentEvents.length > 0 ? recentEvents.map((a,i)=>(
                    <div key={i} className="histItem">
                      <div style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:0 }}>
                        <div className="histDot" style={{ background:a.dot,border:"2px solid var(--bg)" }} />
                        {i<recentEvents.length-1 && <div className="histLine" />}
                      </div>
                      <div style={{ paddingBottom:i<recentEvents.length-1?10:0 }}>
                        <div style={{ fontSize:11,color:"var(--text2)",lineHeight:1.5 }}>{a.text}</div>
                        <div className="histMeta">{a.time}</div>
                      </div>
                    </div>
                  )) : (
                    <div style={{ fontSize:13, color:"var(--muted2)", textAlign:"center", padding:"30px 0" }}>
                      No recent events.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {(hash === "tasks" || hash === "inprogress") && (
            <div style={{ display:"grid",gridTemplateColumns:"1fr 310px",gap:20 }}>
              {/* ── Task list ── */}
              <div>
                <div className="fadeUp" style={{ animationDelay:"140ms",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:10,marginBottom:16 }}>
                  <h2 style={{ fontFamily:"var(--syne)",fontSize:17,fontWeight:800 }}>
                    {hash === "inprogress" ? "In Progress Tasks" : "My Tasks"}
                  </h2>
                  <div style={{ display:"flex",gap:5 }}>
                    {STATUSES.map(s=>(
                      <button key={s} onClick={()=>setFilter(s)} style={{
                        fontSize:11,fontWeight:600,padding:"4px 12px",borderRadius:99,cursor:"pointer",
                        border:`1px solid ${filter===s?"var(--accent)":"var(--border)"}`,
                        background:filter===s?"var(--accent)":"transparent",
                        color:filter===s?"#fff":"var(--muted2)",transition:"all .15s",
                      }}>
                        {s}{s!=="All"&&<span style={{ opacity:.7,marginLeft:3 }}>{tasks.filter(t=>t.status===s).length}</span>}
                      </button>
                    ))}
                  </div>
                </div>

                {filtered.length===0
                  ? <div style={{ textAlign:"center",padding:"50px 0",color:"var(--muted)" }}>
                      <div style={{ fontSize:36,marginBottom:10 }}>◌</div>
                      <div style={{ fontSize:13 }}>No tasks in this category</div>
                    </div>
                  : (
                    <div style={{ display:"flex",flexDirection:"column",gap:14 }}>
                      {filtered.map((t,i)=>{
                        const dl   = daysLeft(t.due);
                        const dueC = dl<0?"var(--red)":dl<=2?"var(--amber)":"var(--muted2)";
                        const sm   = STATUS_META[t.status]||STATUS_META["Todo"];
                        const pm   = PRIORITY_META[t.priority]||PRIORITY_META["Low"];
                        return (
                          <div key={t._id} className="fadeUp" style={{ animationDelay:`${180+i*40}ms` }}>
                            <div style={{ background:"var(--card)",border:"1px solid var(--border)",borderLeft:`3px solid ${pm.color}`,borderRadius:13,padding:"16px 18px" }}>
                              {/* Badges */}
                              <div style={{ display:"flex",gap:8,flexWrap:"wrap",marginBottom:8 }}>
                                <span className="statusBadge" style={{ color:sm.color,background:sm.bg,borderColor:`${sm.color}33` }}>
                                  <span className="dot" style={{ background:sm.color }} />{t.status}
                                </span>
                                {t.tags.map(tg=><span key={tg} className="tag">{tg}</span>)}
                              </div>
                              {/* Title */}
                              <div style={{ fontSize:14,fontWeight:700,marginBottom:5 }}>{t.title}</div>
                              <div style={{ fontSize:12,color:"var(--muted2)",lineHeight:1.55,marginBottom:10 }}>{t.desc}</div>
                              {/* Progress */}
                              <div style={{ marginBottom:11 }}>
                                <div style={{ display:"flex",justifyContent:"space-between",marginBottom:4 }}>
                                  <span style={{ fontSize:10,color:"var(--muted)" }}>Progress</span>
                                  <span style={{ fontSize:10,fontWeight:700,color:"var(--text2)" }}>{t.progress}%</span>
                                </div>
                                <div className="progressTrack">
                                  <div className="progressFill" style={{ width:`${t.progress}%`,background:t.progress===100?"var(--green)":"linear-gradient(90deg,var(--accent),var(--accent2))" }} />
                                </div>
                              </div>
                              {/* Footer */}
                              <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8 }}>
                                <span style={{ fontSize:11,color:dueC }}>
                                  📅 {dl<0?`${Math.abs(dl)}d overdue`:dl===0?"Due today":`${dl}d left`}
                                </span>
                                <div style={{ display:"flex",gap:6 }}>
                                  {t.status!=="Done" && ["In Progress","In Review","Done"].filter(s=>s!==t.status).map(s=>(
                                    <button key={s} onClick={()=>updateStatus(t._id,s)} style={{
                                      fontSize:10,fontWeight:700,padding:"4px 10px",borderRadius:99,cursor:"pointer",
                                      border:`1px solid ${STATUS_META[s]?.color}44`,
                                      color:STATUS_META[s]?.color,background:STATUS_META[s]?.bg,
                                      transition:"all .15s",
                                    }}>→ {s}</button>
                                  ))}
                                  <button onClick={()=>navigate(`/task/${t._id}`)} style={{
                                    fontSize:10,fontWeight:600,padding:"4px 10px",borderRadius:99,cursor:"pointer",
                                    border:"1px solid var(--border)",color:"var(--muted2)",background:"transparent",
                                  }}>Details</button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
                }
              </div>

              {/* ── Right sidebar ── */}
              <div style={{ display:"flex",flexDirection:"column",gap:18 }}>
                {/* Tips box */}
                <div className="fadeUp" style={{
                  animationDelay:"320ms",
                  background:"linear-gradient(135deg,rgba(16,185,129,.08),rgba(6,182,212,.06))",
                  border:"1px solid rgba(16,185,129,.2)", borderRadius:"var(--r)", padding:18,
                }}>
                  <div style={{ fontSize:13,fontWeight:700,color:"var(--green)",marginBottom:10,display:"flex",gap:6,alignItems:"center" }}>
                    💡 Pro Tips
                  </div>
                  {[
                    "Update progress daily so the admin stays informed",
                    "Move to 'In Review' when done for QA sign-off",
                    "Use task comments to log blockers & updates",
                  ].map((tip,i)=>(
                    <div key={i} style={{ fontSize:11,color:"var(--muted2)",lineHeight:1.5,marginBottom:7,paddingLeft:11,borderLeft:"2px solid var(--green)" }}>
                      {tip}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
