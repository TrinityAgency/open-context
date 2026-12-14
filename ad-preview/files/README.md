# Ad Preview

One HTML file that shows a social media ad the way eight placements draw it: Instagram Feed, Story and Reel, Facebook
Feed, TikTok, LinkedIn Feed, X Timeline and YouTube Shorts. Give it a description, a headline and your pictures and
videos. It cuts the text where the app cuts it, crops the picture where the app crops it, and says in words what got
lost. No build step, no dependency, no network request.

## Use

Open `ad-preview.html` in a browser. It starts with a sample ad of an invented brand.

- **By hand:** type into the editor and drop pictures and videos anywhere on the page. Then save.
- **In the file:** edit the JSON at the top of the file (`id="ad-data"`) and reload. This is the way for an agent.

Add several shapes of the same picture or film (4:5, 9:16, 1.91:1). Each app takes the one that fits best; the list
below a phone picks another one. A dropped file with the name of one already there replaces it.

### Save

| Button | What you get |
|---|---|
| Save draft | the page with your ad, still editable |
| Save for review | a copy without the editor, to send to whoever approves the ad. It asks them for an answer |

Both are a single HTML file with the pictures and videos inside. Files you dropped are always packed in. Files that the
JSON only names (`sample/lamp-wide.jpg`) can be packed in when the page is served over http; opened from disk, the
browser does not let a page read them. A review copy is then not saved, and the page names the files to drop.

Edits live in the page until you save: a reload starts from the file again.

### The answer

The review copy asks, for each variant: can it run, or what should change? With a name filled in, it makes a short text
to send back, by the copy button or as a mail to `replyTo`. The page sends nothing by itself.

Paste that text into the editor under "Answers". It says who answered what, and whether the ad is still the one they
saw. The last line of the answer holds a fingerprint (SHA-256) of what makes the ad: every text, the button as drawn,
every picture, film and preview picture byte for byte, and which app shows which. Change a comma after a yes, and the yes
no longer counts. The variant's name may change. How the apps are drawn around the ad belongs to this template's version,
not to the fingerprint.

You may paste a whole mail thread: every answer in it is read. Of one person's answers to the same ad the latest counts,
in whatever order they come. A saved draft keeps the
answers; a review copy never carries them.

An answer is a recorded word, not a signature: the page cannot know who typed the name. Where a contract asks for a
signature, get one.

## The data

```json
{
  "title": "Arc One launch",
  "language": "en",
  "view": "edit",
  "replyTo": "ads@studio.example",
  "ads": [
    {
      "name": "Evening",
      "brand": "Kvell Lamps",
      "handle": "kvell.lamps",
      "logo": "logo.png",
      "color": "#c43d1f",
      "description": "The text of the post.\n\nA second paragraph.",
      "headline": "Arc One, the reading lamp",
      "button": "shop_now",
      "link": "kvell.example/arc-one",
      "media": [
        { "src": "sample/lamp-portrait.jpg", "alt": "A red reading lamp shines on an open book." },
        { "src": "sample/lamp-story.mp4", "alt": "Film: the lamp turns on.", "poster": "still.jpg" }
      ],
      "pick": { "x-feed": 0 }
    }
  ]
}
```

| Field | |
|---|---|
| `language` | `en` or `de`: the page, the words of the apps and the buttons. Your ad's text stays as you wrote it. |
| `view` | `edit`, or `review` to leave the editor out and ask for an answer |
| `replyTo` | optional: the mail address the answer goes to |
| `ads` | one entry per variant; with more than one, tabs switch between them |
| `handle` | the account name, without `@`; the brand when empty |
| `logo`, `color` | the round picture; without a logo, the brand's first letter on `color` |
| `description` | the post's text; `\n` is a line break. Write `<` as `<`. |
| `button` | `learn_more`, `shop_now`, `sign_up`, `book_now`, `get_offer`, `contact_us`, `download`, `subscribe`, `apply_now`; any other text is shown as it is |
| `media` | pictures and videos, in any order. `src` is a path beside the file, an http(s) address or a `data:` address |
| `pick` | optional: the position in `media` a placement must show. Ids: `instagram-feed`, `instagram-story`, `instagram-reel`, `facebook-feed`, `tiktok`, `linkedin-feed`, `x-feed`, `youtube-short` |

`claims` (the ids of the proofs an ad leans on, as `ads-doctrine-check` reads them) is kept when you save. Drafts also hold
`answers`, which the page writes itself. Everything except `ads` may be left out. Broken JSON is reported on the page.

## What the checks know

The notes below each phone come from measuring the drawn text and from these limits. The apps change them, so check the
ad manager before an ad runs. Looked up in December 2026.

| Placement | Shapes shown uncropped | Other limits | Source |
|---|---|---|---|
| Instagram Feed | 1.91:1 to 4:5 | video 3 to 60 s, at least 600 px wide | Meta, Instagram ads media requirements |
| Instagram Story, Reel | 9:16 | at least 600 px wide (Story) | the same; covered areas 14 % top, 35 % bottom, 6 % sides, as ad guides report them from Meta's diagram |
| Facebook Feed | 1.91:1 to 4:5 | | ad guides |
| TikTok | 9:16 | video to 10 min, 540 px wide, brand 20 characters, no linked @ or # | TikTok, video ads specifications; covered areas measured by third parties (TikTok's depend on the caption's length) |
| LinkedIn Feed | 1.91:1 to 4:5 | at least 360 px wide, text to 3000 characters | LinkedIn, single image ads specifications |
| X Timeline | 1.91:1 to 4:5 | text 280 characters, video 140 s | X, creative ad specifications |
| YouTube Shorts | 9:16 | only the first 60 s play in the Shorts feed; one line of description | Google Ads Help; covered areas estimated by third parties |

How many lines a feed shows before "more" (Instagram 2, Reels 1, Facebook 3, TikTok 2, LinkedIn 3) is this template's
setting, close to what the apps do; blank lines count. The exact character depends on the phone's font. All numbers are
in one list, `PLACES`, in the file's script.

## Look

The phones keep each app's own look, light or dark. The page around them reads these Open Context design tokens when
you define them, and is neutral when you do not: `--oc-surface`, `--oc-surface-sunk`, `--oc-line`, `--oc-line-strong`,
`--oc-ink`, `--oc-ink-muted`, `--oc-brand`, `--oc-on-brand`, `--oc-focus`, `--oc-font-body`, `--oc-font-heading`. Set
them in the file's style block, e.g. `:root { --oc-brand: #0a5; }`. It follows the system's light or dark scheme;
`data-theme="light"` or `"dark"` on `html` fixes one.

## Notes

- A video plays without sound while it is on screen. Each phone has Pause and Sound buttons; one video has sound at a
  time. With reduced motion set in the system, videos stand still at a frame from the middle.
- "Show covered areas" marks where a full-screen app puts its own buttons and text. Keep faces, text and logos out.
- Printing the page prints the phones only; choose "Save as PDF" for a document.
- The apps are drawn with plain type and simple icons, no logos. The page is not connected to any platform and posts
  nothing. The platform names belong to their owners.
- Works in current Chrome, Edge, Firefox (126 or later) and Safari.
