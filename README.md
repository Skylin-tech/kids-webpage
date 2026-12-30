# Glittering Play School

Wings is the default single-page design. Use the design picker to visit the other 15 designs. React and Express share one server.

## Local development

Use Node 24 and run `npm ci`, then `npm run dev`. Open [Wings](http://127.0.0.1:5173) and [Staff sign in](http://127.0.0.1:5173/admin).

On first run the server creates a random password in `../.wings-local/admin.txt`. Keep this file private. To replace it, set `ADMIN_PASSWORD` in a private `.env` and restart. Staff sessions expire after eight hours. Sign out on shared computers.

Local storage defaults to `../.wings-local` outside the Vite directory. It contains the embedded PostgreSQL database (PGlite) and event posters. Run one server at a time. The schema in `server/schema.sql` initializes automatically. Each new database starts with the Drawing Competition open and the date unannounced. Set the event details and participation requirements before distributing invitations.

Use Events to edit dates in India time, capacity, poster, publication, registration and QR settings. The homepage displays one shared QR per open event. The form opens at the URL encoded in that QR. A copied link works the same way as a scan. Disabling QR or closing registration blocks submissions even from an open form. Each child gets an ID and, when enabled, a downloadable attendance QR. Select the correct event before scanning or checking in manually.

QR visits count successful opens, including repeat visits. The dashboard separates group submissions from active children. A cancellation removes the participant from capacity and attendance counts while keeping the submission record.

Run `npm test` with Chrome installed for a production build and end-to-end checks in an isolated temporary database. The camera test uses a synthetic feed. Run `node tools/films.mjs` to render the original animated stories again.

## Production build

Run `npm run build`, then `npm start`. To use a separate PostgreSQL server set `DATABASE_URL` to a dedicated empty database. Switching databases does not copy local registrations. Back up with pg_dump and back up the posters directory separately.

For a temporary same-Wi-Fi test, run `npm run build` and set `QR_PREVIEW_IP` to this computer's private Wi-Fi IPv4 address before running `npm run dev`. The second listener serves the built public site and registration APIs without Vite or staff routes. Use sample data on this HTTP preview. For actual registrations, set `PUBLIC_BASE_URL` to a reachable HTTPS origin and proxy it to the built Express server. Download fresh QR images when the address changes. The default loopback link works on this computer only.

For production set `NODE_ENV=production`, `ADMIN_PASSWORD`, `PUBLIC_BASE_URL`, `DATABASE_URL` and a private persistent `WINGS_DATA` directory outside the application tree. The server listens on `127.0.0.1:5173` unless HOST and PORT are set. Serve the entire app through the same HTTPS origin. Restrict access to data and backups to school staff.

Enquiries open a WhatsApp draft for the school number. Visit requests require confirmation from the school.

## Netlify (frontend only)

`netlify.toml` builds the site with `VITE_FRONTEND_ONLY=true`. This hides events, registration and staff sign-in and sends enquiries to WhatsApp, because the Express server and database do not run on Netlify. Remove the variable once the backend is hosted. Local development is unaffected.

## Hero rhyme video

`public/rhyme.mp4` is a 30-second "Twinkle Twinkle Little Star" (public-domain rhyme). Everything is generated from `video/` using the artwork in `public/`, Python (numpy, opencv-python, pillow, imageio-ffmpeg), Chrome and the Windows Zira voice. To rebuild it, pick any work folder outside the project:

    powershell -ExecutionPolicy Bypass -File video/speak.ps1 C:\path\to\work
    python video/song.py C:/path/to/work
    python video/plane.py C:/path/to/work
    python video/cutouts.py C:/path/to/work
    node video/render.mjs C:/path/to/work
    python video/encode.py C:/path/to/work
