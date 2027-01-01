// تسجيل الدخول للوحة التحكم — الخطوة 2: GitHub يرجع هنا، نأخذ التوكن ونسلّمه للوحة التحكم
// يحتاج متغيري البيئة GITHUB_CLIENT_ID و GITHUB_CLIENT_SECRET في إعدادات Cloudflare Pages

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = (request.headers.get("Cookie") || "").match(/(?:^|;\s*)oauth_state=([^;]+)/)?.[1];

  if (!code || !state || state !== cookieState) {
    return page("error", { message: "فشل التحقق من تسجيل الدخول، حاول مرة أخرى." }, url.origin);
  }

  let data;
  try {
    const res = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": "store-cms-auth" },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${url.origin}/api/callback`,
      }),
    });
    data = await res.json();
  } catch (e) {
    return page("error", { message: "تعذّر الاتصال بـ GitHub." }, url.origin);
  }

  if (!data.access_token) {
    return page("error", { message: data.error_description || "لم يتم الحصول على صلاحية الدخول." }, url.origin);
  }
  return page("success", { token: data.access_token, provider: "github" }, url.origin);
}

// صفحة صغيرة داخل النافذة المنبثقة ترسل النتيجة للوحة التحكم ثم تُغلق
function page(status, content, origin) {
  const message = `authorization:github:${status}:${JSON.stringify(content)}`;
  const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>تسجيل الدخول</title></head>
<body style="font-family:sans-serif;text-align:center;padding:40px">
<p>${status === "success" ? "تم تسجيل الدخول ✅ يمكنك إغلاق هذه النافذة." : "حدث خطأ: " + escapeHTML(content.message)}</p>
<script>
  (function () {
    var origin = ${safeJSON(origin)};
    var message = ${safeJSON(message)};
    if (!window.opener) return;
    function receive(e) {
      if (e.origin !== origin) return; // نرسل التوكن فقط لموقعنا
      window.removeEventListener("message", receive);
      window.opener.postMessage(message, origin);
      setTimeout(function () { window.close(); }, 500);
    }
    window.addEventListener("message", receive);
    window.opener.postMessage("authorizing:github", origin);
  })();
</script></body></html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Set-Cookie": "oauth_state=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
    },
  });
}

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// JSON آمن داخل وسم <script>
function safeJSON(v) {
  return JSON.stringify(v).replace(/</g, "\\u003c");
}
