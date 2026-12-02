import { TaskDetail } from "../../../components/task-detail";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <TaskDetail id={(await params).id} />;
}
