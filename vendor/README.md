# Vendored libraries

Copied unmodified from npm (source map comments removed), served from this site so the Content-Security-Policy stays `script-src 'self'`.

| File | Package | Licence |
|:--|:--|:--|
| `gsap.min.js`, `ScrollTrigger.min.js`, `SplitText.min.js`, `DrawSVGPlugin.min.js` | gsap 3.15.1 | GSAP standard "no charge" licence, https://gsap.com/standard-license |
| `lenis.min.js` | lenis 1.3.32 | MIT, darkroom.engineering |
| `vanta.clouds.min.js` | vanta 0.5.24 | MIT, Teng Bao |
| `three.r134.min.js` | three r134, as shipped inside vanta | MIT, three.js authors |

`three` and `vanta` load after the page is ready, and never in the awake version, with reduced motion or with data saver on.
