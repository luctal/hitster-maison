import { createRequire } from 'node:module'
const { chromium } = createRequire(process.env.PW_DIR + '/')('playwright-core')
const b = await chromium.launch({ executablePath: process.env.CHROME_BIN })
const p = await b.newPage(); await p.goto('http://localhost:5199/hitster-maison/')
await p.waitForFunction(() => document.querySelector('[data-testid=compteur]') && !document.querySelector('[data-testid=compteur]').textContent.includes('Chargement'))
console.log(await p.textContent('[data-testid=compteur]')); await b.close()
