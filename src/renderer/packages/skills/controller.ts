import type { SkillInfo } from '@shared/types/skills'

interface SkillScriptResult {
  success: boolean
  stdout: string
  stderr: string
  exitCode: number | null
  cancelled?: boolean
}

/**
 * Skills require desktop IPC and are disabled in the open-source/mobile build.
 * These no-op methods keep the shared session tool builder safe if a legacy
 * setting contains enabled skill names.
 */
export const skillsController = {
  discoverSkills(): Promise<SkillInfo[]> {
    return Promise.resolve([])
  },

  loadSkill(_name: string): Promise<{ body: string } | null> {
    return Promise.resolve(null)
  },

  executeScript(_skillName: string, _scriptName: string, _args?: string[]): Promise<SkillScriptResult> {
    return Promise.resolve({
      success: false,
      stdout: '',
      stderr: 'Skills are unavailable in this build.',
      exitCode: null,
    })
  },
}
