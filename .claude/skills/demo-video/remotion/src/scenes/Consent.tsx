import React from "react";
import { interpolate, useCurrentFrame, Easing } from "remotion";
import { c } from "../theme";
import { Reveal, ease } from "../ui";

const perms = ["Create and update your booking events", "Read your bookings", "Create and update webhooks"];
const CLICK = 165;

const Pointer: React.FC = () => (
  <svg width="34" height="46" viewBox="0 0 17 23">
    <path d="M1 1 L1 18 L5.2 14.2 L8 21 L11 19.8 L8.3 13.2 L14 13.2 Z" fill="#ffffff" stroke="#111827" strokeWidth="1.3" strokeLinejoin="round" />
  </svg>
);

export const Consent: React.FC = () => {
  const frame = useCurrentFrame();
  const glide = interpolate(frame, [115, CLICK - 3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const cursorIn = ease(frame, 110, 125);
  const press = interpolate(frame, [CLICK, CLICK + 4, CLICK + 14], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ring = interpolate(frame, [CLICK, CLICK + 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const targetX = 468;
  const targetY = 60;
  const x = targetX + (1 - glide) * 520;
  const y = targetY - (1 - glide) * 260;
  return (
    <div style={{ height: "100%", display: "flex", justifyContent: "center", alignItems: "flex-start" }}>
      <Reveal delay={14} dy={30}>
        <div style={{ position: "relative", width: 640, background: "#ffffff", color: "#111827", borderRadius: 12, padding: 32, boxShadow: "0 24px 60px rgba(0,0,0,0.45), 0 2px 8px rgba(0,0,0,0.2)", fontFamily: "Satoshi, system-ui, sans-serif" }}>
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: -0.3 }}>Cal.com</div>
          <div style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.25, marginTop: 14 }}>GTM Bud would like access to your Cal.com account</div>
          <div style={{ marginTop: 18, borderTop: "1px solid #e5e7eb" }}>
            {perms.map((p, i) => (
              <Reveal key={p} delay={36 + i * 16} dx={-16} dy={0}>
                <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 0", borderBottom: "1px solid #e5e7eb", fontSize: 26, color: "#374151" }}>
                  <svg width="26" height="26" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                    <circle cx="12" cy="12" r="11" fill="#ecfdf5" />
                    <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#059669" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {p}
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={88} dy={12}>
            <div style={{ display: "flex", gap: 16, marginTop: 24 }}>
              <div style={{ flex: 1, height: 56, borderRadius: 8, border: "1px solid #d1d5db", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 600, color: "#111827" }}>Deny</div>
              <div style={{ flex: 1, height: 56, borderRadius: 8, background: press > 0 ? `rgb(${17 - 17 * press * 0.6},${24 - 24 * press * 0.6},${39 - 39 * press * 0.6})` : "#111827", transform: `scale(${1 - press * 0.03})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 600, color: "#ffffff" }}>Allow</div>
            </div>
          </Reveal>
          <div style={{ position: "absolute", left: x, bottom: y, opacity: cursorIn, pointerEvents: "none", height: 0, width: 0 }}>
            <div style={{ position: "absolute", left: -30, top: -30, width: 60, height: 60, borderRadius: 30, border: `3px solid ${c.accent}`, opacity: ring > 0 ? 1 - ring : 0, transform: `scale(${0.3 + ring * 1.2})` }} />
            <div style={{ transform: `scale(${1 - press * 0.12})`, transformOrigin: "0 0" }}><Pointer /></div>
          </div>
        </div>
      </Reveal>
      <Reveal delay={30} style={{ position: "absolute", right: 0, bottom: 0 }}>
        <div style={{ fontSize: 26, color: c.subtle, background: c.surface, border: `1px solid ${c.border}`, borderRadius: 999, padding: "6px 18px" }}>Reconstruction of the real screen</div>
      </Reveal>
    </div>
  );
};
