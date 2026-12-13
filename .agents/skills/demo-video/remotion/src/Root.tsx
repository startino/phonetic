import React from "react";
import { Composition } from "remotion";
import "./font";
import { Scene } from "./ui";
import { Consent } from "./scenes/Consent";
import { Payload } from "./scenes/Payload";
import { MatchCompany, MatchGmail, MatchNone } from "./scenes/Matches";
import { Mechanism } from "./scenes/Mechanism";

const scenes: { id: string; seconds: number; title: string; Body: React.FC }[] = [
  { id: "consent", seconds: 8, title: "The Cal.com consent screen", Body: Consent },
  { id: "payload", seconds: 10, title: "What a booking sends to GTM Bud", Body: Payload },
  { id: "match-gmail", seconds: 16, title: "Matching in action: a personal email", Body: MatchGmail },
  { id: "match-company", seconds: 14, title: "Matching in action: a company email", Body: MatchCompany },
  { id: "match-none", seconds: 10, title: "When there is no match", Body: MatchNone },
  { id: "mechanism", seconds: 12, title: "How it works, in one screen", Body: Mechanism },
];

export const Root: React.FC = () => (
  <>
    {scenes.map(({ id, seconds, title, Body }) => (
      <Composition
        key={id}
        id={id}
        durationInFrames={seconds * 30}
        fps={30}
        width={1440}
        height={900}
        component={() => (
          <Scene title={title}>
            <Body />
          </Scene>
        )}
      />
    ))}
  </>
);
