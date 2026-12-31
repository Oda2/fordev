import type { Qpdf } from '@mssio/qpdf-wasm'

interface PdfEngine {
  qpdf: Qpdf
}

let enginePromise: Promise<PdfEngine> | null = null

/**
 * Loads the qpdf WebAssembly engine on demand. Keeping the dynamic import here
 * ensures the bundle, worker and wasm file are only downloaded when the user
 * opens one of the PDF tools.
 */
export function getPdfEngine(): Promise<PdfEngine> {
  if (!enginePromise) {
    enginePromise = import('@mssio/qpdf-wasm')
      .then(async ({ createQpdf }) => ({ qpdf: await createQpdf() }))
      .catch((error: unknown) => {
        enginePromise = null
        throw error
      })
  }

  return enginePromise
}
