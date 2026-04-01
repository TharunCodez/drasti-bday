# 🎂 Happy Birthday Drastii

A beautiful, single-page birthday website with a soft baby pink aesthetic, smooth animations, and zero heavy dependencies.

---

## 📁 Project Structure

```
drasti-web/
├── index.html      ← Main page (open this in your browser)
├── style.css       ← All styles, animations, responsive rules
├── script.js       ← Gallery engine, modal, animations, confetti
├── README.md       ← You are here
└── photos/         ← Place birthday images here
    ├── img1.jpg
    ├── img2.jpg
    ├── img3.jpg
    ├── ...
    └── img36.jpg
```

---

## 🚀 How to Run Locally

1. **Download / clone** this folder to your computer.
2. Place your images inside the `photos/` folder (see naming format below).
3. **Open `index.html`** in any modern browser (Chrome, Firefox, Edge, Safari).

> No server, no npm, no build step required — it just works.

---

## 🖼️ Image Setup

| Detail | Value |
|---|---|
| **Folder** | `photos/` (in the project root) |
| **Naming** | `img1.jpg`, `img2.jpg`, … `img36.jpg` |
| **Format** | `.jpg` (or change the extension in `script.js`) |
| **Recommended size** | 600–800 px wide, ≤ 200 KB each for fast loading |

---

## ➕ Adding More Images

1. Place new images in `photos/` following the sequential naming: `img37.jpg`, `img38.jpg`, etc.
2. Open `script.js` and update the **single constant** at the top:

```js
const TOTAL_IMAGES = 36; // ← change to your new total
```

That's it — the gallery builds itself dynamically from this number.

---

## 🎨 Customization

| What | Where |
|---|---|
| **Colors** | `style.css` → `:root` CSS variables |
| **Name / Message text** | `index.html` → hero section, message section |
| **Scroll speed** | `script.js` → `SCROLL_SPEED` constant |
| **Font** | `index.html` → Google Fonts `<link>` + `style.css` → `--font-heading` / `--font-body` |

---

## 🌐 Deploy Online (Optional)

### GitHub Pages
1. Push this folder to a GitHub repository.
2. Go to **Settings → Pages → Source** → select `main` branch, root folder.
3. Your site will be live at `https://<username>.github.io/<repo-name>/`.

### Netlify
1. Go to [netlify.com](https://www.netlify.com/) and sign up.
2. Drag-and-drop the project folder onto the Netlify dashboard.
3. Done — you'll get a live URL instantly.

---

## 📝 Notes

- **No external heavy libraries** — everything is vanilla HTML/CSS/JS.
- **Google Fonts** (Playfair Display + Poppins) are loaded via CDN `<link>` tags. If offline, the browser will fall back to system fonts gracefully.
- **Mobile-optimized** — reduced particle counts and lighter animations on smaller screens.
- **Accessibility** — respects `prefers-reduced-motion` for users who disable animations.
