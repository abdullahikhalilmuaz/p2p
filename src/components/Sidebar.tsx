"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function Sidebar() {
  const path = usePathname();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const items = [
    ["/dashboard", "🏠", "Dashboard"],
    ["/rooms/create", "➕", "Create Room"],
    ["/rooms/join", "🔑", "Join Room"],
    ["/history", "📁", "Transfer History"],
    ["/profile", "👤", "Profile"],
    ["/settings", "⚙️", "Settings"],
  ] as const;

  const initial = (user?.name?.[0] || "G").toUpperCase();

  return (
    <>
      {/* MOBILE TOP BAR - only shows on phone */}
      <div className="mobileTopbar">
        <button
          className="menuBtn"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
        >
          ☰
        </button>
        <div className="logo" style={{ padding: 0 }}>
          Peer<span>Link</span> 🔗
        </div>
        <div style={{ width: 40 }} />
      </div>

      {/* Dark overlay when menu is open on mobile */}
      {open && (
        <div className="sidebarOverlay" onClick={() => setOpen(false)} />
      )}

      <aside className={"sidebar" + (open ? " open" : "")}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div className="logo">
            Peer<span>Link</span> 🔗
          </div>
          <button
            className="closeBtn"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            ✕
          </button>
        </div>

        <div
          style={{
            fontSize: 11,
            letterSpacing: 1.5,
            color: "#8B8B9E",
            padding: "8px 12px 4px",
            fontWeight: 700,
          }}
        >
          MENU
        </div>

        {items.map(([href, icon, label]) => (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={"navlink" + (path === href ? " active" : "")}
            style={
              path === href
                ? {
                    boxShadow:
                      "0 0 0 1px rgba(168,85,247,.35), 0 8px 24px rgba(147,51,234,.25)",
                  }
                : undefined
            }
          >
            <span style={{ fontSize: 17 }}>{icon}</span>
            {label}
            {path === href && (
              <span
                style={{
                  marginLeft: "auto",
                  width: 6,
                  height: 6,
                  borderRadius: 999,
                  background: "#A855F7",
                  boxShadow: "0 0 12px #A855F7",
                }}
              />
            )}
          </Link>
        ))}

        <div style={{ marginTop: "auto" }}>
          <div
            style={{
              display: "flex",
              gap: 10,
              alignItems: "center",
              padding: 12,
              background: "rgba(255,255,255,.07)",
              border: "1px solid rgba(255,255,255,.10)",
              borderRadius: 16,
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 999,
                flexShrink: 0,
                display: "grid",
                placeItems: "center",
                fontWeight: 800,
                color: "#fff",
                background: "linear-gradient(135deg,#A855F7,#7C3AED)",
              }}
            >
              {initial}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 14,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {user?.name || "Guest"}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "#A1A1B8",
                  wordBreak: "break-all",
                }}
              >
                {user?.email || ""}
              </div>
              <div style={{ fontSize: 11, color: "#6EE7B7", marginTop: 2 }}>
                ● Online
              </div>
            </div>
          </div>
          <button
            className="btn btn-ghost"
            style={{ width: "100%", marginTop: 10 }}
            onClick={logout}
          >
            Log out
          </button>
        </div>
      </aside>
    </>
  );
}
