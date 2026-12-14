# Social Media Intelligence & AI Analytics Platform

A social media analytics website that turns posts and comments into insight: sentiment, topics, trending terms, alerts for sudden negative spikes, the best times to post, and a model that predicts how well a draft post will perform.

It runs entirely in the browser with plain HTML, CSS and JavaScript. Charts are hand-built SVG, so there are no libraries, no backend and no build step. Uploaded data never leaves your device. The demo data is synthetic and the brand is fictional.

## Features
- **Overview:** posts, total engagement, engagement rate, sentiment split, weekly engagement trend, engagement rate by platform, and a weekday × hour heatmap of when posts perform best
- **Sentiment & topics:** weekly positive and negative share, topic breakdown (product, service, pricing, delivery, campaign), top hashtags, most engaging posts
- **Alerts:** flags days when the share of negative posts is unusually high, using a binomial z-score
- **Trending terms:** words and hashtags growing fastest in the last 14 days compared with the 14 before
- **Analyze text:** paste posts or comments, one per line, and see sentiment (with the sentiment words highlighted), topic and hashtags for each
- **Post optimizer:** a regression model predicts the engagement rate of a draft post from platform, timing, media, hashtags, length and tone, explains what helps and hurts, and suggests the best slots
- **CSV upload:** analyse your own posts in the browser

## How it works
- **Sentiment:** a lexicon of positive and negative words with weights, plus negation ("not good"), intensifiers ("really bad"), emoji and exclamation marks. Scores run from -1 to +1.
- **Topics:** keyword matching against five topic lists.
- **Engagement predictor:** linear regression (gradient descent with a small L2 penalty) on log engagement rate, trained on 70% of posts and tested on 30%.
- **Alerts:** a day is flagged when its negative count is at least 3 standard deviations above what the overall negative share predicts, with at least 6 posts and a negative share of 50% or more.

## Project structure
```
social-media-intelligence-platform/
├── index.html
├── css/style.css
├── js/
│   ├── data.js        # seeded demo data generator
│   ├── nlp.js         # sentiment, topics, hashtags
│   ├── analytics.js   # aggregation, heatmap, alerts, trending, predictor
│   └── app.js         # charts, tables, UI, CSV upload
├── sample-data/posts_sample.csv
├── LICENSE
└── README.md
```

## Run locally
Open `index.html` in a browser, or run `python -m http.server 8000` in the folder and visit http://localhost:8000.

## Deploy on GitHub Pages
1. Push the folder to a GitHub repository (keep `index.html` at the root).
2. Go to **Settings → Pages**.
3. Choose **Deploy from a branch**, select `main` and `/ (root)`, and save.
4. The site goes live at `https://<your-username>.github.io/<repo-name>/`.

## Your own data
Upload a CSV with a header row and these columns: `date` (YYYY-MM-DD, optionally with a time), `platform`, `text`, `likes`, `comments`, `shares`, `impressions`. Optional columns: `hour` (0 to 23) and `media` (yes or no). Quoted text with commas is supported. `sample-data/posts_sample.csv` shows the format.

## Limitations and roadmap
- The demo data is synthetic and its patterns were designed by me, so the model accuracy shown is not a claim about real accounts.
- Sentiment is lexicon-based. It handles English only and can miss sarcasm and slang.
- Best-time slots with few posts can be noisy, so check the post counts before acting on them.
- Next steps: connect real platform APIs through a backend, use a transformer sentiment model (for example from Hugging Face), add multilingual support including Hindi, topic modelling (LDA), and competitor comparison.

## License
MIT
