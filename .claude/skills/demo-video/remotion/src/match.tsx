import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { c } from "./theme";
import { Card, Chip, Reveal, useProgress } from "./ui";

export const leads = [
  ["Denny McMichael", "Ultimate Sales"],
  ["Dawn Freyman", "Fastrack PR"],
  ["Dave Skinner", "NTS Security Services"],
  ["Priya Natarajan", "Northwind Logistics"],
  ["Marcus Webb", "Harbor Point Capital"],
  ["Elena Ruiz", "Ruiz and Partners"],
];

export type Step = { text: string; chip: string; color: string; at: number };

export const BookingCard: React.FC<{ name: string; email: string }> = ({ name, email }) => (
  <Reveal delay={14} dx={-30} dy={0}>
    <Card title="Booking">
      <div style={{ fontSize: 32, fontWeight: 700 }}>{name}</div>
      <div style={{ fontSize: 26, color: c.secondary, marginTop: 4 }}>{email}</div>
    </Card>
  </Reveal>
);

export const LeadsList: React.FC<{ highlight: number | null; dimAt: number; allDim?: boolean }> = ({ highlight, dimAt, allDim }) => {
  const frame = useCurrentFrame();
  const d = interpolate(frame, [dimAt, dimAt + 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Reveal delay={26} dx={30} dy={0}>
      <Card title="This customer's campaign leads" style={{ padding: "18px 20px" }}>
        {leads.map(([n, co], i) => {
          const hit = highlight === i;
          const op = allDim || !hit ? 1 - 0.65 * d : 1;
          return (
            <Reveal key={n} delay={34 + i * 12} dy={12}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 10, height: 44, padding: "0 12px", borderRadius: 10, opacity: op, background: hit ? `rgba(110,231,183,${0.14 * d})` : "transparent", border: `2px solid ${hit ? `rgba(110,231,183,${0.7 * d})` : "transparent"}`, alignContent: "center", paddingTop: 4 }}>
                <span style={{ fontSize: 26, fontWeight: 700 }}>{n}</span>
                <span style={{ fontSize: 26, color: c.subtle }}>{co}</span>
              </div>
            </Reveal>
          );
        })}
      </Card>
    </Reveal>
  );
};

const StepRow: React.FC<{ s: Step; i: number }> = ({ s, i }) => {
  const chipP = useProgress(s.at + 14);
  return (
    <Reveal delay={s.at} dy={20}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, background: c.surface, border: `1px solid ${c.border}`, borderRadius: 14, padding: "12px 18px", minHeight: 60 }}>
        <div style={{ width: 36, height: 36, borderRadius: 18, background: c.muted, color: c.accent, fontSize: 22, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{i + 1}</div>
        <div style={{ fontSize: 26, lineHeight: 1.25, color: c.secondary, flex: 1 }}>{s.text}</div>
        <div style={{ opacity: chipP, transform: `scale(${0.8 + 0.2 * chipP})` }}>
          <Chip color={s.color}>{s.chip}</Chip>
        </div>
      </div>
    </Reveal>
  );
};

export const Steps: React.FC<{ steps: Step[] }> = ({ steps }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    {steps.map((s, i) => (
      <StepRow key={i} s={s} i={i} />
    ))}
  </div>
);
