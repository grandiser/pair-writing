---
name: pair-writing
description: Review a document with the user in their browser. They highlight text in the PDF and leave comments (typed or dictated), send them as one batch, and you apply the batch to the source and rebuild the PDF. Use when the user wants to review, edit or co-write a report, paper or any document that builds to a PDF (LaTeX, Markdown, Typst) by commenting on it, or says "pair writing", "let me comment on it", or "review it with me".
---

# Pair writing

The tool is `pair-writing.mjs` in this skill's directory. It needs Node 18 or newer and nothing else.

## Start

1. Find the PDF and the command that builds it from the source (for example `latexmk -pdf report.tex`). Build it once.
2. Start the review page in the background, and tell the user the URL it prints:
   `node <skill dir>/pair-writing.mjs serve <file.pdf> --open`
   Use `--port` if 4317 is taken. One server per document.
3. Add `.pair-writing/` to the project's `.gitignore`; it holds the review state next to the PDF.

## Each round

1. Wait for the user's batch in the background, so you stay free to answer chat messages:
   `node <skill dir>/pair-writing.mjs wait <file.pdf>`
   It exits when the user clicks "Send all" and prints the batch: `{ "document", "sentAt", "comments": [{ "page", "quote", "text" }] }`. `quote` is the text they highlighted; `text` is their comment.
2. Apply every comment to the source, not to the PDF. Find each `quote` in the source (it is PDF text, so line breaks and LaTeX markup may differ).
   - Fix the problem the comment points at. Rewrite the passage around it so it reads well; do not paste the user's words in verbatim.
   - A comment that asks a question gets an answer in chat. Change the document only if the answer shows it needs a change.
   - A comment you cannot apply gets a one-line reason in chat.
3. Rebuild the PDF. The page reloads by itself when the PDF changes.
4. Clear the batch, which also clears the comments on the page:
   `node <skill dir>/pair-writing.mjs done <file.pdf>`
   Always run this after a batch, even if you changed nothing; until you do, the page stays locked on "your agent is updating".
5. Reply in chat with what changed, one line per comment, then start the next round.

## The page

The user highlights text in the PDF and clicks 💬 Comment, or presses ⌘⇧D to dictate. Comments autosave. They can zoom the PDF (pinch, ⌘-scroll, ⌘+/−) and take a sent batch back until you clear it.
