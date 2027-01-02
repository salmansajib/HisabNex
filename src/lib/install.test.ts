import { describe, expect, it } from "vitest";

import { installPlace } from "./install-help";
import { CATCH_INSTALL_OFFER } from "./install-script";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)";
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)";

describe("the install steps", () => {
  it.each([
    ["Safari on iPhone", `${IPHONE} Version/26.0 Mobile/15E148 Safari/604.1`, 5, "ios"],
    ["Chrome on iPhone", `${IPHONE} CriOS/148.0.0.0 Mobile/15E148 Safari/604.1`, 5, "ios"],
    ["Safari on iPad, which says it is a Mac", `${MAC} AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15`, 5, "ios"],
    ["Safari on Mac", `${MAC} AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15`, 0, "mac-safari"],
    ["Chrome on Mac", `${MAC} AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36`, 0, "desktop"],
    ["Edge on Windows with a touch screen", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36 Edg/148.0.0.0", 10, "desktop"],
    ["Firefox on Windows", "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:150.0) Gecko/20100101 Firefox/150.0", 0, "firefox-desktop"],
    ["Firefox on Android", "Mozilla/5.0 (Android 15; Mobile; rv:150.0) Gecko/150.0 Firefox/150.0", 5, "android"],
    ["Chrome on Android", `${ANDROID} Chrome/148.0.0.0 Mobile Safari/537.36`, 5, "android"],
    ["Samsung Internet", `${ANDROID} SamsungBrowser/30.0 Chrome/140.0.0.0 Mobile Safari/537.36`, 5, "android"],
    ["Facebook on iPhone", `${IPHONE} Mobile/15E148 [FBAN/FBIOS;FBAV/500.0.0.0]`, 5, "in-app"],
    ["Another app on iPhone", `${IPHONE} Mobile/15E148`, 5, "in-app"],
    ["Another app on Android", "Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/148.0.0.0 Mobile Safari/537.36", 5, "in-app"],
  ])("%s", (_, userAgent, touchPoints, place) => {
    expect(installPlace(userAgent, touchPoints)).toBe(place);
  });
});

describe("the script that catches the browser's offer", () => {
  it("keeps the offer and stops the automatic banner", () => {
    const page: { installOffer?: unknown } = {};
    let fire: (offer: unknown) => void = () => {};
    new Function("window", "addEventListener", CATCH_INSTALL_OFFER)(page, (name: string, run: typeof fire) => {
      if (name === "beforeinstallprompt") fire = run;
    });
    let stopped = false;
    const offer = { preventDefault: () => (stopped = true) };
    fire(offer);
    expect(stopped).toBe(true);
    expect(page.installOffer).toBe(offer);
  });
});
