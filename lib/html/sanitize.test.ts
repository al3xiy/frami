import { describe, expect, it } from "vitest"
import { extractFragment, sanitizeFullScreen, sanitizeScreenCss, sanitizeScreenHtml, splitAndSanitize } from "./sanitize"

describe("sanitizeScreenHtml", () => {
  it("strips scripts, event handlers and dangerous embeds", () => {
    const out = sanitizeScreenHtml(
      `<section data-section="hero" onclick="alert(1)"><script>alert(1)</script><iframe src="https://evil.test"></iframe><object data="x"></object><p onmouseover="steal()">Hello</p></section>`
    )
    expect(out).not.toContain("<script")
    expect(out).not.toContain("<iframe")
    expect(out).not.toContain("<object")
    expect(out).not.toContain("onclick")
    expect(out).not.toContain("onmouseover")
    expect(out).toContain('data-section="hero"')
    expect(out).toContain("Hello")
  })

  it("keeps mockup kit classes, data-* and aria attributes", () => {
    const out = sanitizeScreenHtml(
      `<section data-section="pricing" data-link="signup" class="mk-section" aria-label="Pricing"><a class="mk-btn" data-link="checkout">Go</a></section>`
    )
    expect(out).toContain('class="mk-section"')
    expect(out).toContain('data-link="checkout"')
    expect(out).toContain('aria-label="Pricing"')
  })

  it("strips external and javascript URLs but keeps data: images and #fragments", () => {
    const out = sanitizeScreenHtml(
      `<section data-section="x"><img src="https://tracker.test/pixel.png" alt="track"><img src="data:image/png;base64,AAAA" alt="ok"><a href="https://evil.test">x</a><a href="#details">jump</a><a href="javascript:alert(1)">bad</a></section>`
    )
    expect(out).not.toContain("tracker.test")
    expect(out).not.toContain("evil.test")
    expect(out).not.toContain("javascript:")
    expect(out).toContain("data:image/png")
    expect(out).toContain('href="#details"')
  })

  it("restricts inline styles to safe properties and values", () => {
    const out = sanitizeScreenHtml(
      `<section data-section="x"><div style="color: #2B4BFF; position: fixed; background-image: url(https://evil.test/x.png); width: expression(alert(1))">Hi</div></section>`
    )
    expect(out).toContain("color:#2B4BFF")
    expect(out).not.toContain("background-image")
    expect(out).not.toContain("expression")
    expect(out).not.toContain("evil.test")
  })

  it("keeps placeholder blocks and safe svg basics", () => {
    const out = sanitizeScreenHtml(
      `<section data-section="x"><div data-placeholder="image 16:9"></div><svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z" fill="none"></path></svg></section>`
    )
    expect(out).toContain('data-placeholder="image 16:9"')
    expect(out).toContain("<svg")
    expect(out).toContain("<path")
  })

  it("removes form actions and submission attributes", () => {
    const out = sanitizeScreenHtml(
      `<section data-section="x"><form action="https://evil.test/post" method="post"><input name="email" placeholder="Email" /><button type="submit">Send</button></form></section>`
    )
    expect(out).not.toContain("evil.test")
    expect(out).not.toContain("action=")
    expect(out).toContain("<form")
    expect(out).toContain("<input")
  })
})

describe("sanitizeScreenCss", () => {
  it("drops @import, remote @font-face, expression and external url()", () => {
    const css = `
      @import url("https://evil.test/x.css");
      @font-face { font-family: Evil; src: url("https://evil.test/f.woff2"); }
      .a { color: var(--primary); background-image: url("https://evil.test/bg.png"); }
      .b { width: expression(alert(1)); behavior: url(x.htc); }
      .c { background: url(data:image/png;base64,AAAA); }
      .d { filter: url(#blur); }
      .ok { color: #2B4BFF; padding: 12px; }
    `
    const out = sanitizeScreenCss(css)
    expect(out).not.toContain("@import")
    expect(out).not.toContain("@font-face")
    expect(out).not.toContain("evil.test")
    expect(out).not.toContain("expression")
    expect(out).not.toContain("behavior")
    expect(out).toContain("data:image/png")
    expect(out).toContain("url(#blur)")
    expect(out).toContain("color:#2B4BFF")
    expect(out).toContain("padding:12px")
  })

  it("keeps @media, @keyframes and custom properties", () => {
    const css = `
      :root { --brand: #2B4BFF; }
      @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
      @media (max-width: 640px) { .x { padding: 8px; } }
    `
    const out = sanitizeScreenCss(css)
    expect(out).toContain("--brand: #2B4BFF")
    expect(out).toContain("@keyframes fade")
    expect(out).toContain("@media (max-width:640px)")
  })

  it("drops unparsable and javascript: values", () => {
    const out = sanitizeScreenCss(`.x { color: javascript:alert(1); }; @unknown foo { bar: baz } .y { margin: 4px; }`)
    expect(out).not.toContain("javascript")
    expect(out).not.toContain("@unknown")
    expect(out).toContain("margin:4px")
  })

  it("returns empty for wildly broken CSS", () => {
    expect(sanitizeScreenCss("}}}{{{ not css at all")).not.toContain("@import")
  })
})

describe("fragment extraction", () => {
  it("strips markdown fences and leading prose and separates style blocks", () => {
    const raw = "Here you go:\n```html\n<style>.hero { color: var(--primary); }</style>\n<section data-section=\"hero\"><h1>Hi</h1></section>\n```"
    expect(extractFragment(raw)).toContain("<style>")
    const out = splitAndSanitize(raw)
    expect(out.css).toContain(".hero")
    expect(out.html).toContain('data-section="hero"')
    expect(out.html).not.toContain("<style")
  })

  it("strips reasoning blocks emitted by reasoning models", () => {
    const raw = "<think>Let me plan the layout first...</think>\n<style>.a { color: var(--primary); }</style>\n<section data-section=\"hero\"><h1>Real output</h1></section>"
    const out = splitAndSanitize(raw)
    expect(out.html).toContain("Real output")
    expect(out.html).not.toContain("Let me plan")
    expect(out.html).not.toContain("<think")
  })

  it("strips dangerous content end to end", () => {
    const out = sanitizeFullScreen(`<style>@import url(https://x.test/a.css); body { color: red; }</style><section data-section="a"><p>Safe</p></section><script>fetch("https://evil.test")</script>`)
    expect(out.css).not.toContain("@import")
    expect(out.html).not.toContain("fetch")
    expect(out.html).not.toContain("<script")
    expect(out.html).toContain("Safe")
  })

  it("preserves safe inline vanilla JS for functional artifacts while stripping external/dangerous scripts", () => {
    const raw = `<!doctype html><html><head><style>.x{color:var(--primary)}</style></head><body>
      <section data-section="hero"><button id="go" type="button">Go</button><p id="out">Hello</p></section>
      <script src="https://evil.test/x.js"></script>
      <script>
        (function () {
          var btn = document.getElementById("go");
          if (btn) btn.addEventListener("click", function () {
            var out = document.getElementById("out");
            if (out) out.textContent = "Clicked";
          });
        })();
      </script>
      <script>eval("1")</script>
      <script>localStorage.setItem("a", "b")</script>
    </body></html>`
    const out = sanitizeFullScreen(raw)
    expect(out.html).toContain('id="go"')
    expect(out.html).toContain("addEventListener")
    expect(out.html).toContain("Clicked")
    expect(out.html).not.toContain("evil.test")
    expect(out.html).not.toContain("eval(")
    expect(out.html).not.toContain("localStorage")
    expect((out.html.match(/<script/g) || []).length).toBe(1)
  })
})
