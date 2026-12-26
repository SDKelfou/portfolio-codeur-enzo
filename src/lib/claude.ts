const NEW = "https://claude.ai/new";
/* Android : ouvre l'application Claude si elle est là, sinon le site. Ailleurs, le lien ouvre l'application quand le téléphone le permet. */
export function openClaude() {
  if (/Android/i.test(navigator.userAgent)) window.location.href = `intent://claude.ai/new#Intent;scheme=https;package=com.anthropic.claude;S.browser_fallback_url=${encodeURIComponent(NEW)};end`;
  else if (!window.open(NEW, "_blank", "noopener")) window.location.href = NEW;
}
