import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  cityNow,
  earliest,
  fill,
  parseCard,
  parseMe,
  isMember,
  asksToSignIn,
  parsePost,
  readTime,
  uuid,
  whenText,
} from "../features/events/model.ts";
import { newDraft, parseDraft, parseLikes } from "../features/events/draft.ts";
import {
  around,
  circle,
  join,
  known,
  middle,
  stillAbout,
} from "../features/events/city-map.ts";
import { lookOf, picturesFor } from "../features/events/pictures.ts";

const words = { today: "Сегодня", tomorrow: "Завтра" };
const card = {
  id: "01a2b24e-cb55-780d-a00d-f646c1f0ca99",
  kind: "games",
  title: "Го на настолки",
  date: "2027-01-02",
  time: "18:00",
  phase: "upcoming",
  status: "published",
  area: "Центр",
  picture: "dice",
  photo: null,
  going: 0,
  comments: 0,
  likes: 0,
  approve: false,
  mine: false,
  joined: null,
  liked: false,
};
const post = {
  card,
  city: { slug: "da-nang", name: "Дананг" },
  about: "",
  author: { name: "Ева", meetings: 0 },
  place: { name: null, lat: null, lng: null, areaLat: 16.06, areaLng: 108.22 },
  how: null,
  people: null,
  requests: null,
  talk: null,
  canJoin: true,
  asksHow: false,
  asksMeeting: false,
  met: null,
};

test("the clock belongs to the city", () => {
  const zone = "Asia/Ho_Chi_Minh";
  assert.deepEqual(cityNow(zone, new Date("2026-12-26T17:05:00Z")), {
    date: "2026-12-27",
    minutes: 5,
  });
  const now = { date: "2026-12-26", minutes: 1400 };
  assert.equal(earliest(now, "2026-12-26", 120), 1520);
  assert.equal(earliest(now, "2026-12-27", 120), 80);
  assert.equal(earliest(now, "2026-12-28", 120), 0);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("time is read the way people type it", () => {
  for (const [text, minutes] of [
    ["18:30", 1110],
    ["18.30", 1110],
    ["1830", 1110],
    ["18", 1080],
    ["7:05", 425],
    ["24:00", null],
    ["18:70", null],
    ["", null],
    ["вечером", null],
  ])
    assert.equal(readTime(text), minutes, text);
});

test("the nearest days have names", () => {
  const when = (today, long) =>
    whenText("ru", words, "2027-01-02", "18:00", today, long);
  assert.equal(when("2027-01-02"), "Сегодня, 18:00");
  assert.equal(when("2027-01-01", true), "Завтра, 2 января, 18:00");
  assert.equal(when(null, true), "Суббота, 2 января, 18:00");
  assert.match(when("2026-12-26"), /^Сб, 2 янв, 18:00$/);
});

test("what is hidden from the viewer stays hidden, damage is refused", () => {
  assert.deepEqual(parsePost(post), post);
  assert.equal(parsePost(post).people, null);
  assert.deepEqual(parsePost({ ...post, people: [] }).people, []);
  for (const bad of [
    { phase: "soon" },
    { going: "1" },
    { photo: "https://example.com/x.jpg" },
  ])
    assert.throws(() => parseCard({ ...card, ...bad }), JSON.stringify(bad));
  const me = { account: null, mustAccept: [], providers: [], demo: false };
  assert.deepEqual(parseMe(me), me);
  for (const bad of [
    { providers: ["vk"] },
    { mustAccept: [{ code: "ads", version: 1 }] },
    { mustAccept: undefined },
  ])
    assert.throws(() => parseMe({ ...me, ...bad }), JSON.stringify(bad));
});

test("a person without a name or a consent can only read", () => {
  const consent = { code: "terms", version: 2 };
  const me = (name, mustAccept) =>
    parseMe({
      account: { name, email: "a@b.c", experienced: false, busyWith: null },
      mustAccept,
      providers: [],
      demo: false,
    });
  assert.equal(isMember(null), false);
  assert.equal(isMember(me(null, [])), false);
  assert.equal(isMember(me("Аня", [consent])), false);
  assert.equal(isMember(me("Аня", [])), true);
  assert.equal(asksToSignIn("consent_required"), true);
  assert.equal(asksToSignIn("event_started"), false);
});

test("a draft survives the storage, a damaged one does not", () => {
  const draft = {
    ...newDraft({
      slug: "da-nang",
      kind: "games",
      title: "Го",
      date: "2027-01-02",
      at: 1080,
      picture: "dice",
    }),
    photo: "data:image/jpeg;base64,AA==",
  };
  assert.deepEqual(parseDraft(JSON.stringify(draft)), draft);
  assert.equal(parseDraft(null), null);
  assert.equal(
    parseDraft(JSON.stringify({ ...draft, photo: "data:text/html,x" })).photo,
    null,
  );
  for (const bad of [{ at: 1440 }, { date: "soon" }, { requestId: 1 }])
    assert.throws(() => parseDraft(JSON.stringify({ ...draft, ...bad })));
  assert.deepEqual(parseLikes('["a",5]'), ["a"]);
  assert.match(uuid(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab]/);
});

test("known places are found by any of their words", () => {
  const places = [
    { name: "Мост Дракона", lat: 16.06, lng: 108.224 },
    { name: "Chợ Đầm", lat: 12.25, lng: 109.19 },
  ];
  assert.equal(known("драк", places)[0].name, "Мост Дракона");
  assert.equal(known("cho dam", places)[0].name, "Chợ Đầm");
  assert.deepEqual(known("акон", places), []);
  assert.deepEqual(known(" ", places), []);
  const own = known("мост", places);
  const far = { ...own[0], lat: 16.2 };
  assert.deepEqual(join(own, [{ ...own[0], lat: 16.061 }, far]), [...own, far]);
  assert.equal(join([], Array(20).fill(far)).length, 7);
});
test("a text may add a floor to the place, but not change it", () => {
  assert.ok(stillAbout("Chợ Đầm, tầng 2", "Chợ Đầm"));
  assert.ok(!stillAbout("Chợ Hàn", "Chợ Đầm"));
});
test("the public circle has a radius of 600 metres on the ground", () => {
  const [ring] = circle({ lat: 16, lng: 108 }).features[0].geometry.coordinates;
  assert.deepEqual(ring[0], ring.at(-1));
  assert.ok(Math.abs((ring[16][1] - 16) * 111.32 - 0.6) < 0.001);
  assert.deepEqual(circle(null).features, []);
  const [west, south, east, north] = around({ lat: 16, lng: 108 });
  assert.ok(west < east && south < north);
  assert.deepEqual(middle([108, 16, 109, 17]), { lat: 16.5, lng: 108.5 });
});

test("every idea has three pictures, an unknown one has a spare", () => {
  for (const kind of ["coffee", "games", "dawn", "yoga", "sit", "own", "new"])
    assert.equal(new Set(picturesFor(kind)).size, 3);
  assert.equal(lookOf("dice", "da-nang").fit, "cut");
  assert.equal(lookOf("night", "da-nang").src, "/da-nang-night.webp");
  assert.equal(lookOf("night", "nha-trang").src, "/sketchbook-night.svg");
  assert.equal(lookOf("lost", "da-nang").src, "/coffee.webp");
  assert.equal(lookOf("dice", "da-nang", "/api/v2/photos/1").fit, "photo");
});

test("a text gets its values", () => {
  assert.equal(fill("Идёт {n}, {x}", { n: 2 }), "Идёт 2, {x}");
});
