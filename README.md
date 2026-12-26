# Our Little World — v1.0 preview

## Run locally
1. Open this folder in VS Code.
2. Install the VS Code extension **Live Server** (by Ritwick Dey), if needed.
3. Right-click `index.html` and choose **Open with Live Server**.

## Included
- Responsive four-section interface.
- Interactive mood selector, saved locally in this browser.
- Calendar month navigation.
- Period date log: enter start and end dates; recorded dates are highlighted.
- Remove recorded periods.
- Basic PWA manifest and service worker.

## Important limitations
This is a local frontend prototype only:
- No login or account security yet.
- Mood and period dates are stored only in the current browser using localStorage.
- Data does not sync to another device or partner.
- Do not enter real sensitive information until secure authentication, database rules, and sharing permissions are implemented.
- No cycle prediction is provided. This is a date log, not a medical tool.
- Add proper app icons before public PWA deployment.
