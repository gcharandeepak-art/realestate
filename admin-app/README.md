# Balaji Properties & Lands - Admin app

Separate app for the owner. It approves or rejects the Sell / Buy requests that customers send
from the customer website (`../realestate-app`). The customer website has no link to this app.

## Run

```
npm install
npm run dev        # http://localhost:5174
npm run build      # production files in dist/ (deploy as its own site)
```

## Setup (required once)

1. Paste the Firebase keys in `src/firebase/config.js`. Use the **same** keys as
   `../realestate-app/src/firebase/config.js`. Both apps must use the same Firebase project.
2. Admin password is in `src/utils/admin.js` (stored as a hash). Change it there.

Without Firebase this app cannot see customer requests, because each app runs on its own address
and browsers do not share saved data between addresses.
