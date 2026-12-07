# pair-writing

Review a document with an AI coding agent the way you would with a colleague: highlight text in the PDF,
leave a comment (typed or dictated), send all your comments at once, and watch the PDF reload with the
changes made.

```
you: highlight + comment ──► Send all ──► agent: edits the source, rebuilds the PDF
 ▲                                                             │
 └──────────── page reloads, comments cleared ◄────────────────┘
```

It works with any document that builds to a PDF: LaTeX, Markdown with Pandoc, Typst, Word exports.

![Two comments on a PDF, with the comment list beside it](docs/2-comments.png)

## A review round

1. **Highlight text and comment.** Type it, or click 🎤 Speak to dictate.

   ![Writing a comment on a highlighted sentence](docs/1-comment.png)

2. **Send all.** The page locks while your agent works, and "Take them back" undoes the send.

   ![The page after sending, waiting for the agent](docs/3-sent.png)

3. **The agent edits the source and rebuilds the PDF.** The page reloads with the changes and an empty
   comment list, ready for the next round.

   ![The PDF reloaded with both comments applied](docs/4-updated.png)

## Use it with an agent

`SKILL.md` tells an agent how to run a review round. For Claude Code:

```bash
git clone https://github.com/grandiser/pair-writing ~/.claude/skills/pair-writing
```

Then ask your agent to "review report.pdf with me" or "start pair writing on the paper". Agents that do
not load skills can be pointed at `SKILL.md` directly.

## Use it by hand

```bash
node pair-writing.mjs serve report.pdf --open   # opens http://127.0.0.1:4317
node pair-writing.mjs wait  report.pdf          # blocks until you click "Send all", prints the comments as JSON
node pair-writing.mjs done  report.pdf          # clears the batch once it is applied
```

Each comment in the batch has the page, the highlighted text (`quote`) and your comment (`text`).

## The page

- Select text in the PDF, then click 💬 Comment, or press ⌘⇧D to dictate in English or French.
- Comments autosave; edit or delete them in the sidebar; click one to jump to its text.
- Zoom only the PDF: pinch, ⌘-scroll, ⌘+ / ⌘− / ⌘0, or the buttons.
- After you send, "Take them back" undoes it until the agent clears the batch.
- The PDF reloads by itself whenever the file changes.

## Requirements and privacy

- Node 18 or newer. No packages to install.
- The server listens on 127.0.0.1 only, and the review state stays in `.pair-writing/` next to your PDF
  (add it to `.gitignore`).
- The page loads [PDF.js](https://mozilla.github.io/pdf.js/) from the jsDelivr CDN. Dictation uses the
  browser's speech recognition; in Chrome, that sends the audio to Google's speech service.

## License

MIT
