import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import * as favorites from "../src/lib/artwork-favorites.ts";

const require = createRequire(import.meta.url);
const source = readFileSync(new URL("../src/app/discover/discover-gallery.tsx", import.meta.url), "utf8");
const javascript = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const loaded = { exports: {} };
let searchParams = new URLSearchParams();
const dependencies = {
  react: React,
  "react/jsx-runtime": require("react/jsx-runtime"),
  "next/link": { default: ({ href, children }) => React.createElement("a", { href }, children) },
  "next/image": { default: ({ src, alt }) => React.createElement("img", { src, alt }) },
  "next/navigation": { useSearchParams: () => searchParams },
  "@/lib/artwork-favorites": favorites,
  "../experience.module.css": { default: {} },
};
new Function("require", "module", "exports", javascript)((name) => {
  if (name in dependencies) return dependencies[name];
  throw new Error(`Unexpected dependency: ${name}`);
}, loaded, loaded.exports);

test("artist links appear in discovery but not on the artist's own profile", () => {
  const works = [{ title: "Work", artist: "Artist", medium: "Painting", image: "/work.jpg", alt: "Work", profileHref: "/artists/artist" }];
  const render = (showArtistLinks) => renderToStaticMarkup(
    React.createElement(loaded.exports.DiscoverGallery, { works, showArtistLinks }),
  );
  assert.match(render(true), /href="\/artists\/artist"/);
  assert.doesNotMatch(render(false), /href="\/artists\/artist"|Artist profile coming soon/);
});

test("favorites persist independently and reject invalid or unwritable storage", () => {
  const entries = new Map();
  const storage = {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  };
  assert.deepEqual(favorites.toggleFavorite(storage, "one"), ["one"]);
  assert.deepEqual(favorites.toggleFavorite(storage, "two"), ["one", "two"]);
  assert.deepEqual(favorites.toggleFavorite(storage, "one"), ["two"]);
  assert.deepEqual(favorites.readFavorites(storage), ["two"]);
  entries.set(favorites.FAVORITES_KEY, JSON.stringify(["two", 42]));
  assert.throws(() => favorites.toggleFavorite(storage, "one"), /invalid/);
  assert.equal(entries.get(favorites.FAVORITES_KEY), '["two",42]');
  assert.throws(() => favorites.toggleFavorite({
    getItem: () => null,
    setItem: () => { throw new Error("storage blocked"); },
  }, "one"), /storage blocked/);
});

test("published artwork links to its wall preview on discovery and artist profiles", () => {
  const works = [
    { id: "art & 2", title: "Work", artist: "Artist", medium: "Painting", image: "/work.jpg", alt: "Work" },
    { title: "Demo", artist: "Artist", medium: "Painting", image: "/demo.jpg", alt: "Demo" },
  ];
  for (const showArtistLinks of [true, false]) {
    const markup = renderToStaticMarkup(React.createElement(loaded.exports.DiscoverGallery, { works, showArtistLinks }));
    assert.match(markup, /href="\/studio\?artwork=art%20%26%202#wall-preview-title"/);
    assert.match(markup, /href="\/artworks\/art%20%26%202"/);
    assert.equal((markup.match(/View on your wall/g) ?? []).length, 1);
    assert.equal((markup.match(/Share ↗/g) ?? []).length, 1);
  }
});

test("sorting keeps missing prices last without changing the original order", () => {
  const works = [
    { title: "Missing", priceCad: null },
    { title: "Higher", priceCad: 100 },
    { title: "Lower", priceCad: 0 },
  ];
  assert.deepEqual(loaded.exports.sortArtworks(works, "price-low").map((work) => work.title), ["Lower", "Higher", "Missing"]);
  assert.deepEqual(loaded.exports.sortArtworks(works, "price-high").map((work) => work.title), ["Higher", "Lower", "Missing"]);
  assert.deepEqual(works.map((work) => work.title), ["Missing", "Higher", "Lower"]);
  assert.deepEqual(loaded.exports.sortArtworks(works, "newest").map((work) => work.title), ["Missing", "Higher", "Lower"]);
});

test("detail view keeps artwork actions without gallery filters", () => {
  const works = [{ id: "one", title: "Artwork", artist: "Artist", medium: "Painting", image: "/one.jpg", alt: "Work", profileHref: "/artists/artist" }];
  const markup = renderToStaticMarkup(React.createElement(loaded.exports.DiscoverGallery, { works, detailView: true }));
  assert.match(markup, /<h1>Artwork<\/h1>/);
  assert.match(markup, /Save ♡/);
  assert.match(markup, /Share ↗/);
  assert.match(markup, /View on your wall/);
  assert.match(markup, /href="\/artists\/artist"/);
  assert.doesNotMatch(markup, /Saved artwork only|Sort artwork/);
});

test("shared artwork links select the requested artwork and handle unavailable works", () => {
  const works = [
    { id: "one", title: "First work", artist: "Artist", medium: "Painting", image: "/one.jpg", alt: "First" },
    { id: "two", title: "Second work", artist: "Artist", medium: "Painting", image: "/two.jpg", alt: "Second" },
  ];
  try {
    searchParams = new URLSearchParams({ artwork: "two" });
    const render = (showArtistLinks) => renderToStaticMarkup(
      React.createElement(loaded.exports.DiscoverGallery, { works, showArtistLinks }),
    );
    assert.match(render(true), /Second work/);
    assert.doesNotMatch(render(true), /First work/);
    assert.match(render(true), /Show all artwork/);
    assert.match(render(false), /First work/);
    searchParams = new URLSearchParams({ artwork: "removed" });
    assert.match(render(true), /This shared artwork is unavailable or no longer published/);
  } finally {
    searchParams = new URLSearchParams();
  }
});
