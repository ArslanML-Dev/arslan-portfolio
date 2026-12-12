# Arslan Khan portfolio: notes for Claude Code

Static personal portfolio site. Live at https://arslan-portfolio-lac.vercel.app (Vercel, deploys from `main`).

## Stack
Plain HTML, CSS and vanilla JavaScript. No framework, no build step, no package.json.

## Key files
- `index.html`: all page sections and content (home, about, skills, education, achievements, hobbies, contact).
- `style.css`: all styling, including responsive rules.
- `app.js`: navbar and hamburger menu, active-link tracking, scroll reveal, skill bars, typed text, counters, particles, contact form validation.
- `resume.pdf`, `photo.jpg`, `IEEE_Poster-1.png`, `canva-certificate.pdf`: assets linked from the page. Replace a file in place; keep the same name so links keep working.

## Run locally
```bash
python -m http.server 8000     # then open http://localhost:8000
```
Or just open `index.html` in a browser.

## Check before saying a change works
- Load the page and confirm there are no console errors.
- Check the layout at desktop width and at a phone width (about 375px).
- Make sure every link and asset path you touched still resolves.

## Rules
- Make minimal, focused diffs. Don't reformat or reorder untouched HTML or CSS.
- Don't add frameworks, build tools, CDNs or other dependencies without asking (Google Fonts is the only external load).
- Keep personal facts (projects, dates, links, contact details) exactly as written unless asked to change them. Don't invent achievements or metrics.
- Keep it accessible: alt text on images, readable contrast, working keyboard navigation.
