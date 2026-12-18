import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { NewRequestForm } from "@/components/NewRequestForm";

export default async function NewRequestPage() {
  const auth = await getAuthContext();
  if (!auth) redirect("/login");
  if (auth.role !== "creator") redirect("/dashboard");

  return (
    <div className="min-h-screen">
      <Navbar email={auth.email} role={auth.role} />
      <NewRequestForm />
    </div>
  );
}
