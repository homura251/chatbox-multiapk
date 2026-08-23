import { z } from 'zod'

/**
 * Minimal skill metadata used by the shared tool builder.  The full skill
 * manager belongs to the desktop/private edition; keeping this type here lets
 * the open-source web and mobile builds compile while exposing no skills.
 */
export interface SkillInfo {
  name: string
  description: string
  path: string
  isBuiltin: boolean
}

export const SkillSettingsSchema = z.object({
  enabledSkillNames: z.array(z.string()).catch([]),
  translationEnabled: z.boolean().catch(true),
})

export type SkillSettings = z.infer<typeof SkillSettingsSchema>
