#!/usr/bin/env bash
# Genera la versión web y la publica en la rama gh-pages (GitHub Pages: https://<usuario>.github.io/flow/).
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="$(mktemp -d)"
EXPO_BASE_URL=/flow npx expo export --platform web --output-dir "$OUT"
# Favicon SVG que cambia solo con el modo claro u oscuro del sistema
sed -i 's#</head>#<link rel="icon" type="image/svg+xml" href="/flow/favicon.svg"></head>#' "$OUT/index.html"
touch "$OUT/.nojekyll"   # para que GitHub Pages sirva la carpeta _expo
cp "$OUT/index.html" "$OUT/404.html"
REMOTE="$(git remote get-url origin)"
cd "$OUT"
git init -q -b gh-pages
git add -A
git -c user.name="Flow" -c user.email="noreply@users.noreply.github.com" commit -qm "Versión web de Flow"
git push -f "$REMOTE" gh-pages
echo "Publicado en la rama gh-pages."
