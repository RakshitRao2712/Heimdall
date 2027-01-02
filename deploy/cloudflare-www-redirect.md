# Heimdall canonical hostname

The website build cannot intercept an HTTP redirect sent before Cloudflare Pages. The [Single Redirect rule](./cloudflare-www-redirect.json) targets only the proxied www host. It preserves the requested path and query. It does not change the apex domain, API host, or TLS settings.

In the heimdall.life zone, edit the www redirect in Rules → Redirect Rules to match both protocols. Use the filter, dynamic target, 301 code and query preservation from the JSON. Give it priority over any broader HTTP redirect. If using the [Cloudflare rules API](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/create-api/), the file describes one rule in the http_request_dynamic_redirect phase. Preserve all other rules.

After release, run `npm run seo:live`. Both www variants and HTTP on the apex should point to https://heimdall.life/ in a single permanent redirect. Test a URL such as http://www.heimdall.life/guides/?ref=check as well. Its destination must be https://heimdall.life/guides/?ref=check. Keep HTTPS enforcement enabled. If an earlier zone setting still takes precedence, check the active redirect order in Cloudflare Trace before making further changes.
