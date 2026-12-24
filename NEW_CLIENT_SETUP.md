# Launching a New Cafe Client (Reusable Template Guide)

Follow these 4 steps to turn this repo into a brand-new site for your next cafe or restaurant client in ~15 minutes.

## 1. Edit Cafe Details (`ui-system/src/config/cafe.json`)
Update the client's branding, contact, UPI ID, table count, and menu categories in **one file**:
- `name`, `city`, `fullName`, `tagline`
- `upiId` (e.g. `merchant@okbizaxis`)
- `upiQrImage` (path inside `ui-system/public/`, e.g. `/client-upi-qr.jpg`)
- `supportPhone` (10-digit owner support / WhatsApp number)
- `tableCount` (number of dine-in tables)
- `categories` (list of menu categories)

Also check `ui-system/public/manifest.json` if you want to customize the PWA install name.

## 2. Replace the UPI QR Image
Save the new owner's PhonePe / Google Pay merchant QR photo inside `ui-system/public/` (e.g. `ui-system/public/client-upi-qr.jpg`) and match `upiQrImage` in `cafe.json`.

## 3. Replace the Menu (`backend/data/menu.json`)
Edit `backend/data/menu.json` with the new cafe's items (`name`, `price`, `category`, `rating`, `prepTime`, `tags`, `image_url`).
- Every category used in `menu.json` must also be allowed in `backend/models/MenuItem.js` (`category` enum) and `ui-system/src/config/cafe.json` (`categories`).
- On first startup against an empty MongoDB database, `backend/server.js` auto-seeds `backend/data/menu.json`.

## 4. Deploy Backend + Frontend
1. Create a **new GitHub repository** from this template (private for client work).
2. Create a **new MongoDB Atlas cluster/database** (`MONGO_URI`) and allow network access (`0.0.0.0/0`).
3. Deploy the backend on **Render** (`render.yaml` works out of the box) and set:
   - `MONGO_URI`
   - `ADMIN_PASSWORD` (the client's private `/admin` passcode)
   - `CAFE_NAME`, `CAFE_CITY`, `OWNER_SUPPORT_PHONE`, `CAFE_UPI_ID`
4. Deploy `ui-system` on **Vercel** (`Root Directory: ui-system`, `Framework: Next.js`) and set:
   - `NEXT_PUBLIC_API_URL` = your new Render URL
   - `NEXT_PUBLIC_SITE_URL` = your new Vercel URL
