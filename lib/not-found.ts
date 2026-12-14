/** Fixed, trusted markup only. Never interpolate a requested URL or user input. */
export function notFoundContent() {
  return `<div class="nf-page" dir="rtl" lang="fa">
    <header class="nf-header"><a href="/" aria-label="کدوون، خانه"><span class="nf-wordmark" dir="ltr"><img class="nf-wordmark-icon" src="/brand/codoven-icon.svg" width="43" height="32" alt="" aria-hidden="true"><span>codoven</span></span></a></header>
    <main id="main" class="nf-main" tabindex="-1">
      <div class="nf-copy"><h1>این صفحه پیدا نشد.</h1><p>ممکن است آدرس را اشتباه وارد کرده باشید یا این صفحه دیگر در دسترس نباشد.</p>
        <div class="nf-actions"><a href="/" class="nf-primary">بازگشت به خانه<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7"/></svg></a><a href="/services" class="nf-secondary">مشاهده سرویس‌ها</a></div>
      </div>
      <div class="nf-art" dir="ltr" aria-label="خطای ۴۰۴"><div class="nf-code" aria-hidden="true"><span>4</span><span class="nf-zero"><svg width="66" height="66" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12Z"/></svg></span><span>4</span></div><span class="nf-orbitDot" aria-hidden="true"></span><span class="nf-smallDot" aria-hidden="true"></span><p class="nf-codeLabel" aria-hidden="true">404 · PAGE NOT FOUND</p></div>
    </main>
    <footer class="nf-footer" dir="ltr">© ${new Date().getFullYear()} Codoven · Powered by Codoven</footer>
  </div>`;
}

export function notFoundDocument() {
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><meta name="robots" content="noindex, nofollow, noarchive"><meta name="referrer" content="no-referrer"><title>صفحه پیدا نشد | کدوون</title><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/styles/not-found.css"></head><body class="nf-document">${notFoundContent()}</body></html>`;
}
