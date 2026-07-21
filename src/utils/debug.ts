const isDev = import.meta.env.DEV

type LogLevel = 'action' | 'success' | 'error' | 'info'

const STYLES: Record<LogLevel, string> = {
  action:  'background:#1E5128;color:#fff;padding:2px 6px;border-radius:3px;font-weight:600',
  success: 'background:#28A745;color:#fff;padding:2px 6px;border-radius:3px;font-weight:600',
  error:   'background:#DC3545;color:#fff;padding:2px 6px;border-radius:3px;font-weight:600',
  info:    'background:#007BFF;color:#fff;padding:2px 6px;border-radius:3px;font-weight:600',
}

function log(level: LogLevel, module: string, event: string, payload?: unknown) {
  if (!isDev) return
  const label = `[${module}] ${event}`
  if (payload !== undefined) {
    console.debug(`%c${level.toUpperCase()}%c ${label}`, STYLES[level], 'color:inherit', payload)
  } else {
    console.debug(`%c${level.toUpperCase()}%c ${label}`, STYLES[level], 'color:inherit')
  }
}

export const debug = {
  action:  (module: string, event: string, payload?: unknown) => log('action',  module, event, payload),
  success: (module: string, event: string, payload?: unknown) => log('success', module, event, payload),
  error:   (module: string, event: string, payload?: unknown) => log('error',   module, event, payload),
  info:    (module: string, event: string, payload?: unknown) => log('info',    module, event, payload),
}
