import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { c } from "../theme";
import { Banner, Card, Reveal } from "../ui";
import { BookingCard, LeadsList, Step, Steps } from "../match";

const Layout: React.FC<{ left: React.ReactNode; right: React.ReactNode }> = ({ left, right }) => (
  <div style={{ display: "flex", gap: 32, height: "100%" }}>
    <div style={{ width: 660, display: "flex", flexDirection: "column", gap: 16 }}>{left}</div>
    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>{right}</div>
  </div>
);

const Counter: React.FC<{ delay: number; flipAt: number }> = ({ delay, flipAt }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [flipAt, flipAt + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Reveal delay={delay}>
      <Card style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 22px" }}>
        <span style={{ fontSize: 26, color: c.subtle, fontWeight: 700 }}>Calls booked</span>
        <span style={{ position: "relative", fontSize: 32, fontWeight: 800, width: 120, height: 40, overflow: "hidden", display: "inline-block", textAlign: "right" }}>
          <span style={{ position: "absolute", right: 0, opacity: 1 - t, transform: `translateY(${-t * 30}px)` }}>0 of 2</span>
          <span style={{ position: "absolute", right: 0, color: c.success, opacity: t, transform: `translateY(${(1 - t) * 30}px)` }}>1 of 2</span>
        </span>
      </Card>
    </Reveal>
  );
};

export const MatchGmail: React.FC = () => {
  const steps: Step[] = [
    { text: "Search the customer's leads by last name: Natarajan", chip: "1 candidate", color: c.accent, at: 75 },
    { text: "First name matches: Priya", chip: "+3 full name", color: c.success, at: 150 },
    { text: "gmail.com is a personal address, so no company check", chip: "skipped", color: c.subtle, at: 225 },
    { text: "Email starts with priya, same as the first name", chip: "+0.5", color: c.success, at: 300 },
  ];
  return (
    <Layout
      left={<><BookingCard name="Priya Natarajan" email="jorgelewis74+priya@gmail.com" /><Steps steps={steps} /></>}
      right={<><LeadsList highlight={3} dimAt={89} /><Banner color={c.success} delay={360}>Match: Priya Natarajan at Northwind Logistics, score 3.5</Banner><Counter delay={390} flipAt={415} /></>}
    />
  );
};

export const MatchCompany: React.FC = () => {
  const steps: Step[] = [
    { text: "Search by last name: Skinner", chip: "1 candidate", color: c.accent, at: 60 },
    { text: "First name matches: Dave", chip: "+3 full name", color: c.success, at: 135 },
    { text: "ntssecurity.com matches the company NTS Security Services", chip: "+2 company", color: c.success, at: 210 },
    { text: "Email d.skinner is first initial plus last name", chip: "+1", color: c.success, at: 285 },
  ];
  return (
    <Layout
      left={<><BookingCard name="Dave Skinner" email="d.skinner@ntssecurity.com" /><Steps steps={steps} /></>}
      right={<><LeadsList highlight={2} dimAt={74} /><Banner color={c.success} delay={345}>Match: Dave Skinner at NTS Security Services, score 6</Banner></>}
    />
  );
};

export const MatchNone: React.FC = () => {
  const steps: Step[] = [{ text: "Search by last name: Chen", chip: "0 candidates", color: c.warning, at: 60 }];
  return (
    <Layout
      left={<><BookingCard name="Mark Chen" email="mark@acme.com" /><Steps steps={steps} /><Banner color={c.warning} delay={110}>No match. The booking is stored but does not count.</Banner><Reveal delay={180}><div style={{ fontSize: 26, lineHeight: 1.35, color: c.secondary, padding: "4px 4px" }}>Two leads with the same name and nothing else to separate them also stay unmatched. A person decides those.</div></Reveal></>}
      right={<LeadsList highlight={null} dimAt={74} allDim />}
    />
  );
};
