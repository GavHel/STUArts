import assert from "node:assert/strict";
import test from "node:test";
import { readStudioShare, studioShareUrl } from "../src/lib/studio-share.ts";

test("a shared preview preserves the selected artwork and width", () => {
  const url = new URL(studioShareUrl("https://example.test", "art & 2", 36));
  assert.equal(url.pathname, "/studio");
  assert.equal(url.hash, "#wall-preview-title");
  assert.deepEqual(readStudioShare(url.searchParams, ["art 1", "art & 2"]), {
    artworkId: "art & 2", artworkUnavailable: false, width: 36, autoPrepare: true,
  });
});

test("a removed artwork and invalid dimensions cannot be selected", () => {
  for (const width of ["11", "49", "24.5", "NaN", ""]) {
    assert.deepEqual(readStudioShare(new URLSearchParams({ artwork: "removed", width }), ["available"]), {
      artworkId: "available", artworkUnavailable: true, width: 24, autoPrepare: false,
    });
  }
  assert.equal(readStudioShare(new URLSearchParams("width=12"), ["available"]).width, 12);
  assert.equal(readStudioShare(new URLSearchParams("width=48"), ["available"]).width, 48);
  assert.equal(readStudioShare(new URLSearchParams("artwork=available"), ["available"]).autoPrepare, false);
  assert.equal(readStudioShare(new URLSearchParams("artwork=removed&prepare=1"), ["available"]).autoPrepare, false);
  assert.equal(readStudioShare(new URLSearchParams("prepare=1"), ["available"]).autoPrepare, false);
});
