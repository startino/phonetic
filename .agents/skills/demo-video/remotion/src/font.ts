import { continueRender, delayRender, staticFile } from "remotion";
const handle = delayRender("satoshi");
const face = new FontFace("Satoshi", `url(${staticFile("fonts/satoshi-variable.woff2")}) format("woff2")`, { weight: "300 900" });
face
  .load()
  .then((loaded) => {
    document.fonts.add(loaded);
    return document.fonts.ready;
  })
  .then(() => continueRender(handle))
  .catch((err) => {
    throw err;
  });
