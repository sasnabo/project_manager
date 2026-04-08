import {
  Outlet,
  createFileRoute,
  redirect,
} from '@tanstack/react-router'

export const Route = createFileRoute('/projects/$projectId/wbs')({
  beforeLoad: ({ location, params }) => {
    // `/wbs/edit` は WBS 編集画面。それ以外の `/wbs` はガント一体画面へ寄せる
    if (/\/wbs\/edit\/?$/.test(location.pathname)) {
      return
    }
    throw redirect({
      to: '/projects/$projectId/schedule',
      params: { projectId: params.projectId },
    })
  },
  component: WbsLayout,
})

function WbsLayout() {
  return <Outlet />
}
