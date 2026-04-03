import { createFileRoute , Outlet } from "@tanstack/react-router"
// routes/projects/$projectId.tsx

export const Route = createFileRoute("/projects/$projectId")({
  component: RouteComponent,
})

function RouteComponent() {
  return <Outlet />
}