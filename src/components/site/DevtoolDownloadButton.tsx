import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Check, ChevronDown, Download } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { ButtonGroup, ButtonGroupSeparator } from '@/components/ui/button-group';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from 'cn';
import { copy } from '@/data/site-copy';
import type { Copy } from '@/data/site-copy';
import type { Locale } from '@/data/site-nav';

type DevtoolPlatform =
  | 'windows-amd64'
  | 'macos-aarch64'
  | 'macos-amd64'
  | 'linux-amd64'
  | 'linux-aarch64';

/**
 * Devtool ships desktop builds only; mobile/tablet and ChromeOS user agents
 * fall back to the manual platform picker.
 */
export function detectDevtoolPlatform(userAgent: string, maxTouchPoints = 0): DevtoolPlatform | null {
  if (
    /Android|iPhone|iPad|iPod|CrOS/i.test(userAgent) ||
    (/Macintosh/i.test(userAgent) && maxTouchPoints > 1)
  ) {
    return null;
  }
  if (/Windows NT/i.test(userAgent)) return 'windows-amd64';
  if (/Macintosh|Mac OS X/i.test(userAgent)) return 'macos-aarch64';
  if (/Linux/i.test(userAgent)) {
    return /aarch64|arm64/i.test(userAgent) ? 'linux-aarch64' : 'linux-amd64';
  }
  return null;
}

const platforms: DevtoolPlatform[] = [
  'windows-amd64',
  'macos-aarch64',
  'macos-amd64',
  'linux-amd64',
  'linux-aarch64',
];

const platformNames: Record<DevtoolPlatform, string> = {
  'windows-amd64': 'Windows',
  'macos-aarch64': 'macOS (Apple Silicon)',
  'macos-amd64': 'macOS (Intel)',
  'linux-amd64': 'Linux (x64)',
  'linux-aarch64': 'Linux (ARM64)',
};

const downloadHref = (platform: DevtoolPlatform) =>
  `https://atelier.momoyu.ink/get/latest-devtool?platform=${platform}`;

function PlatformMenu({
  t,
  platform,
  triggerClassName,
  children,
}: {
  t: Copy;
  platform: DevtoolPlatform | null;
  triggerClassName: string;
  children: ReactNode;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button aria-label={t.downloadPickPlatform} className={triggerClassName} />}
      >
        {children}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="site-ui w-auto min-w-56">
        {platforms.map((item) => (
          <DropdownMenuItem
            key={item}
            render={<a href={downloadHref(item)} target="_blank" rel="noopener noreferrer" />}
            aria-current={item === platform ? 'true' : undefined}
            className="px-2 py-2.5 text-base"
          >
            <span className="flex-1 whitespace-nowrap">
              {t.downloadDevtoolFor.replace('{platform}', platformNames[item])}
            </span>
            {item === platform ? (
              <>
                <Check className="size-[18px] text-primary" aria-hidden="true" />
                <span className="sr-only">{t.downloadCurrent}</span>
              </>
            ) : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function DevtoolDownloadButton({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const [platform, setPlatform] = useState<DevtoolPlatform | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPlatform(detectDevtoolPlatform(navigator.userAgent, navigator.maxTouchPoints));
    setReady(true);
  }, []);

  if (!platform) {
    return (
      <PlatformMenu
        t={t}
        platform={null}
        triggerClassName="h-11 gap-2 px-5 text-base hover:bg-primary-hover max-sm:text-sm"
      >
        {ready ? t.downloadPickPlatform : t.downloadDetecting}
        <ChevronDown className="size-[18px]" aria-hidden="true" />
      </PlatformMenu>
    );
  }

  return (
    <ButtonGroup aria-label={t.downloadOptions}>
      <a
        href={downloadHref(platform)}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          buttonVariants(),
          'h-11 gap-2 rounded-r-none bg-clip-border px-5 text-base hover:bg-primary-hover max-sm:px-3 max-sm:text-sm'
        )}
      >
        {t.downloadDevtoolFor.replace('{platform}', platformNames[platform])}
        <Download className="size-[18px]" aria-hidden="true" />
      </a>
      <ButtonGroupSeparator className="bg-primary-hover data-vertical:my-0" />
      <PlatformMenu
        t={t}
        platform={platform}
        triggerClassName="h-11 w-11 bg-clip-border px-0 hover:bg-primary-hover max-sm:w-10"
      >
        <ChevronDown className="size-[18px]" aria-hidden="true" />
      </PlatformMenu>
    </ButtonGroup>
  );
}
