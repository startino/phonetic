import React from "react";
import { c } from "../theme";
import { Mono, Reveal } from "../ui";

const rows = [
  "One webhook per customer, signed with its own secret",
  "Each event is verified, then read as created, rescheduled or cancelled",
  "Matched in order: lead code, then exact email, then name and email",
  "A reschedule chain counts once, whatever happens to it",
  "The count is kept per customer and read from an index",
];

export const Mechanism: React.FC = () => (
  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
    {rows.map((r, i) => (
      <Reveal key={i} delay={20 + i * 20} dx={-24} dy={0}>
        <div style={{ display: "flex", alignItems: "center", gap: 20, background: "#1a1f2e", border: `1px solid ${c.border}`, borderRadius: 14, padding: "14px 22px" }}>
          <div style={{ width: 44, height: 44, borderRadius: 22, background: `linear-gradient(135deg, ${c.accent}, ${c.accent2})`, color: "#0a0e1a", fontWeight: 800, fontSize: 24, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{i + 1}</div>
          <div style={{ fontSize: 28, color: c.secondary }}>{r}</div>
        </div>
        {i === 2 ? (
          <Reveal delay={270} dy={8} style={{ marginLeft: 86, marginTop: 8 }}>
            <Mono style={{ fontSize: 26, color: c.success, background: c.muted, border: `1px solid ${c.border}`, borderRadius: 8, padding: "4px 14px", display: "inline-block" }}>matchedBy: name_and_email</Mono>
          </Reveal>
        ) : null}
      </Reveal>
    ))}
  </div>
);
