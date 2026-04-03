import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
} from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import Footer from '@/shared/components/Footer'
import Header from '@/shared/components/Header'

import TanStackQueryProvider from '@/app/tanstack-query/root-provider'

import TanStackQueryDevtools from '@/app/tanstack-query/devtools'

import appCss from '../styles.css?url'

import type { QueryClient } from '@tanstack/react-query'
import { getCurrentUser } from '@/shared/auth'
import { projectsToSidebarItems } from '#/features/project/navigation'
import { getAllProjects } from '#/features/project/repository'
import LeftNavigator from '#/shared/components/LeftNavigator'

interface MyRouterContext {
  queryClient: QueryClient
}

const THEME_INIT_SCRIPT = `(function(){try{var stored=window.localStorage.getItem('theme');var mode=(stored==='light'||stored==='dark'||stored==='auto')?stored:'auto';var prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches;var resolved=mode==='auto'?(prefersDark?'dark':'light'):mode;var root=document.documentElement;root.classList.remove('light','dark');root.classList.add(resolved);if(mode==='auto'){root.removeAttribute('data-theme')}else{root.setAttribute('data-theme',mode)}root.style.colorScheme=resolved;}catch(e){}})();`

export const Route = createRootRouteWithContext<MyRouterContext>()({
  loader: async () => {
    const [currentUser, projects] = await Promise.all([
      getCurrentUser(),
      getAllProjects(),
    ])
    return { currentUser, projects }
  },
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'ZenTask',
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
    ],
  }),
  component: RootLayout,
  shellComponent: RootDocument,
})

/** マッチツリー内: Header が root の loader / matchContext を利用できる */
function RootLayout() {
  const { projects } = Route.useLoaderData()
  const sidebarItems = projectsToSidebarItems(projects)

  return (
    <>
      <Header />
      
      <main className="flex min-h-0 flex-1">
        <LeftNavigator
          title="プロジェクト"
          items={sidebarItems}
          showSearch
          searchPlaceholder="プロジェクトを検索…"
          emptyMessage="プロジェクトがありません"
          noMatchMessage="一致するプロジェクトがありません"
        />
        <div className="page-content min-h-0 min-w-0 flex-1 overflow-y-auto">
          <Outlet />
          <Footer />
        </div>
      </main>
      <TanStackDevtools
        config={{
          position: 'bottom-right',
        }}
        plugins={[
          {
            name: 'Tanstack Router',
            render: <TanStackRouterDevtoolsPanel />,
          },
          TanStackQueryDevtools,
        ]}
      />
    </>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body className="font-sans antialiased wrap-anywhere flex h-dvh min-h-0 flex-col overflow-hidden">
        <TanStackQueryProvider>{children}</TanStackQueryProvider>
        <Scripts />
      </body>
    </html>
  )
}