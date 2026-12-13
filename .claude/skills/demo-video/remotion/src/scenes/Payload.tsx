import React from "react";
import { useCurrentFrame } from "remotion";
import { c } from "../theme";
import { Card, Check, Reveal, ease } from "../ui";

const rows: [string, string, boolean?][] = [
  ["Event", "Intro call"],
  ["When", "Tue 4 Nov, 14:00 to 14:30"],
  ["Name", "Priya Natarajan"],
  ["Email", "jorgelewis74+priya@gmail.com"],
  ["Hidden field lead", "(empty)", true],
];

export const Payload: React.FC = () => {
  const frame = useCurrentFrame();
  const arrow = ease(frame, 100, 130);
  return (
    <div style={{ position: "relative", height: "100%" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 560 }}>
        <Reveal delay={14} dx={-30} dy={0}>
          <Card title="Booking">
            {rows.map(([k, v, empty], i) => (
              <Reveal key={k} delay={24 + i * 14} dy={12}>
                <div style={{ display: "flex", gap: 10, fontSize: 26, lineHeight: 1.6 }}>
                  <span style={{ color: c.subtle }}>{k}:</span>
                  <span style={{ color: empty ? c.warning : c.text, fontWeight: 600, fontStyle: empty ? "italic" : "normal" }}>{v}</span>
                </div>
              </Reveal>
            ))}
          </Card>
        </Reveal>
        <Reveal delay={180} style={{ marginTop: 24 }}>
          <div style={{ fontSize: 26, lineHeight: 1.4, color: c.secondary, borderLeft: `4px solid ${c.warning}`, background: `${c.warning}10`, padding: "14px 20px", borderRadius: 8 }}>
            The hidden field is filled only when the booking link carried a lead code. Today it is empty, so matching uses name and email.
          </div>
        </Reveal>
      </div>
      <div style={{ position: "absolute", left: 572, top: 120, width: 216, textAlign: "center" }}>
        <div style={{ fontSize: 26, color: c.accent, fontWeight: 700, opacity: arrow, marginBottom: 8, whiteSpace: "nowrap" }}>signed webhook</div>
        <svg width="216" height="40" viewBox="0 0 170 40">
          <defs>
            <linearGradient id="g" x1="0" x2="1"><stop offset="0" stopColor={c.accent} /><stop offset="1" stopColor={c.accent2} /></linearGradient>
          </defs>
          <line x1="8" y1="20" x2={8 + arrow * 140} y2="20" stroke={c.accent} strokeWidth="5" strokeLinecap="round" />
          <path d={`M${136 + arrow * 12} 8 L${152 + arrow * 12} 20 L${136 + arrow * 12} 32`} fill="none" stroke={c.accent2} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" opacity={arrow} />
        </svg>
      </div>
      <div style={{ position: "absolute", left: 800, top: 60, right: 0 }}>
        <Reveal delay={130} dx={30} dy={0}>
          <Card title="GTM Bud">
            <Reveal delay={148} dy={10}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 26, lineHeight: 1.6, fontWeight: 600 }}><Check color={c.success} />Signature verified</div>
            </Reveal>
            <Reveal delay={164} dy={10}>
              <div style={{ fontSize: 26, lineHeight: 1.6, marginTop: 6, whiteSpace: "nowrap" }}><span style={{ color: c.subtle }}>Parsed as:</span> <span style={{ fontWeight: 700, color: c.accent }}>booking created</span></div>
            </Reveal>
          </Card>
        </Reveal>
      </div>
    </div>
  );
};
