import fs from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { defineLoader } from 'vitepress'

export interface ReleaseInfo {
  version: string
  build: number
  tag: string
  publishedAt: string
  releaseUrl: string
}

export interface ProductReleases {
  stable: ReleaseInfo | null
  insider: ReleaseInfo | null
}

export interface ReleasesSummary {
  cli: ProductReleases
  vscode: ProductReleases
}

const EMPTY_SUMMARY: ReleasesSummary = {
  cli: { stable: null, insider: null },
  vscode: { stable: null, insider: null }
}

const releasesPath = fileURLToPath(
  new URL('../../../src/docs/reference/releases.json', import.meta.url)
)

declare const data: ReleasesSummary
export { data }

export default defineLoader({
  watch: [releasesPath],
  load(): ReleasesSummary {
    if (!fs.existsSync(releasesPath)) {
      return EMPTY_SUMMARY
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(releasesPath, 'utf8'))
      return {
        cli: {
          stable: parsed?.cli?.stable ?? null,
          insider: parsed?.cli?.insider ?? null
        },
        vscode: {
          stable: parsed?.vscode?.stable ?? null,
          insider: parsed?.vscode?.insider ?? null
        }
      }
    } catch {
      return EMPTY_SUMMARY
    }
  }
})
