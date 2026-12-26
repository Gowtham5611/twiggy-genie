# Media Credits & Asset Checklist (`public/media/`)

All video and photo slots in Twiggy Genie are designed for **original or free-licence media only** (for example [Pexels](https://www.pexels.com/) or [Unsplash](https://unsplash.com/) under their free commercial/non-commercial licences). **Never copy logos, videos, ratings, reviews, or photos from Swiggy, Zomato, or other food apps.**

When a media file is not yet present in `public/media/`, Twiggy Genie renders a clean editorial gradient fallback (no cartoon illustrations, no broken `404` requests).

## Technical Requirements

- **Videos:** Muted, looped, autoplay, `playsInline`, **6–12 seconds**, **under 2.5 MB** each, both **WebM** and **MP4**, plus a matching **JPG poster image** (`1280×720` or `1920×1080`, compressed `< 180 KB`).
- **Behaviour:** Loaded lazily, paused when the browser tab is hidden or scrolled off-screen; poster-only under `prefers-reduced-motion: reduce`, Data Saver (`navigator.connection.saveData`), or when mobile performance fallback is active.
- **After adding files:** flip the matching entries to `true` in `src/lib/media-manifest.ts` so the app enables them with zero `404` console noise.

## Expected Files & Attribution Log

| Slot | Files in `public/media/` | Subject | Source URL (Free Licence) | Licence | Creator |
|---|---|---|---|---|---|
| **Home hero** | `home.webm`, `home.mp4`, `home-poster.jpg` | Cooking flame & warm plating / delivery | _Pending user upload_ | Pexels / Free | _Pending_ |
| **Login / Signup** | `auth.webm`, `auth.mp4`, `auth-poster.jpg` | Plated Indian/comfort food close-up | _Pending user upload_ | Pexels / Free | _Pending_ |
| **Genie backdrop** | `genie.webm`, `genie.mp4`, `genie-poster.jpg` | Chef cooking in kitchen (dimmed behind panels) | _Pending user upload_ | Pexels / Free | _Pending_ |
| **Orders header** | `orders.webm`, `orders.mp4`, `orders-poster.jpg` | Food delivery rider on city street | _Pending user upload_ | Pexels / Free | _Pending_ |
| **Group header** | `group.webm`, `group.mp4`, `group-poster.jpg` | Friends eating & sharing plates together | _Pending user upload_ | Pexels / Free | _Pending_ |
| **Explore — South Indian** | `explore-south-indian.jpg` | Dosa / idli / filter coffee | _Pending user upload_ | Pexels / Free | _Pending_ |
| **Explore — North Indian** | `explore-north-indian.jpg` | Curry bowl / paneer / naan | _Pending user upload_ | Pexels / Free | _Pending_ |
| **Explore — Chinese** | `explore-chinese.jpg` | Wok noodles / dumplings | _Pending user upload_ | Pexels / Free | _Pending_ |
| **Explore — Biryani** | `explore-biryani.jpg` | Steaming saffron biryani pot | _Pending user upload_ | Pexels / Free | _Pending_ |
| **Explore — Street Food** | `explore-street-food.jpg` | Chaat / snacks | _Pending user upload_ | Pexels / Free | _Pending_ |
| **Explore — Desserts** | `explore-desserts.jpg` | Indian sweets / dessert plate | _Pending user upload_ | Pexels / Free | _Pending_ |
| **Explore — Healthy** | `explore-healthy.jpg` | Fresh bowl / salad | _Pending user upload_ | Pexels / Free | _Pending_ |
| **Explore — Seafood** | `explore-seafood.jpg` | Coastal curry / grilled prawns | _Pending user upload_ | Pexels / Free | _Pending_ |
