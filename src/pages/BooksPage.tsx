import { useEffect, useRef, useState, type MouseEvent } from "react";
import { PlannerNavigation } from "../components/PlannerNavigation";
import { BookScene } from "../components/BookScene";
import { BookLessons } from "../components/BookLessons";
import { books, type Lang } from "../content/books";
import { bookUi } from "../content/booksUi";

function MemoryPlan({ lang }: { lang: Lang }) {
  const words = bookUi[lang];
  const today = new Date();
  const localDate = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000,
  )
    .toISOString()
    .slice(0, 10);

  return (
    <form
      className="book-plan"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const date = String(data.get("date")).replaceAll("-", "");
        const summary = String(data.get("memory"))
          .trim()
          .replace(/[\\,;]/g, "\\$&");
        const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
        const calendar = [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//Financial AI Planner//Book summaries//EN",
          "BEGIN:VEVENT",
          "UID:" + crypto.randomUUID() + "@intimetec.org",
          "DTSTAMP:" + stamp,
          "DTSTART;VALUE=DATE:" + date,
          "SUMMARY:" + summary,
          "END:VEVENT",
          "END:VCALENDAR",
          "",
        ].join("\r\n");
        const link = document.createElement("a");
        link.href = URL.createObjectURL(
          new Blob([calendar], { type: "text/calendar;charset=utf-8" }),
        );
        link.download = "my-memory.ics";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      }}
    >
      <label>
        {words.experience}
        <input
          name="memory"
          placeholder={words.example}
          maxLength={60}
          required
          pattern=".*\S.*"
        />
      </label>
      <label>
        {words.when}
        <input type="date" name="date" min={localDate} required />
      </label>
      <button type="submit">{words.download}</button>
    </form>
  );
}

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        transform={back ? "rotate(180 12 12)" : undefined}
        d="M4 12h16m-7-7 7 7-7 7"
      />
    </svg>
  );
}

function LanguageSwitch({
  lang,
  onChoose,
}: {
  lang: Lang;
  onChoose: (lang: Lang) => void;
}) {
  return (
    <div className="book-lang" role="group" aria-label="Language">
      {(["en", "hi"] as const).map((item) => (
        <button
          key={item}
          lang={item}
          aria-pressed={lang === item}
          onClick={() => onChoose(item)}
        >
          {item === "en" ? "English" : "हिन्दी"}
        </button>
      ))}
    </div>
  );
}

export function BooksPage() {
  const [slug, setSlug] = useState(books[0].slug);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const words = bookUi[lang];
  useEffect(() => {
    try {
      if (localStorage.getItem("book-lang") === "hi") setLang("hi");
    } catch {
      // Storage can be blocked; English is the default.
    }
  }, []);
  function choose(next: Lang) {
    setLang(next);
    try {
      localStorage.setItem("book-lang", next);
    } catch {
      // The choice then lasts until the page closes.
    }
  }
  // "?book=slug" shows one book; without it the page is the grid of all books.
  const [viewing, setViewing] = useState("");
  useEffect(() => {
    const read = () =>
      setViewing(new URLSearchParams(location.search).get("book") ?? "");
    read();
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, []);
  function view(event: MouseEvent<HTMLAnchorElement>) {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    history.pushState(null, "", event.currentTarget.href);
    setViewing(
      new URLSearchParams(event.currentTarget.search).get("book") ?? "",
    );
    scrollTo(0, 0);
  }
  const shown = books.find((item) => item.slug === viewing);
  const home = import.meta.env.BASE_URL + "book-summaries/";
  const reader = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const book = books.find((item) => item.slug === slug) ?? books[0];
  const { steps } = book;
  const index = progress[book.slug] ?? 0;
  const step = steps[index];
  const last = index === steps.length - 1;
  function show(next: string) {
    setSlug(next);
    setOpen(true);
    reader.current?.showModal();
    reader.current?.scrollTo(0, 0);
  }
  function go(at: number) {
    setProgress((all) => ({
      ...all,
      [book.slug]: Math.max(0, Math.min(steps.length - 1, at)),
    }));
    reader.current?.scrollTo(0, 0);
  }
  return (
    <main className="planner-page books-page">
      <PlannerNavigation current="Book summaries" />
      <div className="books-shelf" lang={lang}>
        <div className="book-heading">
          {shown ? (
            <a className="book-link" href={home} onClick={view}>
              <Arrow back /> {words.allBooks}
            </a>
          ) : (
            <div>
              <h1>{words.heading}</h1>
              <p>{words.intro}</p>
            </div>
          )}
          <LanguageSwitch lang={lang} onChoose={choose} />
        </div>
        {shown ? (
          <BookLessons
            key={shown.slug}
            book={shown}
            lang={lang}
            action={
              <button
                className="book-cta book-read-button"
                onClick={() => show(shown.slug)}
                aria-haspopup="dialog"
              >
                {progress[shown.slug]
                  ? words.resume + " " + (progress[shown.slug] + 1)
                  : words.start}{" "}
                <Arrow />
              </button>
            }
          />
        ) : (
          <ul className="book-grid">
            {books.map((item) => {
              const at = progress[item.slug] ?? 0;
              return (
                <li key={item.slug}>
                  <button
                    className="book-card"
                    onClick={() => show(item.slug)}
                    aria-haspopup="dialog"
                  >
                    <span className="book-card-art">
                      <BookScene scene={item.art} />
                      <img
                        src={import.meta.env.BASE_URL + item.cover}
                        alt=""
                        width="877"
                        height="1428"
                      />
                    </span>
                    <span className="book-info">
                      <span className="book-meta">
                        {item.minutes} {words.minutes} · {item.steps.length}{" "}
                        {words.steps}
                      </span>
                      <strong>{item.title}</strong>
                      <span className="book-by">
                        {words.by} {item.author}
                      </span>
                      <span className="book-hook">{item.hook[lang]}</span>
                      {at > 0 && (
                        <span className="book-read" aria-hidden="true">
                          <span
                            style={{
                              width: ((at + 1) / item.steps.length) * 100 + "%",
                            }}
                          />
                        </span>
                      )}
                      <span className="book-open">
                        {at ? words.resume + " " + (at + 1) : words.start}{" "}
                        <Arrow />
                      </span>
                    </span>
                  </button>
                  <a
                    className="book-link"
                    href={home + "?book=" + item.slug}
                    onClick={view}
                  >
                    {words.lessonsLink} <Arrow />
                  </a>
                </li>
              );
            })}
          </ul>
        )}
        <noscript>
          {books.map((item) => (
            <section key={item.slug}>
              <h2>
                {item.title} by {item.author}
              </h2>
              <ol>
                {item.steps.map((part) => (
                  <li key={part.scene}>{part.text[lang]}</li>
                ))}
              </ol>
              <ul>
                {item.lessons.map((lesson) => (
                  <li key={lesson.title.en}>
                    {lesson.title[lang]}: {lesson.idea[lang]}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </noscript>
      </div>
      <dialog
        className="book-reader"
        ref={reader}
        aria-label={book.title}
        lang={lang}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          // A click that lands on the dialog itself, outside its box, is the backdrop.
          if (event.target !== event.currentTarget) return;
          const box = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < box.left ||
            event.clientX > box.right ||
            event.clientY < box.top ||
            event.clientY > box.bottom
          )
            event.currentTarget.close();
        }}
        onKeyDown={(event) => {
          if (
            event.target instanceof HTMLInputElement ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey
          )
            return;
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            go(index + (event.key === "ArrowRight" ? 1 : -1));
          }
        }}
      >
        <div className="book-top">
          <div className="book-bar">
            <img src={import.meta.env.BASE_URL + book.cover} alt="" />
            <div>
              <strong>{book.title}</strong>
              <span>
                <a href={book.source}>{words.independent}</a> · {book.author}
              </span>
            </div>
            <LanguageSwitch lang={lang} onChoose={choose} />
            <button
              className="book-close"
              aria-label={words.close}
              onClick={() => reader.current?.close()}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M4 4l12 12M16 4 4 16" />
              </svg>
            </button>
          </div>
          <div className="book-progress">
            {steps.map(({ scene, title }, i) => (
              <button
                key={scene}
                aria-label={words.step + " " + (i + 1) + ": " + title[lang]}
                aria-current={i === index ? "step" : undefined}
                title={title[lang]}
                data-read={i <= index}
                onClick={() => go(i)}
              >
                <span />
              </button>
            ))}
          </div>
        </div>
        <div
          className="book-slide"
          onTouchStart={(event) => {
            const touch = event.touches[0];
            start.current =
              event.touches.length === 1
                ? { x: touch.clientX, y: touch.clientY }
                : null;
          }}
          onTouchEnd={(event) => {
            if (!start.current) return;
            const touch = event.changedTouches[0];
            const dx = touch.clientX - start.current.x;
            if (
              Math.abs(dx) > 45 &&
              Math.abs(dx) > Math.abs(touch.clientY - start.current.y)
            )
              go(index + (dx < 0 ? 1 : -1));
            start.current = null;
          }}
        >
          <div className="book-stage">
            {open && <BookScene key={step.scene} scene={step.scene} />}
          </div>
          <div className="book-copy" aria-live="polite" aria-atomic="true">
            <span>
              {lang === "en"
                ? `Step ${index + 1} of ${steps.length}`
                : `कदम ${index + 1} / ${steps.length}`}
            </span>
            <h2>{step.title[lang]}</h2>
            <p>{step.text[lang]}</p>
          </div>
        </div>
        {last && book.plan && <MemoryPlan lang={lang} />}
        <div className="book-controls">
          <button
            className="book-back"
            disabled={!index}
            onClick={() => go(index - 1)}
          >
            <Arrow back /> {words.back}
          </button>
          <span className="book-next">
            {last
              ? words.lastStep
              : words.upNext + ": " + steps[index + 1].title[lang]}
          </span>
          <button
            className="book-cta"
            onClick={() => {
              if (!last) return go(index + 1);
              reader.current?.close();
              go(0);
            }}
          >
            {last ? words.finish : words.next} <Arrow />
          </button>
        </div>
      </dialog>
    </main>
  );
}
