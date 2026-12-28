import { useState, type ReactNode } from "react";
import { BookExercises } from "./BookExercises";
import { BookScene } from "./BookScene";
import type { Book, Lang } from "../content/books";
import { bookUi } from "../content/booksUi";
import { useStored } from "../runtime/useStored";

const isTicks = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every(Number.isInteger);

function Quotes({ book, lang }: { book: Book; lang: Lang }) {
  const [at, setAt] = useState(0);
  const words = bookUi[lang];
  const quote = book.quotes[at];
  return (
    <section className="book-quote" aria-label={words.lines}>
      <span>{words.lines}</span>
      <figure key={at + lang} aria-live="polite">
        <blockquote>“{quote[lang]}”</blockquote>
        {lang === "hi" && <p lang="en">“{quote.en}”</p>}
        <figcaption>
          {words.quoteNote} {book.title}, {book.author}
        </figcaption>
      </figure>
      <button onClick={() => setAt((at + 1) % book.quotes.length)}>
        {words.another} · {at + 1}/{book.quotes.length}
      </button>
    </section>
  );
}

export function BookLessons({
  book,
  lang,
  action,
}: {
  book: Book;
  lang: Lang;
  /** The button that opens the story. */
  action: ReactNode;
}) {
  const [chosen, setChosen] = useStored<number[]>(
    "book-lessons:" + book.slug,
    [],
    isTicks,
  );
  const words = bookUi[lang];

  function toggle(at: number) {
    const next = chosen.includes(at)
      ? chosen.filter((item) => item !== at)
      : [...chosen, at];
    setChosen(next);
  }

  return (
    <div className="book-lessons">
      <header className="book-hero">
        <BookScene scene={book.art} />
        <img
          src={import.meta.env.BASE_URL + book.cover}
          alt=""
          width="877"
          height="1428"
        />
        <div>
          <span>
            {book.minutes} {words.minutes} · {book.steps.length} {words.steps} ·{" "}
            {chosen.length}/{book.lessons.length} {words.chosen}
          </span>
          <h1>{book.title}</h1>
          <p>{book.hook[lang]}</p>
          {action}
        </div>
      </header>
      <Quotes book={book} lang={lang} />
      <section>
        <h2>
          {words.lessons} · {book.title}
        </h2>
        <p>
          {words.lessonsIntro}{" "}
          <strong>
            {chosen.length}/{book.lessons.length} {words.chosen}
          </strong>
        </p>
        <ol>
          {book.lessons.map((lesson, i) => (
            <li key={lesson.title.en} data-chosen={chosen.includes(i)}>
              <span aria-hidden="true">{i + 1}</span>
              <h3>{lesson.title[lang]}</h3>
              <p>{lesson.idea[lang]}</p>
              <p className="book-try">
                <b>{words.tryThis}</b>
                {lesson.action[lang]}
              </p>
              <label>
                <input
                  type="checkbox"
                  checked={chosen.includes(i)}
                  onChange={() => toggle(i)}
                />
                {words.promise}
              </label>
            </li>
          ))}
        </ol>
      </section>
      {book.exercises && (
        <>
          <BookExercises lang={lang} />
          <p className="book-safety">{words.safety}</p>
        </>
      )}
    </div>
  );
}
