import { requireUser } from "@/lib/session"
import { AccountSettings } from "@/components/settings/AccountSettings"

export const metadata = { title: "Account" }

export default async function AccountPage() {
  const user = await requireUser()
  return <AccountSettings user={{ name: user.name, email: user.email }} />
}
