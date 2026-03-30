// src/components/Navbar.jsx
import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../App";

const CRUMBS = {
  "/admin":       ["Dashboard"],
  "/create-task": ["Dashboard", "Create Task"],
  "/employee":    ["My Dashboard"],
};

const MOCK_NOTIFS = [
  { id:1, text:"New task assigned to you",           time:"2 min ago",  dot:"var(--accent)",  read:false },
  { id:2, text:"'Kubernetes autoscaling' is Done",   time:"1 hr ago",   dot:"var(--green)",   read:false },
  { id:3, text:"Deadline tomorrow: Mobile QA pass",  time:"3 hr ago",   dot:"var(--amber)",   read:true  },
  { id:4, text:"Marcus Chen commented on your task", time:"Yesterday",  dot:"var(--muted2)",  read:true  },
];

export default function Navbar({ onToggleSidebar }) {
  const { user }   = useAuth();
  const navigate   = useNavigate();
  const location   = useLocation();
  const [search,    setSearch]    = useState("");
  const [searchFocus, setFocus]   = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const crumbs   = CRUMBS[location.pathname] || ["Page"];
  const unread   = MOCK_NOTIFS.filter(n => !n.read).length;
  const dateStr  = new Date().toLocaleDateString("en-IN", { weekday:"short", month:"short", day:"numeric" });
  const initials = user?.name?.split(" ").map(n=>n[0]).join("").toUpperCase().slice(0,2) || "AU";

  return (
    <header style={{
      height: "var(--nav-h)", padding: "0 28px",
      background: "var(--surface)", borderBottom: "1px solid var(--border)",
      display: "flex", alignItems: "center", justifyContent: "space-between",
      gap: 16, position: "sticky", top: 0, zIndex: 100,
      flexShrink: 0,
    }}>

      {/* ── Left: toggle + breadcrumbs ── */}
      <div style={{ display:"flex", alignItems:"center", gap:10 }}>
        <button className="btnIcon" onClick={onToggleSidebar} title="Toggle sidebar">☰</button>
        <div style={{ display:"flex", alignItems:"center", gap:7 }}>
          {crumbs.map((c, i) => (
            <span key={i} style={{ display:"flex", alignItems:"center", gap:7 }}>
              {i > 0 && <span style={{ color:"var(--border2)", fontSize:13 }}>›</span>}
              <span style={{
                fontSize: 13,
                color:    i === crumbs.length - 1 ? "var(--text)" : "var(--muted)",
                fontWeight: i === crumbs.length - 1 ? 700 : 400,
              }}>{c}</span>
            </span>
          ))}
        </div>
      </div>

      {/* ── Center: search ── */}
      <div style={{ flex:1, maxWidth:380, position:"relative" }}>
        <span style={{
          position:"absolute", left:12, top:"50%", transform:"translateY(-50%)",
          fontSize:14, color:"var(--muted)", pointerEvents:"none",
        }}>🔍</span>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          onFocus={() => setFocus(true)}
          onBlur={() => setTimeout(() => setFocus(false), 200)}
          placeholder="Search tasks, employees…"
          className="formControl"
          style={{
            paddingLeft: 36,
            background: searchFocus ? "var(--card)" : "var(--bg)",
            border: `1px solid ${searchFocus ? "var(--accent)" : "var(--border)"}`,
            borderRadius: 10, height: 36, fontSize: 12,
            boxShadow: searchFocus ? "0 0 0 3px rgba(79,110,247,.12)" : "none",
          }}
        />
        {/* Quick-search dropdown */}
        {searchFocus && search && (
          <div style={{
            position:"absolute", top:"calc(100% + 8px)", left:0, right:0,
            background:"var(--card)", border:"1px solid var(--border)",
            borderRadius:10, padding:"8px 0", boxShadow:"var(--shadow)",
            animation:"slideDown .2s ease", zIndex:200,
          }}>
            <div style={{ padding:"8px 14px", fontSize:12, color:"var(--muted2)" }}>
              Results for <strong style={{ color:"var(--text)" }}>"{search}"</strong>…
            </div>
          </div>
        )}
      </div>

      {/* ── Right: actions ── */}
      <div style={{ display:"flex", alignItems:"center", gap:10 }}>

        {/* Date chip */}
        <div style={{
          fontSize:11, color:"var(--muted2)", background:"var(--bg)",
          border:"1px solid var(--border)", padding:"5px 11px", borderRadius:99,
          display:"flex", alignItems:"center", gap:5, whiteSpace:"nowrap",
        }}>
          <span style={{ animation:"blink 1.8s infinite", color:"var(--green)", fontSize:7 }}>●</span>
          {dateStr}
        </div>

        {/* New Task (admin only) */}
        {user?.role === "admin" && (
          <button
            onClick={() => navigate("/create-task")}
            className="btn btnPrimary btnSm"
            style={{ animation:"pulseglow 2.5s infinite" }}
          >
            <span style={{ fontSize:16, lineHeight:1 }}>+</span> New Task
          </button>
        )}

        {/* Notification bell */}
        <div style={{ position:"relative" }}>
          <button className="btnIcon" onClick={() => setNotifOpen(o=>!o)} style={{ position:"relative" }}>
            🔔
            {unread > 0 && (
              <span style={{
                position:"absolute", top:5, right:5,
                width:7, height:7, borderRadius:"50%",
                background:"var(--red)", border:"2px solid var(--surface)",
              }} />
            )}
          </button>

          {notifOpen && (
            <div className="notifPanel">
              <div style={{
                padding:"13px 16px", borderBottom:"1px solid var(--border)",
                display:"flex", justifyContent:"space-between", alignItems:"center",
              }}>
                <span style={{ fontFamily:"var(--syne)", fontSize:14, fontWeight:700 }}>Notifications</span>
                <span style={{ fontSize:10, color:"var(--accent)", fontWeight:600, cursor:"pointer" }}>
                  Mark all read
                </span>
              </div>

              {MOCK_NOTIFS.map(n => (
                <div key={n.id} className={`notifItem${n.read ? "" : " unread"}`}>
                  <div style={{ width:8, height:8, borderRadius:"50%", background:n.dot, flexShrink:0, marginTop:4 }} />
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:12, color:"var(--text2)", lineHeight:1.4 }}>{n.text}</div>
                    <div style={{ fontSize:10, color:"var(--muted)", marginTop:2 }}>{n.time}</div>
                  </div>
                  {!n.read && (
                    <div style={{ width:6, height:6, borderRadius:"50%", background:"var(--accent)", flexShrink:0, marginTop:4 }} />
                  )}
                </div>
              ))}

              <div style={{ padding:"10px 16px", textAlign:"center" }}>
                <span style={{ fontSize:12, color:"var(--accent)", fontWeight:600, cursor:"pointer" }}>
                  View all
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Avatar */}
        <div style={{
          width:32, height:32, borderRadius:"50%",
          background:"linear-gradient(135deg,var(--accent),var(--accent2))",
          display:"flex", alignItems:"center", justifyContent:"center",
          fontSize:11, fontWeight:800, color:"#fff", fontFamily:"var(--syne)",
          cursor:"pointer", flexShrink:0,
        }}>{initials}</div>
      </div>
    </header>
  );
}
