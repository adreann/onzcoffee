# OnzCoffee — Coffee Shop Landing Page

A premium, motion-rich landing page for **OnzCoffee**, a (fictional) small-batch coffee roaster in Kuala Lumpur.
Designed in Figma first, then built as a fast static site with GSAP.

**Live site:** https://adreann.github.io/onzcoffee/

> Concept project. OnzCoffee is not a real business; prices, hours and copy are placeholders.

## Highlights

- **Cinematic hero:** full-bleed highland scene, condensed display headline with a serif accent, letters that ripple on hover, layered mouse parallax, magnetic buttons and count-up stats.
- **Interactive product slider:** one continuous-position engine drives arrows, dots, keyboard, clicking a neighbour, and drag/swipe (Pointer Events). Rapid clicks retarget the same motion instead of stacking transitions, and the product, text, counter and pagination always stay in sync.
- **Scroll storytelling (GSAP ScrollTrigger + SplitText):** line-masked headings, letter-by-letter labels, a statement that lights up word by word, staggered menu rows, a velocity-reactive marquee and a giant footer wordmark that rises as you arrive.
- **Working menu filters**, a full-screen mobile menu and a sticky nav that hides as you scroll down.
- **Responsive** from 375px to wide desktop, with no horizontal overflow.
- **Accessible motion:** with `prefers-reduced-motion`, travel and loops switch off and only gentle fades and colour hovers remain.

## Built with

HTML · CSS · JavaScript · [GSAP 3.13](https://gsap.com/) (ScrollTrigger, SplitText) · Google Fonts (Archivo, Instrument Serif)

No build step: open `index.html`, or serve the folder:

```bash
python -m http.server 5571
```

## Credits

- Design and development: [Adrian](https://adreann.github.io/Adrian-Portfolio/) · [ADIM Studio](https://adreann.github.io/adim-studio-website/)
- Photography: AI-generated with Figma AI for this concept.
