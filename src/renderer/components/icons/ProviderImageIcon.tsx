/// <reference types="vite/client" />

import { Image } from '@mantine/core'
import { ModelProviderEnum, type ModelProvider } from '@shared/types'
import { useEffect, useState } from 'react'
import { useProviders } from '@/hooks/useProviders'
import CustomProviderIcon from '../CustomProviderIcon'
import ProviderIcon from './ProviderIcon'

// Use Vite's import.meta.glob to dynamically import all PNG files
// Vite handles import.meta.glob at build time, even though TypeScript doesn't recognize it with commonjs module setting
// @ts-ignore - import.meta.glob is a Vite feature
const iconsModules = import.meta.glob<{ default: string }>('../../static/icons/providers/*.png', { eager: true })

const icons: { name: string; src: string }[] = Object.entries(iconsModules).map(([path, module]) => {
  const filename = path.split('/').pop() || ''
  const name = filename.replace('.png', '') // 获取图片名称（不含扩展名）
  return {
    name,
    src: (module as { default: string }).default, // 获取图片路径
  }
})

export default function ProviderImageIcon(props: {
  className?: string
  size?: number
  provider: ModelProvider | string
  providerName?: string
  isCustom?: boolean
  iconUrl?: string
}) {
  const { className, size = 24, provider, providerName, isCustom, iconUrl } = props

  const { providers } = useProviders()
  const providerInfo = providers.find((p) => p.id === provider)
  const custom = isCustom ?? providerInfo?.isCustom ?? false
  const resolvedProviderName = providerName || providerInfo?.name || provider
  const resolvedIconUrl = iconUrl ?? (providerInfo?.isCustom ? providerInfo.iconUrl : undefined)
  const iconSrc = custom ? resolvedIconUrl : icons.find((icon) => icon.name === provider)?.src
  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    setImageFailed(false)
  }, [iconSrc])

  if (custom) {
    return resolvedIconUrl && !imageFailed ? (
      <Image
        w={size}
        h={size}
        src={resolvedIconUrl}
        alt={resolvedProviderName}
        onError={() => setImageFailed(true)}
      />
    ) : (
      <CustomProviderIcon providerId={provider} providerName={resolvedProviderName} size={size} />
    )
  }

  if (iconSrc && !imageFailed) {
    return (
      <Image
        w={size}
        h={size}
        src={iconSrc}
        className={className}
        alt={`${resolvedProviderName} image icon`}
        onError={() => setImageFailed(true)}
      />
    )
  }

  if (provider === ModelProviderEnum.Custom || providerInfo?.isCustom) {
    return <CustomProviderIcon providerId={provider} providerName={resolvedProviderName} size={size} />
  }

  return <ProviderIcon provider={provider} providerName={resolvedProviderName} size={size} className={className} />
}
