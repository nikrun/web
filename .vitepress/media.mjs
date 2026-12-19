// Screenshots and screen recordings shown on the home page and in the docs.
// Stills are WebP (screenshots lossless, video posters lossy), as the
// scene-runner writes them.
//
// Every entry exists once per theme. The file names follow the scene ids in
// scenes/*.json, which record them into the folders below.

export const MEDIA_THEMES = ['light', 'dark']

export const DOC_SHOTS = { dir: '/docs-shots', width: 960, height: 540 }
export const HOME_SHOTS = { dir: '/home-shots', width: 854, height: 354 }

export const DOC_MEDIA = {
  isolation: {
    type: 'video',
    alt: 'Installing nik strictly in user scope (~/.nikrun) and initializing a Free Pascal project'
  },
  sdks: {
    type: 'video',
    alt: 'Installing a portable Free Pascal Compiler with nik sdk install 3.2.4'
  },
  builds: {
    type: 'image',
    alt: 'Declarative nik.yaml project manifest open in VS Code'
  },
  packages: {
    type: 'image',
    alt: 'Dependencies declared in a nik.yaml project manifest open in VS Code'
  },
  vscode: {
    type: 'video',
    alt: 'Object Pascal syntax highlighting, hover, completion, signature help, Go to Definition, and inactive region dimming in VS Code'
  },
  'vscode-debugging': {
    type: 'video',
    alt: 'Zero-config F5 Free Pascal debugging in VS Code with breakpoints, stepping, call stack, and record variable expansion'
  },
  'vscode-testing': {
    type: 'video',
    alt: 'Native VS Code Test Explorer discovering and running Free Pascal fpcunit tests live via nik test'
  },
  'vscode-continuous-run': {
    type: 'video',
    alt: 'Continuous Run watch mode in VS Code automatically re-running Free Pascal tests on every save with inline Expected/Actual diffs'
  },
  'vscode-coverage': {
    type: 'video',
    alt: 'Native Free Pascal code coverage in VS Code showing statement, branch, and declaration percentages alongside inline execution counts'
  },
  'vscode-sidebar': {
    type: 'video',
    alt: 'Nikrun Sidebar in VS Code showing Projects, Dependencies, and installing a Free Pascal Compiler'
  },
  'vscode-profiles': {
    type: 'video',
    alt: 'Switching active nik.yaml profiles via VS Code Language Status with live inactive-region updates'
  },
  ci: {
    type: 'image',
    alt: 'Native nik build and nik test output in the terminal'
  }
}

// One card per home page feature, in the order of the features in src/index.md.
export const HOME_MEDIA = [
  { name: 'isolation', type: 'video' },
  { name: 'sdks', type: 'video' },
  { name: 'builds', type: 'image' },
  { name: 'packages', type: 'image' },
  { name: 'vscode', type: 'video' },
  { name: 'ci', type: 'image' }
]

export function mediaFiles(shots, name, type, theme) {
  if (!MEDIA_THEMES.includes(theme)) {
    throw new Error(`Unknown media theme "${theme}"`)
  }
  const base = `${shots.dir}/${name}-${theme}`
  if (type === 'video') return { video: `${base}.mp4`, poster: `${base}-poster.webp` }
  if (type === 'image') return { image: `${base}.webp` }
  throw new Error(`Unknown media type "${type}"`)
}

export function referencedMediaFiles() {
  const entries = [
    ...Object.entries(DOC_MEDIA).map(([name, { type }]) => [DOC_SHOTS, name, type]),
    ...HOME_MEDIA.map(({ name, type }) => [HOME_SHOTS, name, type])
  ]
  return entries.flatMap(([shots, name, type]) =>
    MEDIA_THEMES.flatMap((theme) => Object.values(mediaFiles(shots, name, type, theme)))
  )
}
