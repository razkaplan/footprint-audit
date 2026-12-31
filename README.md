# Footprint Audit

Review your social history before deciding what to keep, restrict, archive or remove. This ChatGPT skill builds a private dashboard from the sources you authorize and pauses for your decisions.

![Footprint Audit showing source filters, suggested actions and masked privacy categories](docs/dashboard.webp)

*The screenshot shows aggregate counts from one audit. Each installation starts without any personal records.*

## Get started

1. Download the repository using **Code → Download ZIP**. Extract the folder.
2. In a ChatGPT conversation with skill creation enabled, attach the skill files or the repository archive and ask the following.

   > Install Footprint Audit from the attached source. Preserve the dashboard assets, scripts and relative paths. Validate the installation, then wait for me.

3. Start your review with this prompt.

   > Use $footprint-audit to build a private dashboard from my own available accounts. Tell me which sources you can access and where coverage is missing. Flag privacy risks and stop before changing anything.

Available connections, browser access and account exports determine coverage. The dashboard can preview extracted X tweet files and Facebook posts and comments JSON locally. Preview records disappear on refresh.

## Review your results

- Choose a network, then narrow the list by audience, year, topic or evidence type.
- Start with **Privacy review → High priority**. Check identifying details, contact information, family references and location clues. Use **Reveal original** to see a masked excerpt.
- Read the recommendation and check the original post. A topic match alone says nothing about your views or involvement.
- Save your choices in the same browser. Use **Export selections** and return the file to your private audit conversation for verification.

The dashboard has no account mutation controls. Follow-up requires verified originals, a private backup and approval of the exact changes. Some platforms may require manual action.

## Run locally

Use Python 3.10 or newer. See [SKILL.md](SKILL.md) for the input schema. Keep the input and output outside this repository.

```sh
python3 scripts/build_review.py ../private/input.json ../private/dashboard
python3 -m http.server 8765 --bind 127.0.0.1 --directory ../private/dashboard
```

Open [the local dashboard](http://127.0.0.1:8765/). To check an exported decision file against the original snapshot, run the following command.

```sh
python3 scripts/selection.py ../private/dashboard/data.json ../private/footprint-selections.json
```

The optional Excel backup script requires openpyxl. Install it with `python3 -m pip install -r requirements.txt`.

## Privacy

Masking hides excerpts on screen. The underlying dataset still contains the originals. Keep generated dashboards, account archives, selection files and notes private. Never deploy your populated dashboard to GitHub Pages. Text matching can miss sensitive details in images, video, links and incomplete excerpts.
