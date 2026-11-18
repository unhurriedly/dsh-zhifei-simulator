window.__ModuleLoader__.load({
  id: 'dsh-zhifei-simulator',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState } = React

    const NS = 'zhifei.simulator'
    const PANEL_ID = 'zhifei-simulator'
    const PAGE_URL = '/dsh-zhifei-simulator/'

    const zh = {
      panel: '智飞模拟器',
      frameTitle: '智飞模拟器 · 跟踪沙盘',
      loading: '正在载入智飞模拟器…',
      failedTitle: '模拟器页面没有载入',
      failedBody: '宿主没有在 /dsh-zhifei-simulator 返回页面。请重试；如果仍然失败，请确认「智飞模拟器」插件已启用，且 index.html 仍在插件目录中。',
      retry: '重试',
      openExternal: '在新标签打开',
    }

    const en = {
      panel: 'Zhifei simulator',
      frameTitle: 'Zhifei simulator · Tracking sandbox',
      loading: 'Loading Zhifei simulator…',
      failedTitle: 'The simulator page did not load',
      failedBody: 'The host did not return the page at /dsh-zhifei-simulator. Retry; if it keeps failing, check that the “Zhifei simulator” plugin is enabled and that index.html is still in its package directory.',
      retry: 'Retry',
      openExternal: 'Open in new tab',
    }

    const CSS = `
.zf-root{position:relative;box-sizing:border-box;display:flex;flex-direction:column;width:100%;height:100%;min-width:0;min-height:0;overflow:hidden;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.zf-root *,.zf-root *::before,.zf-root *::after{box-sizing:border-box}
.zf-frame{display:block;flex:1;width:100%;height:100%;min-width:0;min-height:0;border:0;background:#f2f4f1}
.zf-center{display:flex;flex:1;align-items:center;justify-content:center;padding:28px;overflow:auto}
.zf-loading{display:flex;flex-direction:column;align-items:center;gap:12px;font-size:12.5px;color:var(--dsw-alias-label-secondary)}
.zf-spin{width:20px;height:20px;border-radius:50%;border:2px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-brand-primary);animation:zf-spin .8s linear infinite}
@keyframes zf-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.zf-spin{animation-duration:2s}}
.zf-card{width:100%;max-width:460px}
.zf-card-title{margin:0 0 8px;font-size:15px;font-weight:600;line-height:1.4}
.zf-card-body{margin:0;font-size:12.5px;line-height:1.75;color:var(--dsw-alias-label-secondary)}
.zf-card-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.zf-btn{display:inline-flex;align-items:center;height:30px;padding:0 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-brand-primary);color:#fff;font:inherit;font-size:12px;line-height:1;cursor:pointer}
.zf-btn:hover{filter:brightness(1.06)}
.zf-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.zf-btn.ghost{border-color:var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-primary)}
.zf-btn.ghost:hover{background:var(--dsw-alias-bg-layer-2)}
`

    function ZhifeiPage({ t }) {
      const [status, setStatus] = useState('checking')
      const [nonce, setNonce] = useState(0)
      const alive = useRef(true)

      useEffect(() => {
        alive.current = true
        setStatus('checking')
        fetch(PAGE_URL, { method: 'HEAD', cache: 'no-store', credentials: 'same-origin' })
          .then((response) => {
            if (alive.current) setStatus(response.ok ? 'ready' : 'error')
          })
          .catch(() => {
            if (alive.current) setStatus('error')
          })
        return () => {
          alive.current = false
        }
      }, [nonce])

      const openExternal = () => {
        window.open(PAGE_URL, '_blank', 'noopener,noreferrer')
      }

      let body
      if (status === 'ready') {
        body = h('iframe', {
          key: nonce,
          className: 'zf-frame',
          src: PAGE_URL,
          title: t('frameTitle'),
          referrerPolicy: 'no-referrer',
          allow: 'fullscreen',
        })
      } else if (status === 'checking') {
        body = h(
          'div',
          { className: 'zf-center' },
          h('div', { className: 'zf-loading' }, h('span', { className: 'zf-spin' }), h('span', null, t('loading'))),
        )
      } else {
        body = h(
          'div',
          { className: 'zf-center' },
          h(
            'div',
            { className: 'zf-card' },
            h('p', { className: 'zf-card-title' }, t('failedTitle')),
            h('p', { className: 'zf-card-body' }, t('failedBody')),
            h(
              'div',
              { className: 'zf-card-actions' },
              h('button', { type: 'button', className: 'zf-btn', onClick: () => setNonce((n) => n + 1) }, t('retry')),
              h('button', { type: 'button', className: 'zf-btn ghost', onClick: openExternal }, t('openExternal')),
            ),
          ),
        )
      }

      return h(
        React.Fragment,
        null,
        h('style', { 'data-zhifei-simulator': '' }, CSS),
        h('div', { className: 'zf-root' }, body),
      )
    }

    function ZhifeiIcon({ size = 20 }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 36 36',
          fill: 'none',
          'aria-hidden': 'true',
          style: { display: 'block' },
        },
        h(
          'g',
          { stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' },
          h('circle', { cx: 9.5, cy: 10, r: 3.2 }),
          h('circle', { cx: 26.5, cy: 10, r: 3.2 }),
          h('circle', { cx: 9.5, cy: 26, r: 3.2 }),
          h('circle', { cx: 26.5, cy: 26, r: 3.2 }),
          h('path', { d: 'm12.2 12.2 3.3 3.3M23.8 12.2l-3.3 3.3M12.2 23.8l3.3-3.3M23.8 23.8l-3.3-3.3' }),
        ),
        h('rect', { x: 15, y: 15, width: 6, height: 6, rx: 1.6, fill: 'currentColor' }),
        h('path', { d: 'M18 21.5 12.8 31h10.4z', fill: 'currentColor', fillOpacity: 0.16, stroke: 'currentColor', strokeWidth: 0.9 }),
        h('circle', { cx: 18, cy: 31, r: 2.1, stroke: 'currentColor', strokeWidth: 1.4 }),
      )
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'zhifei-simulator: dictionaries')
      const t = ctx.locale.bind(NS)

      ctx.slots.inject('main', () =>
        ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS, inject: () => ({ t }) }, ZhifeiPage),
      )

      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          { name: 'sidebar.panellist', id: PANEL_ID, order: 32, locale: NS, label: () => t('panel') },
          ZhifeiIcon,
        ),
      )
    }

    return { inject: ['slots', 'locale'], apply }
  },
})
