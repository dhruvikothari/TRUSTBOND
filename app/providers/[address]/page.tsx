import { PublicProvider } from "../../../components/provider-profile";
export default async function Page({
  params,
}: {
  params: Promise<{ address: string }>;
}) {
  return <PublicProvider address={(await params).address} />;
}
