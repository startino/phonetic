import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { c, font, mono } from "./theme";

export const useProgress = (delay: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 200, stiffness: 120, mass: 0.8 } });
};

export const ease = (frame: number, from: number, to: number) =>
  interpolate(frame, [from, to], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });

export const Reveal: React.FC<{ delay: number; dy?: number; dx?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ delay, dy = 24, dx = 0, style, children }) => {
  const p = useProgress(delay);
  return (
    <div style={{ opacity: p, transform: `translate(${(1 - p) * dx}px, ${(1 - p) * dy}px)`, ...style }}>{children}</div>
  );
};

export const Scene: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c.bg1} 0%, ${c.bg2} 100%)`, fontFamily: font, color: c.text }}>
    <div style={{ position: "absolute", left: 120, right: 120, top: 96, bottom: 96, display: "flex", flexDirection: "column" }}>
      <Reveal delay={0} dy={-12}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, height: 40 }}>
          <Img src={staticFile("logo-no-bg.png")} style={{ height: 36, width: 36, objectFit: "contain" }} />
          <span style={{ fontSize: 26, fontWeight: 700, color: c.secondary, letterSpacing: 0.2 }}>GTM Bud</span>
        </div>
      </Reveal>
      <Reveal delay={6}>
        <div style={{ fontSize: 56, fontWeight: 800, marginTop: 18, lineHeight: 1.1, letterSpacing: -0.5 }}>{title}</div>
      </Reveal>
      <div style={{ flex: 1, position: "relative", marginTop: 32 }}>{children}</div>
    </div>
  </AbsoluteFill>
);

export const Card: React.FC<{ title?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ title, style, children }) => (
  <div style={{ background: c.surface, border: `1px solid ${c.border}`, borderRadius: 16, padding: "20px 24px", boxShadow: "0 12px 32px rgba(0,0,0,0.35)", ...style }}>
    {title ? <div style={{ fontSize: 26, fontWeight: 700, color: c.subtle, marginBottom: 12 }}>{title}</div> : null}
    {children}
  </div>
);

export const Chip: React.FC<{ color: string; children: React.ReactNode }> = ({ color, children }) => (
  <div style={{ fontSize: 26, fontWeight: 700, color, background: `${color}1f`, border: `1px solid ${color}66`, borderRadius: 999, padding: "4px 16px", whiteSpace: "nowrap" }}>{children}</div>
);

export const Banner: React.FC<{ color: string; delay: number; children: React.ReactNode }> = ({ color, delay, children }) => (
  <Reveal delay={delay}>
    <div style={{ fontSize: 28, fontWeight: 700, color, background: `${color}14`, border: `2px solid ${color}88`, borderRadius: 14, padding: "16px 22px", lineHeight: 1.3 }}>{children}</div>
  </Reveal>
);

export const Mono: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <span style={{ fontFamily: mono, ...style }}>{children}</span>
);

export const Check: React.FC<{ color: string; size?: number }> = ({ color, size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <circle cx="12" cy="12" r="11" fill={`${color}26`} />
    <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
