#!/bin/sh
# Build and publish dist/ to the gh-pages branch (GitHub Pages serves it).
set -e
npm run build
cd dist
touch .nojekyll
git init -q -b gh-pages
git add -A
git commit -qm "Deploy $(date -u +%Y-%m-%dT%H:%MZ)"
git push -f git@github.com:R2Designs/campusly.git gh-pages
rm -rf .git
echo "Deployed → https://r2designs.github.io/campusly/"
