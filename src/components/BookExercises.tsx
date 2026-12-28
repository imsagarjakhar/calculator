import { useState, type KeyboardEvent } from "react";
import type { Lang } from "../content/books";
import { bookUi } from "../content/booksUi";
import { useStored } from "../runtime/useStored";

/** The age the estimates count to. */
const SPAN = 80;

const isAge = (value: unknown): value is number =>
  typeof value === "number" && value >= 18 && value <= 95;

function Slider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <label>
      {label}: <strong>{value}</strong>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function Dots({ count }: { count: number }) {
  return (
    <div className="book-dots" aria-hidden="true">
      {Array.from({ length: Math.min(count, 240) }, (_, i) => (
        <i key={i} />
      ))}
      {count > 240 && <b>+{count - 240}</b>}
    </div>
  );
}

function TimeTabs({
  lang,
  age,
  setAge,
}: {
  lang: Lang;
  age: number;
  setAge: (age: number) => void;
}) {
  const [tab, setTab] = useState(0);
  const [theirAge, setTheirAge] = useState(60);
  const [visits, setVisits] = useState(2);
  const [trips, setTrips] = useState(2);
  const words = bookUi[lang];
  const tabs = [words.tabParents, words.tabTrips, words.tabLife];
  const left = Math.max(0, SPAN - age);
  const meetings = Math.max(0, SPAN - theirAge) * visits;
  const [remember, action] = [
    [words.rememberParents, words.doParents],
    [words.rememberTrips, words.doTrips],
    [words.rememberLife, words.doLife],
  ][tab];

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const next = (tab + by + tabs.length) % tabs.length;
    setTab(next);
    event.currentTarget.querySelectorAll("button")[next].focus();
  }

  return (
    <section className="book-panel">
      <h2>{words.tabsTitle}</h2>
      <div className="book-tabs" role="tablist" onKeyDown={onKeyDown}>
        {tabs.map((label, i) => (
          <button
            key={i}
            id={"book-tab-" + i}
            role="tab"
            aria-selected={tab === i}
            aria-controls="book-tabpanel"
            tabIndex={tab === i ? 0 : -1}
            onClick={() => setTab(i)}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        id="book-tabpanel"
        role="tabpanel"
        aria-labelledby={"book-tab-" + tab}
        key={tab}
      >
        {tab === 0 && (
          <>
            <h3>{words.timesTitle}</h3>
            <p>{words.timesIntro}</p>
          </>
        )}
        <div className="book-sliders">
          {tab === 0 ? (
            <>
              <Slider
                label={words.theirAge}
                value={theirAge}
                min={30}
                max={95}
                onChange={setTheirAge}
              />
              <Slider
                label={words.perYear}
                value={visits}
                min={1}
                max={12}
                onChange={setVisits}
              />
            </>
          ) : (
            <>
              <Slider
                label={words.yourAge}
                value={age}
                min={18}
                max={95}
                onChange={setAge}
              />
              {tab === 1 && (
                <Slider
                  label={words.tripsPerYear}
                  value={trips}
                  min={1}
                  max={6}
                  onChange={setTrips}
                />
              )}
            </>
          )}
        </div>
        <output aria-live="polite">
          {tab === 0
            ? meetings
              ? `${words.about} ${meetings} ${words.moreTimes}`
              : words.precious
            : !left
              ? words.precious
              : tab === 1
                ? `${words.about} ${left * trips} ${words.vacations}`
                : `${words.about} ${left} ${words.years}`}
        </output>
        {tab === 0 && <Dots count={meetings} />}
        {tab === 1 && left > 0 && (
          <>
            <Dots count={left * trips} />
            {age < 60 && (
              <p>
                <strong>{(60 - age) * trips}</strong> {words.before60}
              </p>
            )}
          </>
        )}
        {tab === 2 && left > 0 && (
          <>
            <p>
              <strong>{left}</strong> {words.summers} ·{" "}
              <strong>{(left * 52).toLocaleString("en-IN")}</strong>{" "}
              {words.weekends}
            </p>
            <div className="book-years" aria-hidden="true">
              {Array.from({ length: SPAN }, (_, i) => (
                <i key={i} data-ahead={i >= age} />
              ))}
            </div>
            <p>{words.lifeKey}</p>
          </>
        )}
        <div className="book-remember">
          <b>{words.remember}</b>
          <strong>{remember}</strong>
          <span>{action}</span>
        </div>
      </div>
      <small>{words.estimate}</small>
    </section>
  );
}

type Dream = { from: number; text: string };
const isDreams = (value: unknown): value is Dream[] =>
  Array.isArray(value) &&
  value.every(
    (item) => typeof item?.from === "number" && typeof item?.text === "string",
  );

function LifeBuckets({ lang, age }: { lang: Lang; age: number }) {
  const [dreams, setDreams] = useStored("book-buckets", [], isDreams);
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState(0);
  const words = bookUi[lang];
  const first = Math.floor(Math.min(age, SPAN - 5) / 5) * 5;
  // A dream saved at a younger age stays visible as the reader grows older.
  const start = Math.min(first, ...dreams.map((dream) => dream.from));
  const boxes = Array.from(
    { length: Math.max(1, Math.ceil((SPAN - start) / 5)) },
    (_, i) => start + i * 5,
  );
  const from = chosen >= first ? chosen : first;
  const range = (at: number) => `${at}–${at + 4}`;

  return (
    <section className="book-panel">
      <h2>{words.bucketsTitle}</h2>
      <p>{words.bucketsIntro}</p>
      <form
        className="book-dream"
        onSubmit={(event) => {
          event.preventDefault();
          if (!text.trim()) return;
          setDreams([...dreams, { from, text: text.trim() }]);
          setText("");
        }}
      >
        <label>
          {words.dream}
          <input
            value={text}
            maxLength={60}
            required
            placeholder={words.dreamExample}
            onChange={(event) => setText(event.target.value)}
          />
        </label>
        <label>
          {words.ages}
          <select
            value={from}
            onChange={(event) => setChosen(Number(event.target.value))}
          >
            {boxes
              .filter((at) => at >= first)
              .map((at) => (
                <option key={at} value={at}>
                  {range(at)}
                </option>
              ))}
          </select>
        </label>
        <button type="submit">{words.addDream}</button>
      </form>
      <div className="book-ideas">
        {words.ideas}:
        {[words.idea1, words.idea2, words.idea3].map((idea) => (
          <button key={idea} onClick={() => setText(idea)}>
            {idea}
          </button>
        ))}
      </div>
      <div className="book-buckets">
        {boxes.map((at) => {
          const inside = dreams.filter((dream) => dream.from === at);
          return (
            <div key={at} data-full={inside.length > 0}>
              <h3>
                {words.ages} {range(at)}
              </h3>
              {inside.length ? (
                <ul>
                  {inside.map((dream, i) => (
                    <li key={i}>
                      {dream.text}
                      <button
                        aria-label={words.remove + ": " + dream.text}
                        onClick={() =>
                          setDreams(dreams.filter((item) => item !== dream))
                        }
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <span>{words.empty}</span>
              )}
            </div>
          );
        })}
      </div>
      <div className="book-remember">
        <b>{words.remember}</b>
        <strong>{words.rememberBuckets}</strong>
      </div>
    </section>
  );
}

export function BookExercises({ lang }: { lang: Lang }) {
  const [age, setAge] = useStored("book-age", 30, isAge);
  return (
    <>
      <TimeTabs lang={lang} age={age} setAge={setAge} />
      <LifeBuckets lang={lang} age={age} />
    </>
  );
}
