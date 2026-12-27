// The build step writes this bundled server entry before Vercel packages functions.
// @ts-expect-error The generated module is intentionally absent from source control.
import handler from './_bundle.js'

export default handler
