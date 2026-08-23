import type { ToolSet } from 'ai'

/**
 * The sandbox toolset is implemented by the private/desktop edition.  The
 * shared session builder imports it unconditionally, so mobile and OSS builds
 * provide an empty toolset rather than resolving a desktop-only module.
 */
const sandboxToolSet: { description: string; tools: ToolSet } = {
  description: '',
  tools: {},
}

export default sandboxToolSet
