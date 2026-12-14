# Social Media Intelligence & AI Analytics Platform

A browser-based social media analytics demo that turns posts and comments into insights: sentiment, topics, trending terms, alerts for sudden negative spikes, best posting times, and an engagement predictor.

It runs entirely in the browser with plain HTML, CSS and JavaScript. Charts are hand-built SVG, so there are no libraries, no backend and no build step. Uploaded data is processed locally in your browser and is not sent to a server. Demo data is synthetic and the brand is fictional.

## Features

- **Overview:** posts, total engagement, engagement rate, sentiment split, weekly engagement trend, engagement rate by platform, and a weekday × hour heatmap.
- **Sentiment & topics:** weekly positive and negative share, topic breakdown, top hashtags, and most engaging posts.
- **Alerts:** flags days when the share of negative posts is unusually high, using a binomial z-score.
- **Trending terms:** words and hashtags growing fastest in the last 14 days compared with the 14 before.
- **Analyze text:** paste posts or comments, one per line, to see sentiment, topic and hashtags.
- **Post optimizer:** a regression model predicts engagement rate from platform, timing, media, hashtags, text length and tone.
- **CSV upload:** analyse your own posts in the browser.

## How it works

- **Sentiment:** a weighted positive/negative word lexicon with negation, intensifiers, emoji and exclamation marks. Scores run from -1 to +1.
- **Topics:** keyword matching against five topic lists.
- **Engagement predictor:** linear regression trained with gradient descent and a small L2 penalty on log engagement rate.
- **Alerts:** a day is flagged when its negative count is unusually high relative to the overall negative share, with minimum post-count and negative-share thresholds.

## Project structure

All application files are currently in the repository root:

```text
social-media-intelligence-platform/
├── index.html          # Main website page
├── style.css           # Website styling
├── data.js             # Seeded synthetic demo data
├── nlp.js              # Sentiment, topics and hashtag analysis
├── analytics.js        # Aggregations, alerts, trends and predictor
├── app.js              # Charts, tables, interactions and CSV upload
├── posts_sample.csv    # Example dataset for CSV upload
├── LICENSE
└── README.md
```

## Run locally

1. Download or clone this repository.
2. Open the project folder.
3. Open `index.html` in a modern browser.

Alternatively, run a local server from the project folder:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy on GitHub Pages

1. Open the repository's **Settings** tab.
2. Select **Pages** from the left sidebar.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch `main` and folder `/(root)`, then click **Save**.
5. Wait for GitHub Pages to finish building the site.

For this repository, the expected address is:

`https://kkumarisanjana004-boop.github.io/social-media-intelligence-platform/`

## Use your own data

Use the **Upload posts CSV** control. The CSV must include a header row and these columns:

- Required: `date` (YYYY-MM-DD, optionally with a time), `platform`, `text`, `likes`, `comments`, `shares`, `impressions`.
- Optional: `hour` (0 to 23) and `media` (yes/no).

Quoted text containing commas is supported. The included `posts_sample.csv` file demonstrates the expected format. The current app requires at least 50 valid data rows for uploaded datasets.

## Limitations and roadmap

- Demo data is synthetic; its patterns were designed for demonstration. Model metrics from this dataset are not evidence of real-world predictive performance.
- Sentiment is lexicon-based, supports English best, and can miss sarcasm, context and slang.
- The engagement predictor is a demonstration model, not a validated production recommendation system.
- Best-time slots with small sample sizes can be noisy.
- Possible next steps: connect real platform APIs through a secure backend, add a transformer-based sentiment model, support Hindi and other languages, add topic modelling, and compare competitors.

## License

MIT
